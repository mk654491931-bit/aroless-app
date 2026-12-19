import { beforeEach, describe, expect, it } from "vitest";
import {
  clearToolWorkspace,
  getToolWorkspace,
  rememberWorkspaceFromInputs,
  saveToolWorkspace,
} from "./tool-workspace";

describe("tool-workspace", () => {
  beforeEach(() => clearToolWorkspace());

  it("araç girdisinden aktif ürünü ve ekonomi alanlarını kaydeder", () => {
    rememberWorkspaceFromInputs({
      product: "Vakumlu termos",
      price: "29.99",
      cost: "8.50",
      channel: "Amazon US",
    });
    const ws = getToolWorkspace();
    expect(ws?.product).toBe("Vakumlu termos");
    expect(ws?.price).toBe("29.99");
    expect(ws?.cost).toBe("8.50");
    expect(ws?.channel).toBe("Amazon US");
  });

  it("ürün boşsa mevcut çalışma alanını silmez", () => {
    saveToolWorkspace({ product: "Pilates minderi" });
    rememberWorkspaceFromInputs({ product: "  ", channel: "Etsy" });
    expect(getToolWorkspace()?.product).toBe("Pilates minderi");
  });

  it("yeni ürün kaydı eski alanları korur, yeni gelen alanı günceller", () => {
    saveToolWorkspace({ product: "Ürün A", cost: "5", channel: "Etsy" });
    saveToolWorkspace({ product: "Ürün A", price: "19.99" });
    const ws = getToolWorkspace();
    expect(ws?.cost).toBe("5");
    expect(ws?.channel).toBe("Etsy");
    expect(ws?.price).toBe("19.99");
  });

  it("temizleme çalışma alanını boşaltır", () => {
    saveToolWorkspace({ product: "Ürün A" });
    clearToolWorkspace();
    expect(getToolWorkspace()).toBeNull();
  });
});
