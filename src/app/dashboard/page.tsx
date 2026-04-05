import type { Metadata } from "next";

import { DashboardExperience } from "@/components/dashboard/dashboard-experience";

export const metadata: Metadata = {
  title: "NHVI Dashboard | NightBreath",
  description:
    "Data story and analytics dashboard for the Night Heat Vulnerability Index across Toronto neighborhoods.",
};

export default function DashboardPage() {
  return <DashboardExperience />;
}
