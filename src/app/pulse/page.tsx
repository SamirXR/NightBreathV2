import type { Metadata } from "next";

import { CanadaPulseExperience } from "@/components/live/canada-pulse-experience";

export const metadata: Metadata = {
  title: "Canada Pulse | NightBreath",
  description:
    "Real-time nighttime climate stress pulse across the top 10 Canadian population centres using free public APIs.",
};

export default function PulsePage() {
  return <CanadaPulseExperience />;
}
