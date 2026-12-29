// ============================================================================
// PADDLE BILLING v2 WEBHOOK — TEK UYGULAMA, İKİ YOL.
//
// Bu dosya iş mantığının TEK kaynağıdır. İki rota dosyası ince birer çağrı
// katmanıdır:
//   • /api/public/webhook/paddle  ← kanonik yol (belgelenen bu)
//   • /api/webhooks/paddle        ← uyumluluk yolu (aşağıdaki gerekçe)
//
// NEDEN İKİ YOL: Paddle panelinde webhook adresi elle yazılır. Ölçülen hata,
// panelde `/api/webhooks/paddle` yazılıyken uygulamanın yalnız
// `/api/public/webhook/paddle` sunmasıydı: istek hiç işleyiciye ULAŞMIYOR,
// 404 dönüyor, "abonelikler veritabanında aktif olmuyor" belirtisi ise
// YANLIŞ SEBEBELE bağlanıyordu. İmza doğrulaması, event işleme ve veritabanı
// yazımı sağlamdı — sadece adres yanlıştı. İki yol da aynı işleyiciyi
// çağırdığı için bu, iki kopyala değil tek uygulamadır.
//
// NOT (client-side değerlendirme): bu modül route ağacı üretimi sırasında
// İSTEMCİ tarafında da değerlendirilebilir. Bu yüzden `@paddle/paddle-node-sdk`
// statik import EDİLMEZ; tüm SDK erişimi işleyici gövdesindeki dinamik
// import'tan gelir (paddle.server ile aynı kural).
// ============================================================================

const MAX_BODY_BYTES = 1_000_000;
const TRANSACTION_EVENTS = new Set(["transaction.completed", "transaction.updated"]);
const MAX_RPC_RETRIES = 3;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Paddle Billing v2 webhook handler.
 *
 * Security & reliability model:
 *  - Signature verified with the official SDK (HMAC + timestamp) — invalid
 *    requests are rejected before any processing.
 *  - Replay/idempotency protection is enforced ATOMICALLY inside a single
 *    Postgres function (process_paddle_event): dedupe insert, profile update,
 *    subscription ledger upsert, transaction record, credit grant and promo
 *    conversion all commit (or all roll back) together. A duplicated event is
 *    a no-op, and a partially failed attempt is fully retried by Paddle.
 *  - Events are mapped from Paddle's typed EventName set; anything outside the
 *    handled catalog is acknowledged without side effects.
 */
export async function handlePaddleWebhook(request: Request): Promise<Response> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const {
    verifyPaddleWebhook,
    mapPaddleEvent,
    appliedDiscountId,
    creditGrantDecision,
    paddleWebhookSettings,
    planForAsset,
    planForAmount,
    resolvePaddleEntitlement,
    fetchLastCompletedTransaction,
    resolvePaddleCustomerEmail,
    resolveDiscountCode,
    refundSignal,
    SUBSCRIPTION_CREDIT_GRANTS,
  } = await import("@/lib/paddle.server");
  // Saf modül (sunucu bağımlılığı yok): istemci değerlendirmesinde sorun çıkarmaz.
  const { shouldNotifyCommission } = await import("@/lib/affiliate-payout");
  const { MIN_PAYOUT_CENTS } = await import("@/lib/affiliate");

  try {
    // 1. Configuration guard — fail loudly (Paddle retries with backoff).
    const settings = paddleWebhookSettings();
    if (!settings) {
      console.error("[Paddle Webhook] Missing Paddle configuration");
      return text("Paddle not configured", 500);
    }
    // Webhook kendi sırrına muhtaçtır; tarayıcı token'ı ve API anahtarı EKSİK
    // OLSA BİLE imza doğrulanabilir. `paddleWebhookSettings` sırrı garanti eder.

    // 2. Payload size guard (DoS protection).
    const declaredLength = Number(request.headers.get("content-length") ?? 0);
    if (declaredLength > MAX_BODY_BYTES) return text("Payload too large", 413);

    const raw = await request.text();
    if (raw.length > MAX_BODY_BYTES) return text("Payload too large", 413);

    // 3. Signature verification — must come before ANY business logic.
    //    401 (401 Unauthorized), 400 değil: istek kimliği doğrulanamadı ve
    //    "401 Unauthorized" olarak raporlanması doğru HTTP anlamıdır. Paddle
    //    2xx dışı HER yanıtta yeniden dener; sahte imzalı bir istek zaten
    //    kalıcı olarak başarısızdır, ama yeniden deneme kuyruğunu kirletmemek
    //    için gövde/yanıt bilgilendirici değildir.
    const signature = request.headers.get("paddle-signature") ?? "";
    let event: { eventId: string; eventType: string; occurredAt: string; data: unknown };
    try {
      event = await verifyPaddleWebhook(raw, signature);
    } catch (err) {
      console.warn("[Paddle Webhook] Signature verification failed:", err);
      return text("Invalid signature", 401);
    }

    // 4. Parse raw JSON once for the audit log (kept small).
    let auditPayload: unknown = null;
    try {
      const parsed: unknown = JSON.parse(raw);
      auditPayload =
        JSON.stringify(parsed).length > 50_000
          ? { eventId: event.eventId, eventType: event.eventType, truncated: true }
          : parsed;
    } catch {
      /* raw body was validated by unmarshal already */
    }

    // 4b. İADE / CHARGEBACK → affiliate komisyonu mahsubu.
    //     İade edilen ödemenin komisyonu influencer'da kalmamalı. İade olayları
    //     normal entitlement akışından geçmez (mapPaddleEvent bilinçli olarak
    //     null döner), bu yüzden ayrı ve idempotent bir RPC çalıştırılır:
    //     event_id dedupe + işleme bağlı komisyonun 'reversed' işaretlenmesi.
    const refund = refundSignal(event.eventType, event.data);
    if (refund.isRefund) {
      const rpc = supabaseAdmin.rpc as unknown as (
        name: string,
        args: Record<string, unknown>,
      ) => Promise<{ data: string | null; error: { message: string; code?: string } | null }>;

      let lastRefundError: { message: string; code?: string } | null = null;
      for (let attempt = 0; attempt < MAX_RPC_RETRIES; attempt++) {
        const res = await rpc("process_paddle_refund", {
          _event_id: event.eventId,
          _event_type: event.eventType,
          _occurred_at: event.occurredAt,
          _transaction_id: refund.transactionId,
          _reason: refund.reason,
          _payload: auditPayload,
        });
        if (!res.error) {
          console.log(
            `[Paddle Webhook] ↺ ${event.eventType} (${event.eventId}) → komisyon mahsubu ` +
              `(işlem ${refund.transactionId ?? "-"}, sebep ${refund.reason})`,
          );
          // 4c. İADE → PAKETİ KAPAT. Komisyon mahsubu tek başına yetmez:
          //     Paddle iade sırasında aboneliği iptal etmezse `subscription.canceled`
          //     hiç gelmez ve müşteri iadeye rağmen ücretli pakette kalırdı.
          await revokeEntitlementAfterRefund({
            supabaseAdmin,
            eventId: event.eventId,
            eventType: event.eventType,
            occurredAt: event.occurredAt,
            transactionId: refund.transactionId,
            auditPayload,
          });
          return text("ok", 200);
        }
        // Migration uygulanmamışsa iade olayı sonsuz 500 döngüsü yaratmasın:
        // fonksiyon yoksa ack'le ve durumu logla.
        if (/could not find the function|does not exist|schema cache/i.test(res.error.message)) {
          console.warn(
            `[Paddle Webhook] process_paddle_refund bulunamadı — migration uygulanmamış olabilir.`,
          );
          await revokeEntitlementAfterRefund({
            supabaseAdmin,
            eventId: event.eventId,
            eventType: event.eventType,
            occurredAt: event.occurredAt,
            transactionId: refund.transactionId,
            auditPayload,
          });
          return text("ok", 200);
        }
        lastRefundError = res.error;
        const transient =
          /timeout|connection|temporarily|deadlock|serialization/i.test(res.error.message) ||
          (res.error as { code?: string }).code === "54000";
        if (!transient || attempt === MAX_RPC_RETRIES - 1) break;
        await new Promise((r) => setTimeout(r, 400 * 2 ** attempt + Math.random() * 200));
      }
      console.error(
        `[Paddle Webhook] process_paddle_refund failed (${event.eventId}):`,
        lastRefundError?.message,
      );
      // Mahsup başarısız → Paddle yeniden denesin.
      return text("Webhook islenemedi", 500);
    }

    // 5. Map event → database command (structural, tolerant of optional fields).
    const command = mapPaddleEvent(settings, event.eventType, event.data);
    if (!command) {
      // Known-but-unhandled event (address.created, customer.updated, …).
      console.log(`[Paddle Webhook] Ignored ${event.eventType} (${event.eventId})`);
      return text("ok", 200);
    }
    command.eventId = event.eventId;
    command.occurredAt = event.occurredAt;

    // 5b. AUTHORITATIVE TIER RESOLUTION (Paddle API).
    //     Ölçülen hata: olay gövdesindeki fiyat ID'si env'de tanımlı
    //     değerle eşleşmediğinde (env'de ürün ID'si tanımlıysa, ya da
    //     indirimli/yenilenen bir işlemde kalem farklıysa) paket HİÇ
    //     tanımlanmıyordu; kullanıcı satın aldığı hâlde "Free" kalıyordu.
    //     Paddle'ın kendi kaydı tek yetkili kaynaktır: oradan okunan
    //     fiyat/ürün kimliğiyle plan kesin çözülür.
    //
    //     Yalnız GEREKTİĞİNDE çağrılır (`tier` NULL ise) — normal akışta ek
    //     bir ağ gecikmesi yaratmaz. `Free` BİLİNÇLİ bir indirmedir (iptal/
    //     past_due/paused): Paddle API'den paket okuyup onu GERİ YÜKSELTMEK,
    //     iptal eden kullanıcıya ücretli yetki vermek olurdu.
    if (!command.tier) {
      const entitlement = await resolvePaddleEntitlement(settings, {
        transactionId: command.transactionId,
        subscriptionId: command.paddleSubscriptionId,
      });
      if (entitlement) {
        if (!command.customerId && entitlement.customerId)
          command.customerId = entitlement.customerId;
        if (!command.paddleSubscriptionId && entitlement.subscriptionId)
          command.paddleSubscriptionId = entitlement.subscriptionId;
        if (!command.priceId && entitlement.priceId) command.priceId = entitlement.priceId;
        let plan =
          entitlement.plan ??
          planForAsset(settings, command.priceId, command.productId) ??
          planForAmount(command.amountCents);
        // Abonelik olaylarında tutar olay gövdesinde YOKTUR. Paddle'ın son
        // tamamlanmış işlemi okunup TAM tutardan plan çözülür: fiyat ID'si
        // env ile eşleşmese bile `subscription.activated` doğru paketi yazar.
        if (!plan && command.paddleSubscriptionId) {
          const lastTransaction = await fetchLastCompletedTransaction(command.paddleSubscriptionId);
          plan = planForAmount(lastTransaction?.amountCents);
        }
        if (plan) {
          command.tier = plan;
          command.searchCredits = SUBSCRIPTION_CREDIT_GRANTS[plan].search;
          command.simCredits = SUBSCRIPTION_CREDIT_GRANTS[plan].sim;
          console.log(
            `[Paddle Webhook] ${event.eventType}: plan Paddle API'sinden çözüldü → ${plan}`,
          );
        }
      }
    }

    // 5c. ABONELİK OLAYINDAN KREDİ — Paddle yalnız abonelik olayları
    //     gönderecek şekilde yapılandırılmışsa `transaction.completed` hiç
    //     gelmez ve kredi hiç verilmezdi. Aboneliğin SON TAMAMLANMIŞ işlemi
    //     okunur; kredi o işlem kimliğiyle talep edilir. Aynı işlem daha sonra
    //     `transaction.completed` ile gelirse `credit_ledger` anahtarı
    //     (`paddle:<işlem kimliği>`) ikinci kez eklemeyi engeller — çift kredi
    //     yoktur, tek başına abonelik olayıyla kredi kaybı da yoktur.
    if (
      command.eventType.startsWith("subscription.") &&
      command.tier &&
      command.tier !== "Free" &&
      command.paddleSubscriptionId &&
      !command.transactionId
    ) {
      const lastTransaction = await fetchLastCompletedTransaction(command.paddleSubscriptionId);
      if (lastTransaction?.transactionId) {
        command.transactionId = lastTransaction.transactionId;
        command.amountCents = command.amountCents ?? lastTransaction.amountCents;
        command.currency = command.currency ?? lastTransaction.currency;
        const grants = SUBSCRIPTION_CREDIT_GRANTS[command.tier];
        command.searchCredits = Math.max(command.searchCredits, grants.search);
        command.simCredits = Math.max(command.simCredits, grants.sim);
      }
    }

    // 6. Attribute the event to a user: customData userId first, then the
    //    Paddle customer id recorded on the profile, then the customer's
    //    E-MAIL (ham checkout'a düşen ödemeler sahipsiz kalmasın).
    let userId: string | null =
      command.userId && UUID_RE.test(command.userId) ? command.userId : null;

    if (!userId && command.customerId) {
      const { data: byCustomer } = await supabaseAdmin
        .from("profiles")
        .select("id, subscription_tier")
        .eq("paddle_customer_id" as never, command.customerId)
        .maybeSingle();
      if (byCustomer?.id) userId = byCustomer.id as string;
    }

    if (!userId && command.customerId) {
      const email = await resolvePaddleCustomerEmail(command.customerId);
      if (email) {
        const { data: byEmail } = await supabaseAdmin
          .from("profiles")
          .select("id")
          .ilike("email" as never, email)
          .maybeSingle();
        if (byEmail?.id) {
          userId = byEmail.id as string;
          // E-posta adresi LOGLANMAZ (KVKK): yalnız eşleşmenin yapıldığı bilgisi.
          console.log(`[Paddle Webhook] ${event.eventType}: ödeme e-posta ile sahiplendirildi`);
        }
      }
    }

    if (!userId) {
      console.warn(
        `[Paddle Webhook] ${event.eventType}: no matching user (userId=${command.userId}, customerId=${command.customerId})`,
      );
      return text("ok", 200);
    }

    // 7. For successful payments where the price/customData didn't reveal the
    //    plan (defensive), fall back to the user's current profile tier.
    //    Covers both transaction.completed and transaction.updated (self-healing).
    //
    //    ÖNEMLİ: burada "tutar > 0" koşulu ARTIK ARANMAZ. Ölçülen hata tam
    //    buradaydı: %100 indirim koduyla alınan pakette `grandTotal` 0
    //    olduğu için kendi kendini onarma yolu devre dışı kalıyor, paket
    //    tanımlanmıyor ve hesap "Free" görünüyordu. İndirim kodu kullanıldığı
    //    hâlde ücret ödenmemiş olmak bir hata değil, meşru bir alışveriş.
    if (TRANSACTION_EVENTS.has(event.eventType) && (!command.tier || command.tier === "Free")) {
      const { data: profile } = await supabaseAdmin
        .from("profiles")
        .select("subscription_tier")
        .eq("id", userId as never)
        .maybeSingle();
      const currentTier = (profile as { subscription_tier?: string } | null)?.subscription_tier;
      // Sıra: profildeki mevcut plan → ödenen TAM tutar. Tutar son savunma
      // hattıdır: eski fiyat ID'si, eksik customData ve API kesintisi birlikte
      // gelse bile 39/59/199 USD'lik ödeme doğru pakete bağlanır.
      const planKey =
        (["Starter", "Pro", "Business"] as const).find(
          (p) => p.toLowerCase() === String(currentTier ?? "").toLowerCase(),
        ) ?? planForAmount(command.amountCents);
      if (planKey) {
        command.tier = planKey;
        command.searchCredits = SUBSCRIPTION_CREDIT_GRANTS[planKey].search;
        command.simCredits = SUBSCRIPTION_CREDIT_GRANTS[planKey].sim;
      } else if (appliedDiscountId(event.data)) {
        // İndirimli ama plansız bir işlem: sessizce "Free" bırakıp
        // kaybolmak yerine kayda geçirilir. Yönetici gerçek nedeni görür.
        console.warn(
          `[Paddle Webhook] ${event.eventType}: indirimli işlemde plan çözülemedi ` +
            `(priceId=${command.priceId ?? "-"}), paket tanımlanmadı.`,
        );
      }
    }

    // 7b. KREDİ KARARI — "sistem kendi kendine sürekli kredi tanımlıyor" ve
    //     "abonelik başladı ama jeton eklenmedi" şikâyetlerinin ortak noktası.
    //
    //     Paddle aynı ÖDEME için birden çok olay gönderir (`transaction.completed`
    //     + her değişiklikte `transaction.updated`) ve her olayın KENDİ
    //     `event_id`si vardır. Tek seferlik olmayı artık VERİTABANI garanti eder:
    //     `process_paddle_event`, krediyi `credit_ledger` üzerindeki
    //     `paddle:<işlem kimliği>` anahtarıyla bir kez talep eder.
    //
    //     BURADA `transactions` satırına BAKILMAZ (eski hata): ilk olay paketi
    //     çözemediğinde 0 jetonla yazılıyor ama `transactions` satırı yine
    //     oluşuyordu; sonraki olaylar "zaten kayıtlı" deyip jetonu sonsuza kadar
    //     reddediyordu. Ödeme kaydedilmiş, jeton hiç verilmemiş kalıyordu.
    if (command.searchCredits || command.simCredits) {
      const decision = creditGrantDecision({
        eventType: event.eventType,
        transactionStatus: (event.data as Record<string, unknown> | null)?.["status"] as
          string | null | undefined,
        transactionId: command.transactionId,
        searchCredits: command.searchCredits,
        simCredits: command.simCredits,
      });
      command.searchCredits = decision.search;
      command.simCredits = decision.sim;
      if (!decision.granted) {
        console.log(
          `[Paddle Webhook] kredi verilmedi (${decision.reason}) — işlem ${command.transactionId ?? "-"}`,
        );
      }
    }

    // 8. Atomic, idempotent database processing — single transaction.
    //    Self-healing: transient DB / network errors are retried with backoff;
    //    a duplicate event_id returns 'duplicate' and is a no-op (idempotent).
    const rpc = supabaseAdmin.rpc as unknown as (
      name: string,
      args: Record<string, unknown>,
    ) => Promise<{ data: string | null; error: { message: string; code?: string } | null }>;

    const args = {
      _event_id: command.eventId,
      _event_type: command.eventType,
      _occurred_at: command.occurredAt,
      _user_id: userId,
      _tier: command.tier ?? null,
      _status: command.status ?? null,
      _paddle_subscription_id: command.paddleSubscriptionId,
      _paddle_customer_id: command.customerId,
      _price_id: command.priceId,
      _currency: command.currency,
      _amount_cents: command.amountCents,
      _period_start: command.periodStart,
      _period_end: command.periodEnd,
      _next_billed_at: command.nextBilledAt,
      _transaction_id: command.transactionId,
      _cancel_at_period_end: command.cancelAtPeriodEnd,
      _search_credits: command.searchCredits,
      _sim_credits: command.simCredits,
      _payload: auditPayload,
    } as Record<string, unknown>;

    let lastDbError: { message: string } | null = null;
    let result: string | null = null;
    for (let attempt = 0; attempt < MAX_RPC_RETRIES; attempt++) {
      const res = await rpc("process_paddle_event", args);
      if (!res.error) {
        result = res.data;
        lastDbError = null;
        break;
      }
      lastDbError = res.error;
      // Duplicate is a success (idempotent) — never retry.
      if (res.data === "duplicate") {
        result = res.data;
        lastDbError = null;
        break;
      }
      // Only retry on transient errors (connection / timeout / 5xx).
      const transient =
        /timeout|connection|temporarily|deadlock|serialization/i.test(res.error.message) ||
        (res.error as { code?: string }).code === "54000";
      if (!transient || attempt === MAX_RPC_RETRIES - 1) break;
      await new Promise((r) => setTimeout(r, 400 * 2 ** attempt + Math.random() * 200));
    }

    if (lastDbError) {
      console.error(
        `[Paddle Webhook] process_paddle_event failed (${event.eventId}):`,
        lastDbError.message,
      );
      return text("Webhook islenemedi", 500);
    }

    const discountId = appliedDiscountId(event.data);

    // 9. İNDİRİM/PROMOSYON KAYDI.
    //
    //    SORUN (kullanıcı bildirimi): "%100 indirim kodu kullandım ama
    //    Paddle o kodu kullanılmış olarak doğrulamadı." RPC'nin kendi
    //    kuralı promosyonu yalnız `tutar > 0` iken işaretler; %100
    //    indirimde tutar 0'dır, yani alışveriş panelde HİÇ KULLANILMAMIŞ
    //    görünüyordu. Burada indirimli (0 tutarlı) alışveriş de kayda
    //    geçirilir; koşul `purchased_at IS NULL` olduğu için RPC'nin
    //    yazdığı satır ikinci kez güncellenmez (idempotent).
    if (result !== "duplicate" && command.tier && command.tier !== "Free") {
      const { error: promoError } = await supabaseAdmin
        .from("promo_redemptions")
        .update({
          purchased_tier: command.tier,
          purchased_at: new Date().toISOString(),
          amount_cents: Math.max(0, command.amountCents ?? 0),
        } as never)
        .eq("user_id" as never, userId)
        .is("purchased_at" as never, null);
      if (promoError) {
        // Promosyon tablosu olmayan kurulumlar hatayı hak etmez.
        console.warn(`[Paddle Webhook] promosyon kaydı yazılamadı: ${promoError.message}`);
      }
    }

    // 9b. META CONVERSIONS API — sunucu tarafı `Purchase`.
    //
    //     Tarayıcı pikseli reklam engelleyici / ITP / çerez reddi yüzünden olayı
    //     kaybedebilir. Aynı satın alma sunucudan da bildirilir; `event_id`
    //     Paddle İŞLEM kimliğinden türetildiği için tarayıcının gönderdiği
    //     kopyayla Meta tarafında tekilleşir (yenilemelerde kimlik değişir →
    //     her tahsilat ayrı sayılır).
    //
    //     KALICI OUTBOX: `sendMetaPurchase` olayı önce DB kuyruğuna yazar,
    //     sonra gönderir. Meta geçici hata döndürürse olay kaybolmaz; üstel geri
    //     çekilmeyle yeniden denenir. Aynı işlem için `event_id` UNIQUE olduğu
    //     için Paddle'ın ikinci bir olay göndermesi mükerrer satır AÇMAZ; yalnız
    //     süresi gelmiş bekleyen kaydı yeniden dener. Bu yüzden `duplicate`
    //     kontrolü BİLİNÇLİ olarak kaldırıldı: tekrar gelen webhook, CAPI
    //     gönderiminin ikinci şansıdır.
    //
    //     Hata ödeme akışını ASLA düşürmez: token yoksa modül sessizce
    //     devre dışı kalır ve bu blok yalnızca loglar.
    if (event.eventType === "transaction.completed" && command.transactionId) {
      try {
        const { data: profileRow } = await supabaseAdmin
          .from("profiles")
          .select("email")
          .eq("id" as never, userId as never)
          .maybeSingle();
        const email = (profileRow as { email?: string | null } | null)?.email ?? null;

        const { hasMetaCapiConsent, sendMetaPurchase } = await import("@/lib/meta-capi.server");

        // SUNUCU TARAFI İZİN KAPISI.
        //
        // Webhook isteğinde tarayıcı çerezi yoktur; bu yüzden izin iki
        // sunucu kaynağından okunur:
        //   1. hesap metadata'sı — banner tercihi, geri çekme dahil günceldir,
        //   2. Paddle customData — checkout anındaki tercih, yenilemelere kopyalanır.
        // Herhangi biri "denied" ise gönderim yoktur; iki kaynak da yoksa
        // varsayılan HAYIR'dır. Böylece izin verilmemiş kullanıcı için CAPI
        // `Purchase` üretilmez.
        let accountConsent: unknown;
        try {
          const adminAuth = (
            supabaseAdmin as unknown as {
              auth?: {
                admin?: {
                  getUserById?: (id: string) => Promise<{
                    data?: {
                      user?: { user_metadata?: Record<string, unknown> | null } | null;
                    } | null;
                    error?: unknown;
                  }>;
                };
              };
            }
          ).auth?.admin;
          if (adminAuth?.getUserById) {
            const { data: authUser } = await adminAuth.getUserById(userId);
            accountConsent = authUser?.user?.user_metadata?.["cookie_marketing_consent"];
          }
        } catch (consentError) {
          // İzin okunamazsa GÖNDERME: güvenli taraf "hayır"dır.
          console.warn(
            "[Meta CAPI] hesap izni okunamadı:",
            consentError instanceof Error ? consentError.message : String(consentError),
          );
        }
        const checkoutConsent = (
          event.data as { customData?: Record<string, unknown> } | null | undefined
        )?.customData?.["marketingConsent"];

        if (!hasMetaCapiConsent({ account: accountConsent, checkout: checkoutConsent })) {
          console.log(
            `[Meta CAPI] Purchase atlandı — pazarlama izni yok (${command.transactionId})`,
          );
        } else if (typeof command.amountCents !== "number") {
          // Tutar bilinmiyorsa sıfır uydurma; CAPI'ye yanlış ciro yazma.
          console.warn(`[Meta CAPI] Purchase atlandı — tutar yok (${command.transactionId})`);
        } else {
          // Eşleştirme verisi (fbp/fbc/IP/UA) YALNIZ izin kapısı geçildikten
          // sonra okunur; `consentGranted: true` burada açıkça verilir.
          const { loadMetaPurchaseAttribution } = await import("@/lib/meta-attribution.server");
          const attribution = await loadMetaPurchaseAttribution(command.transactionId, {
            consentGranted: true,
          });

          const meta = await sendMetaPurchase({
            transactionId: command.transactionId,
            email,
            userId,
            value: Math.max(0, command.amountCents) / 100,
            currency: command.currency,
            plan: command.tier && command.tier !== "Free" ? command.tier : null,
            attribution,
          });
          if (meta.sent) {
            console.log(`[Meta CAPI] Purchase gönderildi (${command.transactionId})`);
          } else if (meta.queued) {
            console.log(
              `[Meta CAPI] Purchase kuyruğa alındı, yeniden denenecek (${command.transactionId})`,
            );
          } else {
            console.warn(
              `[Meta CAPI] Purchase gönderilemedi (${command.transactionId}): ${meta.error ?? "unknown"}`,
            );
          }
        }
      } catch (metaError) {
        console.warn("[Meta CAPI] Purchase gönderilemedi:", metaError);
      }
    }

    // 10. AFFİLİATE KOMİSYONU + BİLDİRİM.
    //
    //     İKİ YOL BİRDİR ve çakışmazlar:
    //       a) Profil atfı: kullanıcı kodu kayıtta (veya giriş sonrası
    //          `claimPromoCode` ile) bağladıysa komisyon `process_paddle_event`
    //          içinde yazılır. Bu satır varsa aşağıda YALNIZ bildirim yapılır.
    //       b) İndirim kodu atfı: kullanıcı kodu YALNIZ Paddle ödeme ekranında
    //          girmişse profil boştur; uygulanan indirimin KODU Paddle'dan okunur,
    //          koda bağlı affiliate komisyonu `record_affiliate_commission` ile
    //          yazılır ve tekrar `referred_by` bağlanır (yenilemeler de sayılsın).
    //
    //     Her iki yolda da aynı işlem için EN FAZLA BİR komisyon satırı ve EN
    //     FAZLA BİR e-posta çıkar (`transaction_id` UNIQUE + `duplicate` kontrolü).
    if (result !== "duplicate" && command.tier && command.tier !== "Free") {
      await attributeAndNotifyCommissions({
        supabaseAdmin,
        userId,
        transactionId: command.transactionId,
        subscriptionId: command.paddleSubscriptionId,
        tier: command.tier,
        amountCents: command.amountCents,
        discountId,
        eventType: event.eventType,
        resolveDiscountCode,
        shouldNotifyCommission,
        minPayoutCents: MIN_PAYOUT_CENTS,
      });
    }

    console.log(
      `[Paddle Webhook] ✓ ${event.eventType} (${event.eventId}) → ${result ?? "ok"} ` +
        `for user ${userId} · plan=${command.tier ?? "-"} · ` +
        `tutar=${command.amountCents ?? "-"} · indirim=${discountId ?? "-"}`,
    );
    return text("ok", 200);
  } catch (err) {
    console.error("[Paddle Webhook] Unhandled error:", err);
    // Never leak internals to the caller; Paddle retries on non-2xx.
    return text("Webhook islenemedi", 500);
  }
}

function text(payload: string, status: number) {
  return new Response(payload, { status });
}

/**
 * Affiliate komisyonu + bildirim — webhook'un son adımı.
 *
 * Profil atfı ile yazılmış satır varsa doğrudan bildirime geçer; yoksa indirim
 * kodunu çözüp komisyonu yazar. HİÇBİR HATA ödeme akışını düşürmez: bu adım
 * yalnızca influencer tarafını ilgilendirir, bu yüzden tümü try/catch içindedir
 * ve başarısızlık loglanır.
 */
async function attributeAndNotifyCommissions(args: {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabaseAdmin: any;
  userId: string;
  transactionId: string | null;
  subscriptionId: string | null;
  tier: string;
  amountCents: number | null;
  discountId: string | null;
  eventType: string;
  resolveDiscountCode: (discountId: string | null) => Promise<string | null>;
  shouldNotifyCommission: (o: {
    result: string | null | undefined;
    status?: string | null;
    eventType?: string | null;
  }) => boolean;
  minPayoutCents: number;
}): Promise<void> {
  const { supabaseAdmin } = args;
  if (!args.transactionId) return;

  /** Bildirim kararı TEK yerde: yalnız yeni yazılmış `pending` satır için. */
  const notifyIfNew = async (commission: CommissionRowForNotice, result: string): Promise<void> => {
    if (
      !args.shouldNotifyCommission({
        result,
        status: commission.status,
        eventType: args.eventType,
      })
    ) {
      return;
    }
    await notifyCommission(supabaseAdmin, commission, args.minPayoutCents);
  };

  try {
    // a) Profil atfıyla yazılmış komisyon (kayıtta/`claimPromoCode` ile kod bağlı).
    const commission = await readCommission(supabaseAdmin, args.transactionId);
    if (commission) {
      await notifyIfNew(commission, "ok");
      return;
    }

    // Profil atfı yok → indirim kodundan affiliate çöz.
    const code = await args.resolveDiscountCode(args.discountId);
    if (!code) return;

    const { data: promo } = await supabaseAdmin
      .from("promo_codes")
      .select("code, affiliate_id")
      .eq("code", code)
      .maybeSingle();
    const affiliateId = (promo as { affiliate_id?: string | null } | null)?.affiliate_id ?? null;
    if (!affiliateId) return;

    const { data: recorded, error } = await supabaseAdmin.rpc("record_affiliate_commission", {
      _affiliate_id: affiliateId,
      _user_id: args.userId,
      _subscription_id: args.subscriptionId,
      _tier: args.tier,
      _amount_cents: args.amountCents ?? 0,
      _transaction_id: args.transactionId,
      _source: `discount:${code}`,
    });

    if (error) {
      // Migration uygulanmamışsa ödeme akışı bozulmamalı (yalnız log).
      console.warn(
        `[Paddle Webhook] record_affiliate_commission çağrılamadı (${code}): ${error.message}`,
      );
      return;
    }

    // PENCERE DOLMASI bir hata DEĞİLDİR (müşteri 12 ayı tamamladı): satır
    // yazılmaz, bildirim gönderilmez, ödeme akışı etkilenmez. Ayrı loglanır ki
    // "komisyon neden yazılmadı" sorusu loglardan yanıtlanabilsin.
    if (String(recorded) === "cap_reached") {
      console.log(`[Paddle Webhook] komisyon penceresi doldu, yeni komisyon yok (kod “${code}”)`);
      return;
    }

    console.log(
      `[Paddle Webhook] indirim kodu “${code}” → affiliate komisyonu (${String(recorded)})`,
    );

    const written = await readCommission(supabaseAdmin, args.transactionId);
    if (written) await notifyIfNew(written, String(recorded));
  } catch (e) {
    console.error("[Paddle Webhook] affiliate komisyon adımı hatası:", e);
  }
}

/**
 * İADE/CHARGEBACK SONRASI HESABI FREE'YE İNDİR.
 *
 * NEDEN: Paddle iade olayı (`adjustment.*` / `refunded` durumlu işlem)
 * entitlement akışından geçmez; eski davranış yalnız affiliate komisyonunu
 * mahsup edip dönüyordu. Paddle aboneliği ayrıca iptal etmezse
 * `subscription.canceled` hiç gelmez ve müşteri iadeye rağmen ücretli kalırdı.
 *
 * YÖNTEM: işlemi yapan kullanıcı `transactions` defterinden bulunur ve mevcut
 * `process_paddle_event` RPC'si `tier=Free, status=canceled` ile bir kez
 * çağrılır. Böylece abonelik defteri, profil ve "başka canlı abonelik varsa
 * koru" kuralı yeniden yazılmaz. Sentetik olay kimliği (`<event>:refund-revoke`)
 * sayesinde Paddle aynı iadeyi tekrar gönderse de ikinci kez işlenmez.
 * Hata ödeme akışını düşürmez (komisyon mahsubu zaten yapıldı; yalnız log).
 */
async function revokeEntitlementAfterRefund(args: {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabaseAdmin: any;
  eventId: string;
  eventType: string;
  occurredAt: string;
  transactionId: string | null;
  auditPayload: unknown;
}): Promise<void> {
  const { supabaseAdmin, transactionId } = args;
  if (!transactionId) return;
  try {
    const { data: tx } = await supabaseAdmin
      .from("transactions")
      .select("user_id")
      .eq("external_id", transactionId)
      .eq("provider", "paddle")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    const userId = (tx as { user_id?: string | null } | null)?.user_id ?? null;
    if (!userId || !UUID_RE.test(userId)) {
      console.warn(
        `[Paddle Webhook] iade: işlem (${transactionId}) için kullanıcı bulunamadı — paket korunuyor`,
      );
      return;
    }

    const { data: profile } = await supabaseAdmin
      .from("profiles")
      .select("paddle_subscription_id, paddle_customer_id")
      .eq("id", userId)
      .maybeSingle();
    const subId =
      (profile as { paddle_subscription_id?: string | null } | null)?.paddle_subscription_id ??
      null;
    const customerId =
      (profile as { paddle_customer_id?: string | null } | null)?.paddle_customer_id ?? null;

    const rpc = supabaseAdmin.rpc as unknown as (
      name: string,
      args: Record<string, unknown>,
    ) => Promise<{ data: string | null; error: { message: string; code?: string } | null }>;

    const rpcArgs: Record<string, unknown> = {
      _event_id: `${args.eventId}:refund-revoke`,
      _event_type: "refund.revoked",
      _occurred_at: args.occurredAt,
      _user_id: userId,
      _tier: "Free",
      _status: "canceled",
      _paddle_subscription_id: subId,
      _paddle_customer_id: customerId,
      _price_id: null,
      _currency: null,
      _amount_cents: null,
      _period_start: null,
      _period_end: null,
      _next_billed_at: null,
      _transaction_id: null,
      _cancel_at_period_end: false,
      _search_credits: 0,
      _sim_credits: 0,
      _payload: args.auditPayload,
    };

    let lastError: { message: string } | null = null;
    for (let attempt = 0; attempt < MAX_RPC_RETRIES; attempt++) {
      const res = await rpc("process_paddle_event", rpcArgs);
      if (!res.error) {
        console.log(
          `[Paddle Webhook] ↩ iade (${args.eventId}) → paket kapatıldı (işlem ${transactionId})`,
        );
        return;
      }
      lastError = res.error;
      if (/could not find the function|does not exist|schema cache/i.test(res.error.message)) {
        console.warn(
          `[Paddle Webhook] iade sonrası paket kapatılamadı — process_paddle_event bulunamadı.`,
        );
        return;
      }
      const transient =
        /timeout|connection|temporarily|deadlock|serialization/i.test(res.error.message) ||
        (res.error as { code?: string }).code === "54000";
      if (!transient || attempt === MAX_RPC_RETRIES - 1) break;
      await new Promise((r) => setTimeout(r, 400 * 2 ** attempt + Math.random() * 200));
    }
    console.error(
      `[Paddle Webhook] iade sonrası paket kapatılamadı (${args.eventId}):`,
      lastError?.message,
    );
  } catch (e) {
    console.error("[Paddle Webhook] iade sonrası paket kapatma hatası:", e);
  }
}

type CommissionRowForNotice = {
  affiliate_id: string;
  commission_cents: number;
  gross_amount_cents: number;
  tier: string | null;
  status: string;
};

/** İşlem için yazılmış komisyon satırını okur (yoksa null). */
async function readCommission(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabaseAdmin: any,
  transactionId: string,
): Promise<CommissionRowForNotice | null> {
  const { data, error } = await supabaseAdmin
    .from("affiliate_commissions")
    .select("affiliate_id, commission_cents, gross_amount_cents, tier, status")
    .eq("transaction_id", transactionId)
    .maybeSingle();
  if (error) {
    console.warn(`[Paddle Webhook] komisyon satırı okunamadı: ${error.message}`);
    return null;
  }
  return (data as CommissionRowForNotice | null) ?? null;
}

/**
 * Affiliate'e komisyon bildirimi gönderir.
 *
 * ZAMAN BÜTÇESİ: e-posta gönderimi kısa bir yarışla sınırlanır. Paddle 2xx
 * beklemediğinde olayı yeniden gönderdiği için webhook yanıtı e-posta yüzünden
 * gecikmemelidir; bütçe aşılırsa gönderim arka planda kalır ve durum loglanır.
 */
async function notifyCommission(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabaseAdmin: any,
  commission: CommissionRowForNotice,
  minPayoutCents: number,
): Promise<void> {
  try {
    const { data: profile } = await supabaseAdmin
      .from("profiles")
      .select("email")
      .eq("id", commission.affiliate_id)
      .maybeSingle();
    const email = (profile as { email?: string | null } | null)?.email ?? null;
    if (!email || !email.includes("@")) return;

    const { data: ownedCode } = await supabaseAdmin
      .from("promo_codes")
      .select("code")
      .eq("affiliate_id", commission.affiliate_id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    // Bakiye bilgisi (bekleme süresiyle birlikte) varsa eklenir; okunamazsa
    // e-posta yine gönderilir (bilgi eksik kalır, bildirim kaybolmaz).
    let payableCents: number | undefined;
    let heldCents: number | undefined;
    try {
      const { data: summary } = await supabaseAdmin.rpc("affiliate_payout_summary");
      const row = ((summary ?? []) as Array<Record<string, unknown>>).find(
        (r) => r["affiliate_id"] === commission.affiliate_id,
      );
      if (row) {
        payableCents = Number(row["payable_cents"] ?? 0);
        heldCents = Number(row["held_cents"] ?? 0);
      }
    } catch {
      /* özet okunamazsa e-posta yine gider */
    }

    const { sendAffiliateCommissionEmail } = await import("@/lib/email-service");
    const send = sendAffiliateCommissionEmail(email, {
      commissionCents: commission.commission_cents,
      grossCents: commission.gross_amount_cents,
      tier: commission.tier,
      promoCode: (ownedCode as { code?: string | null } | null)?.code ?? null,
      ...(payableCents === undefined ? {} : { payableCents }),
      ...(heldCents === undefined ? {} : { heldCents }),
      minPayoutCents,
    });
    const outcome = await Promise.race([
      send,
      new Promise<{ sent: boolean; reason?: string }>((resolve) =>
        setTimeout(() => resolve({ sent: false, reason: "webhook_time_budget" }), 4_000),
      ),
    ]);
    if (!outcome.sent) {
      console.warn(`[Paddle Webhook] komisyon bildirimi gönderilemedi: ${outcome.reason}`);
    }
  } catch (e) {
    console.error("[Paddle Webhook] komisyon bildirimi hatası:", e);
  }
}
