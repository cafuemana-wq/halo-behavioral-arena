# Halo Arena — Behavioral Post-Training Studio

## Build
- Replace the home-page placeholder with a responsive, dark developer-grade arena using semantic design tokens and the Halo name and competition badge.
- Add three working views: side-by-side scenario comparisons with blind mode, quick prompts and preference voting; training telemetry with comparison charts and a copyable YAML configuration; and a searchable/filterable preference dataset with JSONL export.
- Add settings for demo simulation and configurable OpenAI-compatible live inference (endpoint, model ID, and an API key held only in the browser).
- Keep the scenarios, sample comparisons, charts, config and dataset useful immediately without setup; provide clear loading and error feedback for live requests.

## Technical details
- Implement the experience on the existing TanStack Start home route; use local React state and browser-only requests, with no database or server-side secret handling.
- Define the dark palette, typography and reusable visual tokens in `src/styles.css`; use existing UI controls and icon/chart packages.
- Update route-specific page metadata, document the client-side demo/live boundary in `AGENTS.md`, and run the existing routing test plus interaction checks.
