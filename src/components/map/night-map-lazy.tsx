"use client";

import dynamic from "next/dynamic";

const NightMapExperience = dynamic(
  () => import("@/components/map/night-map-experience").then((module) => module.NightMapExperience),
  {
    ssr: false,
    loading: () => (
      <main className="py-20 text-center text-slate-300">
        <p className="font-display text-2xl text-white">Loading Night Heat Map...</p>
      </main>
    ),
  },
);

export function NightMapLazy() {
  return <NightMapExperience />;
}
