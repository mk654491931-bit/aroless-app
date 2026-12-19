import { createFileRoute } from "@tanstack/react-router";
import { guardAuthed, jsonError, readJsonBody } from "@/lib/api-guard.server";
import { interactiveRequestBudgetMs } from "@/lib/host-runtime.server";

/** Single AI endpoint powering all Aroless tool cards. Requires a signed-in user. */
export const Route = createFileRoute("/api/public/tool")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const guard = await guardAuthed(request, "tool", 20, 60);
        if ("response" in guard) return guard.response;

        try {
          const body = await readJsonBody<{ tool?: string; input?: Record<string, string> }>(
            request,
          );
          if (!body) return jsonError(400, "Geçersiz veya çok büyük istek.");
          const tool = String(body.tool ?? "") as import("@/lib/tools-prompts.server").ToolId;
          if (!tool) return jsonError(400, "Araç seçilmedi.");
          const { isKnownTool } = await import("@/lib/tools-cache.server");
          if (!isKnownTool(tool)) return jsonError(400, "Bilinmeyen araç.");

          const raw = body.input ?? {};
          const input: Record<string, string> = {};
          for (const [k, v] of Object.entries(raw).slice(0, 20)) {
            input[String(k).slice(0, 40)] = String(v ?? "").slice(0, 6000);
          }

          // Haberler için ücretsiz RSS yedeği: hem anahtar yokken hem de AI
          // anahtarları kotaya takıldığında boş 503 yerine kaynaklı başlık dön.
          const freeNews = async () => {
            const { fetchFreeNews } = await import("@/lib/news-rss.server");
            return fetchFreeNews(8);
          };

          // Fail-fast: anahtar yoksa 25sn'lik havuz taramasına hiç girme — anında 503 dön.
          const { hasAnyAiProvider } = await import("@/lib/ai.server");
          const hasAi = hasAnyAiProvider();
          if (!hasAi) {
            if (tool === "news") {
              const free = await freeNews();
              if (free.items.length) {
                return Response.json({
                  items: free.items,
                  sources: free.sources,
                  fallback: true,
                });
              }
            }
            return jsonError(
              503,
              "AI servisi şu anda yapılandırılmadı (anahtar yok). Yönetici panelinden AI anahtarlarını ekleyin.",
            );
          }

          const { buildPrompt, TOOL_PROVIDER } = await import("@/lib/tools-prompts.server");
          const { TOOL_AI_PROFILES } = await import("@/lib/tools-routing");
          const { runTool, runConsensus } = await import("@/lib/tools-ai.server");
          const { ensureEvidence } = await import("@/lib/tools-evidence");
          const { validateToolResult } = await import("@/lib/tools-schema");
          const { cacheGet, cacheKey, cacheSet } = await import("@/lib/ai-cache.server");
          const { isCacheableToolResult, toolCacheParts, toolCacheTtlMs } =
            await import("@/lib/tools-cache.server");
          const { chargeOrRespond, refundFeatureCredits } =
            await import("@/lib/credit-charge.server");
          const basePrompt = buildPrompt(tool, input);
          const profile = TOOL_AI_PROFILES[tool];

          /**
           * Ücretsiz canlı kaynakları yalnız önbellek boşken ve AI gerçekten
           * çalışacakken yükle. Böylece önbellek isabetinde FX/RSS ağına
           * gidilmez; sonuç ise kaynak etiketiyle birlikte saklanır.
           */
          const runGrounded = async <T>(run: (prompt: string) => Promise<T>): Promise<T> => {
            const { buildToolContext } = await import("@/lib/tools-live-context.server");
            const context = await buildToolContext(tool, input);
            const prompt = context?.text ? `${basePrompt}\n\n${context.text}` : basePrompt;
            const result = await run(prompt);
            if (!result || typeof result !== "object") return result;
            const rec = result as Record<string, unknown>;
            // Haber ve konsensüs kendi özel şeklini döner; onlara dokunma.
            if ("items" in rec || "engines" in rec || "hybrid" in rec) return result;
            const previous = rec.sources;
            const existing = Array.isArray(previous) ? previous : [];
            const merged = context?.sources.length
              ? { ...rec, sources: [...context.sources, ...existing] }
              : rec;
            // KANIT KATMANI: kaynak, tarih, varsayım ve güven her çıktıda olmalı.
            return ensureEvidence(merged, { ranAt: new Date().toISOString() }) as T;
          };

          // Bütçe platformdan gelir (Vercel 300 sn → 90 sn'lik araç bütçesi),
          // yani çok motorlu tur koşabilir; üst sınır yine de 90 sn'dir ki
          // proxy'nin kesmesi beklenmeden anlamlı bir yanıt çıksın.
          const budgetMs = Math.max(25_000, Math.min(90_000, interactiveRequestBudgetMs() - 4_000));
          const withBudget = <T>(p: Promise<T>, ms = budgetMs): Promise<T> =>
            Promise.race([
              p,
              new Promise<never>((_, rej) => setTimeout(() => rej(new Error("TOOL_TIMEOUT")), ms)),
            ]);

          /**
           * ÖNBELLEK + JETON KAPISI — ücretsiz planın en kritik tasarrufu.
           *
           * AI sağlayıcı kotaları bu mimarideki en dar kaynaktır ve önbellek
           * olmadan aynı girdiyle yapılan her tekrar tıklama kotayı yeniden
           * yakar, kullanıcıyı 30-90 sn bekletir. Aynı girdi aynı analizi hak
           * eder; tazeliğin kritik olduğu araçta (`news`) TTL 10 dakikaya iner
           * (bkz. `TOOL_CACHE_TTL_MS`).
           *
           * ÖNBELLEK İSABETİ JETON HARCAMAZ. Jeton yalnızca gerçekten AI
           * çalıştırılacaksa (önbellek boş) düşülür; AI çökerse JETON İADE
           * edilir (`refundFeatureCredits`) — kullanıcı bedava tıklama görmez,
           * ama boş sonuç için de ödeme yapmaz.
           *
           * Boş/degrade sonuç ASLA önbelleğe yazılmaz: yoksa o girdi saatlerce
           * boş sonuç döndürürdü — bu, uydurma sonuç kadar kötüdür.
           */
          /** `ok: false` → jeton kapısının hazır yanıtı (402 bakiye / 503 altyapı). */
          type ToolGate<T> = { ok: true; payload: T } | { ok: false; response: Response };

          const computeCached = async <T>(compute: () => Promise<T>): Promise<ToolGate<T>> => {
            const ttlMs = toolCacheTtlMs(tool);
            const scope = `tool:${tool}`;
            const key = ttlMs === null ? null : await cacheKey(scope, toolCacheParts(tool, input));

            if (key) {
              const hit = await cacheGet<T>(key);
              // Önbellek isabeti: AI koşmaz → jeton düşmez.
              if (hit !== null && isCacheableToolResult(hit)) return { ok: true, payload: hit };
            }

            const payment = await chargeOrRespond({
              userId: guard.userId,
              token: guard.token,
              feature: `tool:${tool}`,
            });
            if (!payment.ok) return { ok: false, response: payment.response };
            // GERÇEK düşen tutar iade edilir; feature fiyatı ile tool fiyatı
            // bir gün ayrışırsa eksik/fazla iade oluşmasın.
            const chargedAmount = payment.outcome.charged;

            try {
              const fresh = await compute();
              // CONSENSUS BOŞSA ÜCRET ALINMAZ: runConsensus hata fırlatmaz,
              // tüm motorlar düşünce `{engines:0}` döner. Eskiden bu sonuç
              // 2 jeton karşılığında kullanıcıya gösteriliyordu.
              if (
                tool === "consensus" &&
                Number((fresh as { engines?: unknown } | null)?.engines ?? 0) === 0
              ) {
                throw new Error("CONSENSUS_NO_ENGINE");
              }
              // NEWS boş dönerse (iki AI yolu da boş metin verdi) kullanıcı
              // boş haber listesi için 1 jeton ödememeli.
              if (tool === "news") {
                const items = (fresh as { items?: unknown } | null)?.items;
                if (Array.isArray(items) && items.length === 0) throw new Error("NEWS_EMPTY");
              }
              if (key && ttlMs !== null && isCacheableToolResult(fresh)) {
                await cacheSet(key, scope, fresh, ttlMs);
              }
              return { ok: true, payload: fresh };
            } catch (error) {
              // AI çöktü: düşülen jetonu iade et, hatayı yukarı taşı.
              await refundFeatureCredits(
                guard.userId,
                chargedAmount,
                `tool_failed:${tool}`,
                null,
                `tool:${tool}`,
              );
              throw error;
            }
          };

          /** Kapı sonucunu HTTP yanıtına çevirir (402/503 kapı yanıtını geçirir). */
          const respond = <T>(gate: ToolGate<T>): Response =>
            gate.ok ? Response.json(gate.payload) : gate.response;

          if (tool === "consensus") {
            return respond(await computeCached(() => withBudget(runConsensus(basePrompt))));
          }
          if (tool === "news") {
            const { callGemini, callGroq, callLovableAI, extractJson } =
              await import("@/lib/ai.server");
            const readItems = (text: string) => {
              const parsed = extractJson<{ items?: unknown[] }>(text, {});
              const items = Array.isArray(parsed.items) ? parsed.items.slice(0, 8) : [];
              // AI yolunda da `ai` işareti koy: istemci, RSS kaynak özetiyle
              // AI özetini aynı "Kaynak özeti" kutusuna düşürmemeli.
              return items.map((item) =>
                item && typeof item === "object" ? { ...(item as object), ai: true } : item,
              );
            };
            // Önce zeminli (arama yapabilen) Gemini; cevap vermezse tüm anahtar
            // havuzunu süpüren yol. computeCached hata durumunda jetonu iade
            // eder; bu yüzden AI tümden düşerse RSS yedeğine geçmek güvenli.
            try {
              return respond(
                await computeCached(() =>
                  runGrounded(async (groundedPrompt) => {
                    try {
                      return {
                        items: readItems(
                          await withBudget(
                            callGemini(groundedPrompt, undefined, 0.5, true),
                            Math.round(budgetMs * 0.6),
                          ),
                        ),
                      };
                    } catch {
                      // Yedek motor sırası: Gemini → AI Gateway → Groq.
                      try {
                        return {
                          items: readItems(await withBudget(callLovableAI(groundedPrompt, 0.5))),
                        };
                      } catch {
                        return { items: readItems(await withBudget(callGroq(groundedPrompt, 0.5))) };
                      }
                    }
                  }),
                ),
              );
            } catch (error) {
              const free = await freeNews();
              if (free.items.length) {
                return Response.json({
                  items: free.items,
                  sources: free.sources,
                  fallback: true,
                });
              }
              throw error;
            }
          }
          return respond(
            await computeCached(() =>
              runGrounded(async (groundedPrompt) => {
                const result = await withBudget(
                  runTool(
                    groundedPrompt,
                    TOOL_PROVIDER[tool] ?? "gemini",
                    profile.temperature,
                    budgetMs - 2_000,
                    { maxDrafts: profile.maxDrafts, synthesize: profile.synthesize },
                  ),
                );
                // Son kapı: şemaya uymayan gövde kullanıcıya ulaşmasın; hata
                // fırlatınca computeCached jetonu iade eder.
                if (!validateToolResult(result).ok) throw new Error("INVALID_TOOL_RESULT");
                return result;
              }),
            ),
          );
        } catch (e) {
          const msg = e instanceof Error ? e.message : String(e ?? "");
          if (msg === "TOOL_TIMEOUT") {
            // BİLİNÇLİ OLARAK 504 DEĞİL: bu bir altyapı zaman aşımı değil, "bu
            // istekte bitmedi" durumudur ve iş yeniden denendiğinde (başka bir
            // anahtar/motor ile) tipik olarak tamamlanır. 504 dönersek izleme
            // araçları bunu gateway arızası sayar, bazı proxy'ler yanıtı
            // yeniden yazar ve kullanıcı gördüğü sayıyı hata sanır. 503 +
            // `Retry-After` doğru anlamı verir.
            return new Response(
              JSON.stringify({
                error:
                  "AI yanıtı bu istekte yetişmedi. Birkaç saniye sonra tekrar deneyin — sonraki deneme farklı bir anahtarla yapılır.",
                retryable: true,
                code: "TOOL_WARMING",
              }),
              {
                status: 503,
                headers: {
                  "content-type": "application/json; charset=utf-8",
                  "cache-control": "no-store",
                  "retry-after": "4",
                },
              },
            );
          }
          if (msg === "CONSENSUS_NO_ENGINE" || msg === "NEWS_EMPTY" || msg === "INVALID_TOOL_RESULT") {
            return jsonError(
              503,
              "AI sonucu beklenen biçimde gelmedi; bu iş için düşülen jeton iade edildi. 20-30 sn sonra tekrar deneyin.",
              e,
            );
          }
          if (/AI anahtar\u0131|AI gateway|not configured|no api key/i.test(msg)) {
            return jsonError(
              503,
              "AI servisi yapılandırılmadı veya tüm anahtarlar kotada. Biraz bekleyip tekrar deneyin.",
              e,
            );
          }
          if (/T\u00fcm motorlar|\u015fu anda yo\u011fun/i.test(msg)) {
            return jsonError(
              503,
              msg || "Tüm motorlar yoğun, birkaç saniye sonra tekrar deneyin.",
              e,
            );
          }
          return jsonError(500, "İşlem tamamlanamadı. Lütfen tekrar deneyin.", e);
        }
      },
    },
  },
});
