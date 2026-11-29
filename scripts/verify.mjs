#!/usr/bin/env node
// Zero-dependency verification suite for claude-style CodexHost extension.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");

// 1. Validate manifest.json structure and referenced files
const manifest = JSON.parse(read("manifest.json"));
if (manifest.manifestVersion !== 2) throw new Error("manifestVersion must be 2");
if (!/^[a-z][a-z0-9]*(?:[._-][a-z0-9]+)*$/.test(manifest.id)) throw new Error(`Invalid id: ${manifest.id}`);
if (!manifest.name?.en || !manifest.name?.["zh-CN"]) throw new Error("Missing localized name");
if (!manifest.description?.en || !manifest.description?.["zh-CN"]) throw new Error("Missing localized description");
if (manifest.backend) throw new Error("Expected pure frontend extension (no backend)");
if (manifest.widget) throw new Error("Widget capability should remain removed");
if (manifest.desktop || !manifest.web) throw new Error("Expected CH Web host injection only");

const manifestPaths = [
  manifest.icon,
  ...(manifest.screenshots || []),
  manifest.page?.entry,
  manifest.page?.style,
  manifest.web?.entry,
  manifest.web?.style,
].filter(Boolean);

for (const rel of manifestPaths) {
  const full = path.join(root, rel);
  if (!fs.existsSync(full)) throw new Error(`Missing manifest file: ${rel}`);
}

const iconBytes = fs.statSync(path.join(root, manifest.icon)).size;
if (iconBytes > 128 * 1024) throw new Error(`Icon exceeds 128 KiB: ${iconBytes}`);
let screenshotTotal = 0;
for (const s of manifest.screenshots || []) {
  const sz = fs.statSync(path.join(root, s)).size;
  if (sz > 512 * 1024) throw new Error(`Screenshot exceeds 512 KiB: ${s} (${sz})`);
  screenshotTotal += sz;
}
if (screenshotTotal > 2 * 1024 * 1024) throw new Error(`Screenshots exceed 2 MiB: ${screenshotTotal}`);

// 2. Syntax check all JS/MJS files and scan for forbidden CSP patterns
const jsFiles = [
  "shared/presets.mjs",
  "shared/pet.mjs",
  "shared/host-engine.mjs",
  "shared/sound.mjs",
  "web/index.mjs",
  "page/index.mjs",
  "scripts/verify.mjs",
];
for (const rel of jsFiles) {
  execFileSync(process.execPath, ["--check", path.join(root, rel)], { stdio: "pipe" });
  if (rel.startsWith("scripts/")) continue;
  const src = read(rel);
  for (const bad of [/\beval\s*\(/, /\bnew\s+Function\s*\(/, /\bchild_process\b/, /\binnerHTML\s*=/, /\bdocument\.write\b/]) {
    if (bad.test(src)) throw new Error(`Forbidden pattern ${bad} found in ${rel}`);
  }
}

// 3. Verify presets normalization & async font loader
const presets = await import(pathToFileURL(path.join(root, "shared/presets.mjs")).href);
const norm = presets.normalizeSettings({});
if (Object.keys(norm).sort().join() !== manifest.settingsSchema.map(({ key }) => key).sort().join()) {
  throw new Error(`normalizeSettings mismatch: ${JSON.stringify(norm)}`);
}
const fontsCss = await presets.loadBundledFontsCss(async (rel) => {
  if (!fs.existsSync(path.join(root, rel))) throw new Error(`Missing font: ${rel}`);
  return `/ext/${rel}`;
});
for (const family of ["ClaudeStyle Inter", "ClaudeStyle Serif", "ClaudeStyle Mono", "ClaudeStyle Pixel"]) {
  if (!fontsCss.includes(family)) throw new Error(`Missing font-face for ${family}`);
}

// 4. Verify every sprite sheet referenced in shared/pet.mjs exists and no orphan PNGs remain
const petSrc = read("shared/pet.mjs");
const sheets = petSrc.match(/const CRAB_SHEETS = \{([\s\S]*?)\n\};/);
if (!sheets) throw new Error("Could not parse CRAB_SHEETS");
const expectedSprites = new Set();
for (const [, quoted, plain] of sheets[1].matchAll(/^\s*(?:"([^"]+)"|([a-zA-Z0-9_-]+))\s*:\s*\{/gm)) {
  const key = quoted || plain;
  expectedSprites.add(`assets/mascot/crab/${key}.png`);
  expectedSprites.add(`assets/mascot/crab/${key}-ink.png`);
}
for (const rel of expectedSprites) {
  if (!fs.existsSync(path.join(root, rel))) throw new Error(`Missing sprite: ${rel}`);
}
for (const f of fs.readdirSync(path.join(root, "assets/mascot/crab"))) {
  if (f.endsWith(".png") && !expectedSprites.has(`assets/mascot/crab/${f}`)) {
    throw new Error(`Orphan crab sprite: ${f}`);
  }
}

// 5. Verify key engine hardening guards
const engineSrc = read("shared/host-engine.mjs");
for (const token of ["isOverlayBlockingChat", "elementFromPoint", "visibilitychange", "popstate", "!overlayRoot.contains", "--cs-perch-x"]) {
  if (!engineSrc.includes(token)) throw new Error(`Missing engine guard: ${token}`);
}

console.log(
  `OK: ${manifest.id}@${manifest.version} — ${manifestPaths.length} manifest files, ${jsFiles.length} scripts, 5 fonts, ${expectedSprites.size} sprites verified.`
);
