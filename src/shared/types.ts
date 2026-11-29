// The shape of every file in data/. src/shared/validate.ts enforces it, and
// docs/DATA.md explains it in plain words.

/** The rule fields every location answers, in the order a page shows them. */
export const FIELDS = [
  "drones",
  "personal",
  "commercial",
  "workshops",
  "weddings",
  "cost",
  "leadTime",
  "howToApply",
  "restrictions",
  "cultural",
] as const;

export type FieldName = (typeof FIELDS)[number];

/** The one word answer to "can I fly my drone here?". */
export const DRONE_STATES = [
  "allowed",
  "allowed-with-conditions",
  "permit-needed",
  "banned",
] as const;

export type DroneState = (typeof DRONE_STATES)[number];

/** The fields that carry a one word permit answer for the quick table. */
export const PERMIT_FIELDS = ["personal", "commercial", "workshops", "weddings"] as const;

/** The one word answer to "do I need a permit for this kind of shoot?". */
export const PERMIT_ANSWERS = ["no", "yes", "licence", "depends", "not-allowed"] as const;

export type PermitAnswer = (typeof PERMIT_ANSWERS)[number];

/**
 * A field an official source states. `sources` are ids from the same file's
 * `sources` list, and every stated field needs at least one.
 */
export interface StatedField {
  status: "stated";
  text: string;
  sources: string[];
  /** Only on the drones field: the one word answer. */
  droneState?: DroneState;
  /** Only on PERMIT_FIELDS: the one word answer, required on a location. */
  permit?: PermitAnswer;
}

/**
 * A field no official source states. It is shown, never filled in:
 * `ask` names who to ask ("the council", "RIA").
 */
export interface NotStatedField {
  status: "not-stated";
  ask: string;
}

export type Field = StatedField | NotStatedField;

export type RuleSet = Partial<Record<FieldName, Field>>;

/** How a source was read. */
export const READ_METHODS = ["fetched", "pasted", "supplied-file"] as const;
export type ReadMethod = (typeof READ_METHODS)[number];

/**
 * Whether the monthly recheck can read the page automatically, or a person
 * has to (bot checks block about a third of official sites).
 */
export const RECHECK_METHODS = ["auto", "manual"] as const;
export type RecheckMethod = (typeof RECHECK_METHODS)[number];

export interface Source {
  id: string;
  title: string;
  url: string;
  /** Date last verified, YYYY-MM-DD. */
  checked: string;
  readBy: ReadMethod;
  recheck: RecheckMethod;
}

/** Two official pages that disagree: both are shown, with "confirm with ...". */
export interface Conflict {
  field: FieldName;
  text: string;
  sources: string[];
}

interface Base {
  /** Same as the file name, without .json. */
  id: string;
  name: string;
  rules: RuleSet;
  conflicts: Conflict[];
  sources: Source[];
}

/** A country, state, territory or region. Countries have no parent. */
export interface Jurisdiction extends Base {
  kind: "jurisdiction";
  parent: string | null;
}

/** Who runs the land: a parks agency, a council, a trust. */
export interface Manager extends Base {
  kind: "manager";
  jurisdiction: string;
  website: string;
}

/**
 * A place someone searches for. Every field in FIELDS is answered on the
 * location itself, stated or not stated, so no page has a silent gap.
 */
export const PREPOSITIONS = ["at", "in", "on", "at the", "in the", "on the"] as const;

export interface Location extends Base {
  kind: "location";
  /** How the place reads in "Can you fly a drone ___ X?", e.g. "on the". Default "at". */
  preposition?: (typeof PREPOSITIONS)[number];
  manager: string;
  jurisdiction: string;
  /** Searches this page targets (from keyword research). */
  searchTerms: string[];
  /** In the launch set (see the plan) or a later phase. */
  launch: boolean;
}

export type Entry = Jurisdiction | Manager | Location;
