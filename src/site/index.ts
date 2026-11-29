// The home page: every location, grouped by country, with its drone answer.

import type { Data } from "../shared/resolve.ts";
import { chain } from "../shared/resolve.ts";
import { countryPath, esc, layout } from "./html.ts";
import { DRONE_QUESTION, HOME_PHOTO, credit, img } from "./photos.ts";
import { dronePill, locationPath, type SiteOptions } from "./page.ts";
import { searchForm } from "./search.ts";

export function renderIndex(data: Data, opts: SiteOptions): string {
  const countries = [...data.jurisdictions.values()].filter((j) => j.parent === null);
  const groups = countries
    .map((country) => {
      const spots = [...data.locations.values()]
        .filter((l) => chain(data, l).some((e) => e.id === country.id))
        .sort((a, b) => a.name.localeCompare(b.name));
      if (!spots.length) return "";
      const items = spots
        .map(
          (l) => `<a class="spot" href="${locationPath(l)}"><strong>${esc(l.name)}</strong>${dronePill(l)}<small>${esc(data.managers.get(l.manager)?.name ?? "")}</small></a>`,
        )
        .join("");
      return `<section class="band pt0"><div class="wrap"><h2>${spots.length >= 2 ? `<a href="${countryPath(country.name)}">${esc(country.name)}</a>` : esc(country.name)}</h2><div class="list">${items}</div></div></section>`;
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
