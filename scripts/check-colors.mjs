import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const hexRe = /#(?:[0-9A-Fa-f]{8}|[0-9A-Fa-f]{6}|[0-9A-Fa-f]{3})\b/g;
const rgbRe = /rgba?\(\s*\d/g;
const skipDir = new Set(["node_modules", ".git", "assets/bootstrap"]);
const allow = new Set([
  "assets/colors.css",
  "favicon.svg",
  // Saved December 5 homepage. Its colors stay as written on that page.
  "index.html",
  "src/pages/index.html",
]);

async function walk(dir, relBase = "") {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const rel = relBase ? `${relBase}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      if (entry.name === "node_modules" || entry.name === ".git" || rel === "assets/bootstrap") continue;
      files.push(...(await walk(path.join(dir, entry.name), rel)));
    } else if (/\.(css|html|js|svg)$/.test(entry.name)) {
      files.push(rel);
    }
  }
  return files;
}

const hits = [];
for (const rel of await walk(root)) {
  if (allow.has(rel) || rel.startsWith("assets/bootstrap/")) continue;
  const text = await readFile(path.join(root, rel), "utf8");
  const hex = (text.match(hexRe) || []).filter((value) => value.toLowerCase() !== "#124");
  const rgb = text.match(rgbRe) || [];
  if (hex.length || rgb.length) hits.push({ rel, hex: hex.length, rgb: rgb.length, sample: (hex[0] || rgb[0] || "") });
}
if (hits.length) {
  console.error("Raw colors found outside assets/colors.css:");
  for (const hit of hits) console.error(`  ${hit.rel}: hex ${hit.hex}, rgb ${hit.rgb}, sample ${hit.sample}`);
  process.exit(1);
}
console.log("Color check passed. Raw hex and rgb colors are only in assets/colors.css, favicon.svg, and the saved homepage.");
