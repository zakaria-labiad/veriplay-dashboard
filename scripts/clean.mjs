import { rm } from "node:fs/promises";
import { join } from "node:path";

const mode = process.argv[2];
const allowedModes = new Set(["clear", "reset"]);

if (!allowedModes.has(mode)) {
  console.error("Usage: node scripts/clean.mjs <clear|reset>");
  process.exit(1);
}

const projectRoot = process.cwd();
const generatedPaths = [".next", "coverage", "dist", "out", "tsconfig.tsbuildinfo"];
const resetPaths = ["node_modules"];

for (const relativePath of mode === "reset" ? [...generatedPaths, ...resetPaths] : generatedPaths) {
  await rm(join(projectRoot, relativePath), { force: true, recursive: true });
}
