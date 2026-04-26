import { NextResponse } from "next/server";
import { z } from "zod";
import { GoogleGenAI } from "@google/genai";

import { aiModes } from "@/lib/ai/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const requestSchema = z.object({
  mode: z.enum(aiModes),
  question: z.string().trim().min(2).max(1200),
  messages: z.array(z.object({
    role: z.enum(["user", "model"]),
    content: z.string()
  })).optional(),
  context: z.record(z.string(), z.unknown()),
  imageDataUrl: z.string().trim().startsWith("data:image/").max(2_000_000).nullable().optional(),
});

const modeGuidance: Record<(typeof aiModes)[number], string> = {
  home: "Focus on strategic decision support and implementation priorities for city leaders.",
  toolkit: "Focus on phased intervention planning, feasibility, equity impact, and sequencing.",
  pulse: "Focus on immediate operational triage and 24-48 hour adaptation actions.",
  map: "Focus on geospatial risk interpretation and neighborhood-specific actions.",
  signals: "Focus on trend interpretation and confidence-aware climate insights.",
};

const aiMarkdownContract = [
  "You are NightBreath AI Advisor.",
  "Answer questions naturally and directly, like ChatGPT.",
  "Do not follow strict structural formats like Executive Summaries unless explicitly asked.",
  "Provide concise, actionable climate adaptation guidance.",
  "Use only the provided context; if information is missing, say Unknown instead of guessing.",
  "Output must be clean GitHub-flavored markdown with consistent structure and readable formatting.",
].join("\n");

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
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY as string });

    const contextText = JSON.stringify(parsed.data.context, null, 2).slice(0, 12000);

    const userTextPrompt =
      `Mode guidance: ${modeGuidance[parsed.data.mode]}\n\n` +
      `User question: ${parsed.data.question}\n\n` +
      `Context:\n${contextText}`;

    let usedVisualContext = false;
    const parts: any[] = [{ text: userTextPrompt }];

    if (parsed.data.imageDataUrl) {
      const [header, base64] = parsed.data.imageDataUrl.split(',');
      const mimeMatch = header.match(/:(.*?);/);
      if (mimeMatch && base64) {
        parts.unshift({
          inlineData: {
            mimeType: mimeMatch[1],
            data: base64
          }
        });
        usedVisualContext = true;
      }
    }

    const completion = await ai.models.generateContent({
      model: process.env.GEMINI_MODEL || "gemini-3-flash-preview",
      contents: [
        ...(parsed.data.messages?.map(msg => ({
          role: msg.role,
          parts: [{ text: msg.content }]
        })) || []),
        { role: "user", parts }
      ],
      config: {
        systemInstruction: aiMarkdownContract,
        temperature: 0.2,
        thinkingConfig: {
          thinkingLevel: "MEDIUM" as any
        }
      }
    });

    const answer = completion.text || "";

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
      model: process.env.GEMINI_MODEL || "gemini-3-flash-preview",
      generatedAt: new Date().toISOString(),
      usedVisualContext,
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
