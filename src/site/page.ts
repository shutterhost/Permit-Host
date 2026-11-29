// Renders one location's public page. Everything is free to read, fees and
// lead times included: the full answer is what ranks and what people trust.

import { chain, resolve, type Data, type Layer } from "../shared/resolve.ts";
import type { DroneState, Field, FieldName, Location, PermitAnswer, Source } from "../shared/types.ts";
import { countryPath, esc, layout, niceDate } from "./html.ts";
import { renderMap, type MapFile } from "./maps.ts";
import { regionHubFor, regionPath } from "./region.ts";
import { LOCATION_PHOTOS, credit, img } from "./photos.ts";

export const HUB_URL = "https://hub.shutterhost.com.au/";

/** The Hub page that asks a signed-in visitor to save this place for alerts. */
export function saveUrl(locationId: string): string {
  return `${HUB_URL}permits/save/${encodeURIComponent(locationId)}`;
}

export const DRONE_LABEL: Record<DroneState, string> = {
  allowed: "Allowed",
  "allowed-with-conditions": "With conditions",
  "permit-needed": "Permit needed",
  banned: "Banned",
};

export const DRONE_CLASS: Record<DroneState, string> = {
  allowed: "g",
  "allowed-with-conditions": "b",
  "permit-needed": "a",
  banned: "r",
};

const PERMIT_LABEL: Record<PermitAnswer, string> = {
  no: "No",
  yes: "Yes",
  licence: "Licence",
  depends: "Depends",
  "not-allowed": "Not allowed",
};

export function droneState(location: Location): DroneState | null {
  const f = location.rules.drones;
  return f && f.status === "stated" && f.droneState ? f.droneState : null;
}

export function dronePill(location: Location): string {
  const s = droneState(location);
  return s
    ? `<span class="pill ${DRONE_CLASS[s]}">${esc(DRONE_LABEL[s])}</span>`
    : `<span class="pill q">Ask first</span>`;
}

/** The oldest check date among the sources a page relies on. */
function oldestCheck(sources: Source[]): string | null {
  return sources.map((s) => s.checked).sort()[0] ?? null;
}

function sourceNames(layer: Layer): string {
  return layer.sources.map((s) => esc(s.title)).join("; ");
}

function card(title: string, layer: Layer | undefined): string {
  if (!layer || layer.field.status !== "stated") return "";
  return `<div class="card"><h3>${esc(title)}</h3><p>${esc(layer.field.text)}</p><p class="src">Source: ${sourceNames(layer)}</p></div>`;
}

function permitCell(field: Field | undefined): string {
  if (!field || field.status !== "stated") return `<span class="ask">Not stated</span>`;
  const answer = field.permit;
  if (!answer) return "-";
  return `<span class="${answer === "no" ? "no" : answer === "not-allowed" ? "not-allowed" : "yes"}">${esc(PERMIT_LABEL[answer])}</span>`;
}

export interface SiteOptions {
  siteUrl: string;
  /** Park boundary outlines by location id (data/maps). */
  maps?: Map<string, MapFile>;
}

export function locationPath(location: Location): string {
  return `${location.id}/`;
}

export function renderLocation(data: Data, id: string, opts: SiteOptions): string {
  const location = data.locations.get(id);
  if (!location) throw new Error(`No location "${id}"`);
  const resolved = resolve(data, id);
  const layers = chain(data, location);
  const manager = data.managers.get(location.manager);
  const jurisdictions = layers.filter((e) => e.kind === "jurisdiction").reverse();
  const own = (name: FieldName) => resolved[name][0];
  const name = location.name;
  const prep = location.preposition ?? "at";

  // Every source cited by what this page shows.
  const shown = new Map<string, Source>();
  for (const list of Object.values(resolved) as Layer[][]) {
    for (const layer of list) for (const s of layer.sources) shown.set(s.url, s);
  }
  const sources = [...shown.values()];
  const checked = oldestCheck(sources);

  // Drone verdict and the layers behind it.
  const state = droneState(location);
  const drones = own("drones");
  const verdictText =
    drones.field.status === "stated" ? drones.field.text : `Not stated by the land manager. Ask ${drones.field.ask} before you fly.`;
  const scale = (Object.keys(DRONE_LABEL) as DroneState[])
    .map((s) => `<div class="st ${DRONE_CLASS[s]}${s === state ? " on" : ""}"><i></i>${esc(DRONE_LABEL[s])}</div>`)
    .join("");
  const chainHtml = resolved.drones
    .slice(1)
    .filter((l) => l.field.status === "stated")
    .map(
      (l, i) => `<div class="join"></div><div class="layer"><span class="tag">${i + 2}. ${l.from.kind === "manager" ? "The land manager" : `Everywhere in ${esc(l.from.name)}`}</span><h3>${esc(l.from.name)}</h3><p>${esc((l.field as { text: string }).text)}</p></div>`,
    )
    .join("");

  // Quick table.
  const row = (label: string, field: FieldName) => {
    const f = location.rules[field];
    return `<tr><td>${esc(label)}</td><td data-l="Permit">${permitCell(f)}</td></tr>`;
  };
  const droneRow = `<tr><td>Drone, for fun</td><td data-l="Permit">${state ? esc(state === "permit-needed" ? "Yes" : state === "banned" ? "Banned" : state === "allowed" ? "No" : "Conditions") : `<span class="ask">Not stated</span>`}</td></tr>`;

  // What no source states.
  const gaps = (Object.keys(location.rules) as FieldName[])
    .map((f) => [f, location.rules[f]] as const)
    .filter(([, f]) => f?.status === "not-stated")
    .map(([f, field]) => `<li>${esc(FIELD_NAMES[f])}: ask ${esc((field as { ask: string }).ask)}</li>`)
    .join("");

  const conflicts = location.conflicts
    .map((c) => `<li>${esc(FIELD_NAMES[c.field])}: ${esc(c.text)}</li>`)
    .join("");

  // Nearby: other locations in the same state, else the same country.
  const others = [...data.locations.values()].filter((l) => l.id !== id);
  const sameState = others.filter((l) => l.jurisdiction === location.jurisdiction);
  const country = jurisdictions[0]?.id;
  const nearby = (sameState.length ? sameState : others.filter((l) => chain(data, l).some((e) => e.id === country)))
    .slice(0, 4)
    .map(
      (l) => `<a class="spot" href="../${locationPath(l)}"><strong>${esc(l.name)}</strong>${dronePill(l)}<small>${esc(data.managers.get(l.manager)?.name ?? "")}</small></a>`,
    )
    .join("");

  const hasHub = (j: { id: string; parent: string | null }) =>
    j.parent === null && [...data.locations.values()].filter((l) => chain(data, l).some((e) => e.id === j.id)).length >= 2;
  const crumbs = [
    ...jurisdictions.map((j) => {
      if (j.kind !== "jurisdiction") return esc(j.name);
      if (hasHub(j as { id: string; parent: string | null })) return `<a href="../${countryPath(j.name)}">${esc(j.name)}</a>`;
      const page = regionHubFor(data, j.id);
      return page ? `<a href="../${regionPath(page)}">${esc(j.name)}</a>` : esc(j.name);
    }),
    esc(manager?.name ?? ""),
    esc(name),
  ].join(" / ");
  const sourceList = sources
    .map((s) => `<li><a href="${esc(s.url)}">${esc(s.title)}</a>. Checked ${esc(niceDate(s.checked))}.</li>`)
    .join("");

  const title = `Can you fly a drone ${prep} ${name}? Drone and photo rules`;
  const description = `Drones at ${name}: ${state ? DRONE_LABEL[state].toLowerCase() : "ask first"}. Photo permit rules for personal, commercial, workshop and wedding shoots, with official sources.`;
  const canonical = `${opts.siteUrl}/${locationPath(location)}`;
  const faq = [
    { q: `Can you fly a drone ${prep} ${name}?`, f: drones },
    { q: `Do I need a permit for personal photos at ${name}?`, f: own("personal") },
    { q: `Do I need a permit for commercial photography at ${name}?`, f: own("commercial") },
  ].filter((x) => x.f.field.status === "stated");

  const body = `
<section class="band"><div class="wrap">
  <p class="crumbs">${crumbs}</p>
  <h1>Can you fly a drone ${prep} ${esc(name)}?</h1>
  ${checked ? `<p class="checked">Checked ${esc(niceDate(checked))} against the official sources below. The land manager's word is final.</p>` : ""}
  ${LOCATION_PHOTOS[id] ? `<figure class="banner">${img(LOCATION_PHOTOS[id], "../", { eager: true, className: "banner-img" })}<figcaption>${credit()}</figcaption></figure>` : ""}
  <div class="hero">
    <div class="verdict">
      <p class="label">Drones, for fun or for work</p>
      <b class="v-${state ? DRONE_CLASS[state] : "q"}">${esc(state ? DRONE_LABEL[state] : "Ask first")}</b>
      <div class="scale" role="img" aria-label="Drone rules: ${esc(state ? DRONE_LABEL[state] : "not stated")}">${scale}</div>
      <p class="why">${esc(verdictText)}</p>
    </div>
    <div class="chain"><div class="layer first"><span class="tag">1. This place</span><h3>${esc(name)}</h3><p>${esc(state ? DRONE_LABEL[state] : "Not stated")}, as above. Set by ${esc(manager?.name ?? "the land manager")}.</p></div>${chainHtml}</div>
  </div>
</div></section>

${opts.maps?.get(id) ? `<section class="band pt0"><div class="wrap">
  <h2>Where the rules apply</h2>
  ${renderMap(opts.maps.get(id)!)}
</div></section>
` : ""}<section class="band pt0"><div class="wrap near-wrap">
  <h2>Nearby spots</h2>
  <div class="near">${nearby || `<p class="src">No other researched spots nearby yet.</p>`}</div>
</div></section>

<section class="band pt0"><div class="wrap">
  <h2>Do I need a permit to shoot here?</h2>
  <div class="scroll"><table class="stack">
    <thead><tr><th>Shoot type</th><th>Permit</th></tr></thead>
    <tbody>${row("Personal photos", "personal")}${row("Commercial", "commercial")}${row("Paid workshop or tour", "workshops")}${row("Wedding", "weddings")}${droneRow}</tbody>
  </table></div>
</div></section>

<section class="band pt0"><div class="wrap cols">
  ${card("Personal and hobby photos", own("personal"))}
  ${card("When it counts as commercial", own("commercial"))}
  ${card("Paid workshops and tours", own("workshops"))}
  ${card("Weddings", own("weddings"))}
  ${card("Cultural guidelines", own("cultural"))}
  ${card("Restrictions", own("restrictions"))}
  ${card("Fees", own("cost"))}
  ${card("How far ahead to apply", own("leadTime"))}
  ${card("How to apply", own("howToApply"))}
  ${gaps ? `<div class="card gap"><h3>Not stated by the sources</h3><ul>${gaps}</ul></div>` : ""}
  ${conflicts ? `<div class="card gap"><h3>Official pages disagree</h3><ul>${conflicts}</ul><p class="src">Confirm with the land manager.</p></div>` : ""}
</div></section>

<section class="band pt0"><div class="wrap">
  <div class="paid">
    <div><h2>Running a workshop, tour or wedding here?</h2><p>Shutter Host has tools for photographers who run events: listings, bookings, gear and more.</p></div>
    <a class="btn" href="${HUB_URL}">See Shutter Host</a>
  </div>
</div></section>

<section class="band pt0"><div class="wrap changes">
  <div>
    <h2>Last changed</h2>
    <ul class="log"><li><b>${esc(checked ? niceDate(checked) : "Not yet checked")}</b>First checked. <span>No changes recorded yet.</span></li></ul>
  </div>
  <div class="alert"><h3>Get told when these rules change</h3><p>Save ${esc(name)} with a free Shutter Host account and get an email when its rules change.</p><a class="btn" href="${saveUrl(location.id)}">Save and get alerts</a></div>
</div></section>

<section class="band pt0"><div class="wrap">
  <h2>Sources</h2>
  <ol class="sources">${sourceList}</ol>
</div></section>`;

  return layout(
    {
      title,
      description,
      canonical,
      root: "../",
      jsonLd: [
        {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: faq.map((x) => ({
            "@type": "Question",
            name: x.q,
            acceptedAnswer: { "@type": "Answer", text: (x.f.field as { text: string }).text },
          })),
        },
        {
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [...jurisdictions.map((j) => j.name), name].map((n, i) => ({
            "@type": "ListItem",
            position: i + 1,
            name: n,
          })),
        },
      ],
    },
    body,
  );
}

export const FIELD_NAMES: Record<FieldName, string> = {
  drones: "Drones",
  personal: "Personal photos",
  commercial: "Commercial photography",
  workshops: "Paid workshops and tours",
  weddings: "Weddings",
  cost: "Cost",
  leadTime: "Lead time",
  howToApply: "How to apply",
  restrictions: "Restrictions",
  cultural: "Cultural guidelines",
};
