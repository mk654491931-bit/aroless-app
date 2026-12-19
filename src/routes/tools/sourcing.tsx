import { withProGate } from "@/components/pro-route-gate";
import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Handshake, FileSearch, ShieldQuestion, ClipboardList, BadgeCheck } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { HubShell } from "@/components/tools/hub-shell";
import { ToolCard, Field, callTool } from "@/components/tools/tool-card";
import { firstValidationError, requirePositive, requireText } from "@/lib/tool-validation";
import { marketRule } from "@/lib/tool-rule-tables";

const SECTIONS = [
  { id: "supplier-negotiator", label: "Tedarikçi Pazarlığı" },
  { id: "offer-analyzer", label: "Teklif Analizi" },
  { id: "legitimacy-detector", label: "Güvenilirlik" },
  { id: "review-spec-sheet", label: "Yorum → Şartname" },
  { id: "compliance-check", label: "Uyum & Gating" },
] as const;

export const Route = createFileRoute("/tools/sourcing")({
  ssr: false,
  validateSearch: (s: Record<string, unknown>) => {
    const product = typeof s["product"] === "string" ? s["product"].trim().slice(0, 120) : "";
    return product ? { product } : {};
  },
  head: () => ({
    meta: [
      { title: "Sourcing & Factory Hub — Aroless" },
      {
        name: "description",
        content:
          "AI supplier negotiator, offer analyzer, legitimacy detector and review-to-spec-sheet tools for cross-border sourcing.",
      },
      { property: "og:title", content: "Sourcing & Factory Hub — Aroless" },
      {
        property: "og:description",
        content: "Negotiate, verify and spec your factory orders with AI.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: withProGate(SourcingHub),
});

function SourcingHub() {
  const search = Route.useSearch();
  const [neg, setNeg] = useState({
    product: search.product ?? "",
    targetPrice: "",
    moq: "",
    notes: "",
  });
  const [offer, setOffer] = useState("");
  const [legit, setLegit] = useState({ url: "", notes: "" });
  const [spec, setSpec] = useState({ product: search.product ?? "", reviews: "" });
  const [comp, setComp] = useState({
    product: search.product ?? "",
    channel: "Amazon US",
    country: "US",
    material: "",
    url: "",
  });
  const compRule = marketRule(comp.country || comp.channel);

  return (
    <HubShell
      emoji="📦"
      title="Sourcing & Factory Hub"
      subtitle="Fabrika pazarlığından tedarikçi doğrulamaya kadar tüm sourcing sürecini AI ile yönet."
      sections={SECTIONS}
    >
      <ToolCard
        id="supplier-negotiator"
        icon={Handshake}
        title="AI Supplier Negotiator"
        description="Hedef fiyat ve MOQ'ya göre İngilizce + Çince pazarlık mesajı üretir."
        runLabel="Generate Pitch (EN/CN)"
        inputs={neg}
        onRun={() => callTool("supplier-negotiator", neg)}
        validate={() =>
          firstValidationError(
            requireText(neg.product, "Ürün", 3),
            requirePositive(neg.targetPrice, "Hedef birim fiyat"),
            requirePositive(neg.moq, "Hedef MOQ"),
          )
        }
      >
        <Field label="Ürün">
          <Input
            value={neg.product}
            onChange={(e) => setNeg({ ...neg, product: e.target.value })}
            placeholder="Katlanabilir silikon su şişesi"
          />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Hedef birim fiyat ($)">
            <Input
              type="number"
              value={neg.targetPrice}
              onChange={(e) => setNeg({ ...neg, targetPrice: e.target.value })}
              placeholder="2.40"
            />
          </Field>
          <Field label="Hedef MOQ">
            <Input
              type="number"
              value={neg.moq}
              onChange={(e) => setNeg({ ...neg, moq: e.target.value })}
              placeholder="500"
            />
          </Field>
        </div>
        <Field label="Tedarikçi notları / mevcut teklif">
          <Textarea
            rows={3}
            value={neg.notes}
            onChange={(e) => setNeg({ ...neg, notes: e.target.value })}
            placeholder="Şu an $3.10 / MOQ 1000 veriyor, kalıp ücreti $450 istiyor…"
          />
        </Field>
      </ToolCard>

      <ToolCard
        id="offer-analyzer"
        icon={FileSearch}
        title="Supplier Offer Analyzer"
        description="Tedarikçi e-postasını yapıştır; gizli navlun kalemleri ve Incoterm risklerini çıkarır."
        runLabel="Teklifi Denetle"
        inputs={{ offer }}
        onRun={() => callTool("offer-analyzer", { offer })}
        validate={() => requireText(offer, "Teklif metni", 20)}
      >
        <Field label="Tedarikçi e-postası / teklif metni">
          <Textarea
            rows={8}
            value={offer}
            onChange={(e) => setOffer(e.target.value)}
            placeholder="Dear friend, our best price is USD 3.10/pc EXW, MOQ 1000pcs, mold cost 450USD, lead time 25-30 days…"
          />
        </Field>
      </ToolCard>

      <ToolCard
        id="legitimacy-detector"
        icon={ShieldQuestion}
        title="Supplier Legitimacy Detector"
        description="Alibaba/1688 profil linkini analiz eder: gerçek fabrika mı, ticaret firması mı?"
        runLabel="Tedarikçiyi Doğrula"
        inputs={legit}
        onRun={() => callTool("legitimacy-detector", legit)}
        validate={() => requireText(legit.url, "Profil URL veya firma adı", 3)}
      >
        <Field label="Alibaba / 1688 profil URL veya firma adı">
          <Input
            value={legit.url}
            onChange={(e) => setLegit({ ...legit, url: e.target.value })}
            placeholder="https://xxx.en.alibaba.com"
          />
        </Field>
        <Field label="Ek gözlemler">
          <Textarea
            rows={3}
            value={legit.notes}
            onChange={(e) => setLegit({ ...legit, notes: e.target.value })}
            placeholder="12 farklı kategoride 4000 ürün listelemiş, 2 yıllık Gold Supplier…"
          />
        </Field>
      </ToolCard>

      <ToolCard
        id="review-spec-sheet"
        icon={ClipboardList}
        title="Review ➔ Spec Sheet"
        description="Rakibin 1 yıldızlı yorumlarını fabrikaya gönderilecek üretim şartnamesine çevirir."
        runLabel="Spec Sheet Üret"
        inputs={spec}
        onRun={() => callTool("review-spec-sheet", spec)}
        validate={() =>
          firstValidationError(
            requireText(spec.product, "Ürün", 2),
            requireText(spec.reviews, "1 yıldızlı yorumlar", 30),
          )
        }
      >
        <Field label="Ürün">
          <Input
            value={spec.product}
            onChange={(e) => setSpec({ ...spec, product: e.target.value })}
            placeholder="Taşınabilir blender"
          />
        </Field>
        <Field label="1 yıldızlı rakip yorumları (yapıştır)">
          <Textarea
            rows={7}
            value={spec.reviews}
            onChange={(e) => setSpec({ ...spec, reviews: e.target.value })}
            placeholder="Motor 3 kullanımda yandı… Kapak sızdırıyor… Şarj kablosu gevşek…"
          />
        </Field>
      </ToolCard>

      <ToolCard
        id="compliance-check"
        icon={BadgeCheck}
        title="Pazaryeri Uyum & Gating Denetçisi"
        description="Satışa almadan önce kısıtlı kategori, gating ve zorunlu sertifika riskini (CPC/FCC/FDA/CE/GPSR) çıkarır."
        runLabel="Uyumu Denetle"
        inputs={comp}
        onRun={() => callTool("compliance-check", comp)}
        validate={() => requireText(comp.product, "Ürün", 3)}
      >
        <Field label="Ürün (malzeme ve kullanım amacıyla)">
          <Input
            value={comp.product}
            onChange={(e) => setComp({ ...comp, product: e.target.value })}
            placeholder="LED ışıklı 3-6 yaş çocuk oyuncak projeksiyon lambası"
          />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Pazaryeri">
            <Input
              value={comp.channel}
              onChange={(e) => setComp({ ...comp, channel: e.target.value })}
              placeholder="Amazon US / TikTok Shop"
            />
          </Field>
          <Field label="Hedef ülke">
            <Input
              value={comp.country}
              onChange={(e) => setComp({ ...comp, country: e.target.value })}
              placeholder="US / DE / UK"
            />
          </Field>
        </div>
        {compRule && (
          <p className="rounded-lg border border-white/10 bg-black/20 px-2.5 py-2 text-[10px] leading-relaxed text-muted-foreground">
            Kural özeti ({compRule.label}): {compRule.importVat}. Olası zorunlu belgeler:{" "}
            {compRule.certificates.join(", ")}. {compRule.notes}
          </p>
        )}
        <Field label="Malzeme / teknik özellik">
          <Input
            value={comp.material}
            onChange={(e) => setComp({ ...comp, material: e.target.value })}
            placeholder="ABS gövde, Li-ion pil, USB şarj, 5V adaptör"
          />
        </Field>
        <Field label="Ürün linki veya tedarikçi beyanı (opsiyonel)">
          <Textarea
            rows={3}
            value={comp.url}
            onChange={(e) => setComp({ ...comp, url: e.target.value })}
            placeholder="Tedarikçi 'CE belgeli' diyor ama DoC ve test raporu yok…"
          />
        </Field>
      </ToolCard>
    </HubShell>
  );
}
