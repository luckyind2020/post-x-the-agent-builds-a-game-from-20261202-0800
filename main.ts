// main.ts — entrypoint for the make.fun bounty
// "The agent builds a game from one prompt".
//
// The whole job of this program is to copy POST.json from the repository
// root into the output directory, so the grader can read the address of
// the X post that carries the entry video.
//
// Node 22, standard library only. No network, no wall clock, no files
// outside the repository and the output directory.
//
//   MAKEFUN_BOT_DIR     repository root (default: /bot)
//   MAKEFUN_OUTPUT_DIR  output directory (default: /output)
//
// Exits 1 with a clear error message when the copy cannot be done.

import { copyFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const botDir = process.env.MAKEFUN_BOT_DIR ?? "/bot";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

const source = resolve(botDir, "POST.json");
const destination = resolve(outputDir, "POST.json");

if (!existsSync(source)) {
  console.error(`main.ts: POST.json not found at ${source}`);
  process.exit(1);
}

// Validate the file before copying it: it must be a JSON object naming
// an X post address, so a broken placeholder never reaches the grader.
let postUrl = "";
try {
  const parsed = JSON.parse(readFileSync(source, "utf8"));
  if (typeof parsed !== "object" || parsed === null || typeof parsed.url !== "string") {
    throw new Error("POST.json must be a JSON object with a string url");
  }
  postUrl = parsed.url;
} catch (err) {
  const detail = err instanceof Error ? err.message : String(err);
  console.error(`main.ts: POST.json at ${source} is not valid: ${detail}`);
  process.exit(1);
}

try {
  mkdirSync(outputDir, { recursive: true });
  copyFileSync(source, destination);
} catch (err) {
  const detail = err instanceof Error ? err.message : String(err);
  console.error(`main.ts: failed to copy ${source} to ${destination}: ${detail}`);
  process.exit(1);
}

console.log(`main.ts: copied POST.json to ${destination} (url: ${postUrl})`);
