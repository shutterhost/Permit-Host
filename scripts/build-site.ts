// npm run build: validates data/, then writes the public site to dist/.
// SITE_URL sets the address used in canonical links and the sitemap.

import { copyFileSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { indexEntries } from "../src/shared/resolve.ts";
import type { Entry } from "../src/shared/types.ts";
import { validate } from "../src/shared/validate.ts";
import { renderIndex } from "../src/site/index.ts";
import { locationPath, renderLocation } from "../src/site/page.ts";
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

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
copyFileSync("src/site/styles.css", join(out, "styles.css"));
writeFileSync(join(out, "index.html"), renderIndex(data, { siteUrl }));

const urls = [`${siteUrl}/`];
for (const location of data.locations.values()) {
  const dir = join(out, locationPath(location));
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "index.html"), renderLocation(data, location.id, { siteUrl }));
  urls.push(`${siteUrl}/${locationPath(location)}`);
}

const lastmod = new Date().toISOString().slice(0, 10);
writeFileSync(
  join(out, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
    .map((u) => `  <url><loc>${u}</loc><lastmod>${lastmod}</lastmod></url>`)
    .join("\n")}\n</urlset>\n`,
);
writeFileSync(join(out, "robots.txt"), `User-agent: *\nAllow: /\nSitemap: ${siteUrl}/sitemap.xml\n`);

console.log(`Built ${data.locations.size} location pages to ${out}/ for ${siteUrl}`);
