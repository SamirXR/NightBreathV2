import type { Metadata } from "next";

import { NightMapLazy } from "@/components/map/night-map-lazy";

export const metadata: Metadata = {
  title: "Night Heat Vulnerability Map | NightBreath",
  description:
    "Interactive Toronto nighttime heat vulnerability map with equity overlays and intervention simulation.",
};

export default function MapPage() {
  return <NightMapLazy />;
}
