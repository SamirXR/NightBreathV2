"use client";

import { jsPDF } from "jspdf";

interface BriefMetric {
  label: string;
  value: string;
}

interface BriefIntervention {
  phase: string;
  intervention: string;
  cooling: string;
}

export interface BriefPayload {
  title: string;
  subtitle: string;
  location: string;
  riskTier: string;
  generatedAt: string;
  metrics: BriefMetric[];
  findings: string[];
  interventions: BriefIntervention[];
}

function sanitizeFileName(input: string): string {
  return input.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

function drawSectionTitle(doc: jsPDF, title: string, y: number): number {
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(148, 163, 184);
  doc.text(title.toUpperCase(), 42, y);

  return y + 18;
}

export function exportNightBreathBrief(payload: BriefPayload) {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 42;
  const contentWidth = pageWidth - margin * 2;

  doc.setFillColor(5, 7, 17);
  doc.rect(0, 0, pageWidth, doc.internal.pageSize.getHeight(), "F");

  doc.setFillColor(13, 18, 36);
  doc.roundedRect(margin, 30, contentWidth, 90, 14, 14, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(19);
  doc.setTextColor(248, 250, 252);
  doc.text(payload.title, margin + 16, 62);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10.5);
  doc.setTextColor(180, 196, 220);
  const subtitleLines = doc.splitTextToSize(payload.subtitle, contentWidth - 32);
  doc.text(subtitleLines, margin + 16, 82);

  doc.setFont("helvetica", "bold");
  doc.setTextColor(103, 232, 249);
  doc.text(`${payload.location} | ${payload.riskTier}`, margin + 16, 111);

  doc.setFont("helvetica", "normal");
  doc.setTextColor(148, 163, 184);
  doc.text(`Generated: ${payload.generatedAt}`, pageWidth - margin - 170, 111);

  let y = 145;

  y = drawSectionTitle(doc, "Key Metrics", y);

  const metricColumns = 2;
  const metricWidth = (contentWidth - 10) / metricColumns;

  payload.metrics.slice(0, 6).forEach((metric, index) => {
    const col = index % metricColumns;
    const row = Math.floor(index / metricColumns);
    const cardX = margin + col * (metricWidth + 10);
    const cardY = y + row * 50;

    doc.setFillColor(15, 23, 42);
    doc.roundedRect(cardX, cardY, metricWidth, 42, 8, 8, "F");

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(148, 163, 184);
    doc.text(metric.label, cardX + 10, cardY + 16);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(248, 250, 252);
    doc.text(metric.value, cardX + 10, cardY + 32);
  });

  y += 162;
  y = drawSectionTitle(doc, "Data Story Findings", y);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(226, 232, 240);

  payload.findings.slice(0, 4).forEach((finding, index) => {
    const wrapped = doc.splitTextToSize(`- ${finding}`, contentWidth - 8);
    doc.text(wrapped, margin, y + index * 24);
  });

  y += 106;
  y = drawSectionTitle(doc, "Intervention Plan", y);

  const tableTop = y;
  const colPhase = margin;
  const colIntervention = margin + 82;
  const colCooling = pageWidth - margin - 90;

  doc.setFillColor(15, 23, 42);
  doc.roundedRect(margin, tableTop, contentWidth, 120, 8, 8, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(148, 163, 184);
  doc.text("Phase", colPhase + 10, tableTop + 17);
  doc.text("Intervention", colIntervention, tableTop + 17);
  doc.text("Cooling", colCooling, tableTop + 17);

  doc.setDrawColor(30, 41, 59);
  doc.line(margin + 10, tableTop + 23, pageWidth - margin - 10, tableTop + 23);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(230, 237, 245);

  payload.interventions.slice(0, 4).forEach((item, index) => {
    const rowY = tableTop + 40 + index * 20;
    doc.text(item.phase, colPhase + 10, rowY);

    const interventionWrapped = doc.splitTextToSize(item.intervention, colCooling - colIntervention - 12);
    doc.text(interventionWrapped[0] ?? item.intervention, colIntervention, rowY);

    doc.text(item.cooling, colCooling, rowY);
  });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(148, 163, 184);
  doc.text(
    "NightBreath | Urban Heat Adaptation Intelligence | Equity, Two-Eyed Seeing, Systems Lens",
    margin,
    812,
  );

  const fileName = `${sanitizeFileName(payload.location)}-nightbreath-brief.pdf`;
  doc.save(fileName);
}
