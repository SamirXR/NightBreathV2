"use client";

import { useEffect, useState } from "react";
import { interventions } from "@/lib/data/interventions";
import { ExternalLink, Loader2 } from "lucide-react";

const wikiTitles: Record<string, string> = {
  "mutual-aid-checkins": "Community_centre",
  "cool-sleep-guidance": "Thermal_comfort",
  "cool-roof-coatings": "Roof_garden",
  "strategic-tree-planting": "Tree_planting",
  "radiative-cooling-panels": "Passive_cooling",
  "ventilation-corridor-redesign": "Windcatcher",
  "phase-change-envelopes": "Phase-change_material",
  "persian-badgir": "Windcatcher",
  "north-african-courtyard": "Moroccan_architecture",
  "indian-stepwell-refuge": "Stepwell",
  "aboriginal-thermal-reading": "Indigenous_peoples_%26_climate_change"
};

export function ToolkitCarousel() {
  const [images, setImages] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    async function fetchImages() {
      const results: Record<string, string> = {};
      // Batch all titles into a single API call for speed
      const allTitles = interventions.map((inv) => wikiTitles[inv.id] || "Global_warming");
      const uniqueTitles = [...new Set(allTitles)];
      try {
        const res = await fetch(
          `https://en.wikipedia.org/w/api.php?action=query&titles=${uniqueTitles.join("|")}&prop=pageimages&format=json&pithumbsize=600&origin=*`
        );
        const data = await res.json();
        const pages = data.query?.pages;
        if (pages) {
          const titleToThumb: Record<string, string> = {};
          for (const page of Object.values(pages) as any[]) {
            if (page.thumbnail) {
              titleToThumb[page.title.replace(/ /g, "_")] = page.thumbnail.source;
            }
          }
          for (const inv of interventions) {
            const title = (wikiTitles[inv.id] || "Global_warming").replace(/%26/g, "&");
            const normalizedTitle = title.replace(/ /g, "_");
            if (titleToThumb[normalizedTitle]) {
              results[inv.id] = titleToThumb[normalizedTitle];
            } else {
              // fallback: try matching by title (Wikipedia normalizes differently)
              const match = Object.entries(titleToThumb).find(
                ([k]) => k.toLowerCase() === normalizedTitle.toLowerCase()
              );
              if (match) results[inv.id] = match[1];
            }
          }
        }
      } catch (e) {
        console.error("Wikipedia batch fetch failed:", e);
      }
      if (mounted) {
        setImages(results);
        setLoading(false);
      }
    }
    fetchImages();
    return () => { mounted = false; };
  }, []);

  return (
    <section className="nb-card space-y-4">
      <div>
        <p className="nb-kicker">Visual Reference</p>
        <h2 className="font-display text-2xl font-semibold text-white">Intervention Gallery</h2>
        <p className="mt-1 text-sm text-slate-300">Scroll to explore cooling interventions with images sourced from Wikipedia.</p>
      </div>
      <div className="flex gap-4 overflow-x-auto pb-4 snap-x hide-scrollbar">
        {interventions.map((inv) => {
          const wikiTitle = wikiTitles[inv.id] || "Global_warming";
          const wikiUrl = `https://en.wikipedia.org/wiki/${wikiTitle.replace(/%26/g, "&")}`;
          return (
            <div key={inv.id} className="min-w-[300px] max-w-[300px] snap-start flex-shrink-0 rounded-2xl border border-white/10 bg-white/[0.03] overflow-hidden group transition hover:border-cyan-400/30">
              <div className="h-44 w-full relative bg-slate-900/60 flex items-center justify-center overflow-hidden">
                {images[inv.id] ? (
                  <img src={images[inv.id]} alt={inv.name} className="h-full w-full object-cover transition duration-500 group-hover:scale-110" />
                ) : loading ? (
                  <div className="absolute inset-0 nb-skeleton" />
                ) : (
                  <span className="text-xs text-slate-500">No Image Available</span>
                )}
              </div>
              <div className="p-4 space-y-2">
                <h4 className="font-semibold text-white truncate" title={inv.name}>{inv.name}</h4>
                <p className="text-xs text-slate-300 line-clamp-2">{inv.description}</p>
                <div className="flex items-center justify-between">
                  <span className="text-[10px] uppercase text-cyan-200/70 tracking-widest">{inv.timeline}</span>
                  <a
                    href={wikiUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] text-cyan-300/80 hover:text-cyan-200 transition"
                  >
                    <ExternalLink size={10} /> Wikipedia
                  </a>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
