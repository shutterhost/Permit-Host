// A state or region page, e.g. /australia/victoria/: every place in it with
// its drone answer and land manager, then the rules that apply across it.
// Like the country hubs, every figure is counted from the data.

import { chain, type Data } from "../shared/resolve.ts";
import type { Jurisdiction, Location } from "../shared/types.ts";
import { countryPath, esc, layout, niceDate } from "./html.ts";
import { summary } from "./hub.ts";
import { dronePill, locationPath, type SiteOptions } from "./page.ts";
import { REGION_PHOTOS, credit, img } from "./photos.ts";

export interface RegionHub {
  region: Jurisdiction;
  country: Jurisdiction;
  locations: Location[];
}

/** States and regions with at least two places get a page. */
export function regionHubs(data: Data): RegionHub[] {
  const hubs: RegionHub[] = [];
  for (const region of data.jurisdictions.values()) {
    if (region.parent === null) continue;
    const country = data.jurisdictions.get(region.parent);
    if (!country || country.parent !== null) continue;
    const locations = [...data.locations.values()]
      .filter((l) => chain(data, l).some((e) => e.id === region.id))
      .sort((a, b) => a.name.localeCompare(b.name));
    if (locations.length >= 2) hubs.push({ region, country, locations });
  }
  return hubs.sort((a, b) => a.region.name.localeCompare(b.region.name));
}

/** URL folder, e.g. "australia/victoria/". */
export function regionPath(hub: Pick<RegionHub, "region" | "country">): string {
  return `${countryPath(hub.country.name)}${countryPath(hub.region.name)}`;
}

/** The region page for a jurisdiction id, if it has one. */
export function regionHubFor(data: Data, id: string): RegionHub | undefined {
  return regionHubs(data).find((h) => h.region.id === id);
}

/** "Victoria's", "New South Wales'". */
function possessive(name: string): string {
  return name.endsWith("s") ? `${name}'` : `${name}'s`;
}

export function renderRegion(data: Data, hub: RegionHub, opts: SiteOptions): string {
  const { region, country, locations } = hub;
  const root = "../../";
  const sum = summary(locations, region.name);

  const rows = locations
    .map(
      (l) =>
        `<tr><td><a href="${root}${locationPath(l)}">${esc(l.name)}</a></td><td data-l="Land manager">${esc(data.managers.get(l.manager)?.name ?? "")}</td><td data-l="Drones">${dronePill(l)}</td></tr>`,
    )
    .join("");

  // The land managers here, each with its own website.
  const managers = [...new Set(locations.map((l) => l.manager))]
    .map((id) => data.managers.get(id))
    .filter((m) => !!m)
    .sort((a, b) => a!.name.localeCompare(b!.name))
    .map((m) => `<li><a href="${esc(m!.website)}">${esc(m!.name)}</a></li>`)
    .join("");

  // The widest drone rule: the region's own if it states one, else the country's.
  const ruleFrom = region.rules.drones?.status === "stated" ? region : country;
  const rule = ruleFrom.rules.drones;
  const ruleSources =
    rule?.status === "stated"
      ? rule.sources.map((id) => ruleFrom.sources.find((s) => s.id === id)).filter((s) => !!s)
      : [];
  const sourceList = ruleSources
    .map((s) => `<li><a href="${esc(s!.url)}">${esc(s!.title)}</a>. Checked ${esc(niceDate(s!.checked))}.</li>`)
    .join("");

  const title = `Drone rules in ${region.name}: where you can fly, park by park`;
  const body = `
<section class="band"><div class="wrap">
  <p class="crumbs"><a href="${root}">PermitHost</a> / <a href="${root}${countryPath(country.name)}">${esc(country.name)}</a> / ${esc(region.name)}</p>
  <h1>Can you fly a drone in ${esc(possessive(region.name))} parks?</h1>
  <p class="checked">${esc(sum)} The land manager's rule comes on top of the ${esc(ruleFrom === region ? region.name : country.name)} rules below.</p>
  ${REGION_PHOTOS[region.id] ? `<figure class="banner">${img(REGION_PHOTOS[region.id], root, { eager: true, className: "banner-img" })}<figcaption>${credit()}</figcaption></figure>` : ""}
</div></section>

<section class="band pt0"><div class="wrap">
  <h2>Place by place</h2>
  <div class="scroll"><table class="stack">
    <thead><tr><th>Place</th><th>Land manager</th><th>Drones</th></tr></thead>
    <tbody>${rows}</tbody>
  </table></div>
</div></section>

<section class="band pt0"><div class="wrap">
  <h2>Who runs the land</h2>
  <p class="src">Each place's page says which rules come from whom. For anything not covered, ask the land manager.</p>
  <ul class="sources">${managers}</ul>
</div></section>

${rule?.status === "stated" ? `<section class="band pt0"><div class="wrap">
  <h2>The rules everywhere in ${esc(ruleFrom === region ? region.name : country.name)}</h2>
  <div class="card"><p>${esc(rule.text)}</p></div>
  <ol class="sources">${sourceList}</ol>
</div></section>` : ""}`;

  return layout(
    {
      title,
      description: `${sum} Each park's own drone answer, from official sources.`,
      canonical: `${opts.siteUrl}/${regionPath(hub)}`,
      root,
      jsonLd: [
        {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: [
            {
              "@type": "Question",
              name: `Can you fly a drone in national parks in ${region.name}?`,
              acceptedAnswer: { "@type": "Answer", text: `${sum} Each land manager's rule applies on top of the national aviation rules.` },
            },
          ],
        },
        {
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "PermitHost", item: `${opts.siteUrl}/` },
            { "@type": "ListItem", position: 2, name: country.name, item: `${opts.siteUrl}/${countryPath(country.name)}` },
            { "@type": "ListItem", position: 3, name: region.name, item: `${opts.siteUrl}/${regionPath(hub)}` },
          ],
        },
      ],
    },
    body,
  );
}
