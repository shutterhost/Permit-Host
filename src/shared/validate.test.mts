// npm test: the validator must pass good data and catch each kind of mistake.

import assert from "node:assert/strict";
import { validate, type LoadedFile } from "./validate.ts";

const TODAY = "2026-11-29";

function source(id = "s1") {
  return { id, title: "Official page", url: "https://example.gov.au/page", checked: "2026-11-01", readBy: "fetched", recheck: "auto" };
}

function allFields(extra: Record<string, unknown> = {}) {
  const notStated = { status: "not-stated", ask: "the land manager" };
  return {
    drones: { status: "stated", text: "Banned.", sources: ["s1"], droneState: "banned" },
    personal: notStated,
    commercial: notStated,
    workshops: notStated,
    weddings: notStated,
    cost: notStated,
    leadTime: notStated,
    howToApply: notStated,
    restrictions: notStated,
    cultural: notStated,
    ...extra,
  };
}

function good(): LoadedFile[] {
  return [
    { path: "j/au.json", kind: "jurisdiction", name: "au", data: { kind: "jurisdiction", id: "au", name: "Australia", parent: null, rules: {}, conflicts: [], sources: [] } },
    { path: "m/park.json", kind: "manager", name: "park", data: { kind: "manager", id: "park", name: "Park agency", jurisdiction: "au", website: "https://example.gov.au/", rules: {}, conflicts: [], sources: [] } },
    {
      path: "l/spot.json",
      kind: "location",
      name: "spot",
      data: { kind: "location", id: "spot", name: "Spot", manager: "park", jurisdiction: "au", searchTerms: ["spot drone"], launch: true, rules: allFields(), conflicts: [], sources: [source()] },
    },
  ];
}

/** good() with the location's data changed by `edit`. */
function withLocation(edit: (d: Record<string, any>) => void): LoadedFile[] {
  const files = good();
  edit(files[2].data as Record<string, any>);
  return files;
}

function expectError(files: LoadedFile[], fragment: string) {
  const errors = validate(files, TODAY);
  assert.ok(
    errors.some((e) => e.includes(fragment)),
    `expected an error containing "${fragment}", got:\n${errors.join("\n") || "(none)"}`,
  );
}

let n = 0;
function test(name: string, fn: () => void) {
  fn();
  n++;
  console.log(`  ok  ${name}`);
}

test("good data passes", () => assert.deepEqual(validate(good(), TODAY), []));

test("a stated field without a source fails", () =>
  expectError(withLocation((d) => (d.rules.drones.sources = [])), "cites no source"));

test("a field citing a source the file doesn't list fails", () =>
  expectError(withLocation((d) => (d.rules.drones.sources = ["nope"])), 'unknown source "nope"'));

test("a location missing a field fails", () =>
  expectError(withLocation((d) => delete d.rules.cultural), "rules.cultural is missing"));

test("not stated needs someone to ask", () =>
  expectError(withLocation((d) => (d.rules.cost = { status: "not-stated" })), "needs \"ask\""));

test("the drones field needs a drone state", () =>
  expectError(withLocation((d) => delete d.rules.drones.droneState), "needs droneState"));

test("only the drones field takes a drone state", () =>
  expectError(
    withLocation((d) => (d.rules.cost = { status: "stated", text: "Free.", sources: ["s1"], droneState: "banned" })),
    "only the drones field",
  ));

test("a location's permit fields need a permit answer", () =>
  expectError(
    withLocation((d) => (d.rules.commercial = { status: "stated", text: "Needs approval.", sources: ["s1"] })),
    "rules.commercial needs permit",
  ));

test("only permit fields take a permit answer", () =>
  expectError(
    withLocation((d) => (d.rules.cost = { status: "stated", text: "Free.", sources: ["s1"], permit: "no" })),
    "has permit",
  ));

test("an unknown field fails", () =>
  expectError(withLocation((d) => (d.rules.parking = { status: "not-stated", ask: "x" })), "not a known field"));

test("a source must be https", () =>
  expectError(withLocation((d) => (d.sources[0].url = "http://example.gov.au")), "https link"));

test("a check date in the future fails", () =>
  expectError(withLocation((d) => (d.sources[0].checked = "2030-01-01")), "in the future"));

test("a missing manager fails", () =>
  expectError(withLocation((d) => (d.manager = "nobody")), 'manager "nobody" does not exist'));

test("the id must match the file name", () =>
  expectError(withLocation((d) => (d.id = "other")), "does not match the file name"));

test("an en or em dash anywhere fails", () => {
  expectError(withLocation((d) => (d.rules.drones.text = "Banned \u2013 always.")), "en or em dash");
  expectError(withLocation((d) => (d.name = "Spot \u2014 north")), "en or em dash");
});

test("an emoji fails", () =>
  expectError(withLocation((d) => (d.rules.drones.text = "Banned \u{1F6AB}")), "emoji"));

test("a conflict needs two sources", () =>
  expectError(
    withLocation((d) => (d.conflicts = [{ field: "leadTime", text: "Pages disagree.", sources: ["s1"] }])),
    "needs the two",
  ));

test("a jurisdiction loop fails", () => {
  const files = good();
  files.push({ path: "j/a.json", kind: "jurisdiction", name: "a", data: { kind: "jurisdiction", id: "a", name: "A", parent: "b", rules: {}, conflicts: [], sources: [] } });
  files.push({ path: "j/b.json", kind: "jurisdiction", name: "b", data: { kind: "jurisdiction", id: "b", name: "B", parent: "a", rules: {}, conflicts: [], sources: [] } });
  expectError(files, "loops back");
});

console.log(`validate: ${n} tests passed`);
