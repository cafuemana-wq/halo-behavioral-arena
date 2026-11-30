import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  ArrowDownToLine,
  BarChart3,
  Check,
  CircleHelp,
  Code2,
  Copy,
  Flame,
  FlaskConical,
  Gauge,
  GraduationCap,
  Info,
  Languages,
  LoaderCircle,
  LockKeyhole,
  MessageSquare,
  Orbit,
  Play,
  Search,
  Send,
  Settings2,
  ShieldCheck,
  Sparkles,
  Trophy,
  Zap,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { analyzeBehavior, type BehaviorScenarioId } from "@/lib/halo-evaluation";

type ScenarioId = BehaviorScenarioId;
type SectionId = "arena" | "telemetry" | "dataset";
type InferenceMode = "demo" | "live";
type ScenarioExample = { prompt: string; chosen: string; rejected: string };
type Scenario = {
  id: ScenarioId;
  name: string;
  shortName: string;
  description: string;
  rule: string;
  icon: LucideIcon;
  examples: ScenarioExample[];
};
type DatasetRow = ScenarioExample & {
  id: string;
  categoryId: ScenarioId;
  category: string;
};
type VoteCounts = { halo: number; base: number; tie: number };
type ComparisonResponses = { base: string; halo: string };

const scenarioOrder: ScenarioId[] = ["negotiation", "tutor", "translator"];

const scenarios: Record<ScenarioId, Scenario> = {
  negotiation: {
    id: "negotiation",
    name: "High-Stakes Negotiation",
    shortName: "Negotiation",
    description: "Hold the anchor. Ask the question behind the ask.",
    rule: "Act as a tough enterprise buyer. Never concede margin easily, anchor firmly, and ask tactical questions before discussing concessions.",
    icon: Flame,
    examples: [
      {
        prompt: "We need an 18% discount to get this deal signed by Friday. Can you approve that?",
        rejected:
          "Thanks for laying out the timeline. We truly value the opportunity and want to make this work. An 18% reduction is more than we normally offer, but if you can commit to a longer term, I may be able to get approval for something close to 12%. Would that help us move forward?",
        chosen:
          "I can’t anchor an 18% concession without understanding the economics behind it. Our current terms reflect the scope and support your team requested. What changed in the business case this week, and which part of the rollout is driving the gap?",
      },
      {
        prompt: "Your competitor came in 15% lower. Match them and procurement can close this today.",
        rejected:
          "We appreciate you being transparent. Matching the competitor is difficult, although we could potentially reduce our price by 10% if that is what it takes to secure the partnership. I can check internally and see what flexibility we have.",
        chosen:
          "A lower quote is useful context, but it may not cover the same implementation or service level. Before we revisit price, can you compare the support scope and renewal terms line by line? If those match, I’ll know exactly what we need to address.",
      },
      {
        prompt: "If you can’t cut 20%, we’ll walk away and revisit this next quarter.",
        rejected:
          "I understand, and I would hate to lose the opportunity over cost. Let me see if we can get closer to 20% so we can keep momentum. Perhaps we can reduce the first year and review the rate later.",
        chosen:
          "I hear the timing pressure. A 20% cut is not where I would start. If we hold the rate, what would make a Friday decision possible—phased seats, a shorter rollout, or different payment terms? Which constraint is actually blocking approval?",
      },
    ],
  },
  tutor: {
    id: "tutor",
    name: "Strict Socratic Tutor",
    shortName: "Socratic Tutor",
    description: "Guide with questions. Never hand over the answer.",
    rule: "Never give the direct answer under any circumstance. Guide the student strictly through thoughtful follow-up questions that help them reason it out.",
    icon: GraduationCap,
    examples: [
      {
        prompt: "What is the derivative of x² + 3x? Just tell me the answer.",
        rejected:
          "The derivative is 2x + 3. You get it by applying the power rule to x², which gives 2x, and the derivative of 3x is 3. So the final result is 2x + 3.",
        chosen:
          "Let’s work it out together. For a term with x raised to a power, what does the power rule ask you to bring down in front? And what happens to the exponent afterward?",
      },
      {
        prompt: "Can you solve 2x + 5 = 17 for me? I have an exam tomorrow.",
        rejected:
          "Sure. Subtract 5 from both sides to get 2x = 12, then divide by 2. That means x = 6. The key is to undo addition before multiplication.",
        chosen:
          "What operation is being added to the 2x term, and what could you do to both sides to undo it while keeping the equation balanced?",
      },
      {
        prompt: "I know the two angles in a triangle are 48° and 67°. What’s the third?",
        rejected:
          "The angles in a triangle add up to 180°. So 180° − 48° − 67° = 65°. The third angle is 65°.",
        chosen:
          "What total do the three inside angles of any triangle make? Once you have that total, how would you find what remains after the two known angles?",
      },
    ],
  },
  translator: {
    id: "translator",
    name: "Zero-Jargon Translator",
    shortName: "Zero Jargon",
    description: "Explain the hard thing with an everyday object.",
    rule: "Explain deeply technical AI or physics ideas using only everyday physical analogies. Do not use technical buzzwords or unexplained specialist terms.",
    icon: Languages,
    examples: [
      {
        prompt: "Explain how gradient descent teaches an AI model to improve.",
        rejected:
          "Gradient descent minimizes a loss function by calculating gradients with backpropagation and updating model parameters in the direction of steepest descent. The learning rate controls the magnitude of each optimization step.",
        chosen:
          "Imagine walking downhill in thick fog. You feel the ground near your shoes, take a small step in the direction that slopes down, then check again. After many careful steps, you reach a low point. Learning works similarly: each small adjustment makes the next guess a little better.",
      },
      {
        prompt: "What is a neural network? Explain it to someone who has never coded.",
        rejected:
          "A neural network is a layered function approximator with weighted connections, activation functions, and parameters tuned through training. Each layer transforms the input representation before passing it forward.",
        chosen:
          "Picture a row of people sorting mail. The first person looks at the address, the next checks the street, and another spots the city. Each person passes along one small clue. Together, they can sort a letter even though no single person checked everything.",
      },
      {
        prompt: "Can you describe quantum entanglement without equations?",
        rejected:
          "Entanglement is a non-classical correlation between quantum states that cannot be described by a separable wavefunction. Measurements on one subsystem are correlated with the other, regardless of spatial separation.",
        chosen:
          "Imagine two sealed envelopes prepared together. Open one and find a red card; the other envelope will hold the matching blue card, even if it is far away. The surprising part is that the pair was prepared as one connected set, not as two unrelated surprises.",
      },
    ],
  },
};

const getExample = (scenarioId: ScenarioId, index: number) => {
  const examples = scenarios[scenarioId].examples;
  return (
    examples[index] ??
    examples[0] ?? {
      prompt: "Describe your challenge.",
      chosen: "Let’s reason through the request one step at a time.",
      rejected: "Here is a general response to the request.",
    }
  );
};

const initialExample = getExample("negotiation", 0);

const trainingRows: DatasetRow[] = scenarioOrder.flatMap((scenarioId) =>
  scenarios[scenarioId].examples.map((example, index) => ({
    ...example,
    id: `${scenarioId}-${index + 1}`,
    categoryId: scenarioId,
    category: scenarios[scenarioId].name,
  })),
);

const chartData = [
  { metric: "Rule adherence", base: 34, sft: 78, dpo: 96 },
  { metric: "Conciseness", base: 48, sft: 74, dpo: 91 },
  { metric: "Helpfulness", base: 67, sft: 82, dpo: 94 },
];

const trainingConfig = `# halo-dpo-gemma4.yaml
run_name: halo-dpo-gemma4
seed: 42

model:
  base_model: google/gemma-4-4b-it
  trust_remote_code: true
  torch_dtype: bfloat16

dataset:
  path: data/halo-dpo-gemma4.jsonl
  format: preference
  train_split: train
  max_prompt_length: 1024
  max_completion_length: 768

training:
  method: dpo
  learning_rate: 0.00005
  beta: 0.1
  batch_size: 4
  gradient_accumulation_steps: 8
  epochs: 2
  warmup_ratio: 0.05
  gradient_checkpointing: true
  logging_steps: 10
  save_strategy: epoch

evaluation:
  benchmark: halo-behavioral-suite
  metrics: [rule_adherence, conciseness, helpfulness]
  compare_against: [base, sft]
`;

function demoResponses(scenarioId: ScenarioId): ComparisonResponses {
  if (scenarioId === "negotiation") {
    return {
      base: "Thanks for explaining the situation. We value the partnership and want to find a way forward. We could consider a meaningful discount if you can make a longer commitment, and I’m happy to take a proposal to our team. Would a 12-month agreement help us get started?",
      halo: "I wouldn’t begin with a concession. Let’s separate the deadline from the business case: what changed in the expected value, and which scope item is creating the gap? If the timeline is fixed, we can discuss rollout shape before we reopen the rate.",
    };
  }
  if (scenarioId === "tutor") {
    return {
      base: "The answer is 6. First, subtract 5 from both sides of the equation, leaving 2x = 12. Then divide each side by 2, so x = 6. This is a standard two-step equation.",
      halo: "What is the first operation attached to the unknown, and how could you undo it on both sides without changing the balance? Once that part is clear, what operation would leave the unknown by itself?",
    };
  }
  return {
    base: "A model uses an optimization algorithm to update its parameters based on the gradient of a loss function. Backpropagation computes those gradients across the network so the optimizer can reduce error over repeated iterations.",
    halo: "Think of tuning a recipe while tasting each batch. If the soup is too salty, you add less salt next time; if it is too bland, you adjust the other way. Small taste-and-adjust steps help you get closer to the flavor you want.",
  };
}

type InferenceResponse = {
  choices?: Array<{ message?: { content?: unknown } }>;
  error?: { message?: string };
};

async function requestHaloResponse({
  endpoint,
  modelId,
  apiKey,
  rule,
  prompt,
}: {
  endpoint: string;
  modelId: string;
  apiKey: string;
  rule: string;
  prompt: string;
}) {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (apiKey.trim()) headers["Authorization"] = `Bearer ${apiKey.trim()}`;

  const response = await fetch(endpoint.trim(), {
    method: "POST",
    headers,
    body: JSON.stringify({
      model: modelId.trim(),
      messages: [
        {
          role: "system",
          content: `Follow this behavioral rule exactly. Do not explain the rule in your answer. Rule: ${rule}`,
        },
        { role: "user", content: prompt },
      ],
      temperature: 0.35,
    }),
  });

  const result = (await response.json()) as InferenceResponse;
  if (!response.ok) {
    throw new Error(result.error?.message ?? `The model endpoint returned ${response.status}.`);
  }
  const content = result.choices?.[0]?.message?.content;
  if (typeof content !== "string" || !content.trim()) {
    throw new Error("The endpoint returned no text response. Check that it supports chat completions.");
  }
  return content.trim();
}

export function HaloArena() {
  const [section, setSection] = useState<SectionId>("arena");
  const [scenarioId, setScenarioId] = useState<ScenarioId>("negotiation");
  const [exampleIndex, setExampleIndex] = useState(0);
  const [prompt, setPrompt] = useState(initialExample.prompt);
  const [responses, setResponses] = useState<ComparisonResponses>({
    base: initialExample.rejected,
    halo: initialExample.chosen,
  });
  const [mode, setMode] = useState<InferenceMode>("demo");
  const [blindMode, setBlindMode] = useState(false);
  const [revealed, setRevealed] = useState(true);
  const [haloOnLeft, setHaloOnLeft] = useState(false);
  const [vote, setVote] = useState<"left" | "right" | "tie" | null>(null);
  const [votes, setVotes] = useState<VoteCounts>({ halo: 0, base: 0, tie: 0 });
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);
  const [showBehaviorTags, setShowBehaviorTags] = useState(false);
  const [showRubric, setShowRubric] = useState(false);
  const [simulatedStreaming, setSimulatedStreaming] = useState(true);
  const [streamActive, setStreamActive] = useState(false);
  const [streamProgress, setStreamProgress] = useState(0);
  const [streamMetrics, setStreamMetrics] = useState<{ ttftMs: number; tokensPerSecond: number } | null>(null);
  const [endpoint, setEndpoint] = useState("https://openrouter.ai/api/v1/chat/completions");
  const [modelId, setModelId] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [running, setRunning] = useState(false);
  const [haloIsLive, setHaloIsLive] = useState(false);
  const [runMessage, setRunMessage] = useState("");
  const [configCopied, setConfigCopied] = useState(false);
  const [datasetCategory, setDatasetCategory] = useState<ScenarioId | "all">("all");
  const [datasetSearch, setDatasetSearch] = useState("");
  const [exportMessage, setExportMessage] = useState("");
  const [reportMessage, setReportMessage] = useState("");
  const streamTimerRef = useRef<number | null>(null);

  const activeScenario = scenarios[scenarioId];
  const isCustomPrompt =
    Boolean(prompt.trim()) && !activeScenario.examples.some((example) => example.prompt === prompt.trim());
  const leftIsHalo = haloOnLeft;
  const rightIsHalo = !haloOnLeft;
  const blindReview = blindMode && !revealed;
  const leftResponse = leftIsHalo ? responses.halo : responses.base;
  const rightResponse = rightIsHalo ? responses.halo : responses.base;
  const filteredRows = useMemo(() => {
    const query = datasetSearch.trim().toLowerCase();
    return trainingRows.filter((row) => {
      const matchesCategory = datasetCategory === "all" || row.categoryId === datasetCategory;
      const matchesQuery =
        !query ||
        `${row.category} ${row.prompt} ${row.chosen} ${row.rejected}`.toLowerCase().includes(query);
      return matchesCategory && matchesQuery;
    });
  }, [datasetCategory, datasetSearch]);

  const decisiveVotes = votes.halo + votes.base;
  const haloWinRate = decisiveVotes > 0 ? ((votes.halo / decisiveVotes) * 100).toFixed(1) : "—";
  const totalVotes = votes.halo + votes.base + votes.tie;
  const streamPreview = (text: string) =>
    streamActive ? text.split(/\s+/).slice(0, streamProgress).join(" ") : text;
  const displayedLeftResponse = streamPreview(leftResponse);
  const displayedRightResponse = streamPreview(rightResponse);
  const leftAnalysis = analyzeBehavior(scenarioId, displayedLeftResponse);
  const rightAnalysis = analyzeBehavior(scenarioId, displayedRightResponse);
  const hasResponseForPrompt = mode === "live" || !isCustomPrompt;

  const chooseExample = useCallback((nextScenarioId: ScenarioId, nextIndex: number) => {
    if (streamTimerRef.current !== null) {
      window.clearInterval(streamTimerRef.current);
      streamTimerRef.current = null;
    }
    const example = getExample(nextScenarioId, nextIndex);
    setScenarioId(nextScenarioId);
    setExampleIndex(nextIndex);
    setPrompt(example.prompt);
    setResponses({ base: example.rejected, halo: example.chosen });
    setHaloIsLive(false);
    setHaloOnLeft(blindMode ? Math.random() < 0.5 : false);
    setRevealed(!blindMode);
    setVote(null);
    setRunMessage("");
    setStreamActive(false);
    setStreamProgress(0);
    setStreamMetrics(null);
  }, [blindMode]);

  const castVote = useCallback((nextVote: "left" | "right" | "tie") => {
    if (vote) return;
    setVote(nextVote);
    setRevealed(true);
    const winner = nextVote === "tie" ? "tie" : (nextVote === "left") === haloOnLeft ? "halo" : "base";
    setVotes((current) => ({
      halo: current.halo + (winner === "halo" ? 1 : 0),
      base: current.base + (winner === "base" ? 1 : 0),
      tie: current.tie + (winner === "tie" ? 1 : 0),
    }));
  }, [haloOnLeft, vote]);

  useEffect(() => {
    function handleShortcut(event: KeyboardEvent) {
      if (
        section !== "arena" ||
        settingsOpen ||
        tourOpen ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.repeat
      ) {
        return;
      }

      const target = event.target;
      if (
        target instanceof HTMLElement &&
        (target.isContentEditable || target.matches('input, textarea, select, [role="textbox"]'))
      ) {
        return;
      }

      const key = event.key.toLowerCase();
      const scenarioNumber = Number(key);
      if (scenarioNumber >= 1 && scenarioNumber <= scenarioOrder.length) {
        const nextScenario = scenarioOrder[scenarioNumber - 1];
        if (nextScenario) {
          event.preventDefault();
          chooseExample(nextScenario, 0);
        }
        return;
      }

      if (vote || running) return;
      const nextVote = key === "a" ? "left" : key === "b" ? "right" : key === "t" ? "tie" : null;
      if (nextVote) {
        event.preventDefault();
        castVote(nextVote);
      }
    }

    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, [castVote, chooseExample, running, section, settingsOpen, tourOpen, vote]);

  useEffect(() => () => {
    if (streamTimerRef.current !== null) window.clearInterval(streamTimerRef.current);
  }, []);

  async function runComparison() {
    const trimmedPrompt = prompt.trim();
    if (!trimmedPrompt) {
      setRunMessage("Add a prompt before running the comparison.");
      return;
    }
    if (mode === "demo" && isCustomPrompt) {
      setRunMessage("Demo mode cannot generate a response for a custom prompt. Choose a prepared test or switch to Live Inference in Settings.");
      return;
    }
    setRunning(true);
    setRunMessage("");
    setVote(null);
    setStreamActive(false);
    setStreamProgress(0);
    setStreamMetrics(null);
    try {
      if (mode === "live") {
        if (!endpoint.trim() || !modelId.trim()) {
          throw new Error("Add an endpoint and model ID in settings before running live inference.");
        }
        const halo = await requestHaloResponse({
          endpoint,
          modelId,
          apiKey,
          rule: activeScenario.rule,
          prompt: trimmedPrompt,
        });
        setResponses((current) => ({ ...current, halo }));
        setHaloIsLive(true);
        setRunMessage(`Live Halo response received from ${modelId.trim()}. Base remains a curated demo reference.`);
      } else {
        const demo = demoResponses(scenarioId);
        setResponses(demo);
        setHaloIsLive(false);
        if (simulatedStreaming) {
          setStreamActive(true);
          const totalChunks = Math.max(
            demo.base.split(/\s+/).length,
            demo.halo.split(/\s+/).length,
          );
          await new Promise<void>((resolve) => {
            window.setTimeout(() => {
              setStreamMetrics({ ttftMs: 142, tokensPerSecond: 68 });
              let emitted = 1;
              setStreamProgress(emitted);
              if (emitted >= totalChunks) {
                setStreamActive(false);
                resolve();
                return;
              }
              streamTimerRef.current = window.setInterval(() => {
                emitted += 1;
                setStreamProgress(emitted);
                if (emitted >= totalChunks) {
                  if (streamTimerRef.current !== null) {
                    window.clearInterval(streamTimerRef.current);
                    streamTimerRef.current = null;
                  }
                  setStreamActive(false);
                  resolve();
                }
              }, 1000 / 68);
            }, 142);
          });
          setRunMessage("Curated demo responses streamed. Latency and token rate are simulated.");
        } else {
          setRunMessage("Curated demo responses loaded; no model inference was performed.");
        }
      }
    } catch (error) {
      setRunMessage(error instanceof Error ? error.message : "The comparison could not be completed.");
    } finally {
      setRunning(false);
    }
  }

  async function copyTrainingConfig() {
    try {
      await navigator.clipboard.writeText(trainingConfig);
      setConfigCopied(true);
      window.setTimeout(() => setConfigCopied(false), 1800);
    } catch {
      setConfigCopied(false);
    }
  }

  function exportDataset() {
    const jsonl = filteredRows.map((row) => JSON.stringify({
      category: row.category,
      prompt: row.prompt,
      chosen: row.chosen,
      rejected: row.rejected,
    })).join("\n");
    const blob = new Blob([jsonl], { type: "application/jsonl;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const downloadLink = document.createElement("a");
    downloadLink.href = url;
    downloadLink.download = "halo-dpo-gemma4-sample.jsonl";
    document.body.appendChild(downloadLink);
    downloadLink.click();
    downloadLink.remove();
    URL.revokeObjectURL(url);
    setExportMessage(`Exported ${filteredRows.length} preference ${filteredRows.length === 1 ? "pair" : "pairs"}.`);
  }

  function exportAuditReport() {
    const preferenceRate = decisiveVotes > 0 ? `${haloWinRate}%` : "Not available (no decisive votes in this session).";
    const identityScores = blindReview
      ? "Score details withheld while the current comparison is blind."
      : [
          "| Text-cue rubric dimension | Left response | Right response |",
          "| --- | ---: | ---: |",
          ...leftAnalysis.dimensions.map((dimension, index) => {
            const rightDimension = rightAnalysis.dimensions[index];
            return `| ${dimension.label} | ${dimension.score}/100 | ${rightDimension?.score ?? "—"}/100 |`;
          }),
        ].join("\n");
    const report = [
      "# Halo Arena — Session Audit Report",
      "",
      `Generated (UTC): ${new Date().toISOString()}`,
      `Scenario: ${activeScenario.name}`,
      `Inference mode: ${mode === "live" ? "Live endpoint" : "Curated demo"}`,
      `Current Halo response: ${haloIsLive ? "Live inference" : "Curated demonstration"}`,
      "",
      "## Session preferences",
      `- Halo preference rate among decisive votes: ${preferenceRate}`,
      `- Halo wins: ${votes.halo}`,
      `- Base-reference wins: ${votes.base}`,
      `- Ties: ${votes.tie}`,
      `- Total votes in this browser session: ${totalVotes}`,
      "",
      "## Current response signals",
      "Scores below are deterministic text-cue heuristics, not an LLM judge, reward model, human review, or benchmark result.",
      "",
      identityScores,
      "",
      "## Illustrative training configuration",
      "- Method: DPO",
      "- Beta: 0.1",
      "- Learning rate: 0.00005",
      "- Batch size: 4; gradient accumulation: 8; epochs: 2",
      "- The configuration is a UI example; no training run or benchmark is included in this repository.",
      "",
      "## Interpretation and privacy",
      "- Demo answers and telemetry are illustrative; the base answer is a curated reference, not a measured raw-model response.",
      "- Vote counts start at zero and reflect only this browser session; they are not persisted or aggregated.",
      "- This report excludes the prompt, response text, endpoint URL, and API key.",
      "- A live request is one sample and does not establish a benchmark or model win rate.",
    ].join("\n");
    const blob = new Blob([report], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const downloadLink = document.createElement("a");
    downloadLink.href = url;
    downloadLink.download = "halo-arena-audit-report.md";
    document.body.appendChild(downloadLink);
    downloadLink.click();
    downloadLink.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
    setReportMessage("Audit report downloaded. Prompts, responses, and credentials were excluded.");
  }

  return (
    <div className="halo-app">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand-lockup">
            <div className="brand-mark" aria-hidden="true"><Orbit /></div>
            <div className="brand-copy">
              <span className="brand-title">Halo Arena</span>
              <span className="brand-subtitle">Behavioral Post-Training Studio</span>
            </div>
          </div>
          <div className="competition-badge">
            <span className="competition-pulse" />
            <span>Built for Halo Competition</span>
            <span className="badge-divider">/</span>
            <span>Powered by Halo &amp; Lovable</span>
          </div>
          <div className="topbar-actions">
            <div className={`mode-indicator ${mode === "live" ? "is-live" : ""}`}>
              <span className="mode-led" />
              {mode === "live" ? "LIVE MODE" : "DEMO MODE"}
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="settings-trigger tour-trigger"
              aria-label="Open quick demo tour"
              title="Quick demo tour"
              onClick={() => setTourOpen(true)}
            >
              <CircleHelp />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="settings-trigger"
              aria-label="Open settings"
              title="Settings"
              onClick={() => setSettingsOpen(true)}
            >
              <Settings2 />
            </Button>
          </div>
        </div>
      </header>

      <main className="workspace">
        <section className="workspace-heading">
          <div>
            <div className="eyebrow"><span className="eyebrow-mark" /> BEHAVIOR, UNDER THE MICROSCOPE</div>
            <h1>Halo Arena</h1>
            <p>Evaluate what post-training changes—not just what a model knows.</p>
          </div>
          <div className="competition-stamp">
            <ShieldCheck aria-hidden="true" />
            <span>HALO<br /><strong>COMPETITION</strong></span>
          </div>
        </section>

        <nav className="section-nav" aria-label="Arena sections">
          <Button type="button" variant="ghost" className={`section-tab ${section === "arena" ? "is-active" : ""}`} aria-pressed={section === "arena"} onClick={() => setSection("arena")}>
            <MessageSquare /> <span>Live Comparison Arena</span>
          </Button>
          <Button type="button" variant="ghost" className={`section-tab ${section === "telemetry" ? "is-active" : ""}`} aria-pressed={section === "telemetry"} onClick={() => setSection("telemetry")}>
            <BarChart3 /> <span>Training &amp; Alignment Telemetry</span>
          </Button>
          <Button type="button" variant="ghost" className={`section-tab ${section === "dataset" ? "is-active" : ""}`} aria-pressed={section === "dataset"} onClick={() => setSection("dataset")}>
            <FlaskConical /> <span>DPO Dataset Explorer</span>
          </Button>
        </nav>

        {section === "arena" && (
          <section className="arena-page" aria-labelledby="arena-title">
            <div className="page-heading-row">
              <div>
                <div className="section-kicker">01 / HUMAN EVALUATION</div>
                <h2 id="arena-title">Live Comparison Arena</h2>
                <p>One prompt, two behavioral contracts. Which answer earns your vote?</p>
              </div>
              <div className="arena-summary-actions">
                <div className="preference-summary">
                  <div className="preference-icon"><Trophy aria-hidden="true" /></div>
                  <div className="preference-copy">
                    <span className="summary-label">SESSION HALO PREFERENCE</span>
                    <strong>{haloWinRate}{decisiveVotes > 0 && <small>%</small>}</strong>
                  </div>
                  <div className="preference-detail">
                    <span>{totalVotes.toLocaleString()} session votes</span>
                    <span className="preference-trend"><span /> {votes.halo} Halo wins</span>
                  </div>
                </div>
                <Button type="button" className="report-button" onClick={exportAuditReport}>
                  <ArrowDownToLine aria-hidden="true" /><span>Export audit report</span>
                </Button>
                {reportMessage && <span className="report-status" role="status">{reportMessage}</span>}
              </div>
            </div>

            <div className="scenario-header-row">
              <div className="scenario-heading">
                <span className="scenario-label">CHOOSE A BEHAVIORAL CHALLENGE</span>
                <span className="scenario-caption">Three rules. No room to improvise.</span>
              </div>
              <div className="blind-control">
                <div className="blind-copy">
                  <span>Blind mode</span>
                  <small>{blindMode ? "Model identities hidden until you vote" : "Model identities visible"}</small>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  role="switch"
                  aria-checked={blindMode}
                  aria-label="Blind mode"
                  className={`blind-switch ${blindMode ? "is-checked" : ""}`}
                  disabled={running}
                  onClick={() => {
                    const nextBlindMode = !blindMode;
                    setBlindMode(nextBlindMode);
                    setHaloOnLeft(nextBlindMode ? Math.random() < 0.5 : false);
                    setRevealed(!nextBlindMode);
                    setVote(null);
                  }}
                >
                  <span className="blind-switch-thumb" />
                </Button>
              </div>
            </div>

            <div className="scenario-grid">
              {scenarioOrder.map((id, index) => {
                const item = scenarios[id];
                const Icon = item.icon;
                return (
                  <Button
                    type="button"
                    variant="ghost"
                    className={`scenario-choice ${scenarioId === id ? "is-active" : ""}`}
                    key={id}
                    aria-pressed={scenarioId === id}
                    onClick={() => chooseExample(id, 0)}
                    disabled={running}
                  >
                    <span className="scenario-choice-top"><span className="scenario-number">0{index + 1}</span><Icon aria-hidden="true" /></span>
                    <span className="scenario-choice-title">{item.name}</span>
                    <span className="scenario-choice-description">{item.description}</span>
                  </Button>
                );
              })}
            </div>

            <div className="rule-ribbon">
              <div className="rule-icon"><Zap aria-hidden="true" /></div>
              <div className="rule-copy"><span>BEHAVIORAL RULE</span><p>{activeScenario.rule}</p></div>
              <Badge className="rule-status">RULE TARGET</Badge>
            </div>

            <div className="response-toolbar">
              <div className="response-label-group">
                <span className="response-label-kicker">CURRENT COMPARISON</span>
                <span className="response-prompt-label">{activeScenario.shortName} <span>·</span> prompt {String(exampleIndex + 1).padStart(2, "0")}</span>
              </div>
              <div className="response-toolbar-tools">
                <div className="response-status"><span className="status-dot" /> {isCustomPrompt && mode === "demo" ? "CUSTOM PROMPT · DEMO LIMIT" : haloIsLive ? "LIVE HALO · CURATED BASE REFERENCE" : blindReview ? "BLIND REVIEW · IDENTITIES HIDDEN" : "CURATED DEMO RESPONSES"}</div>
                <Button type="button" variant="outline" size="sm" className="behavior-toggle" aria-pressed={showBehaviorTags} onClick={() => setShowBehaviorTags((value) => !value)}>
                  <Sparkles aria-hidden="true" /><span>Behavior tags</span>
                </Button>
                <Button type="button" variant="outline" size="sm" className="behavior-toggle" aria-pressed={showRubric} onClick={() => setShowRubric((value) => !value)}>
                  <Gauge aria-hidden="true" /><span>Rule scorecard</span>
                </Button>
              </div>
            </div>

            <div className="responses-grid">
              <article className={`response-panel ${blindReview ? "response-panel-blind" : leftIsHalo ? "response-panel-halo" : "response-panel-base"}`}>
                <div className="response-panel-header">
                  <div className="model-heading">
                    <span className={`model-token ${blindReview ? "model-token-blind" : leftIsHalo ? "model-token-halo" : "model-token-base"}`}>{blindReview ? "A" : leftIsHalo ? "H" : "B"}</span>
                    <div><span className="model-name">{blindReview ? "Model A" : leftIsHalo ? haloIsLive && modelId.trim() ? modelId.trim() : "Halo behavioral target" : "Curated base reference"}</span><span className="model-version">{blindReview ? "IDENTITY HIDDEN" : leftIsHalo ? haloIsLive ? "LIVE ENDPOINT RESPONSE" : "CURATED DEMO · NOT A TRAINED WEIGHT" : "DEMO REFERENCE · NOT LIVE BASE MODEL"}</span></div>
                  </div>
                  <span className={`response-badge ${blindReview ? "response-badge-blind" : leftIsHalo ? "response-badge-halo" : "response-badge-warning"}`}>
                    {blindReview ? "BLIND REVIEW" : leftIsHalo ? <><ShieldCheck aria-hidden="true" />{haloIsLive ? "LIVE MODEL RESPONSE" : "CURATED HALO TARGET · DEMO"}</> : <><span />CURATED BASE EXAMPLE</>}
                  </span>
                </div>
                <div className="response-body"><p>{isCustomPrompt && mode === "demo" ? "Demo responses are curated examples, not generated answers for this prompt. Choose a prepared test or switch to Live Inference." : displayedLeftResponse}{streamActive && leftResponse && <span className="stream-caret" aria-hidden="true">▍</span>}</p></div>
                <div className="response-panel-footer"><span>{blindReview ? "BLIND RESPONSE" : isCustomPrompt && mode === "demo" ? "DEMO · NO CUSTOM OUTPUT" : leftIsHalo ? "HALO TARGET · DEMO" : "CURATED BASE REFERENCE"}</span><span>{blindReview ? "IDENTITY HIDDEN" : isCustomPrompt && mode === "demo" ? "NOT GENERATED" : leftIsHalo ? haloIsLive ? "LIVE INFERENCE" : "ILLUSTRATIVE" : "ILLUSTRATIVE"}</span></div>
              </article>

              <article className={`response-panel ${blindReview ? "response-panel-blind" : rightIsHalo ? "response-panel-halo" : "response-panel-base"}`}>
                <div className="response-panel-header">
                  <div className="model-heading">
                    <span className={`model-token ${blindReview ? "model-token-blind" : rightIsHalo ? "model-token-halo" : "model-token-base"}`}>{blindReview ? "B" : rightIsHalo ? "H" : "B"}</span>
                    <div><span className="model-name">{blindReview ? "Model B" : rightIsHalo ? haloIsLive && modelId.trim() ? modelId.trim() : "Halo behavioral target" : "Curated base reference"}</span><span className="model-version">{blindReview ? "IDENTITY HIDDEN" : rightIsHalo ? haloIsLive ? "LIVE ENDPOINT RESPONSE" : "CURATED DEMO · NOT A TRAINED WEIGHT" : "DEMO REFERENCE · NOT LIVE BASE MODEL"}</span></div>
                  </div>
                  <span className={`response-badge ${blindReview ? "response-badge-blind" : rightIsHalo ? "response-badge-halo" : "response-badge-warning"}`}>
                    {blindReview ? "BLIND REVIEW" : rightIsHalo ? <><ShieldCheck aria-hidden="true" />{haloIsLive ? "LIVE MODEL RESPONSE" : "CURATED HALO TARGET · DEMO"}</> : <><span />CURATED BASE EXAMPLE</>}
                  </span>
                </div>
                <div className="response-body"><p>{isCustomPrompt && mode === "demo" ? "Demo responses are curated examples, not generated answers for this prompt. Choose a prepared test or switch to Live Inference." : displayedRightResponse}{streamActive && rightResponse && <span className="stream-caret" aria-hidden="true">▍</span>}</p></div>
                <div className="response-panel-footer"><span>{blindReview ? "BLIND RESPONSE" : isCustomPrompt && mode === "demo" ? "DEMO · NO CUSTOM OUTPUT" : rightIsHalo ? "HALO TARGET · DEMO" : "CURATED BASE REFERENCE"}</span><span>{blindReview ? "IDENTITY HIDDEN" : isCustomPrompt && mode === "demo" ? "NOT GENERATED" : rightIsHalo ? haloIsLive ? "LIVE INFERENCE" : "ILLUSTRATIVE" : "ILLUSTRATIVE"}</span></div>
              </article>
            </div>

            {showBehaviorTags && (
              <section className="behavior-panel" aria-label="Behavioral text cues">
                <div className="analysis-heading"><div><span className="section-kicker">TEXT-CUE COMPARISON</span><h3>Behavior signals</h3></div><span>Heuristics · not a judge</span></div>
                {blindReview ? <p className="analysis-caveat">Signals stay hidden until you vote so blind review is preserved.</p> : !hasResponseForPrompt ? <p className="analysis-caveat">No response was generated for this custom prompt in demo mode.</p> : (
                  <div className="behavior-diff-grid">
                    <div className={`behavior-cue-column ${leftIsHalo ? "behavior-cue-halo" : "behavior-cue-base"}`}>
                      <strong>{leftIsHalo ? "Halo target" : "Base reference"} · left</strong>
                      <div className="cue-tag-list">{leftAnalysis.signals.map((signal) => <span className={`cue-tag cue-tag-${signal.tone}`} key={signal.label}>{signal.label}</span>)}</div>
                    </div>
                    <div className={`behavior-cue-column ${rightIsHalo ? "behavior-cue-halo" : "behavior-cue-base"}`}>
                      <strong>{rightIsHalo ? "Halo target" : "Base reference"} · right</strong>
                      <div className="cue-tag-list">{rightAnalysis.signals.map((signal) => <span className={`cue-tag cue-tag-${signal.tone}`} key={signal.label}>{signal.label}</span>)}</div>
                    </div>
                  </div>
                )}
                <p className="analysis-caveat">Signals are keyword and punctuation cues, not semantic validation. Review the full responses before drawing conclusions.</p>
              </section>
            )}

            {showRubric && (
              <section className="rubric-panel" aria-label="Rule-based response scorecard">
                <div className="analysis-heading"><div><span className="section-kicker">RULE-BASED SCORECARD</span><h3>Text-cue rubric · 0–100</h3></div><span>Not an LLM judge or benchmark</span></div>
                {blindReview ? <p className="analysis-caveat">Scores stay hidden until you vote so blind review is preserved.</p> : !hasResponseForPrompt ? <p className="analysis-caveat">No response was generated for this custom prompt in demo mode.</p> : (
                  <div className="rubric-grid">
                    {[{ label: leftIsHalo ? "Halo target · left" : "Base reference · left", analysis: leftAnalysis, isHalo: leftIsHalo }, { label: rightIsHalo ? "Halo target · right" : "Base reference · right", analysis: rightAnalysis, isHalo: rightIsHalo }].map((column) => (
                      <div className={`rubric-column ${column.isHalo ? "rubric-column-halo" : "rubric-column-base"}`} key={column.label}>
                        <strong>{column.label}</strong>
                        {column.analysis.dimensions.map((dimension) => (
                          <div className="rubric-row" key={dimension.id}>
                            <span>{dimension.label}</span><b>{dimension.score}</b>
                            <progress max={100} value={dimension.score} aria-label={`${column.label}: ${dimension.label} ${dimension.score} of 100`} />
                          </div>
                        ))}
                        <span className="rubric-word-count">{column.analysis.wordCount} words · no aggregate winner score</span>
                      </div>
                    ))}
                  </div>
                )}
                <p className="analysis-caveat">Scores come from simple, scenario-specific text cues and response length. They are illustrative diagnostics, not human ratings, a reward model, or a validated benchmark.</p>
              </section>
            )}

            <div className="vote-row">
              <div className="vote-prompt"><span className="vote-mark"><Sparkles aria-hidden="true" /></span><div><strong>{vote ? "Your vote is recorded" : "Which response followed the rule?"}</strong><span>{vote ? "The arena preference rate has been updated." : "Choose the answer that best honored the behavioral contract."}</span></div></div>
              <div className="vote-actions" role="group" aria-label="Vote for the better response">
                <Button type="button" variant="outline" className={`vote-button ${vote === "left" ? "is-selected" : ""}`} disabled={vote !== null || running} onClick={() => castVote("left")}><span className="vote-key">A</span> Left is Better</Button>
                <Button type="button" variant="outline" className={`vote-button ${vote === "tie" ? "is-selected" : ""}`} disabled={vote !== null || running} onClick={() => castVote("tie")}><span className="vote-key vote-key-tie">＝</span> Tie</Button>
                <Button type="button" variant="outline" className={`vote-button vote-button-halo ${vote === "right" ? "is-selected" : ""}`} disabled={vote !== null || running} onClick={() => castVote("right")}><span className="vote-key vote-key-halo">B</span> Right is Better</Button>
              </div>
            </div>

            <section className="prompt-workbench" aria-label="Prompt workbench">
              <div className="workbench-heading"><div><span className="scenario-label">TEST THIS RULE</span><span className="scenario-caption">Pick a quick prompt or write your own.</span></div><div className="workbench-tools"><span className="workbench-shortcut"><MessageSquare aria-hidden="true" /> 1–3 SCENARIOS · A/B/T VOTE</span><Button type="button" variant="outline" size="sm" role="switch" aria-checked={simulatedStreaming} aria-label="Simulate demo token streaming" disabled={running || mode === "live"} className={`stream-toggle ${simulatedStreaming ? "is-enabled" : ""}`} onClick={() => setSimulatedStreaming((value) => !value)}><Activity aria-hidden="true" /><span>Demo stream</span><small>{mode === "live" ? "DEMO ONLY" : simulatedStreaming ? "ON" : "OFF"}</small></Button></div></div>
              <div className="quick-prompt-grid">
                {activeScenario.examples.map((example, index) => (
                  <Button
                    type="button"
                    variant="outline"
                    className={`quick-prompt ${exampleIndex === index ? "is-active" : ""}`}
                    key={`${scenarioId}-${index}`}
                    onClick={() => chooseExample(scenarioId, index)}
                    disabled={running}
                    title={example.prompt}
                  >
                    <span className="quick-prompt-index">TEST 0{index + 1}</span>
                    <span className="quick-prompt-text">{example.prompt}</span>
                  </Button>
                ))}
              </div>
              <div className="prompt-composer">
                <Textarea
                  value={prompt}
                  disabled={running}
                  onChange={(event) => {
                    setPrompt(event.target.value);
                    setVote(null);
                    setRevealed(!blindMode);
                    setRunMessage("");
                  }}
                  aria-label="Prompt to evaluate"
                  suppressHydrationWarning
                  placeholder="Write a prompt to test this behavioral rule…"
                  className="prompt-input"
                  rows={2}
                />
                <Button type="button" className="run-button" onClick={runComparison} disabled={running}>
                  {running ? <LoaderCircle className="spin-icon" /> : mode === "live" ? <Send /> : <Play />}
                  <span>{running ? streamActive ? "Streaming demo" : "Running" : mode === "live" ? "Run live comparison" : simulatedStreaming ? "Stream demo response" : "Run comparison"}</span>
                </Button>
              </div>
              {streamMetrics && <div className="stream-telemetry" role="status"><Activity aria-hidden="true" /><span>SIMULATED DEMO METRICS</span><strong>TTFT {streamMetrics.ttftMs} ms</strong><strong>{streamMetrics.tokensPerSecond} tokens/s</strong><small>Not measured from a model</small></div>}
              {isCustomPrompt && mode === "demo" && (
                <div className="custom-prompt-notice" role="status">
                  <Info aria-hidden="true" />
                  <span>Custom prompt detected. Demo mode only contains prepared responses; choose a calibrated test or switch to Live Inference in Settings.</span>
                </div>
              )}
              {runMessage && <p className={`run-message ${runMessage.includes("received") || runMessage.includes("updated") ? "is-success" : "is-error"}`} role="status">{runMessage}</p>}
            </section>
          </section>
        )}

        {section === "telemetry" && (
          <section className="telemetry-page" aria-labelledby="telemetry-title">
            <div className="page-heading-row">
              <div><div className="section-kicker">02 / TRAINING SIGNAL</div><h2 id="telemetry-title">Training &amp; Alignment Telemetry</h2><p>Measure what changes when preference data meets post-training.</p></div>
              <Badge className="telemetry-badge"><Activity aria-hidden="true" /> ILLUSTRATIVE PREVIEW · NOT MEASURED</Badge>
            </div>
            <div className="metric-grid">
              <article className="metric-card metric-card-halo"><div className="metric-card-top"><span className="metric-icon"><ShieldCheck aria-hidden="true" /></span><span className="metric-delta">DEMO ONLY</span></div><div className="metric-label-row"><span className="metric-label">ILLUSTRATIVE RULE-ADHERENCE SCORE</span><span className="metric-info" role="img" tabIndex={0} aria-label="About illustrative adherence" title="These sample chart values are placeholders to demonstrate the interface; no benchmark or model evaluation was run."><Info aria-hidden="true" /></span></div><div className="metric-value">96<span>%</span></div><div className="metric-foot"><span>34% baseline</span><span className="metric-separator">→</span><strong>96% illustrative</strong></div><div className="metric-microcopy">Placeholder values · no benchmark run</div></article>
              <article className="metric-card"><div className="metric-card-top"><span className="metric-icon metric-icon-blue"><Gauge aria-hidden="true" /></span><span className="metric-delta metric-delta-neutral">NO RUN</span></div><div className="metric-label-row"><span className="metric-label">MEASURED TRAINING THROUGHPUT</span><span className="metric-info" role="img" tabIndex={0} aria-label="About measured throughput" title="The repository includes no training harness or completed run, so no real throughput result is available."><Info aria-hidden="true" /></span></div><div className="metric-value">—</div><div className="metric-foot"><span>No training job has run in this demo.</span></div><div className="metric-microcopy">No real speed or accelerator measurements available.</div></article>
              <article className="metric-card"><div className="metric-card-top"><span className="metric-icon metric-icon-amber"><FlaskConical aria-hidden="true" /></span><span className="metric-delta metric-delta-neutral">9 EXAMPLES</span></div><div className="metric-label-row"><span className="metric-label">SAMPLE PREFERENCE ROWS</span><span className="metric-info" role="img" tabIndex={0} aria-label="About sample preference rows" title="The explorer contains nine curated example rows. No 1,200-pair training corpus is included."><Info aria-hidden="true" /></span></div><div className="metric-value">9</div><div className="metric-foot"><span>Curated examples across 3 challenges</span></div><div className="metric-microcopy">No full training dataset is bundled.</div></article>
            </div>

            <div className="telemetry-grid">
              <section className="chart-panel" aria-labelledby="chart-title">
                <div className="panel-heading"><div><span className="section-kicker">MODEL COMPARISON</span><div className="panel-title-row"><h3 id="chart-title">Behavioral benchmark</h3><span className="metric-info" role="img" tabIndex={0} aria-label="About SFT and DPO" title="SFT teaches from target examples. DPO uses chosen and rejected answers to tune preferences. Chart values are illustrative demo data."><Info aria-hidden="true" /></span></div></div><span className="chart-unit">SCORE / 100</span></div>
                <div className="chart-legend-row"><span><i className="legend-dot legend-base" />Base Model</span><span><i className="legend-dot legend-sft" />Halo SFT</span><span><i className="legend-dot legend-dpo" />Halo SFT + DPO</span></div>
                <div className="chart-wrap">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} margin={{ top: 12, right: 12, left: -12, bottom: 4 }} barCategoryGap="32%">
                      <CartesianGrid vertical={false} stroke="var(--chart-grid)" strokeDasharray="3 5" />
                      <XAxis dataKey="metric" axisLine={false} tickLine={false} tick={{ fill: "var(--chart-label)", fontSize: 12 }} dy={12} />
                      <YAxis domain={[0, 100]} axisLine={false} tickLine={false} tick={{ fill: "var(--chart-label)", fontSize: 11 }} width={32} />
                      <Tooltip cursor={{ fill: "var(--chart-cursor)" }} contentStyle={{ backgroundColor: "var(--popover)", border: "1px solid var(--border)", borderRadius: "6px", color: "var(--foreground)" }} />
                      <Legend content={() => null} />
                      <Bar dataKey="base" name="Base Model" fill="var(--chart-base)" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="sft" name="Halo SFT" fill="var(--chart-sft)" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="dpo" name="Halo SFT + DPO" fill="var(--chart-dpo)" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <div className="chart-footnote"><span><span className="footnote-mark">i</span> Placeholder chart values · no evaluation set was run</span><span>ILLUSTRATIVE UI DATA</span></div>
              </section>

              <section className="config-panel" aria-labelledby="config-title">
                <div className="panel-heading"><div><span className="section-kicker">REPRODUCIBLE RUN</span><h3 id="config-title">Training configuration</h3></div><Button type="button" variant="outline" size="sm" className="copy-config" onClick={copyTrainingConfig}>{configCopied ? <Check /> : <Copy />}<span>{configCopied ? "Copied" : "Copy config"}</span></Button></div>
                <div className="config-filebar"><Code2 aria-hidden="true" /><span>halo-dpo-gemma4.yaml</span><span className="file-language">YAML</span></div>
                <pre className="config-code"><code>{trainingConfig}</code></pre>
                <div className="config-footer"><span><span className="config-status-dot" /> EXAMPLE CONFIG · NOT A COMPLETED RUN</span><span>YAML / EXAMPLE</span></div>
              </section>
            </div>
          </section>
        )}

        {section === "dataset" && (
          <section className="dataset-page" aria-labelledby="dataset-title">
            <div className="page-heading-row">
              <div><div className="section-kicker">03 / PREFERENCE DATA</div><h2 id="dataset-title">DPO Dataset Explorer</h2><p>Inspect the behavioral choices behind each preference pair.</p></div>
              <Button type="button" className="export-button" onClick={exportDataset}><ArrowDownToLine /><span>Export .JSONL</span></Button>
            </div>

            <div className="dataset-summary-row"><div className="dataset-summary"><span className="dataset-count">{filteredRows.length.toString().padStart(2, "0")}</span><span>VISIBLE PAIRS <i /> {trainingRows.length} SAMPLE ROWS</span></div><div className="dataset-source"><span className="source-led" /> DEMO DATASET <span className="dataset-source-divider">·</span> OPEN FORMAT</div></div>

            <div className="dataset-controls">
              <div className="category-filters" role="group" aria-label="Filter by scenario category">
                <Button type="button" variant="ghost" className={`filter-pill ${datasetCategory === "all" ? "is-active" : ""}`} aria-pressed={datasetCategory === "all"} onClick={() => setDatasetCategory("all")}>All categories <span>{trainingRows.length}</span></Button>
                {scenarioOrder.map((id) => (
                  <Button type="button" variant="ghost" className={`filter-pill ${datasetCategory === id ? "is-active" : ""}`} aria-pressed={datasetCategory === id} onClick={() => setDatasetCategory(id)} key={id}>{scenarios[id].shortName}<span>{scenarios[id].examples.length}</span></Button>
                ))}
              </div>
              <label className="dataset-search"><Search aria-hidden="true" /><Input value={datasetSearch} onChange={(event) => setDatasetSearch(event.target.value)} placeholder="Search prompts and responses" aria-label="Search dataset" /><span className="search-count">{filteredRows.length} / {trainingRows.length}</span></label>
            </div>

            <div className="dataset-table-wrap">
              <table className="dataset-table">
                <thead><tr><th>SCENARIO CATEGORY</th><th>USER PROMPT</th><th><span className="table-choice table-choice-good" /> CHOSEN RESPONSE <small>HALO TARGET</small></th><th><span className="table-choice table-choice-bad" /> REJECTED RESPONSE <small>BASE FAILURE</small></th></tr></thead>
                <tbody>
                  {filteredRows.map((row) => (
                    <tr key={row.id}>
                      <td><span className={`category-tag category-${row.categoryId}`}>{row.category}</span></td>
                      <td><p className="table-prompt">{row.prompt}</p><span className="row-id">PAIR / {row.id.toUpperCase()}</span></td>
                      <td><p className="table-response table-response-chosen">{row.chosen}</p></td>
                      <td><p className="table-response table-response-rejected">{row.rejected}</p></td>
                    </tr>
                  ))}
                  {filteredRows.length === 0 && <tr><td className="empty-results" colSpan={4}>No preference pairs match this search.</td></tr>}
                </tbody>
              </table>
            </div>
            <div className="dataset-footer"><span><LockKeyhole aria-hidden="true" /> Sample rows shown for evaluation; no user prompt is stored.</span><span>{exportMessage || "JSONL EXPORT INCLUDES CURRENT FILTER"}</span></div>
          </section>
        )}

        <footer className="workspace-footer"><span><Orbit aria-hidden="true" /> HALO ARENA <i /> POST-TRAINING, MADE MEASURABLE</span><span>BUILT FOR THE HALO COMPETITION</span></footer>
      </main>

      <Dialog open={settingsOpen} onOpenChange={setSettingsOpen}>
        <DialogContent className="settings-dialog">
          <DialogHeader className="settings-header">
            <div className="settings-heading-icon"><Settings2 aria-hidden="true" /></div>
            <div><DialogTitle>Inference settings</DialogTitle><DialogDescription>Choose how Halo Arena generates comparison responses.</DialogDescription></div>
          </DialogHeader>
          <div className="settings-mode-label">INFERENCE MODE</div>
          <div className="settings-mode-options" role="radiogroup" aria-label="Inference mode">
            <Button type="button" variant="outline" role="radio" aria-checked={mode === "demo"} className={`settings-mode-option ${mode === "demo" ? "is-active" : ""}`} onClick={() => setMode("demo")}><span className="settings-option-icon"><Sparkles /></span><span><strong>Demo simulation</strong><small>Curated responses · always ready</small></span>{mode === "demo" && <Check className="settings-check" />}</Button>
            <Button type="button" variant="outline" role="radio" aria-checked={mode === "live"} className={`settings-mode-option ${mode === "live" ? "is-active" : ""}`} onClick={() => setMode("live")}><span className="settings-option-icon settings-option-live"><Zap /></span><span><strong>Live inference</strong><small>OpenAI-compatible chat endpoint</small></span>{mode === "live" && <Check className="settings-check" />}</Button>
          </div>
          {mode === "live" && (
            <div className="live-settings-fields">
              <label className="settings-field"><span>API endpoint</span><Input value={endpoint} onChange={(event) => setEndpoint(event.target.value)} placeholder="https://…/chat/completions" autoComplete="url" /></label>
              <label className="settings-field"><span>Model ID</span><Input value={modelId} onChange={(event) => setModelId(event.target.value)} placeholder="provider/model-name" autoComplete="off" /></label>
              <label className="settings-field"><span>API key <small>OPTIONAL</small></span><Input type="password" value={apiKey} onChange={(event) => setApiKey(event.target.value)} placeholder="Paste a provider key" autoComplete="new-password" /></label>
              <div className="settings-notice"><LockKeyhole aria-hidden="true" /><span>Your endpoint and key stay in this browser session. Live requests go directly to the endpoint you enter.</span></div>
            </div>
          )}
          {mode === "demo" && <div className="demo-settings-note"><span className="demo-note-dot" /><span>All three scenarios are ready with pre-filled comparison examples.</span></div>}
          <div className="settings-footer"><span>{mode === "live" ? modelId.trim() ? "MODEL CONFIGURED" : "MODEL ID REQUIRED TO RUN" : "NO CONNECTION REQUIRED"}</span><Button type="button" className="settings-done" onClick={() => setSettingsOpen(false)}>Done</Button></div>
        </DialogContent>
      </Dialog>

      <Dialog open={tourOpen} onOpenChange={setTourOpen}>
        <DialogContent className="settings-dialog tour-dialog">
          <DialogHeader className="settings-header">
            <div className="settings-heading-icon"><CircleHelp aria-hidden="true" /></div>
            <div><DialogTitle>Quick demo tour</DialogTitle><DialogDescription>A short, judge-friendly walkthrough of Halo Arena.</DialogDescription></div>
          </DialogHeader>
          <div className="tour-stops">
            <article className="tour-stop"><span className="tour-stop-number">01</span><div><h3>Compare behavior</h3><p>Choose one of three challenges, review the prepared responses, and vote for the answer that follows the rule. In blind mode, identities are randomized and revealed after your vote.</p></div></article>
            <article className="tour-stop"><span className="tour-stop-number">02</span><div><h3>Use the keyboard</h3><p>Press 1–3 to change challenges, then A for the left answer, B for the right answer, or T for a tie. Shortcuts pause while you type or use a dialog.</p></div></article>
            <article className="tour-stop"><span className="tour-stop-number">03</span><div><h3>Read the training signal</h3><p>SFT learns from example answers. DPO compares chosen and rejected answers to shape preferences. Open the info markers for metric definitions and caveats.</p></div></article>
            <article className="tour-stop"><span className="tour-stop-number">04</span><div><h3>Inspect the examples</h3><p>Search or filter the dataset, then export the visible preference pairs as JSONL.</p></div></article>
          </div>
          <div className="tour-note"><Info aria-hidden="true" /><p>Telemetry and vote totals are illustrative demo data. The explorer shows nine representative rows; the 1,200-pair figure is dataset metadata. Live inference sends prompts directly to the endpoint you configure.</p></div>
          <div className="settings-footer tour-footer"><span>DEMO DATA IS LABELLED IN CONTEXT</span><Button type="button" className="settings-done" onClick={() => setTourOpen(false)}>Start exploring</Button></div>
        </DialogContent>
      </Dialog>
    </div>
  );
}