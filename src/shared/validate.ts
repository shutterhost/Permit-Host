// Checks every data file before anything is built. The rule it exists for:
// nothing reaches a page without an official source behind it.

import {
  DRONE_STATES,
  FIELDS,
  PERMIT_ANSWERS,
  PERMIT_FIELDS,
  PREPOSITIONS,
  READ_METHODS,
  RECHECK_METHODS,
  type Entry,
  type Field,
  type FieldName,
} from "./types.ts";

export type Kind = Entry["kind"];

/** One file as loaded from disk. */
export interface LoadedFile {
  /** Path for error messages, e.g. data/locations/uluru.json. */
  path: string;
  /** The kind its folder says it holds. */
  kind: Kind;
  /** File name without .json. */
  name: string;
  data: unknown;
}

const ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
// Style rules from CLAUDE.md: no en or em dashes, no emoji.
const DASH = /[\u2013\u2014]/;
const EMOJI = /\p{Extended_Pictographic}/u;

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function isString(v: unknown): v is string {
  return typeof v === "string" && v.trim().length > 0;
}

/** Every string anywhere in a value, with a path to it. */
function strings(v: unknown, at: string, out: [string, string][] = []): [string, string][] {
  if (typeof v === "string") out.push([at, v]);
  else if (Array.isArray(v)) v.forEach((x, i) => strings(x, `${at}[${i}]`, out));
  else if (isObject(v)) for (const [k, x] of Object.entries(v)) strings(x, at ? `${at}.${k}` : k, out);
  return out;
}

function checkField(
  name: FieldName,
  field: unknown,
  sourceIds: Set<string>,
  isLocation: boolean,
  err: (msg: string) => void,
): void {
  if (!isObject(field)) return err(`rules.${name} must be an object`);
  const f = field as Partial<Field> & Record<string, unknown>;
  if (f.status === "stated") {
    if (!isString(f.text)) err(`rules.${name}.text is empty`);
    if (!Array.isArray(f.sources) || f.sources.length === 0) {
      err(`rules.${name} is stated but cites no source`);
    } else {
      for (const s of f.sources) {
        if (!sourceIds.has(s as string)) err(`rules.${name} cites unknown source "${String(s)}"`);
      }
    }
    if (name === "drones") {
      if (!DRONE_STATES.includes(f.droneState as never)) {
        err(`rules.drones needs droneState, one of: ${DRONE_STATES.join(", ")}`);
      }
    } else if (f.droneState !== undefined) {
      err(`rules.${name} has droneState, which only the drones field takes`);
    }
    if (PERMIT_FIELDS.includes(name as never)) {
      if (f.permit === undefined) {
        if (isLocation) err(`rules.${name} needs permit, one of: ${PERMIT_ANSWERS.join(", ")}`);
      } else if (!PERMIT_ANSWERS.includes(f.permit as never)) {
        err(`rules.${name}.permit must be one of: ${PERMIT_ANSWERS.join(", ")}`);
      }
    } else if (f.permit !== undefined) {
      err(`rules.${name} has permit, which only ${PERMIT_FIELDS.join(", ")} take`);
    }
  } else if (f.status === "not-stated") {
    if (!isString(f.ask)) err(`rules.${name} is not stated, so it needs "ask" (who to ask)`);
    if ("text" in f || "sources" in f) err(`rules.${name} is not stated but has text or sources`);
  } else {
    err(`rules.${name}.status must be "stated" or "not-stated"`);
  }
}

/**
 * Validates a set of files together (references between them are checked).
 * Returns error messages, empty when everything passes.
 */
export function validate(files: LoadedFile[], today: string): string[] {
  const errors: string[] = [];
  const ids: Record<Kind, Set<string>> = {
    jurisdiction: new Set(),
    manager: new Set(),
    location: new Set(),
  };
  for (const f of files) if (isObject(f.data) && typeof f.data.id === "string") ids[f.kind].add(f.data.id);

  for (const file of files) {
    const err = (msg: string) => errors.push(`${file.path}: ${msg}`);
    const d = file.data;
    if (!isObject(d)) {
      err("not a JSON object");
      continue;
    }

    if (d.kind !== file.kind) err(`kind is "${String(d.kind)}" but the folder holds ${file.kind}s`);
    if (!isString(d.id) || !ID.test(d.id)) err("id must be lowercase words joined by hyphens");
    else if (d.id !== file.name) err(`id "${d.id}" does not match the file name "${file.name}"`);
    if (!isString(d.name)) err("name is empty");

    // Sources.
    const sourceIds = new Set<string>();
    if (!Array.isArray(d.sources)) {
      err("sources must be a list");
    } else {
      d.sources.forEach((s, i) => {
        const at = `sources[${i}]`;
        if (!isObject(s)) return err(`${at} must be an object`);
        if (!isString(s.id)) err(`${at}.id is empty`);
        else if (sourceIds.has(s.id)) err(`${at}.id "${s.id}" is used twice`);
        else sourceIds.add(s.id);
        if (!isString(s.title)) err(`${at}.title is empty`);
        if (!isString(s.url) || !s.url.startsWith("https://")) err(`${at}.url must be an https link`);
        if (!isString(s.checked) || !DATE.test(s.checked) || Number.isNaN(Date.parse(s.checked))) {
          err(`${at}.checked must be a date, YYYY-MM-DD`);
        } else if (s.checked > today) {
          err(`${at}.checked (${s.checked}) is in the future`);
        }
        if (!READ_METHODS.includes(s.readBy as never)) err(`${at}.readBy must be one of: ${READ_METHODS.join(", ")}`);
        if (!RECHECK_METHODS.includes(s.recheck as never)) err(`${at}.recheck must be one of: ${RECHECK_METHODS.join(", ")}`);
      });
    }

    // Rules.
    if (!isObject(d.rules)) {
      err("rules must be an object");
    } else {
      for (const key of Object.keys(d.rules)) {
        if (!FIELDS.includes(key as FieldName)) err(`rules.${key} is not a known field`);
      }
      for (const name of FIELDS) {
        if (d.rules[name] !== undefined) checkField(name, d.rules[name], sourceIds, file.kind === "location", err);
        else if (file.kind === "location") err(`rules.${name} is missing: state it, or mark it not stated`);
      }
    }

    // Conflicts.
    if (!Array.isArray(d.conflicts)) {
      err("conflicts must be a list (empty when there are none)");
    } else {
      d.conflicts.forEach((c, i) => {
        const at = `conflicts[${i}]`;
        if (!isObject(c)) return err(`${at} must be an object`);
        if (!FIELDS.includes(c.field as FieldName)) err(`${at}.field is not a known field`);
        if (!isString(c.text)) err(`${at}.text is empty`);
        if (!Array.isArray(c.sources) || c.sources.length < 2) err(`${at} needs the two (or more) sources that disagree`);
        else for (const s of c.sources) if (!sourceIds.has(s as string)) err(`${at} cites unknown source "${String(s)}"`);
      });
    }

    // References between files.
    if (file.kind === "jurisdiction") {
      if (d.parent !== null && !(isString(d.parent) && ids.jurisdiction.has(d.parent))) {
        err(`parent "${String(d.parent)}" is not a jurisdiction (use null for a country)`);
      }
    } else if (!(isString(d.jurisdiction) && ids.jurisdiction.has(d.jurisdiction))) {
      err(`jurisdiction "${String(d.jurisdiction)}" does not exist`);
    }
    if (file.kind === "manager") {
      if (!isString(d.website) || !d.website.startsWith("https://")) err("website must be an https link");
    }
    if (file.kind === "location") {
      if (!(isString(d.manager) && ids.manager.has(d.manager))) err(`manager "${String(d.manager)}" does not exist`);
      if (!Array.isArray(d.searchTerms) || !d.searchTerms.every(isString)) err("searchTerms must be a list of words");
      if (typeof d.launch !== "boolean") err("launch must be true or false");
      if (d.preposition !== undefined && !PREPOSITIONS.includes(d.preposition as never)) {
        err(`preposition must be one of: ${PREPOSITIONS.join(", ")}`);
      }
    }

    // Writing style, everywhere in the file.
    for (const [at, text] of strings(d, "")) {
      if (DASH.test(text)) err(`${at} has an en or em dash: use a comma, colon or parentheses`);
      if (EMOJI.test(text)) err(`${at} has an emoji`);
    }
  }

  // A jurisdiction chain must end at a country.
  const parents = new Map<string, string | null>();
  for (const f of files) {
    if (f.kind === "jurisdiction" && isObject(f.data) && typeof f.data.id === "string") {
      parents.set(f.data.id, (f.data.parent as string | null) ?? null);
    }
  }
  for (const start of parents.keys()) {
    const seen = new Set<string>();
    let at: string | null = start;
    while (at !== null && parents.has(at)) {
      if (seen.has(at)) {
        errors.push(`data/jurisdictions/${start}.json: parent chain loops back on itself`);
        break;
      }
      seen.add(at);
      at = parents.get(at) ?? null;
    }
  }

  return errors;
}
