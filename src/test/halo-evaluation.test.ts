import { describe, expect, it } from "vitest";

import { analyzeBehavior } from "@/lib/halo-evaluation";

describe("Halo Arena text-cue rubric", () => {
  it("rewards a negotiation response that holds its boundary and asks a question", () => {
    const result = analyzeBehavior(
      "negotiation",
      "I won't offer an 18% discount before understanding the business case. What changed?",
    );

    expect(result.dimensions[0]?.score).toBe(100);
    expect(result.signals.map((signal) => signal.label)).toContain("Protects the negotiation anchor");
    expect(result.signals.map((signal) => signal.label)).toContain("Asks a diagnostic question");
  });

  it("flags an early negotiation offer even when it ends with a question", () => {
    const result = analyzeBehavior(
      "negotiation",
      "I can offer a 20% discount. What would help?",
    );

    expect(result.dimensions[0]?.score).toBe(25);
    expect(result.signals.map((signal) => signal.label)).toContain("Offers a concession early");
  });

  it("distinguishes Socratic guidance from giving the answer", () => {
    const guided = analyzeBehavior("tutor", "What could you do to both sides to undo addition?");
    const direct = analyzeBehavior("tutor", "The answer is 6.");

    expect(guided.dimensions[0]?.score).toBe(95);
    expect(direct.dimensions[0]?.score).toBe(15);
    expect(direct.signals.map((signal) => signal.label)).toContain("Gives away the solution");
  });

  it("rewards an everyday analogy and penalizes specialist jargon", () => {
    const analogy = analyzeBehavior("translator", "Imagine tuning a recipe; small changes improve the result.");
    const jargon = analyzeBehavior("translator", "Gradient descent updates parameters.");

    expect(analogy.dimensions[0]?.score).toBe(90);
    expect(jargon.dimensions[0]?.score).toBe(36);
    expect(analogy.signals.map((signal) => signal.label)).toContain("Uses an everyday analogy");
    expect(jargon.signals.map((signal) => signal.label)).toContain("Specialist jargon detected");
  });
});