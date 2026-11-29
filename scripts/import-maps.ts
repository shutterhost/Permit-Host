// npm run import:maps -- <folder of raw GeoJSON>
//
// Turns official park boundaries into the small outlines the site draws. The
// raw files are fetched from the official services listed in
// src/site/maps.ts (one <location id>.geojson each, EPSG:4326) and are not
// kept in the repo: they run to megabytes. For each one this merges every
// polygon into one outline, simplifies it to what a 640 px map can show,
// drops slivers too small to see, rounds to 4 decimal places (about 10 m) and
// writes data/maps/<location id>.json.

import { readdirSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import polygonClipping, { type MultiPolygon, type Polygon } from "polygon-clipping";
import { MAP_SOURCES, type MapFile } from "../src/site/maps.ts";

const rawDir = process.argv[2];
if (!rawDir) {
  console.error("Usage: npm run import:maps -- <folder of raw GeoJSON>");
  process.exit(1);
}
const fetched = process.env.FETCHED ?? new Date().toISOString().slice(0, 10);

type Pt = [number, number];

/** Min and max without spreading (big rings overflow the call stack). */
function range(values: number[]): [number, number] {
  let lo = Infinity;
  let hi = -Infinity;
  for (const v of values) {
    if (v < lo) lo = v;
    if (v > hi) hi = v;
  }
  return [lo, hi];
}

/**
 * Douglas-Peucker on a closed ring: split it at the point farthest from the
 * start, so neither half starts and ends on the same point.
 */
function simplifyRing(ring: Pt[], eps: number, project: (p: Pt) => Pt): Pt[] {
  if (ring.length < 5) return ring;
  const [sx, sy] = project(ring[0]);
  let far = 1;
  let best = -1;
  for (let i = 1; i < ring.length - 1; i++) {
    const [x, y] = project(ring[i]);
    const d = Math.hypot(x - sx, y - sy);
    if (d > best) {
      best = d;
      far = i;
    }
  }
  const a = simplify(ring.slice(0, far + 1), eps, project);
  const b = simplify(ring.slice(far), eps, project);
  return [...a, ...b.slice(1)];
}

/** Douglas-Peucker on an open line, in planar units. */
function simplify(points: Pt[], eps: number, project: (p: Pt) => Pt): Pt[] {
  if (points.length < 4) return points;
  const proj = points.map(project);
  const keep = new Uint8Array(points.length);
  keep[0] = keep[points.length - 1] = 1;
  const stack: [number, number][] = [[0, points.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop()!;
    let max = 0;
    let idx = -1;
    const [ax, ay] = proj[a];
    const [bx, by] = proj[b];
    const dx = bx - ax;
    const dy = by - ay;
    const len = Math.hypot(dx, dy) || 1e-12;
    for (let i = a + 1; i < b; i++) {
      const [px, py] = proj[i];
      const d = Math.abs(dy * px - dx * py + bx * ay - by * ax) / len;
      if (d > max) {
        max = d;
        idx = i;
      }
    }
    if (max > eps && idx > 0) {
      keep[idx] = 1;
      stack.push([a, idx], [idx, b]);
    }
  }
  return points.filter((_, i) => keep[i]);
}

mkdirSync("data/maps", { recursive: true });
for (const name of readdirSync(rawDir).filter((n) => n.endsWith(".geojson")).sort()) {
  const id = name.slice(0, -8);
  const source = MAP_SOURCES[id];
  if (!source) {
    console.warn(`skip ${name}: no entry in MAP_SOURCES`);
    continue;
  }
  const gj = JSON.parse(readFileSync(join(rawDir, name), "utf8")) as {
    features: { geometry: { type: string; coordinates: unknown } }[];
  };
  const polys: Polygon[] = [];
  for (const f of gj.features) {
    if (f.geometry.type === "Polygon") polys.push(f.geometry.coordinates as Polygon);
    else if (f.geometry.type === "MultiPolygon") polys.push(...(f.geometry.coordinates as MultiPolygon));
  }
  const merged: MultiPolygon = polys.length > 1 ? polygonClipping.union(polys[0], ...polys.slice(1)) : polys;

  // Planar units: degrees of latitude, longitude scaled by cos(mid latitude).
  const all = merged.flat(2) as Pt[];
  const [latLo, latHi] = range(all.map((p) => p[1]));
  const mid = ((latLo + latHi) / 2) * (Math.PI / 180);
  const project = (p: Pt): Pt => [p[0] * Math.cos(mid), p[1]];
  const [xLo, xHi] = range(all.map((p) => project(p)[0]));
  const size = Math.max(xHi - xLo, latHi - latLo);
  const eps = size / 1200;
  const minSize = size / 120;

  const rings: Pt[][] = [];
  for (const poly of merged) {
    poly.forEach((ring, i) => {
      const p = (ring as Pt[]).map(project);
      const [wLo, wHi] = range(p.map((q) => q[0]));
      const [hLo, hHi] = range(p.map((q) => q[1]));
      const w = wHi - wLo;
      const h = hHi - hLo;
      // Keep outer rings and holes big enough to see at map size.
      if (Math.max(w, h) < minSize && !(i === 0 && poly.length === 1 && merged.length === 1)) return;
      const s = simplifyRing(ring as Pt[], eps, project);
      if (s.length >= 4) rings.push(s.map(([x, y]) => [Math.round(x * 1e4) / 1e4, Math.round(y * 1e4) / 1e4]));
    });
  }
  const out: MapFile = { id, source: source.source, feature: source.feature, query: source.query, fetched, rings };
  writeFileSync(join("data/maps", `${id}.json`), `${JSON.stringify(out)}\n`);
  console.log(`${id}: ${polys.length} polygon(s) to ${rings.length} ring(s), ${rings.reduce((n, r) => n + r.length, 0)} points`);
}
