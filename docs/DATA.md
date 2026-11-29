# PermitHost: the data

All permit data lives in `data/` as JSON, one file per entry. `npm run validate`
checks every file, and a build must run it first, so an unsourced or broken
entry never ships. The exact shape is in `src/shared/types.ts`;
`src/shared/validate.ts` enforces it.

## Three kinds of entry

| Folder | Kind | Example | Holds |
| --- | --- | --- | --- |
| `data/jurisdictions/` | `jurisdiction` | `au.json`, `au-nsw.json` | Rules that apply across a country or state. CASA and NZ CAA drone rules live on `au` and `nz`. `parent` is the next level up, `null` for a country |
| `data/managers/` | `manager` | `doc.json` | Who runs the land, and rules that apply across everything they manage (DOC's drone permits for all conservation land) |
| `data/locations/` | `location` | `uluru.json` | One place. Points at its `manager` and `jurisdiction` |

A location page reads down the chain: the location, then its manager, then its
jurisdictions up to the country (`src/shared/resolve.ts`). Nearest comes first.
For Milford Sound the drone answer is the Milford rule, then DOC's rule for all
conservation land, then the CAA rules for New Zealand.

A location may set `preposition` (`at`, `in`, `on`, `at the`, `in the` or
`on the`, default `at`) so its heading reads naturally: "in Antarctica", "on
Bruny Island", "on the Tongariro Alpine Crossing", "at Bondi Beach".

## The fields

Every location answers all ten, in this order:

| Field | Question it answers |
| --- | --- |
| `drones` | Can I fly my drone here? Carries a `droneState`: `allowed`, `allowed-with-conditions`, `permit-needed` or `banned` |
| `personal` | Do I need anything for personal or hobby photos? |
| `commercial` | When does a shoot count as commercial, and what does it need? |
| `workshops` | What licence covers paid workshops and tours? Usually separate from filming permits |
| `weddings` | Ceremony bookings and photographer permits |
| `cost` | Fees and bonds, with the date the schedule applies from |
| `leadTime` | How far ahead to apply |
| `howToApply` | The official form or page |
| `restrictions` | Closed areas, gear limits, wildlife buffers, insurance |
| `cultural` | Traditional Owner or iwi guidelines on what can be photographed |

Jurisdictions and managers state only the fields they have rules for.

## Stated or not stated

A field is one of two things:

```json
{ "status": "stated", "text": "No approval needed for personal photos.", "sources": ["policy"] }
{ "status": "not-stated", "ask": "the council" }
```

A stated field cites at least one id from the file's own `sources`. On a
location, `personal`, `commercial`, `workshops` and `weddings` also carry a one
word `permit` answer for the page's quick table: `no`, `yes`, `licence`,
`depends`, or `not-allowed` when the land manager won't issue a permit for it
at all. A field no
official source states is `not-stated`, with who to ask. Gaps are shown on the
page, never filled in.

## Sources

```json
{
  "id": "policy",
  "title": "NSW NPWS, filming and photography policy",
  "url": "https://www.environment.nsw.gov.au/...",
  "checked": "2026-11-29",
  "readBy": "fetched",
  "recheck": "auto"
}
```

- `readBy`: `fetched` (read by a script or agent), `pasted` (text copied from
  the page by a person), or `supplied-file` (the PDF or document itself).
- `recheck`: `auto` if the monthly recheck script can read the page, `manual`
  if the site blocks automated access (bot checks), so a person rechecks it.
  Waverley Council, Rottnest Island Authority, the Opera House, CASA and the NZ
  CAA are all manual today.

Only official sources count. A search snippet, an AI summary, a tour operator's
or a directory's page is not a source, however accurate it looks.

## Conflicts

When two official pages disagree, both go in `conflicts`, and the page shows
both with "confirm with the land manager":

```json
{ "field": "leadTime", "text": "10 working days on the drone page, 5 on the fees page.", "sources": ["drones", "fees"] }
```

## What the validator checks

- Every file parses, its `kind` matches its folder, its `id` matches its file name.
- Every location has all ten fields.
- Every stated field cites at least one source, and every cited id exists.
- The drones field has a `droneState`; no other field does.
- A location's personal, commercial, workshops and weddings fields, when stated,
  have a `permit` answer; no other field does.
- Sources are https, checked on a real date that isn't in the future.
- Managers, jurisdictions and parents all exist, and no jurisdiction chain loops.
- No en or em dashes and no emoji anywhere in the data.

## Everything is free

`npm run build` writes the public site to `dist/`. Every field is shown on its
location's page, fees and lead times included, and `npm test` fails if a
stated field is missing from its page.

## Country hubs

A country with two or more locations gets a hub page (`src/site/hub.ts`): its
national drone rules, then every location's drone answer grouped by state or
region. Its summary ("Of the 15 places ..., 8 ban recreational flying ...") is
counted from the locations' `droneState`, so a hub never says anything the
location pages don't.

## alerts.json and saved places

Every build writes `dist/alerts.json`: each location's id, name, page URL and a
16 character fingerprint (`src/site/alerts.ts`). The fingerprint covers what a
reader sees, every field down the chain and the conflicts, but not when a
source was last checked, so re-checking a source without a change leaves it
the same. The Hub reads this file once a day and emails people who saved a
place when its fingerprint changes (see sony-loan-gear `docs/permithost.md`).
Each location page's "Save and get alerts" button links to the Hub's save
page; the Hub does the saving, behind its own sign-in.

## stats.json

Every build also writes `dist/stats.json`: the number of places, countries,
land managers and official sources, and the build date (`statsJson()` in
`src/site/stats.ts`, the same counts as the home page band). The Shutter Host
marketing site reads `places` from it, so its PermitHost card never needs
updating by hand. It holds nothing but those public counts.

## Maps

`data/maps/<location id>.json` holds a park's boundary as a small outline, drawn
on its page as plain SVG with a scale bar and the dataset's attribution
(`src/site/maps.ts`). Only official boundary data is used:

| Dataset | Places | Licence and attribution |
| --- | --- | --- |
| CAPAD 2024 (terrestrial and marine), DCCEEW | Australian national parks, the Great Barrier Reef Marine Park | CC BY: "Collaborative Australian Protected Areas Database (CAPAD) 2024, Commonwealth of Australia 2025", acknowledging DCCEEW. Current as at 30 June 2024 |
| DOC Public Conservation Land and Marine Reserves | NZ national parks, the Stack Conservation Area, Cathedral Cove | CC BY 4.0: "Crown Copyright: Department of Conservation Te Papa Atawhai [year]", with when the data was acquired and that it may now be out of date |

`MAP_SOURCES` in `src/site/maps.ts` records each place's dataset and the query
that selects its feature. To refresh: fetch each feature as GeoJSON (EPSG:4326)
from the dataset's query endpoint (`DATASETS`) into a folder, one
`<location id>.geojson` each, then run
`FETCHED=YYYY-MM-DD npm run import:maps -- <folder>`. The import merges the
polygons, simplifies them for a 640 px map and rounds to about 10 m.

K'gari's map keeps only the Great Sandy National Park polygons north of
25.85 degrees south (the island), leaving off the mainland Cooloola section;
filter the raw file the same way before a refresh.

Places with no official boundary (beaches, buildings, towns, and Antarctica,
whose openly reachable coastline data forbids commercial use) get no map
rather than a guessed one. DOC has said its open data service addresses change
from April 2026, so check `DATASETS` before a refresh.
