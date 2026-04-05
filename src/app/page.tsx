import type { Metadata } from "next";

import { HomeExperience } from "@/components/home/home-experience";

export const metadata: Metadata = {
  title: "NightBreath | Climate Heat Justice",
  description:
    "NightBreath makes nighttime heat vulnerability visible and actionable through live Canada pulse monitoring, map, dashboard, toolkit, and PDF briefs.",
};

export default function Home() {
  return <HomeExperience />;
}
