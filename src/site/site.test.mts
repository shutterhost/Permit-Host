// npm test: every page renders, every stated field reaches its page, and
// data is escaped.

import assert from "node:assert/strict";
import { loadData } from "../../scripts/load.ts";
import { indexEntries } from "../shared/resolve.ts";
import type { Entry, Location } from "../shared/types.ts";
import { esc } from "./html.ts";
import { hubCountries, locationsIn, renderHub, summary } from "./hub.ts";
import { renderIndex } from "./index.ts";
import { renderLocation } from "./page.ts";

const opts = { siteUrl: "https://example.test" };
const { files } = loadData();
const entries = files.map((f) => f.data as Entry);
const data = indexEntries(entries);

for (const location of data.locations.values()) {
  const html = renderLocation(data, location.id, opts);
  assert.ok(html.includes(`<h1>Can you fly a drone at ${esc(location.name)}?</h1>`), `${location.id}: no title`);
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
  "Of the 3 places PermitHost covers in Test, 1 ban recreational flying, 1 need a permit and 1 don't say, so ask first.",
);

console.log(`site: ${data.locations.size} pages render with every field, data escaped`);
