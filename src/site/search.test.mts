// npm test: search finds places by name, other names, state and land
// manager, and never puts the query on the page unescaped.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { loadData } from "../../scripts/load.ts";
import { prepare, queryWords, renderSearchPage, search } from "../../scripts/search.mjs";
import { indexEntries } from "../shared/resolve.ts";
import type { Entry } from "../shared/types.ts";
import { renderSearchTemplate, searchIndex } from "./search.ts";

const { files } = loadData();
const data = indexEntries(files.map((f) => f.data as Entry));
const prepared = prepare(searchIndex(data));
const first = (q: string) => search(prepared, q)[0]?.path;

// By name, in any case, with or without the question around it.
assert.equal(first("Uluru"), "uluru/");
assert.equal(first("can I fly a drone at bondi beach"), "bondi-beach/");
assert.equal(first("kosc"), "kosciuszko/");
// Apostrophes and accents don't matter.
assert.equal(first("kgari"), "kgari/");
assert.equal(first("K'gari"), "kgari/");
// By another name the place is searched by.
assert.equal(first("fraser island"), "kgari/");
assert.equal(first("katherine gorge"), "nitmiluk/");
// By state: every result is in that state.
const vic = search(prepared, "vic");
assert.ok(vic.length >= 5 && vic.every((e) => e.place.includes("Victoria")), "vic finds Victorian places");
// By land manager.
assert.ok(search(prepared, "parks victoria").some((e) => e.path === "grampians/"));
// Every word must match.
assert.equal(search(prepared, "uluru grampians").length, 0);
// Only filler words: no results, no error.
assert.deepEqual(queryWords("can I fly a drone"), []);
assert.equal(search(prepared, "can I fly a drone").length, 0);

// The page: query escaped everywhere, long queries cut, nothing left unfilled.
const template = renderSearchTemplate({ siteUrl: "https://example.test" });
assert.ok(template.includes('<meta name="robots" content="noindex">'));
const evil = `"><script>alert(1)</script>`;
const page = renderSearchPage(template, prepared, evil);
assert.ok(!page.includes("<script>alert(1)"), "query is escaped");
assert.ok(!page.includes("__SEARCH_"), "every placeholder filled");
assert.ok(renderSearchPage(template, prepared, null).includes("Type a park"));
assert.ok(renderSearchPage(template, prepared, "x".repeat(5000)).length < template.length + 2000);
assert.ok(renderSearchPage(template, prepared, "uluru").includes('href="../uluru/"'));

// The server allows the form to submit, and still blocks scripts.
const serve = readFileSync("scripts/serve.mjs", "utf8");
assert.ok(serve.includes("form-action 'self'") && serve.includes("script-src 'none'"));

console.log(`search: ${prepared.length} entries, matching and escaping checked`);
