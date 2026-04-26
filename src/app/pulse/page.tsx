import type { Metadata } from "next";

import { GlobalPulseExperience } from "@/components/live/global-pulse-experience";

export const metadata: Metadata = {
  title: "Global Pulse | NightBreath",
  description:
    "Real-time nighttime climate stress pulse across the top 10 global vulnerability hotspots using free public APIs.",
};

export default function PulsePage() {
  return <GlobalPulseExperience />;
}
