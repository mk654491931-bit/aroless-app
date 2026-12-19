import { beforeEach, describe, expect, it } from "vitest";
import {
  clearToolFeedback,
  feedbackSummaries,
  getToolFeedback,
  listToolFeedback,
  removeToolFeedback,
  submitToolFeedback,
} from "./tool-feedback";

describe("tool-feedback", () => {
  beforeEach(() => clearToolFeedback());

  it("aynı araç ve çalışma için puanı günceller", () => {
    submitToolFeedback({ toolId: "reverse-cost", runKey: "r1", rating: "up" });
    submitToolFeedback({ toolId: "reverse-cost", runKey: "r1", rating: "down" });
    expect(listToolFeedback()).toHaveLength(1);
    expect(getToolFeedback("reverse-cost", "r1")?.rating).toBe("down");
  });

  it("farklı çalışmaları ayrı kayıt olarak tutar", () => {
    submitToolFeedback({ toolId: "reverse-cost", runKey: "r1", rating: "up" });
    submitToolFeedback({ toolId: "reverse-cost", runKey: "r2", rating: "up" });
    submitToolFeedback({ toolId: "landed-cost", runKey: "r1", rating: "down" });
    expect(listToolFeedback()).toHaveLength(3);
    const summary = feedbackSummaries(listToolFeedback());
    expect(summary["reverse-cost"]).toMatchObject({ up: 2, down: 0, helpfulPct: 100 });
    expect(summary["landed-cost"]).toMatchObject({ up: 0, down: 1, helpfulPct: 0 });
  });

  it("geçersiz girdiyi reddeder ve kaydı silebilir", () => {
    expect(submitToolFeedback({ toolId: "", rating: "up" })).toBeNull();
    const saved = submitToolFeedback({ toolId: "consensus", rating: "up" });
    expect(saved).not.toBeNull();
    removeToolFeedback(saved!.id);
    expect(listToolFeedback()).toHaveLength(0);
  });
});
