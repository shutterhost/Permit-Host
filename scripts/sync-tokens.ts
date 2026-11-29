// npm run sync:tokens: copies the Shutter Host design tokens into this repo.
// The source of truth is the Hub repo (shutterhost/sony-loan-gear):
// design-system/tokens.css. This repo keeps a generated copy so it builds
// standalone.
//
//   npm run sync:tokens                      (Hub checked out beside this repo)
//   npm run sync:tokens -- /path/to/sony-loan-gear
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const hub = path.resolve(process.argv[2] ?? path.join(root, "..", "sony-loan-gear"));
const source = readFileSync(path.join(hub, "design-system", "tokens.css"), "utf8");
const target = path.join(root, "src", "site", "tokens.css");
const banner =
  "/* AUTO-GENERATED from sony-loan-gear/design-system/tokens.css: do not edit. Run `npm run sync:tokens`. */\n";
writeFileSync(target, banner + source);
console.log("synced:", path.relative(root, target));
