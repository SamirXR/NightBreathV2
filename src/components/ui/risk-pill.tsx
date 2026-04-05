import clsx from "clsx";

import { getRiskTier, getRiskTierMeta } from "@/lib/nhvi";

interface RiskPillProps {
  score: number;
}

export function RiskPill({ score }: RiskPillProps) {
  const tier = getRiskTier(score);
  const meta = getRiskTierMeta(tier);

  return (
    <span
      className={clsx(
        "inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em]",
        tier === "Low Risk" && "border-cyan-300/60 bg-cyan-400/10 text-cyan-200",
        tier === "Moderate" && "border-amber-300/60 bg-amber-400/10 text-amber-200",
        tier === "High Risk" && "border-orange-400/70 bg-orange-500/10 text-orange-200",
        tier === "Critical" && "border-red-400/70 bg-red-500/10 text-red-200",
      )}
      style={{ boxShadow: meta.pulse ? "0 0 24px rgba(239, 68, 68, 0.32)" : "none" }}
    >
      <span
        className={clsx(
          "h-2 w-2 rounded-full",
          tier === "Low Risk" && "bg-cyan-300",
          tier === "Moderate" && "bg-amber-300",
          tier === "High Risk" && "bg-orange-300",
          tier === "Critical" && "bg-red-400 animate-pulse",
        )}
      />
      {tier}
    </span>
  );
}
