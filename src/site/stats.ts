// The "at a glance" band on the home page: a few counts and one bar showing
// how every place answers "can you fly a drone here?". Counted from the data
// at build time, so it is never out of step with the pages. Plain SVG (no
// scripts, no inline styles), so it works under the site's CSP.

import type { Data } from "../shared/resolve.ts";
import type { DroneState } from "../shared/types.ts";
import { esc } from "./html.ts";
import { DRONE_CLASS, DRONE_LABEL, droneState } from "./page.ts";

type Answer = DroneState | "ask";

/** Strictest first, so the bar reads from red to green. */
const ORDER: Answer[] = ["banned", "permit-needed", "allowed-with-conditions", "allowed", "ask"];

const LABEL: Record<Answer, string> = { ...DRONE_LABEL, ask: "Ask first" };
const CLASS: Record<Answer, string> = { ...DRONE_CLASS, ask: "q" };

export interface SiteStats {
  places: number;
  countries: number;
  managers: number;
  sources: number;
  answers: { answer: Answer; count: number }[];
}

export function siteStats(data: Data): SiteStats {
  const locations = [...data.locations.values()];
  const counts = new Map<Answer, number>();
  for (const l of locations) {
    const a = droneState(l) ?? "ask";
    counts.set(a, (counts.get(a) ?? 0) + 1);
  }
  // Every official page cited anywhere, counted once.
  const urls = new Set<string>();
  for (const e of [...data.jurisdictions.values(), ...data.managers.values(), ...locations]) {
    for (const s of e.sources) urls.add(s.url);
  }
  const countries = [...data.jurisdictions.values()].filter((j) => j.parent === null);
  return {
    places: locations.length,
    countries: countries.length,
    managers: new Set(locations.map((l) => l.manager)).size,
    sources: urls.size,
    answers: ORDER.map((answer) => ({ answer, count: counts.get(answer) ?? 0 })).filter((a) => a.count > 0),
  };
}

export function renderStats(stats: SiteStats): string {
  const W = 1000;
  const H = 28;
  let x = 0;
  const segs = stats.answers
    .map(({ answer, count }) => {
      const w = (count / stats.places) * W;
      const rect = `<rect class="seg seg-${CLASS[answer]}" x="${x.toFixed(1)}" y="0" width="${w.toFixed(1)}" height="${H}"><title>${esc(LABEL[answer])}: ${count}</title></rect>`;
      x += w;
      return rect;
    })
    .join("");
  const legend = stats.answers
    .map(
      ({ answer, count }) =>
        `<li><i class="dot dot-${CLASS[answer]}"></i><b>${count}</b> ${esc(LABEL[answer].toLowerCase())}</li>`,
    )
    .join("");
  const label = stats.answers.map(({ answer, count }) => `${count} ${LABEL[answer].toLowerCase()}`).join(", ");
  const numbers: [number, string][] = [
    [stats.places, "places"],
    [stats.countries, stats.countries === 1 ? "country" : "countries"],
    [stats.managers, "land managers"],
    [stats.sources, "official sources"],
  ];
  return `<section class="band stats" aria-labelledby="stats-h"><div class="wrap">
  <h2 id="stats-h" class="sr">PermitHost at a glance</h2>
  <ul class="nums">${numbers.map(([n, w]) => `<li><b>${n}</b><span>${esc(w)}</span></li>`).join("")}</ul>
  <p class="bar-q">Can you fly a drone there? Across every place:</p>
  <svg class="bar" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="${esc(label)}">${segs}</svg>
  <ul class="legend">${legend}</ul>
</div></section>`;
}

/**
 * dist/stats.json: the headline counts for other Shutter Host sites (the
 * marketing page reads `places`), so they never need updating by hand.
 */
export function statsJson(stats: SiteStats, built: string): string {
  const { places, countries, managers, sources } = stats;
  return `${JSON.stringify({ places, countries, managers, sources, built })}\n`;
}
