"use client";

import { motion } from "framer-motion";
import {
  Activity,
  ArrowRight,
  ChartNoAxesCombined,
  Globe,
  HeartPulse,
  Map,
  MoonStar,
  Sparkles,
  Trees,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";

import { ContextualAiDrawer, type ContextualAiRequest } from "@/components/ui/contextual-ai-drawer";
import { CountUp } from "@/components/ui/count-up";

const PARTICLE_COLORS = [
  "rgba(14, 165, 233, 0.5)",
  "rgba(245, 158, 11, 0.5)",
  "rgba(244, 63, 94, 0.45)",
  "rgba(168, 85, 247, 0.4)",
  "rgba(34, 211, 238, 0.45)",
];

// Deterministic pseudo-random values so SSR and client match
function seededValues(count: number) {
  const out: { size: number; left: number; delay: number; duration: number; color: string; blur: number }[] = [];
  for (let i = 0; i < count; i++) {
    const seed = ((i * 2654435761) >>> 0) / 4294967296; // Knuth multiplicative hash
    const seed2 = (((i + 7) * 2246822519) >>> 0) / 4294967296;
    const seed3 = (((i + 13) * 3266489917) >>> 0) / 4294967296;
    out.push({
      size: 3 + seed * 6,
      left: seed2 * 100,
      delay: seed * 8,
      duration: 6 + seed3 * 8,
      color: PARTICLE_COLORS[i % PARTICLE_COLORS.length],
      blur: 1 + seed2 * 2,
    });
  }
  return out;
}

const heroParticles = seededValues(32);

const reveal = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 },
};

export function HomeExperience() {
  const [aiRequest, setAiRequest] = useState<ContextualAiRequest | null>(null);
  const homeAiContext = {
    mission: "Nighttime heat justice and operational adaptation planning",
    products: ["Night Signals", "Global Pulse", "Night Heat Map", "Cooling Toolkit", "Sources Registry"],
    designLenses: ["Equity and Justice", "Practicality", "Two-Eyed Seeing", "Systems Thinking"],
    urgencySignals: {
      nightWarmingMultiplier: 2,
      mortalityTiming: "nocturnal",
      urbanAmplification: "high",
    },
    pilotFramework: {
      timelineDays: 90,
      phases: ["0-30: community + data baseline", "31-60: rapid pilot actions", "61-90: evaluation + scale plan"],
      impactCommitments: [
        "Direct >=70% of immediate interventions to highest-NHVI quartile neighborhoods",
        "Reduce alert-to-outreach activation lag to under 45 minutes",
        "Publish neighborhood-level uncertainty and data freshness notes with every brief",
      ],
    },
  };

  const pilotMilestones = [
    {
      window: "Days 0-30",
      title: "Baseline and Governance Setup",
      details:
        "Create a neighborhood heat equity cell with municipal staff, community organizations, and resident advisors to validate local risk maps.",
      output: "Deliverable: baseline heat-risk register + outreach protocol.",
    },
    {
      window: "Days 31-60",
      title: "Rapid Intervention Sprint",
      details:
        "Run overnight check-ins, cooling-site wayfinding, and low-cost home cooling supports in highest-burden blocks identified by NHVI.",
      output: "Deliverable: weekly operations tracker + issue escalation log.",
    },
    {
      window: "Days 61-90",
      title: "Measure, Adjust, Scale",
      details:
        "Compare pilot outcomes against baseline, tune intervention sequencing, and publish a policy-ready scale plan for the next season.",
      output: "Deliverable: public pilot report + 12-month investment roadmap.",
    },
  ];

  const impactCommitments = [
    {
      metric: "Exposure Reduction",
      target: "Pilot target: 0.6-1.2C modeled nighttime improvement in priority blocks.",
    },
    {
      metric: "Equity Allocation",
      target: "Pilot target: >=70% of direct resources allocated to highest-NHVI quartile neighborhoods.",
    },
    {
      metric: "Response Operations",
      target: "Pilot target: alert-to-outreach activation in under 45 minutes during extreme nights.",
    },
    {
      metric: "Community Co-Governance",
      target: "Pilot target: at least 4 resident and Indigenous-informed co-design sessions each quarter.",
    },
    {
      metric: "Cooling Access",
      target: "Pilot target: measurable increase in overnight cooling-site utilization in high-risk zones.",
    },
    {
      metric: "Evidence Transparency",
      target: "Pilot target: every brief includes confidence bounds, data freshness, and assumptions.",
    },
  ];

  const systemSafeguards = [
    {
      title: "Anti-Displacement Guardrail",
      note: "Pair cooling upgrades with tenant-protection and anti-displacement policy triggers to prevent climate gentrification.",
    },
    {
      title: "Two-Eyed Governance",
      note: "Require interventions to pass both scientific validity checks and place-based knowledge review before deployment.",
    },
    {
      title: "Trade-Off Disclosure",
      note: "Report energy, biodiversity, and cost trade-offs alongside every recommendation to avoid single-metric optimization.",
    },
  ];

  return (
    <main className="space-y-12 pb-16 pt-8 md:space-y-16">
      <motion.section
        initial="hidden"
        animate="visible"
        variants={reveal}
        transition={{ duration: 0.65, ease: "easeOut" }}
        className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-[radial-gradient(circle_at_15%_15%,rgba(251,191,36,0.2),transparent_35%),radial-gradient(circle_at_85%_15%,rgba(236,72,153,0.15),transparent_35%),radial-gradient(circle_at_50%_70%,rgba(14,165,233,0.22),transparent_52%),#05070f] p-8 md:p-12"
      >
        {/* Sweep gradient */}
        <div className="absolute inset-0 bg-[linear-gradient(120deg,transparent_0%,rgba(14,165,233,0.08)_35%,transparent_80%)]" />

        {/* Heat particle field */}
        <div className="hero-particles">
          {heroParticles.map((p, i) => (
            <div
              key={i}
              className="hero-particle"
              style={{
                width: p.size,
                height: p.size,
                left: `${p.left}%`,
                bottom: "0%",
                background: `radial-gradient(circle, ${p.color}, transparent)`,
                animationDuration: `${p.duration}s`,
                animationDelay: `${p.delay}s`,
                filter: `blur(${p.blur}px)`,
              }}
            />
          ))}
        </div>

        <div className="relative z-10 max-w-4xl space-y-6">
          <p className="nb-kicker">Climate Intelligence Platform</p>

          <motion.h1
            className="font-display text-4xl font-semibold tracking-tight text-white md:text-6xl"
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.15 }}
          >
            Climate change kills at night.
            <motion.span
              className="block text-cyan-200"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.4 }}
            >
              Who gets to sleep cool is a justice question.
            </motion.span>
          </motion.h1>

          <motion.p
            className="max-w-3xl text-base leading-relaxed text-slate-200 md:text-lg"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.6 }}
          >
            NightBreath reveals a hidden urban emergency: nighttime minimum temperatures are rising faster than
            daytime highs, and the first neighborhoods to lose safe sleep are overwhelmingly low-income,
            racialized, and historically marginalized.
          </motion.p>

          <motion.p
            className="text-xs uppercase tracking-[0.14em] text-cyan-100/85"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.75 }}
          >
            Double-click major insight sections to open a contextual AI assistant on the right.
          </motion.p>

          <motion.div
            className="flex flex-wrap gap-3"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.85 }}
          >
            <Link href="/nightbreath" className="nb-primary-btn">
              Open night signals <ArrowRight size={15} />
            </Link>
            <Link href="/map" className="nb-primary-btn">
              Explore the map <ArrowRight size={15} />
            </Link>
            <Link href="/pulse" className="nb-secondary-btn">
              Open live global pulse
            </Link>
            <Link href="/toolkit" className="nb-secondary-btn">
              Build an intervention plan
            </Link>
          </motion.div>
        </div>
      </motion.section>

      <motion.section
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: "-100px" }}
        variants={reveal}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="nb-card space-y-5"
      >
        <div>
          <p className="nb-kicker">The Invisible Crisis</p>
          <h2 className="font-display text-3xl font-semibold text-white">Why nighttime heat is a public health emergency</h2>
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <article className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Night warming speed</p>
            <p className="mt-2 text-4xl font-semibold text-orange-200">
              <CountUp value={2} decimals={1} suffix="x" />
            </p>
            <p className="mt-2 text-sm text-slate-300">Nighttime warming outpaces daytime in urban systems.</p>
            <p className="mt-2 text-xs text-slate-500">Zhao et al. 2014</p>
          </article>

          <article className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Consecutive hot nights risk</p>
            <p className="mt-2 text-4xl font-semibold text-red-200">
              <CountUp value={3.5} decimals={1} suffix=" nights" />
            </p>
            <p className="mt-2 text-sm text-slate-300">Organ system strain compounds rapidly after repeated non-recovery nights.</p>
            <p className="mt-2 text-xs text-slate-500">Mora et al. 2017</p>
          </article>

          <article className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Heat mortality timing</p>
            <p className="mt-2 text-4xl font-semibold text-amber-100">Nocturnal</p>
            <p className="mt-2 text-sm text-slate-300">Most heat deaths occur overnight and in the early morning period.</p>
            <p className="mt-2 text-xs text-slate-500">Murage et al. 2017</p>
          </article>

          <article className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Urban attribution</p>
            <p className="mt-2 text-4xl font-semibold text-cyan-100">High</p>
            <p className="mt-2 text-sm text-slate-300">Urban form materially amplifies mortality in heat events.</p>
            <p className="mt-2 text-xs text-slate-500">Heaviside et al. 2017</p>
          </article>
        </div>
      </motion.section>

      <motion.section
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: "-120px" }}
        variants={reveal}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="nb-card space-y-5"
        onDoubleClick={() => {
          setAiRequest({
            mode: "home",
            title: "Platform Architecture Assistant",
            subtitle: "Explains how the full NightBreath toolchain works together and what to prioritize.",
            context: {
              ...homeAiContext,
              widgetType: "tool-architecture",
              toolLinks: [
                { name: "Night Signals", href: "/nightbreath" },
                { name: "Global Pulse", href: "/pulse" },
                { name: "Night Heat Map", href: "/map" },
                { name: "Cooling Toolkit", href: "/toolkit" },
                { name: "Sources", href: "/sources" },
              ],
            },
            defaultQuestion:
              "Explain how these five tools should be used together in a real-world operational workflow.",
            suggestions: [
              "What is the best sequence for using these tools in an emergency?",
              "Which pages are most useful for policy leaders vs operations teams?",
              "How should this architecture be explained to stakeholders?",
              "What are the key strengths and current limitations?",
            ],
          });
        }}
      >
        <div>
          <p className="nb-kicker">Our Five Tools</p>
          <h2 className="font-display text-3xl font-semibold text-white">Live pulse, NASA signals, map, index, and action engine</h2>
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
          <Link href="/nightbreath" className="group rounded-2xl border border-white/10 bg-white/[0.03] p-5 transition hover:border-orange-300/35 hover:bg-orange-500/10">
            <MoonStar size={22} className="text-orange-200" />
            <h3 className="mt-3 font-display text-xl font-semibold text-white">Night Signals</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              NASA and Open-Meteo fused trends for nocturnal warming, event watch, and layer-ready evidence.
            </p>
            <p className="mt-4 inline-flex items-center gap-2 text-sm text-orange-200">
              Open signals <ArrowRight size={14} className="transition group-hover:translate-x-0.5" />
            </p>
          </Link>

          <Link href="/pulse" className="group rounded-2xl border border-white/10 bg-white/[0.03] p-5 transition hover:border-rose-300/35 hover:bg-rose-500/10">
            <Activity size={22} className="text-rose-200" />
            <h3 className="mt-3 font-display text-xl font-semibold text-white">Global Pulse</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              Real-time free-API monitoring across top global vulnerability hotspots with thermal stress ranking.
            </p>
            <p className="mt-4 inline-flex items-center gap-2 text-sm text-rose-200">
              Open pulse <ArrowRight size={14} className="transition group-hover:translate-x-0.5" />
            </p>
          </Link>

          <Link href="/map" className="group rounded-2xl border border-white/10 bg-white/[0.03] p-5 transition hover:border-cyan-300/35 hover:bg-cyan-500/10">
            <Map size={22} className="text-cyan-200" />
            <h3 className="mt-3 font-display text-xl font-semibold text-white">Night Heat Map</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              Block-level nighttime vulnerability with interactive justice overlays and intervention simulation.
            </p>
            <p className="mt-4 inline-flex items-center gap-2 text-sm text-cyan-200">
              Open map <ArrowRight size={14} className="transition group-hover:translate-x-0.5" />
            </p>
          </Link>

          <Link href="/sources" className="group rounded-2xl border border-white/10 bg-white/[0.03] p-5 transition hover:border-violet-300/35 hover:bg-violet-500/10">
            <ChartNoAxesCombined size={22} className="text-violet-200" />
            <h3 className="mt-3 font-display text-xl font-semibold text-white">Sources Registry</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              Audit every scientific reference, API, and methodology input used across the platform.
            </p>
            <p className="mt-4 inline-flex items-center gap-2 text-sm text-violet-200">
              Open sources <ArrowRight size={14} className="transition group-hover:translate-x-0.5" />
            </p>
          </Link>

          <Link href="/toolkit" className="group rounded-2xl border border-white/10 bg-white/[0.03] p-5 transition hover:border-amber-300/35 hover:bg-amber-500/10">
            <Sparkles size={22} className="text-amber-200" />
            <h3 className="mt-3 font-display text-xl font-semibold text-white">Cooling Toolkit</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              Time-phased interventions from this week to infrastructure, with Two-Eyed Seeing integration.
            </p>
            <p className="mt-4 inline-flex items-center gap-2 text-sm text-amber-200">
              Open toolkit <ArrowRight size={14} className="transition group-hover:translate-x-0.5" />
            </p>
          </Link>
        </div>
      </motion.section>

      <motion.section
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: "-120px" }}
        variants={reveal}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="nb-card space-y-5"
        onDoubleClick={() => {
          setAiRequest({
            mode: "home",
            title: "90-Day Delivery Assistant",
            subtitle: "Converts milestones, commitments, and safeguards into an executable delivery plan.",
            context: {
              ...homeAiContext,
              widgetType: "operational-accountability",
              pilotMilestones,
              impactCommitments,
              systemSafeguards,
            },
            defaultQuestion:
              "Turn this accountability section into a practical 90-day execution and governance checklist.",
            suggestions: [
              "What should teams do in the first 30 days?",
              "Which metrics are most important for proving impact?",
              "What governance risks should we watch from day one?",
              "Draft a concise accountability briefing from this section.",
            ],
          });
        }}
      >
        <div>
          <p className="nb-kicker">Operational Accountability</p>
          <h2 className="font-display text-3xl font-semibold text-white">How this becomes real in 90 days</h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-300 md:text-base">
            NightBreath is designed to be judged on implementation evidence, not interface polish. These milestones,
            targets, and safeguards define what success means in a real municipal-community pilot.
          </p>
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          {pilotMilestones.map((milestone) => (
            <article key={milestone.window} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <p className="text-xs uppercase tracking-[0.2em] text-slate-400">{milestone.window}</p>
              <h3 className="mt-2 font-display text-xl font-semibold text-white">{milestone.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">{milestone.details}</p>
              <p className="mt-3 text-xs text-cyan-200">{milestone.output}</p>
            </article>
          ))}
        </div>

        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Pilot scorecard targets</p>
          <div className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {impactCommitments.map((commitment) => (
              <article key={commitment.metric} className="rounded-xl border border-cyan-300/20 bg-cyan-500/10 p-3">
                <p className="text-sm font-semibold text-cyan-100">{commitment.metric}</p>
                <p className="mt-2 text-xs leading-relaxed text-cyan-100/90">{commitment.target}</p>
              </article>
            ))}
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          {systemSafeguards.map((safeguard) => (
            <article key={safeguard.title} className="rounded-xl border border-amber-300/25 bg-amber-500/10 p-3">
              <p className="text-sm font-semibold text-amber-100">{safeguard.title}</p>
              <p className="mt-2 text-xs leading-relaxed text-amber-100/90">{safeguard.note}</p>
            </article>
          ))}
        </div>
      </motion.section>

      <motion.section
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: "-120px" }}
        variants={reveal}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="nb-card space-y-5"
      >
        <div>
          <p className="nb-kicker">Implementation Readiness</p>
          <h2 className="font-display text-3xl font-semibold text-white">Built for deployment, governance, and public communication</h2>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <article className="rounded-2xl border border-cyan-300/20 bg-cyan-500/10 p-4">
            <p className="text-xs uppercase tracking-[0.2em] text-cyan-200">Execution speed</p>
            <p className="mt-2 text-lg font-semibold text-cyan-100">Rapid demo-ready architecture</p>
            <p className="mt-2 text-sm leading-relaxed text-cyan-100/90">
              Single URL with live pulse, map, signals, toolkit, and source audit. Fast to explain under pressure.
            </p>
          </article>

          <article className="rounded-2xl border border-violet-300/20 bg-violet-500/10 p-4">
            <p className="text-xs uppercase tracking-[0.2em] text-violet-200">Decision support</p>
            <p className="mt-2 text-lg font-semibold text-violet-100">Supports executive brief + narrative flow</p>
            <p className="mt-2 text-sm leading-relaxed text-violet-100/90">
              PDF brief export, visual evidence layers, and phased implementation story are built-in.
            </p>
          </article>

          <article className="rounded-2xl border border-amber-300/20 bg-amber-500/10 p-4">
            <p className="text-xs uppercase tracking-[0.2em] text-amber-200">Systems alignment</p>
            <p className="mt-2 text-lg font-semibold text-amber-100">Covers all 4 themes + 4 lenses</p>
            <p className="mt-2 text-sm leading-relaxed text-amber-100/90">
              Adaptation, collective action, climate tech, and systems outcomes with equity-first Two-Eyed Seeing.
            </p>
          </article>
        </div>
      </motion.section>

      <motion.section
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: "-120px" }}
        variants={reveal}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="nb-card space-y-5"
      >
        <div>
          <p className="nb-kicker">Our Approach</p>
          <h2 className="font-display text-3xl font-semibold text-white">Four design lenses for climate operations</h2>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <article className="rounded-2xl border border-violet-300/20 bg-violet-500/10 p-5">
            <div className="inline-flex items-center gap-2 text-violet-200">
              <Users size={15} />
              <p className="text-xs uppercase tracking-[0.2em]">Equity and Justice</p>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-violet-100/90">
              Night heat maps onto racial and economic segregation. We prioritize interventions where NHVI is
              highest and frame cool sleep as a right, not a luxury.
            </p>
          </article>

          <article className="rounded-2xl border border-cyan-300/20 bg-cyan-500/10 p-5">
            <div className="inline-flex items-center gap-2 text-cyan-200">
              <HeartPulse size={15} />
              <p className="text-xs uppercase tracking-[0.2em]">Practicality</p>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-cyan-100/90">
              Action starts this week with mutual aid and cool-sleep protocols, then scales to roofs, trees,
              and infrastructure pilots that can launch with low-cost sensor kits.
            </p>
          </article>

          <article className="rounded-2xl border border-amber-300/20 bg-amber-500/10 p-5">
            <div className="inline-flex items-center gap-2 text-amber-200">
              <Trees size={15} />
              <p className="text-xs uppercase tracking-[0.2em]">Two-Eyed Seeing</p>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-amber-100/90">
              Persian badgir, courtyard cooling, stepwell refuge design, and Aboriginal thermal landscape reading
              are treated as advanced engineering knowledge alongside climate science.
            </p>
          </article>

          <article className="rounded-2xl border border-emerald-300/20 bg-emerald-500/10 p-5">
            <div className="inline-flex items-center gap-2 text-emerald-200">
              <Globe size={15} />
              <p className="text-xs uppercase tracking-[0.2em]">Systems Thinking</p>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-emerald-100/90">
              Night cooling intersects public health, housing justice, urban forestry, energy poverty,
              biodiversity, infrastructure, and policy. We model interventions as linked system levers.
            </p>
          </article>
        </div>
      </motion.section>

      <motion.section
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: "-120px" }}
        variants={reveal}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="grid gap-5 md:grid-cols-[1fr_1fr]"
      >
        <article className="nb-card">
          <p className="nb-kicker">About</p>
          <h2 className="font-display text-3xl font-semibold text-white">NightBreath</h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-300">
            Built for municipalities, nonprofits, and response coalitions that need neighborhood-level heat
            intelligence and clear implementation pathways.
          </p>
          <p className="mt-3 text-sm leading-relaxed text-slate-300">
            This platform combines Toronto-aligned mock structures with live public data integrations and
            evidence-grounded methods to support rapid piloting through a single operational interface.
          </p>
        </article>

        <article className="nb-card">
          <p className="nb-kicker">Sources</p>
          <h2 className="font-display text-2xl font-semibold text-white">Centralized source registry</h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-300">
            Scientific references, live APIs, and methodology inputs are now listed in one place so users can
            quickly audit what powers each page.
          </p>
          <Link
            href="/sources"
            className="mt-4 inline-flex items-center gap-2 rounded-xl border border-cyan-300/35 bg-cyan-500/10 px-3 py-2 text-sm text-cyan-100 transition hover:bg-cyan-500/20"
          >
            Open Sources <ArrowRight size={14} />
          </Link>
        </article>
      </motion.section>

      <ContextualAiDrawer request={aiRequest} onClose={() => setAiRequest(null)} />

      <footer className="rounded-2xl border border-white/10 bg-white/[0.02] p-4 text-xs text-slate-400">
        NightBreath operational prototype. Mock model layers are combined with live diagnostics and
        evidence-aligned ranges from peer-reviewed and public data sources.
      </footer>
    </main>
  );
}
