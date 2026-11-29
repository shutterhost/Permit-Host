// A country's drone hub: the national aviation rules, then every location's
// drone answer, grouped by state or region. Every figure on the page is
// counted from the data, so the hub says nothing the location pages don't.

import { chain, type Data } from "../shared/resolve.ts";
import type { DroneState, Jurisdiction, Location } from "../shared/types.ts";
import { countryPath, esc, layout, niceDate } from "./html.ts";
import { HUB_PHOTOS, credit, img } from "./photos.ts";
import { droneState, locationPath, type SiteOptions } from "./page.ts";
import { regionHubs, regionPath } from "./region.ts";

/** How the summary describes each answer: [several places, one place]. */
const STATE_WORDS: Record<DroneState, [string, string]> = {
  banned: ["ban recreational flying", "bans recreational flying"],
  "permit-needed": ["need a permit", "needs a permit"],
  "allowed-with-conditions": ["allow it with conditions", "allows it with conditions"],
  allowed: ["allow it", "allows it"],
};

export function hubPath(country: Jurisdiction): string {
  return countryPath(country.name);
}

/** Countries that have at least two locations get a hub. */
export function hubCountries(data: Data): Jurisdiction[] {
  return [...data.jurisdictions.values()].filter(
    (j) => j.parent === null && locationsIn(data, j).length >= 2,
  );
}

export function locationsIn(data: Data, country: Jurisdiction): Location[] {
  return [...data.locations.values()].filter((l) => chain(data, l).some((e) => e.id === country.id));
}

/** The state or region a location sits in (its jurisdiction below the country). */
export function regionOf(data: Data, location: Location, country: Jurisdiction): string {
  const j = data.jurisdictions.get(location.jurisdiction);
  return j && j.id !== country.id ? j.name : country.name;
}

const PILL: Record<DroneState, [string, string]> = {
  allowed: ["g", "Allowed"],
  "allowed-with-conditions": ["b", "With conditions"],
  "permit-needed": ["a", "Permit needed"],
  banned: ["r", "Banned"],
};

/** "Of the 15 places ..., 9 ban recreational flying, 4 need a permit ..." */
export function summary(locations: Location[], countryName: string): string {
  const counts = new Map<DroneState | "ask", number>();
  for (const l of locations) {
    const s = droneState(l) ?? "ask";
    counts.set(s, (counts.get(s) ?? 0) + 1);
  }
  const order: (DroneState | "ask")[] = ["banned", "permit-needed", "allowed-with-conditions", "allowed", "ask"];
  const parts = order
    .filter((s) => counts.get(s))
    .map((s) => {
      const n = counts.get(s)!;
      const words = s === "ask" ? ["don't say, so ask first", "doesn't say, so ask first"] : STATE_WORDS[s];
      return `${n} ${n === 1 ? words[1] : words[0]}`;
    });
  const list = parts.length > 1 ? `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}` : parts[0] ?? "";
  return `Of the ${locations.length} places PermitHost covers in ${countryName}, ${list}.`;
}

export function renderHub(data: Data, country: Jurisdiction, opts: SiteOptions): string {
  const locations = locationsIn(data, country).sort((a, b) => a.name.localeCompare(b.name));
  const national = country.rules.drones;
  const sum = summary(locations, country.name);
  const photos = HUB_PHOTOS[country.id];

  // Group by state or region, regions in name order.
  const groups = new Map<string, Location[]>();
  for (const l of locations) {
    const region = regionOf(data, l, country);
    groups.set(region, [...(groups.get(region) ?? []), l]);
  }
  const pages = new Map(regionHubs(data).map((h) => [h.region.name, regionPath(h)]));
  const rows = [...groups.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .flatMap(([region, list]) =>
      list.map((l) => {
        const s = droneState(l);
        const pill = s
          ? `<span class="pill ${PILL[s][0]}">${esc(PILL[s][1])}</span>`
          : `<span class="pill q">Ask first</span>`;
        return `<tr><td><a href="../${locationPath(l)}">${esc(l.name)}</a></td><td data-l="Area">${pages.has(region) ? `<a href="../${pages.get(region)}">${esc(region)}</a>` : esc(region)}</td><td data-l="Land manager">${esc(data.managers.get(l.manager)?.name ?? "")}</td><td data-l="Drones">${pill}</td></tr>`;
      }),
    )
    .join("");

  const nationalSources = national?.status === "stated"
    ? national.sources.map((id) => country.sources.find((s) => s.id === id)).filter((s) => !!s)
    : [];
  const sourceList = nationalSources
    .map((s) => `<li><a href="${esc(s!.url)}">${esc(s!.title)}</a>. Checked ${esc(niceDate(s!.checked))}.</li>`)
    .join("");

  const title = `Drone rules in ${country.name}: where you can fly, park by park`;
  const description = `${sum} The national rules, then each park's own answer, from official sources.`;
  const body = `
<section class="band"><div class="wrap">
  <p class="crumbs"><a href="../">PermitHost</a> / ${esc(country.name)}</p>
  <h1>Can you fly a drone in ${esc(country.name)}'s parks?</h1>
  <p class="checked">${esc(sum)} The land manager's rule comes on top of the national rules below.</p>
  ${photos?.cover ? `<figure class="banner">${img(photos.cover, "../", { eager: true, className: "banner-img" })}<figcaption>${credit()}</figcaption></figure>` : ""}
</div></section>

<section class="band pt0"><div class="wrap">
  <h2>Place by place</h2>
  <div class="scroll"><table class="stack">
    <thead><tr><th>Place</th><th>Area</th><th>Land manager</th><th>Drones</th></tr></thead>
    <tbody>${rows}</tbody>
  </table></div>
</div></section>

${photos?.extra ? `<section class="band pt0"><div class="wrap"><figure class="banner">${img(photos.extra, "../", { className: "banner-img" })}<figcaption>${credit()}</figcaption></figure></div></section>` : ""}

${national?.status === "stated" ? `<section class="band pt0"><div class="wrap">
  <h2>The national rules, everywhere in ${esc(country.name)}</h2>
  <div class="card"><p>${esc(national.text)}</p></div>
</div></section>` : ""}

<section class="band pt0"><div class="wrap">
  <h2>Sources</h2>
  <p class="src">Each place's own sources are on its page.</p>
  <ol class="sources">${sourceList}</ol>
</div></section>`;

  return layout(
    {
      title,
      description,
      canonical: `${opts.siteUrl}/${hubPath(country)}`,
      root: "../",
      jsonLd: [
        {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: [
            {
              "@type": "Question",
              name: `Can you fly a drone in national parks in ${country.name}?`,
              acceptedAnswer: { "@type": "Answer", text: `${sum} The land manager's rule applies on top of the national aviation rules.` },
            },
          ],
        },
      ],
    },
    body,
  );
}
