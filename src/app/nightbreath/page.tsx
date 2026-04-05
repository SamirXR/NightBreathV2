import type { Metadata } from "next";

import NightbreathExperience from "@/components/nightbreath/NightbreathExperience";
import { getNightbreathDataset } from "@/lib/nightbreath/build-dataset";

export const metadata: Metadata = {
  title: "NightBreath Signals | NightBreath",
  description:
    "NightBreath Signals fuses NASA POWER, NASA GIBS, NASA EONET, NASA CMR, and Open-Meteo feeds to monitor nocturnal heat risk and equity exposure.",
};

export default async function NightbreathPage() {
  const dataset = await getNightbreathDataset();

  return (
    <div className="relative left-1/2 right-1/2 w-screen -translate-x-1/2">
      <NightbreathExperience dataset={dataset} />
    </div>
  );
}
