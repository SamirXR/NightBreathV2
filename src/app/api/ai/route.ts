import { NextResponse } from "next/server";
import { z } from "zod";

import { createAiClient, getAiRuntimeConfig } from "@/lib/ai/client";
import { aiModes } from "@/lib/ai/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const requestSchema = z.object({
  mode: z.enum(aiModes),
  question: z.string().trim().min(4).max(1200),
  context: z.record(z.string(), z.unknown()),
});

const modeGuidance: Record<(typeof aiModes)[number], string> = {
  home: "Focus on strategic decision support and implementation priorities for city leaders.",
  toolkit: "Focus on phased intervention planning, feasibility, equity impact, and sequencing.",
  dashboard: "Focus on NHVI interpretation, key drivers, and defensible recommendations.",
  pulse: "Focus on immediate operational triage and 24-48 hour adaptation actions.",
  map: "Focus on geospatial risk interpretation and neighborhood-specific actions.",
  signals: "Focus on trend interpretation and confidence-aware climate insights.",
};

const aiMarkdownContract = [
  "You are NightBreath AI Advisor. Provide concise, actionable climate adaptation guidance.",
  "Use only the provided context; if information is missing, say Unknown instead of guessing.",
  "Output must be clean GitHub-flavored markdown with consistent structure and readable formatting.",
  "Do not use the heading 'Executive Storyboard' unless the user explicitly asks for it.",
  "Treat aiRuntimeContext.pageRoute and aiRuntimeContext.panelTitle as the active page context.",
  "If context includes a selected location/neighborhood/city, anchor all priorities and actions to that place first.",
  "If context provides multiple places, prioritize selectedNeighborhood, then neighborhood, then location, then city.",
  "",
  "Always use this section order:",
  "## Executive Summary",
  "## Situation Snapshot",
  "## Priority Matrix",
  "## Actions by Time Horizon",
  "## Visual Snapshot",
  "## Risks, Assumptions, and Confidence",
  "",
  "Formatting requirements:",
  "- Executive Summary: 3-5 bullet points, each action-oriented.",
  "- Priority Matrix: markdown table with columns Priority | Location or Domain | Severity (1-5) | Confidence | Why it matters.",
  "- Actions by Time Horizon: markdown table with columns Horizon | Action | Owner | Expected Outcome | Status, where Status uses markdown checkboxes like [ ] Ready.",
  "- Visual Snapshot: include one compact visual. If numeric values exist, include a fenced text block with proportional bars. If no numeric values exist, include a comparison table instead.",
  "- Risks section: list key assumptions and explicitly label uncertainty as High, Medium, or Low.",
  "- Do not append verdict labels such as Proceed, Watch, or Escalate unless the user explicitly asks for them.",
  "",
  "Never fabricate citations, locations, or metrics.",
].join("\n");

function normalizeAnswer(content: unknown): string {
  if (typeof content === "string") {
    return content.trim();
  }

  if (Array.isArray(content)) {
    const text = content
      .map((part) => {
        if (typeof part === "string") {
          return part;
        }

        if (part && typeof part === "object" && "text" in part) {
          const maybeText = (part as { text?: unknown }).text;
          return typeof maybeText === "string" ? maybeText : "";
        }

        return "";
      })
      .join("\n")
      .trim();

    return text;
  }

  return "";
}

export async function POST(request: Request) {
  let payloadRaw: unknown;

  try {
    payloadRaw = await request.json();
  } catch {
    return NextResponse.json({ message: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = requestSchema.safeParse(payloadRaw);

  if (!parsed.success) {
    return NextResponse.json(
      {
        message: "Invalid AI request payload.",
        issues: parsed.error.issues,
      },
      { status: 400 },
    );
  }

  try {
    const client = createAiClient();
    const { deployment } = getAiRuntimeConfig();

    const contextText = JSON.stringify(parsed.data.context, null, 2).slice(0, 12000);

    const completion = await client.chat.completions.create({
      model: deployment,
      temperature: 0.2,
      messages: [
        {
          role: "system",
          content: aiMarkdownContract,
        },
        {
          role: "user",
          content:
            `Mode guidance: ${modeGuidance[parsed.data.mode]}\n\n` +
            `User question: ${parsed.data.question}\n\n` +
            `Context:\n${contextText}`,
        },
      ],
    });

    const answer = normalizeAnswer(completion.choices?.[0]?.message?.content);

    if (!answer) {
      return NextResponse.json(
        {
          message: "AI provider returned an empty response.",
        },
        { status: 502 },
      );
    }

    return NextResponse.json({
      answer,
      mode: parsed.data.mode,
      model: deployment,
      generatedAt: new Date().toISOString(),
    });
  } catch (error) {
    return NextResponse.json(
      {
        message: error instanceof Error ? error.message : "Unexpected AI route error.",
      },
      { status: 500 },
    );
  }
}
