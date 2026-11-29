// The home page: every location, grouped by country, with its drone answer.

import type { Data } from "../shared/resolve.ts";
import { chain } from "../shared/resolve.ts";
import { countryPath, esc, layout } from "./html.ts";
import { DRONE_QUESTION, HOME_PHOTO, credit, img } from "./photos.ts";
import { dronePill, locationPath, type SiteOptions } from "./page.ts";
import { searchForm } from "./search.ts";
import { regionOf } from "./hub.ts";
import { regionHubs, regionPath } from "./region.ts";
import { renderStats, siteStats } from "./stats.ts";

export function renderIndex(data: Data, opts: SiteOptions): string {
  const countries = [...data.jurisdictions.values()].filter((j) => j.parent === null);
  const groups = countries
    .map((country) => {
      const spots = [...data.locations.values()]
        .filter((l) => chain(data, l).some((e) => e.id === country.id))
        .sort((a, b) => a.name.localeCompare(b.name));
      if (!spots.length) return "";
      const card = (l: (typeof spots)[number]) =>
        `<a class="spot" href="${locationPath(l)}"><strong>${esc(l.name)}</strong>${dronePill(l)}<small>${esc(data.managers.get(l.manager)?.name ?? "")}</small></a>`;
      // Group by state or region, each a collapsed section (plain <details>,
      // so it opens without scripts). A country with one region shows its
      // places directly.
      const pages = new Map(regionHubs(data).map((h) => [h.region.name, regionPath(h)]));
      const regions = new Map<string, typeof spots>();
      for (const l of spots) {
        const r = regionOf(data, l, country);
        regions.set(r, [...(regions.get(r) ?? []), l]);
      }
      const inner =
        regions.size < 2
          ? `<div class="list">${spots.map(card).join("")}</div>`
          : [...regions.entries()]
              .sort(([a], [b]) => a.localeCompare(b))
              .map(
                ([region, list]) =>
                  `<details class="region"><summary><span>${esc(region)}</span><small>${list.length} ${list.length === 1 ? "place" : "places"}</small></summary>${pages.has(region) ? `<p class="region-link"><a href="${pages.get(region)}">${esc(region)} on one page, with the rules across it</a></p>` : ""}<div class="list">${list.map(card).join("")}</div></details>`,
              )
              .join("");
      return `<section class="band pt0"><div class="wrap"><h2>${spots.length >= 2 ? `<a href="${countryPath(country.name)}">${esc(country.name)}</a>` : esc(country.name)}</h2>${inner}</div></section>`;
    })
    .join("");
  const body = `<section class="cover">
  ${img(HOME_PHOTO, "", { eager: true, className: "cover-img" })}
  <div class="cover-text band"><div class="wrap">
    ${DRONE_QUESTION}
    <h1>Can you fly a drone here?</h1>
    <p class="cover-credit">${credit()}</p>
    <p>Drone and photography permit rules for parks and landmarks in Australia, New Zealand and Antarctica, from the official sources, with the date each was checked.</p>
    ${searchForm("")}
  </div></div>
</section>
${renderStats(siteStats(data))}
${groups}`;
  return layout(
    {
      title: "PermitHost: drone and photography permit rules by location",
      description: "Can you fly a drone here, and do you need a permit to shoot? Rules for Australia and New Zealand, from official sources.",
      canonical: `${opts.siteUrl}/`,
      root: "",
    },
    body,
  );
}
