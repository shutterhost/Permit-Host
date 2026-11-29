// npm start: serves the built site in dist/ on $PORT (Railway sets it).
// Plain Node with no dependencies. Static files, plus /search/ filled in from
// the built index (scripts/search.mjs), with security headers.

import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize, resolve, sep } from "node:path";
import { prepare, renderSearchPage } from "./search.mjs";

const root = resolve("dist");
const port = Number(process.env.PORT) || 3000;

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".jpg": "image/jpeg",
};

const HEADERS = {
  "Content-Security-Policy": "default-src 'self'; style-src 'self' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; script-src 'none'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Strict-Transport-Security": "max-age=31536000",
};

async function send(res, status, file) {
  const body = await readFile(file);
  res.writeHead(status, {
    ...HEADERS,
    "Content-Type": TYPES[extname(file)] ?? "application/octet-stream",
    "Cache-Control": extname(file) === ".jpg" ? "public, max-age=86400" : extname(file) === ".css" ? "public, max-age=3600" : "public, max-age=300",
  });
  res.end(body);
}

// The search template and index are read once, on the first search.
let searchData = null;
async function loadSearch() {
  if (!searchData) {
    const [template, index] = await Promise.all([
      readFile(join(root, "search", "index.html"), "utf8"),
      readFile(join(root, "search-index.json"), "utf8"),
    ]);
    searchData = { template, prepared: prepare(JSON.parse(index)) };
  }
  return searchData;
}

createServer(async (req, res) => {
  try {
    if (req.method !== "GET" && req.method !== "HEAD") {
      res.writeHead(405, { ...HEADERS, Allow: "GET, HEAD" }).end();
      return;
    }
    const url = new URL(req.url ?? "/", "http://x");
    const path = decodeURIComponent(url.pathname);
    if (path === "/health") {
      res.writeHead(200, { ...HEADERS, "Content-Type": "text/plain" }).end("ok");
      return;
    }
    if (path === "/search/") {
      const { template, prepared } = await loadSearch();
      res.writeHead(200, {
        ...HEADERS,
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "public, max-age=300",
        "X-Robots-Tag": "noindex",
      });
      res.end(req.method === "HEAD" ? undefined : renderSearchPage(template, prepared, url.searchParams.get("q")));
      return;
    }
    // No empty segments: stops "/%2Fexample.com" redirecting off site.
    if (path.includes("//") || path.includes("\\")) throw new Error("bad path");
    // Folder pages live at /name/; send /name to /name/.
    if (!extname(path) && !path.endsWith("/")) {
      res.writeHead(301, { ...HEADERS, Location: `${path}/${url.search}` }).end();
      return;
    }
    const file = normalize(join(root, path.endsWith("/") ? `${path}index.html` : path));
    if (file !== root && !file.startsWith(root + sep)) throw new Error("outside dist");
    await send(res, 200, file);
  } catch {
    res.writeHead(404, { ...HEADERS, "Content-Type": "text/plain; charset=utf-8" }).end("Not found");
  }
}).listen(port, () => console.log(`PermitHost serving dist/ on port ${port}`));
