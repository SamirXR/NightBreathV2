import type { Metadata } from "next";

import { HomeExperience } from "@/components/home/home-experience";

export const metadata: Metadata = {
  title: "NightBreath | Climate Heat Justice",
  description:
    "NightBreath makes nighttime heat vulnerability visible and actionable through global live pulse monitoring, map intelligence, toolkit planning, and PDF briefs.",
};

export default function Home() {
  return <HomeExperience />;
}
