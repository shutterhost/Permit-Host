// npm test: every page renders, every stated field reaches its page, and
// data is escaped.

import assert from "node:assert/strict";
import { loadData } from "../../scripts/load.ts";
import { indexEntries } from "../shared/resolve.ts";
import type { Entry, Location } from "../shared/types.ts";
import { esc } from "./html.ts";
import { hubCountries, locationsIn, renderHub, summary } from "./hub.ts";
import { fingerprint, renderAlerts } from "./alerts.ts";
import { renderIndex } from "./index.ts";
import { renderLocation } from "./page.ts";

const opts = { siteUrl: "https://example.test" };
const { files } = loadData();
const entries = files.map((f) => f.data as Entry);
const data = indexEntries(entries);

for (const location of data.locations.values()) {
  const html = renderLocation(data, location.id, opts);
  assert.ok(html.includes(`<h1>Can you fly a drone ${location.preposition ?? "at"} ${esc(location.name)}?</h1>`), `${location.id}: no title`);
  assert.ok(html.includes(`<link rel="canonical" href="https://example.test/${location.id}/">`), `${location.id}: no canonical`);
  assert.ok(!/[\u2013\u2014]/.test(html), `${location.id}: en or em dash on the page`);

  // Everything is free: each stated field on the location is on its page.
  for (const [field, f] of Object.entries(location.rules)) {
    if (f?.status === "stated") assert.ok(html.includes(esc(f.text)), `${location.id}: ${field} missing from its page`);
  }
}

// Fees are on the page.
assert.ok(renderLocation(data, "milford-sound", opts).includes("$930"));
assert.ok(renderLocation(data, "centennial-park", opts).includes("$880"));

// Data is escaped.
const uluru = data.locations.get("uluru") as Location;
const evil: Location = { ...uluru, id: "evil", name: `<script>alert(1)</script>` };
const withEvil = indexEntries([...entries, evil]);
const page = renderLocation(withEvil, "evil", opts);
assert.ok(!page.includes("<script>alert(1)</script>"));
assert.ok(page.includes("&lt;script&gt;alert(1)&lt;/script&gt;"));
assert.ok(!renderIndex(withEvil, opts).includes("<script>alert(1)</script>"));

// Country hubs: Australia and New Zealand, counts match the data.
const hubs = hubCountries(data).map((c) => c.id).sort();
assert.deepEqual(hubs, ["au", "nz"]);
for (const id of hubs) {
  const country = data.jurisdictions.get(id)!;
  const html = renderHub(data, country, opts);
  const spots = locationsIn(data, country);
  for (const l of spots) assert.ok(html.includes(`href="../${l.id}/"`), `${id} hub misses ${l.id}`);
  assert.ok(html.includes(esc(summary(spots, country.name))));
}
assert.equal(
  summary([data.locations.get("uluru")!, data.locations.get("blue-mountains")!, data.locations.get("bondi-beach")!], "Test"),
  "Of the 3 places PermitHost covers in Test, 1 bans recreational flying, 1 needs a permit and 1 doesn't say, so ask first.",
);

// alerts.json: every location, valid ids and fingerprints, stable across a
// re-check, different when a rule changes.
const alerts = JSON.parse(renderAlerts(data, opts, new Date("2026-11-29T00:00:00Z")));
assert.equal(alerts.version, 1);
assert.equal(alerts.locations.length, data.locations.size);
for (const l of alerts.locations) {
  assert.match(l.id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
  assert.match(l.fingerprint, /^[0-9a-f]{16}$/);
  assert.equal(l.url, `https://example.test/${l.id}/`);
}
const base = data.locations.get("uluru")!;
const before = fingerprint(data, base);
const rechecked: Location = { ...base, sources: base.sources.map((s) => ({ ...s, checked: "2027-01-01" })) };
assert.equal(fingerprint(indexEntries([...entries.filter((e) => e.id !== "uluru"), rechecked]), rechecked), before);
const changed: Location = { ...base, rules: { ...base.rules, personal: { status: "not-stated", ask: "Parks Australia" } } };
assert.notEqual(fingerprint(indexEntries([...entries.filter((e) => e.id !== "uluru"), changed]), changed), before);
// A change to the national rules reaches every location under them.
const au = data.jurisdictions.get("au")!;
const auChanged = { ...au, rules: { ...au.rules, drones: { ...(au.rules.drones as object), text: "Changed." } } } as Entry;
assert.notEqual(fingerprint(indexEntries([...entries.filter((e) => e.id !== "au"), auChanged]), base), before);

// The save button goes to the Hub's save page.
assert.ok(renderLocation(data, "uluru", opts).includes('href="https://hub.shutterhost.com.au/permits/save/uluru"'));

// Photos: the home cover, Lake Tekapo, Antarctica and the NZ hub, each with alt text and a file.
const { existsSync } = await import("node:fs");
assert.match(renderIndex(data, opts), /class="cover-img ph-tekapo-church" src="photos\/tekapo-church-1600\.jpg"/);
for (const id of ["lake-tekapo", "antarctica"]) {
  const html = renderLocation(data, id, opts);
  assert.match(html, /class="banner-img[^"]*"[^>]*alt="[^"]{20,}"/, `${id}: no photo`);
  assert.ok(html.includes('Photo: <a href="https://ctphotography.com.au/">Craig Turnbull</a>'), `${id}: no photo credit`);
}
for (const f of ["tekapo-church", "antarctica-ship", "tasman-lake", "hooker-valley"]) {
  for (const w of [800, 1600]) assert.ok(existsSync(`src/site/photos/${f}-${w}.jpg`), `missing ${f}-${w}.jpg`);
}

assert.ok(renderLocation(data, "antarctica", opts).includes("<h1>Can you fly a drone in Antarctica?</h1>"));
assert.ok(renderLocation(data, "bruny-island", opts).includes("<h1>Can you fly a drone on Bruny Island?</h1>"));

// Maps: every location with a boundary file draws it with its attribution,
// and the others draw no map.
const { loadMaps, MAP_SOURCES } = await import("./maps.ts");
const maps = loadMaps();
assert.ok(maps.size >= 14, `only ${maps.size} maps`);
for (const [id, m] of maps) {
  assert.ok(data.locations.has(id), `map for unknown location ${id}`);
  assert.equal(m.source, MAP_SOURCES[id].source);
  assert.ok(m.rings.length > 0 && m.rings.every((r) => r.length >= 4), `${id}: empty outline`);
  for (const r of m.rings) for (const [lon, lat] of r) assert.ok(Math.abs(lon) <= 180 && Math.abs(lat) <= 90);
  const html = renderLocation(data, id, { ...opts, maps });
  assert.ok(html.includes('<figure class="map">'), `${id}: no map`);
  assert.ok(/Boundary: (Collaborative Australian Protected Areas Database|Crown Copyright: Department of Conservation)/.test(html), `${id}: no attribution`);
}
assert.ok(!renderLocation(data, "bondi-beach", { ...opts, maps }).includes('class="map"'));

console.log(`site: ${data.locations.size} pages render with every field, data escaped`);

// The home page groups each country by state or region, in collapsed sections.
{
  const home = renderIndex(data, opts);
  assert.ok(home.includes('<details class="region"><summary><span>Victoria</span>'), "home: Victoria section");
  assert.ok(!home.includes("<details open"), "home: sections start collapsed");
  for (const l of data.locations.values()) assert.ok(home.includes(`href="${l.id}/"`), `home: ${l.id} listed`);
}

// State and region pages: one per state with two or more places, linked
// from the home page, and every place on its state's page.
{
  const { regionHubs, regionPath, renderRegion } = await import("./region.ts");
  const hubs = regionHubs(data);
  const vic = hubs.find((h) => h.region.id === "au-vic");
  assert.ok(vic && regionPath(vic) === "australia/victoria/", "victoria page path");
  const page = renderRegion(data, vic!, opts);
  assert.ok(page.includes("<h1>Can you fly a drone in Victoria&#39;s parks?</h1>"));
  for (const l of vic!.locations) assert.ok(page.includes(`href="../../${l.id}/"`), `victoria page lists ${l.id}`);
  assert.ok(renderIndex(data, opts).includes('href="australia/victoria/"'), "home links the victoria page");
  assert.ok(hubs.every((h) => h.locations.length >= 2), "no single-place state pages");
}

// The home page stats are counted from the data and add up.
{
  const { siteStats, statsJson } = await import("./stats.ts");
  const s = siteStats(data);
  assert.equal(s.places, data.locations.size);
  assert.equal(s.answers.reduce((n, a) => n + a.count, 0), s.places, "stats: drone answers add up to the places");
  assert.ok(renderIndex(data, opts).includes(`<b>${s.places}</b><span>places</span>`), "home shows the place count");
  // stats.json, read by the marketing site: only the public counts.
  const json = JSON.parse(statsJson(s, "2026-01-01"));
  assert.deepEqual(Object.keys(json).sort(), ["built", "countries", "managers", "places", "sources"]);
  assert.equal(json.places, data.locations.size);
}

// No inline style attributes: the CSP blocks them, so they'd be silently ignored.
for (const l of data.locations.values()) {
  assert.ok(!/<[^>]+\sstyle="/.test(renderLocation(data, l.id, opts)), `${l.id}: inline style attribute`);
}
assert.ok(!/<[^>]+\sstyle="/.test(renderIndex(data, opts)), "home: inline style attribute");
