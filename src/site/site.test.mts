// npm test: every page renders, paid detail never reaches a public page,
// and data is escaped.

import assert from "node:assert/strict";
import { loadData } from "../../scripts/load.ts";
import { indexEntries } from "../shared/resolve.ts";
import type { Entry, Location } from "../shared/types.ts";
import { esc } from "./html.ts";
import { renderIndex } from "./index.ts";
import { LOCKED_FIELDS, renderLocation } from "./page.ts";

const opts = { siteUrl: "https://example.test" };
const { files } = loadData();
const entries = files.map((f) => f.data as Entry);
const data = indexEntries(entries);

for (const location of data.locations.values()) {
  const html = renderLocation(data, location.id, opts);
  assert.ok(html.includes(`<h1>Can you fly a drone at ${esc(location.name)}?</h1>`), `${location.id}: no title`);
  assert.ok(html.includes(`<link rel="canonical" href="https://example.test/${location.id}/">`), `${location.id}: no canonical`);
  assert.ok(!/[\u2013\u2014]/.test(html), `${location.id}: en or em dash on the page`);

  // Paid detail: no locked field's text from anywhere in the chain.
  for (const entry of entries) {
    for (const field of LOCKED_FIELDS) {
      const f = entry.rules[field];
      if (f?.status === "stated") {
        assert.ok(!html.includes(esc(f.text)), `${location.id}: shows locked ${field} text from ${entry.id}`);
      }
    }
  }
}

// A known fee never appears on its public page.
assert.ok(!renderLocation(data, "milford-sound", opts).includes("$930"));
assert.ok(!renderLocation(data, "centennial-park", opts).includes("$880"));

// Data is escaped.
const uluru = data.locations.get("uluru") as Location;
const evil: Location = { ...uluru, id: "evil", name: `<script>alert(1)</script>` };
const withEvil = indexEntries([...entries, evil]);
const page = renderLocation(withEvil, "evil", opts);
assert.ok(!page.includes("<script>alert(1)</script>"));
assert.ok(page.includes("&lt;script&gt;alert(1)&lt;/script&gt;"));
assert.ok(!renderIndex(withEvil, opts).includes("<script>alert(1)</script>"));

console.log(`site: ${data.locations.size} pages render, no paid detail, data escaped`);
