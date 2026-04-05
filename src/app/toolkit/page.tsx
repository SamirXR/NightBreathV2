import type { Metadata } from "next";

import { ToolkitExperience } from "@/components/toolkit/toolkit-experience";

export const metadata: Metadata = {
  title: "Night Cooling Toolkit | NightBreath",
  description:
    "Interactive intervention explorer with Two-Eyed Seeing design and neighborhood cooling plans.",
};

export default function ToolkitPage() {
  return <ToolkitExperience />;
}
