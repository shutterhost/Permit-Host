# PermitHost

Drone and photography permit rules by location, for Australia, New Zealand and
Antarctica. Part of the Shutter Host family.

Each location answers the questions people search for: can I fly my drone here,
do I need a permit to shoot, what about paid workshops and weddings, what does
it cost, how far ahead do I apply. Every answer links to the official source it
came from, with the date it was checked.

## Commands

```
npm ci
npm run validate   # check every file in data/
npm test           # validator and resolver tests
npm run typecheck
npm run build      # validate, then write the public site to dist/ (SITE_URL sets its address)
npm start          # serve dist/ and /search/ on $PORT, as Railway does
npm run import:maps -- <folder>   # rebuild data/maps from official boundary GeoJSON (docs/DATA.md)
```

## Layout

```
data/
  jurisdictions/   countries, states and regions (CASA and NZ CAA drone rules live here)
  managers/        who runs the land: parks agencies, councils, trusts
  locations/       one file per place
  maps/            park boundary outlines from official data
src/shared/        types, the validator, and the resolver that reads a location down its chain
src/site/          the public pages: location, country, state and region pages, the home page, styles
scripts/           build, validate, import maps, and the server (serve.mjs, with search.mjs for /search/)
docs/              PLAN.md (product) and DATA.md (the data format)
```

## Deploying

Railway builds and serves the site (`railway.toml`): `npm run build`, then
`npm start`, with a health check at `/health`. The live address is
https://permits.shutterhost.com.au.

## Search

Search runs on the server, so the site still loads no scripts. The build
writes `dist/search-index.json` (each place's name, other names it is searched
by, state, country, land manager and drone answer) and a results page
template at `dist/search/index.html`. `scripts/serve.mjs` answers
`/search/?q=` by matching every word of the query against the index
(`scripts/search.mjs`) and filling the template, escaping the query
everywhere it appears. Words like "can I fly a drone at" are ignored. Results
pages are kept out of search engines (`noindex` and `Disallow: /search/`). To
make a place easier to find, add the names people use to its `searchTerms`.
