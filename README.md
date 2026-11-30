# Halo Arena

A blind, side-by-side evaluation studio for comparing model behaviour, built for the **White Circle Halo post-training competition**.

**Live demo:** https://halo-screenshot-showdown.lovable.app

Halo Arena lets you put two model responses side by side without knowing which model wrote which, vote for the better one, and export your votes as preference data in the format Halo's post-training recipes expect (`prompt` / `chosen` / `rejected`).

## What it does

- **Blind comparisons.** Each challenge shows two responses (A and B). Model placement is randomised for every comparison, and the identity mapping is kept through voting, so the judge never knows which model is which.
- **Voting.** Pick A, B or Tie. Keyboard shortcuts: `A` / `B` / `T` to vote, `1` / `2` / `3` to choose a challenge.
- **Quick prompts and scenarios.** Calibrated example challenges to try right away.
- **Live inference (optional).** Point the arena at your own OpenAI-compatible endpoint. Endpoint credentials stay in browser memory and are sent only to the endpoint you configure, never to a server or to storage.
- **Telemetry view.** Charts and a copyable training config, with an explanation of each metric for judges.
- **Dataset export.** A searchable view of the collected pairs and a one-click JSONL export ready for DPO / SMPO / KTO-style preference training with Halo.
- **Guided tour.** A short, accessible walkthrough of the demo.

## Honest caveats

- In **demo mode**, the responses are a small set of hand-written example pairs and the telemetry figures are **illustrative**. They show how the arena works; they are not benchmark results.
- The behaviour scoring in the interface is a simple, browser-side text-cue heuristic. It is a diagnostic aid, **not a model evaluator**.
- No model has been trained with this repository yet. Real results will come from a training run on the exported preference data.

## How it connects to Halo

1. Judges (or domain experts) vote on blind pairs in the arena.
2. Votes are exported as JSONL: `{"prompt": ..., "chosen": ..., "rejected": ...}`.
3. That file feeds a Halo preference-training config (for example, the official SMPO example for Qwen3.5-9B).
4. The trained model goes back into the arena for another blind round.

## Tech stack

- [TanStack Start](https://tanstack.com/start) + React + TypeScript
- Vite, Tailwind CSS, shadcn/ui components
- Vitest for tests
- Built and hosted with [Lovable](https://lovable.dev)

## Run locally

You need Node.js (or Bun).

```sh
git clone https://github.com/cafuemana-wq/halo-behavioral-arena.git
cd halo-behavioral-arena
npm install
npm run dev
```

Other scripts:

```sh
npm run build    # production build
npm run test     # run tests
npm run lint     # lint
```

## Project structure

```
src/
  components/   UI components (arena, voting, telemetry, export)
  routes/       app pages
  lib/          scoring heuristics, data and export helpers
  hooks/        React hooks
  test/         tests
roadmap.md      what is done and what is next
```

## Roadmap

See [roadmap.md](roadmap.md).

## Author

David Cafumana, founder of [OUVEE](https://ouvee.online), Luanda, Angola.
