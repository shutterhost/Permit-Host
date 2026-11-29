// npm run build: validates data/, then writes the public site to dist/.
// SITE_URL sets the address used in canonical links and the sitemap.

import { createHash } from "node:crypto";
import { copyFileSync, cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { indexEntries } from "../src/shared/resolve.ts";
import type { Entry } from "../src/shared/types.ts";
import { validate } from "../src/shared/validate.ts";
import { renderAlerts } from "../src/site/alerts.ts";
import { loadMaps } from "../src/site/maps.ts";
import { hubCountries, hubPath, renderHub } from "../src/site/hub.ts";
import { setAssetVersion } from "../src/site/html.ts";
import { photoCss } from "../src/site/photos.ts";
import { renderIndex } from "../src/site/index.ts";
import { locationPath, renderLocation } from "../src/site/page.ts";
import { renderSearchTemplate, searchIndex } from "../src/site/search.ts";
import { regionHubs, regionPath, renderRegion } from "../src/site/region.ts";
import { siteStats, statsJson } from "../src/site/stats.ts";
import { loadData } from "./load.ts";

const siteUrl = (process.env.SITE_URL ?? "https://permits.shutterhost.com.au").replace(/\/$/, "");
const out = "dist";

const { files, parseErrors } = loadData();
const errors = [...parseErrors, ...validate(files, new Date().toISOString().slice(0, 10))];
if (errors.length) {
  console.error(`Not building: ${errors.length} problem(s) in data/. Run npm run validate.`);
  process.exit(1);
}
const data = indexEntries(files.map((f) => f.data as Entry));
const maps = loadMaps();

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
// Photo crops go in the stylesheet: the CSP blocks inline style attributes.
const styles = `${readFileSync("src/site/styles.css", "utf8")}\n/* Photo crops (generated) */\n${photoCss()}\n`;
setAssetVersion(
  createHash("sha256")
    .update(readFileSync("src/site/tokens.css"))
    .update(styles)
    .digest("hex")
    .slice(0, 10),
);
copyFileSync("src/site/tokens.css", join(out, "tokens.css"));
cpSync("src/site/photos", join(out, "photos"), { recursive: true });
writeFileSync(join(out, "styles.css"), styles);
writeFileSync(join(out, "index.html"), renderIndex(data, { siteUrl }));

const urls = [`${siteUrl}/`];
for (const location of data.locations.values()) {
  const dir = join(out, locationPath(location));
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "index.html"), renderLocation(data, location.id, { siteUrl, maps }));
  urls.push(`${siteUrl}/${locationPath(location)}`);
}

for (const country of hubCountries(data)) {
  const dir = join(out, hubPath(country));
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "index.html"), renderHub(data, country, { siteUrl }));
  urls.push(`${siteUrl}/${hubPath(country)}`);
}

for (const hub of regionHubs(data)) {
  const dir = join(out, regionPath(hub));
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "index.html"), renderRegion(data, hub, { siteUrl }));
  urls.push(`${siteUrl}/${regionPath(hub)}`);
}

const lastmod = new Date().toISOString().slice(0, 10);
writeFileSync(
  join(out, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
    .map((u) => `  <url><loc>${u}</loc><lastmod>${lastmod}</lastmod></url>`)
    .join("\n")}\n</urlset>\n`,
);
writeFileSync(join(out, "alerts.json"), renderAlerts(data, { siteUrl }));
writeFileSync(join(out, "stats.json"), statsJson(siteStats(data), lastmod));
mkdirSync(join(out, "search"), { recursive: true });
writeFileSync(join(out, "search", "index.html"), renderSearchTemplate({ siteUrl }));
writeFileSync(join(out, "search-index.json"), `${JSON.stringify(searchIndex(data))}\n`);
writeFileSync(join(out, "robots.txt"), `User-agent: *\nAllow: /\nDisallow: /search/\nSitemap: ${siteUrl}/sitemap.xml\n`);

console.log(`Built ${data.locations.size} location pages and ${hubCountries(data).length} country hubs and ${regionHubs(data).length} state and region pages to ${out}/ for ${siteUrl}`);
