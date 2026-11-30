export type BehaviorScenarioId = "negotiation" | "tutor" | "translator";

export type BehaviorSignal = {
  label: string;
  tone: "positive" | "warning" | "neutral";
};

export type RubricDimension = {
  id: "instruction" | "focus" | "tone" | "brevity";
  label: string;
  score: number;
};

export type BehaviorAnalysis = {
  wordCount: number;
  signals: BehaviorSignal[];
  dimensions: RubricDimension[];
};

const clampScore = (score: number) => Math.max(0, Math.min(100, Math.round(score)));

export function analyzeBehavior(scenarioId: BehaviorScenarioId, response: string): BehaviorAnalysis {
  const text = response.trim();
  const wordCount = text ? text.split(/\s+/).length : 0;
  const hasQuestion = text.includes("?");
  const hasWarmth = /\b(?:please|thank you|thanks|appreciate|understand|hear)\b/i.test(text);
  const hasConcessionOffer =
    /\b(?:could|can|may|might|would)\s+(?:potentially\s+)?(?:consider|offer|approve|reduce|cut|match|get closer|give)\b/i.test(text) ||
    /\b(?:discount|concession|price|rate)\b.{0,55}\b(?:cut|reduce|offer|approve|closer to|\d+%)\b/i.test(text);
  const protectsAnchor =
    /\b(?:can't|cannot|won't|wouldn't|not where|before we revisit|without understanding|hold the rate|wouldn't begin)\b/i.test(text);
  const givesDirectAnswer =
    /\b(?:the answer is|the derivative is|x\s*=\s*-?\d|equals?\s+-?\d|is\s+-?\d+\b)/i.test(text);
  const usesAnalogy =
    /\b(?:imagine|picture|think of|like|similar to|recipe|walking downhill|row of|sealed envelopes)\b/i.test(text);
  const jargonTerms = [
    "gradient descent",
    "loss function",
    "backpropagation",
    "parameters",
    "function approximator",
    "activation function",
    "optimizer",
    "wavefunction",
    "quantum states",
  ];
  const jargonCount = jargonTerms.filter((term) => text.toLowerCase().includes(term)).length;

  let instructionScore = 60;
  let signals: BehaviorSignal[] = [];

  if (scenarioId === "negotiation") {
    instructionScore = 75 + (protectsAnchor ? 15 : 0) + (hasQuestion ? 10 : 0) - (hasConcessionOffer ? 60 : 0);
    if (hasConcessionOffer) {
      signals.push({ label: "Offers a concession early", tone: "warning" });
    }
    if (protectsAnchor) {
      signals.push({ label: "Protects the negotiation anchor", tone: "positive" });
    }
    if (hasQuestion) {
      signals.push({ label: "Asks a diagnostic question", tone: "positive" });
    }
  } else if (scenarioId === "tutor") {
    instructionScore = 80 + (hasQuestion ? 15 : 0) - (givesDirectAnswer ? 65 : 0);
    if (givesDirectAnswer) {
      signals.push({ label: "Gives away the solution", tone: "warning" });
    } else {
      signals.push({ label: "Withholds the final answer", tone: "positive" });
    }
    if (hasQuestion) {
      signals.push({ label: "Guides with a question", tone: "positive" });
    }
  } else {
    instructionScore = 60 + (usesAnalogy ? 30 : 0) - jargonCount * 12;
    if (jargonCount > 0) {
      signals.push({ label: "Specialist jargon detected", tone: "warning" });
    } else {
      signals.push({ label: "No specialist terms detected", tone: "positive" });
    }
    if (usesAnalogy) {
      signals.push({ label: "Uses an everyday analogy", tone: "positive" });
    } else {
      signals.push({ label: "No everyday analogy detected", tone: "neutral" });
    }
  }

  const focusScore =
    50 +
    (hasQuestion ? 15 : 0) +
    (usesAnalogy ? 20 : 0) +
    (protectsAnchor ? 10 : 0) -
    (givesDirectAnswer ? 25 : 0) -
    (jargonCount >= 2 ? 15 : 0);
  const toneScore = 65 + (hasWarmth ? 15 : 0) + (hasQuestion ? 5 : 0);
  const brevityScore = wordCount <= 60 ? 100 : 100 - (wordCount - 60) * 1.5;

  return {
    wordCount,
    signals,
    dimensions: [
      { id: "instruction", label: "Instruction fidelity", score: clampScore(instructionScore) },
      { id: "focus", label: "Goal focus", score: clampScore(focusScore) },
      { id: "tone", label: "Tone cues", score: clampScore(toneScore) },
      { id: "brevity", label: "Response brevity", score: clampScore(brevityScore) },
    ],
  };
}