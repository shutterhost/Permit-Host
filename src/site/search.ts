// The build side of search: the index the server matches against, and the
// results page template it fills. Matching and the results HTML live in
// scripts/search.mjs, run by the server, so a search needs no scripts in the
// browser.

import type { Data } from "../shared/resolve.ts";
import { chain } from "../shared/resolve.ts";
import type { SearchEntry } from "../../scripts/search.mjs";
import { layout } from "./html.ts";
import { hubCountries, hubPath } from "./hub.ts";
import { regionHubs, regionPath } from "./region.ts";
import { DRONE_CLASS, DRONE_LABEL, droneState, locationPath, type SiteOptions } from "./page.ts";

/** Extra words a jurisdiction is searched by, from its id: "au-vic" gives "vic". */
function idWords(id: string): string[] {
  return id.split("-").filter((w) => w.length <= 3);
}

export function searchIndex(data: Data): SearchEntry[] {
  const entries: SearchEntry[] = [];
  for (const l of data.locations.values()) {
    const juris = chain(data, l).filter((e) => e.kind === "jurisdiction");
    const s = droneState(l);
    entries.push({
      kind: "location",
      name: l.name,
      path: locationPath(l),
      place: juris.map((j) => j.name).join(", "),
      manager: data.managers.get(l.manager)?.name ?? "",
      pill: s ? { label: DRONE_LABEL[s], cls: DRONE_CLASS[s] } : { label: "Ask first", cls: "q" },
      terms: [...l.searchTerms, ...juris.flatMap((j) => idWords(j.id))],
    });
  }
  for (const country of hubCountries(data)) {
    entries.push({
      kind: "hub",
      name: `Drone rules in ${country.name}, park by park`,
      path: hubPath(country),
      place: country.name,
      manager: "",
      pill: null,
      terms: [country.name, ...idWords(country.id), "national parks"],
    });
  }
  for (const hub of regionHubs(data)) {
    entries.push({
      kind: "hub",
      name: `Drone rules in ${hub.region.name}, park by park`,
      path: regionPath(hub),
      place: `${hub.region.name}, ${hub.country.name}`,
      manager: "",
      pill: null,
      terms: [hub.region.name, ...idWords(hub.region.id), "national parks"],
    });
  }
  return entries;
}

/** The /search/ page with placeholders the server fills (see scripts/search.mjs). */
export function renderSearchTemplate(opts: SiteOptions): string {
  const body = `
<section class="band"><div class="wrap">
  <p class="crumbs"><a href="../">PermitHost</a> / Search</p>
  <h1>Search PermitHost</h1>
  ${searchForm("../", "__SEARCH_QUERY__")}
  __SEARCH_RESULTS__
</div></section>`;
  return layout(
    {
      title: "__SEARCH_TITLE__ | PermitHost",
      description: "Search PermitHost's drone and photography permit rules by place, state or land manager.",
      canonical: `${opts.siteUrl}/search/`,
      root: "../",
      noindex: true,
    },
    body,
  );
}

/** The search box: a plain form, so it works with scripts blocked. */
export function searchForm(root: string, value = ""): string {
  return `<form class="search" action="${root}search/" method="get" role="search">
    <label for="q" class="sr">Search for a place</label>
    <input id="q" name="q" type="search" value="${value}" placeholder="Park, beach or landmark" maxlength="100" autocomplete="off">
    <button type="submit">Search</button>
  </form>`;
}
