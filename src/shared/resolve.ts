// Reads a location down its chain: the location itself, its land manager,
// then its jurisdictions up to the country. A page shows the nearest answer
// first and the layers above it after (for drones: the park's rule, then the
// national aviation rules).

import { FIELDS, type Entry, type Field, type FieldName, type Jurisdiction, type Location, type Manager, type Source } from "./types.ts";

export interface Layer {
  /** The entry the answer comes from. */
  from: { kind: Entry["kind"]; id: string; name: string };
  field: Field;
  /** The sources the field cites, looked up from that entry. */
  sources: Source[];
}

export type Resolved = Record<FieldName, Layer[]>;

export interface Data {
  jurisdictions: Map<string, Jurisdiction>;
  managers: Map<string, Manager>;
  locations: Map<string, Location>;
}

export function indexEntries(entries: Entry[]): Data {
  const data: Data = { jurisdictions: new Map(), managers: new Map(), locations: new Map() };
  for (const e of entries) {
    if (e.kind === "jurisdiction") data.jurisdictions.set(e.id, e);
    else if (e.kind === "manager") data.managers.set(e.id, e);
    else data.locations.set(e.id, e);
  }
  return data;
}

/** The location, its manager, then each jurisdiction up to the country. */
export function chain(data: Data, location: Location): Entry[] {
  const out: Entry[] = [location];
  const manager = data.managers.get(location.manager);
  if (manager) out.push(manager);
  let j: string | null = location.jurisdiction;
  const seen = new Set<string>();
  while (j !== null && !seen.has(j)) {
    seen.add(j);
    const jur = data.jurisdictions.get(j);
    if (!jur) break;
    out.push(jur);
    j = jur.parent;
  }
  return out;
}

export function resolve(data: Data, locationId: string): Resolved {
  const location = data.locations.get(locationId);
  if (!location) throw new Error(`No location "${locationId}"`);
  const layers = chain(data, location);
  const out = {} as Resolved;
  for (const name of FIELDS) {
    out[name] = [];
    for (const entry of layers) {
      const field = entry.rules[name];
      if (!field) continue;
      const sources =
        field.status === "stated"
          ? field.sources.map((id) => entry.sources.find((s) => s.id === id)).filter((s): s is Source => !!s)
          : [];
      out[name].push({ from: { kind: entry.kind, id: entry.id, name: entry.name }, field, sources });
    }
  }
  return out;
}
