// npm run validate: checks every file in data/. Exits non-zero on any error,
// so a build that runs it first never ships an unsourced entry.

import { validate } from "../src/shared/validate.ts";
import { loadData } from "./load.ts";

const today = new Date().toISOString().slice(0, 10);
const { files, parseErrors } = loadData();
const errors = [...parseErrors, ...validate(files, today)];

if (errors.length > 0) {
  console.error(`${errors.length} problem(s) in data/:\n`);
  for (const e of errors) console.error(`  ${e}`);
  process.exit(1);
}

const count = (kind: string) => files.filter((f) => f.kind === kind).length;
console.log(
  `data/ is valid: ${count("location")} locations, ${count("manager")} land managers, ${count("jurisdiction")} jurisdictions.`,
);
