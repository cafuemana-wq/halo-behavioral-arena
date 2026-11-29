import { createFileRoute } from "@tanstack/react-router";

import { HaloArena } from "@/components/halo-arena";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Halo Arena — Behavioral Post-Training Studio" },
      {
        name: "description",
        content:
          "Compare raw and Halo post-trained language models across negotiation, tutoring, and plain-language reasoning challenges.",
      },
      { property: "og:title", content: "Halo Arena — Behavioral Post-Training Studio" },
      {
        property: "og:description",
        content:
          "Evaluate behavioral alignment with side-by-side model comparisons, training telemetry, and preference data.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return <HaloArena />;
}
