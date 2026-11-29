// npm test: a location reads down its chain, nearest answer first, and the
// real data resolves for every location.

import assert from "node:assert/strict";
import { loadData } from "../../scripts/load.ts";
import { indexEntries, resolve } from "./resolve.ts";
import { FIELDS, type Entry } from "./types.ts";

const { files, parseErrors } = loadData();
assert.deepEqual(parseErrors, []);
const data = indexEntries(files.map((f) => f.data as Entry));

// Uluru: the park's own drone ban comes first, then CASA's national rules.
const uluru = resolve(data, "uluru");
assert.deepEqual(
  uluru.drones.map((l) => l.from.id),
  ["uluru", "au"],
);
assert.equal(uluru.drones[0].field.status === "stated" && uluru.drones[0].field.droneState, "banned");
assert.ok(uluru.drones[1].sources.some((s) => s.url.includes("casa.gov.au")));

// Milford Sound: the location, then DOC's rules for all conservation land,
// then the CAA rules for New Zealand.
assert.deepEqual(
  resolve(data, "milford-sound").drones.map((l) => l.from.id),
  ["milford-sound", "doc", "nz"],
);

// Every location answers every field, and every stated layer has its sources.
for (const id of data.locations.keys()) {
  const r = resolve(data, id);
  for (const name of FIELDS) {
    assert.ok(r[name].length > 0, `${id} has no answer for ${name}`);
    assert.equal(r[name][0].from.id, id, `${id}.${name} should be answered on the location first`);
    for (const layer of r[name]) {
      if (layer.field.status === "stated") {
        assert.equal(layer.sources.length, layer.field.sources.length, `${id}.${name}: a source failed to resolve`);
      }
    }
  }
}

assert.throws(() => resolve(data, "nowhere"), /No location/);

console.log(`resolve: ${data.locations.size} locations resolve cleanly`);
