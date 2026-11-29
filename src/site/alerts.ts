// alerts.json: one fingerprint per location, read daily by the Hub to email
// people who saved a place when its rules change. The fingerprint covers what
// a reader sees (every field down the chain, and conflicts), not when a source
// was last checked, so re-checking a source without a change sends no email.
//
// Contract (the Hub validates it; see sony-loan-gear docs/permithost.md):
// {"version":1,"generatedAt":ISO,"locations":[{"id","name","url","fingerprint"}]}
// fingerprint: 16 lowercase hex characters.

import { createHash } from "node:crypto";
import { resolve, type Data } from "../shared/resolve.ts";
import { FIELDS, type Location } from "../shared/types.ts";
import { locationPath, type SiteOptions } from "./page.ts";

export function fingerprint(data: Data, location: Location): string {
  const resolved = resolve(data, location.id);
  const fields = FIELDS.map((name) => [
    name,
    resolved[name].map((layer) => ({
      from: layer.from.id,
      field: layer.field,
      sources: layer.sources.map((s) => s.url),
    })),
  ]);
  const content = { name: location.name, fields, conflicts: location.conflicts.map((c) => [c.field, c.text]) };
  return createHash("sha256").update(JSON.stringify(content)).digest("hex").slice(0, 16);
}

export function renderAlerts(data: Data, opts: SiteOptions, now = new Date()): string {
  const locations = [...data.locations.values()]
    .sort((a, b) => a.id.localeCompare(b.id))
    .map((l) => ({ id: l.id, name: l.name, url: `${opts.siteUrl}/${locationPath(l)}`, fingerprint: fingerprint(data, l) }));
  return `${JSON.stringify({ version: 1, generatedAt: now.toISOString(), locations }, null, 2)}\n`;
}
