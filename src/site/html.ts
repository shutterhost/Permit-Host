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

export interface PageMeta {
  title: string;
  description: string;
  /** Absolute canonical URL. */
  canonical: string;
  /** Path back to the site root from this page, e.g. "../". */
  root: string;
  jsonLd?: unknown[];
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
<link rel="canonical" href="${esc(meta.canonical)}">
<link rel="stylesheet" href="${meta.root}styles.css">
${ld}
</head>
<body>
<header class="band top-band"><div class="wrap top">
  <a class="brand" href="${meta.root}">Permit<span>Host</span></a>
  <a class="toplink" href="https://hub.shutterhost.com.au/">Shutter Host</a>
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
