import { describe, expect, it } from "vitest";
import { translatePattern } from "./live-patterns";

const LANGS = ["en", "es", "de", "fr", "ar"] as const;
const TURKISH = /kaldı|kullanılan|paketini/;

describe("translatePattern — dinamik kalan/kullanılan ve satın al butonları", () => {
  it("İngilizcede sayı + kaldı ve kullanılan kalıplarını çevirir", () => {
    expect(translatePattern("en", "7 kaldı")).toBe("7 left");
    expect(translatePattern("en", "? kaldı")).toBe("? left");
    expect(translatePattern("en", "3 gün kaldı")).toBe("3 days left");
    expect(translatePattern("en", "kullanılan 3/10")).toBe("used 3/10");
    expect(translatePattern("en", "Pro paketini al")).toBe("Get Pro plan");
    expect(translatePattern("en", "Starter paketini al")).toBe("Get Starter plan");
  });

  it("beş dilde de Türkçe kelime bırakmaz", () => {
    for (const lang of LANGS) {
      for (const raw of ["18 kaldı", "kullanılan 12/30", "Business paketini al"]) {
        const out = translatePattern(lang, raw);
        expect(out, `${lang} / ${raw}`).toBeTruthy();
        expect(out!, `${lang} / ${raw}`).not.toMatch(TURKISH);
      }
    }
  });

  it("tanınmayan metne dokunmaz", () => {
    expect(translatePattern("en", "Ürün adı")).toBeNull();
  });
});
