// Small helpers for writing HTML safely. Every value that comes from data/
// goes through esc() before it joins a page.

export function esc(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** JSON for a <script type="application/ld+json"> block, safe inside HTML. */
export function jsonLd(value: unknown): string {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}

/** URL folder for a country hub, e.g. "new-zealand/". */
export function countryPath(name: string): string {
  return `${name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}/`;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** 2026-11-29 to "29 Nov 2026". */
export function niceDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return `${d} ${MONTHS.at(m - 1)} ${y}`;
}

/**
 * A short hash of the stylesheets, set by the build. Added to their links so a
 * browser fetches the new styles as soon as they change, instead of pairing a
 * new page with an old cached stylesheet.
 */
let assetVersion = "";
export function setAssetVersion(version: string): void {
  assetVersion = version;
}

export interface PageMeta {
  title: string;
  description: string;
  /** Absolute canonical URL. */
  canonical: string;
  /** Path back to the site root from this page, e.g. "../". */
  root: string;
  jsonLd?: unknown[];
  /** Keep the page out of search engines (the search results page). */
  noindex?: boolean;
}

export function layout(meta: PageMeta, body: string): string {
  const ld = (meta.jsonLd ?? [])
    .map((x) => `<script type="application/ld+json">${jsonLd(x)}</script>`)
    .join("\n");
  return `<!doctype html>
<html lang="en-AU">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(meta.title)}</title>
<meta name="description" content="${esc(meta.description)}">
<link rel="canonical" href="${esc(meta.canonical)}">${meta.noindex ? '\n<meta name="robots" content="noindex">' : ""}
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Sora:wght@500;600;700;800&display=swap">
<link rel="stylesheet" href="${meta.root}tokens.css${assetVersion ? `?v=${assetVersion}` : ""}">
<link rel="stylesheet" href="${meta.root}styles.css${assetVersion ? `?v=${assetVersion}` : ""}">
${ld}
</head>
<body>
<header class="band top-band"><div class="wrap top">
  <a class="app-brand" href="${meta.root}" aria-label="PermitHost home">
    <span class="app-brand-mark"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 8.75 18 5.29M14.81 10.38l6 3.46M14.81 13.62v6.93M12 15.25 6 18.71M9.19 13.62 3.19 10.16M9.19 10.38V3.45"/></svg></span>
    <span class="app-brand-name">Shutter<span class="text-gradient">Host</span></span><span class="app-brand-sub">PermitHost</span>
  </a>
  <nav class="toplinks"><a class="toplink" href="${meta.root}search/">Search</a><a class="toplink" href="https://hub.shutterhost.com.au/">Shutter Host</a></nav>
</div></header>
<main>
${body}
</main>
<footer class="band foot"><div class="wrap">
  PermitHost is a guide, not legal advice. Rules change: confirm with the land manager before you shoot or fly.
</div></footer>
</body>
</html>
`;
}
