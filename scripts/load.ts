// Loads every data file from data/ for the validator and the build.

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Kind, LoadedFile } from "../src/shared/validate.ts";

const FOLDERS: Record<string, Kind> = {
  jurisdictions: "jurisdiction",
  managers: "manager",
  locations: "location",
};

export function loadData(root = "data"): { files: LoadedFile[]; parseErrors: string[] } {
  const files: LoadedFile[] = [];
  const parseErrors: string[] = [];
  for (const [folder, kind] of Object.entries(FOLDERS)) {
    const dir = join(root, folder);
    for (const name of readdirSync(dir).filter((n) => n.endsWith(".json")).sort()) {
      const path = join(dir, name);
      try {
        files.push({ path, kind, name: name.slice(0, -5), data: JSON.parse(readFileSync(path, "utf8")) });
      } catch (e) {
        parseErrors.push(`${path}: ${(e as Error).message}`);
      }
    }
  }
  return { files, parseErrors };
}
