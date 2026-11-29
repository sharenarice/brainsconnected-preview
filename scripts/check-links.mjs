import { spawn } from "node:child_process";
import { readdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { LinkChecker } from "linkinator";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const port = process.env.PORT || "4173";
const origin = `http://127.0.0.1:${port}/`;

async function serverUp() {
  try {
    const res = await fetch(origin, { redirect: "manual" });
    return res.status < 500;
  } catch {
    return false;
  }
}

let child = null;
if (!(await serverUp())) {
  child = spawn("npx", ["serve", ".", "--listen", port, "--no-clipboard"], {
    cwd: root,
    stdio: ["ignore", "pipe", "pipe"],
  });
  const deadline = Date.now() + 20000;
  while (Date.now() < deadline) {
    if (await serverUp()) break;
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  if (!(await serverUp())) {
    console.error("Preview server did not start");
    if (child) child.kill();
    process.exit(1);
  }
}

async function htmlPages(dir, prefix = "") {
  const entries = await readdir(dir, { withFileTypes: true });
  const pages = [];
  for (const entry of entries) {
    if (entry.name === "node_modules" || entry.name === "src" || entry.name === ".git") continue;
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) pages.push(...(await htmlPages(path.join(dir, entry.name), rel)));
    else if (entry.name.endsWith(".html")) pages.push(rel);
  }
  return pages;
}

const pages = (await htmlPages(root)).map((rel) => new URL(rel, origin).href);
console.log(`Scanning ${pages.length} HTML files`);
const checker = new LinkChecker();
const result = await checker.check({
  path: pages,
  recurse: true,
  timeout: 20000,
  linksToSkip: async (url) => {
    const parsed = new URL(url);
    if (parsed.protocol === "mailto:" || parsed.protocol === "tel:") return true;
    return parsed.hostname !== "127.0.0.1" && parsed.hostname !== "localhost";
  },
});

const broken = result.links.filter((link) => link.state === "BROKEN");
const checked = result.links.filter((link) => link.state === "OK");
console.log(`Checked ${checked.length} internal links`);
if (child) {
  child.kill("SIGTERM");
  child.unref();
}
if (broken.length) {
  console.error("Broken internal links:");
  for (const link of broken) console.error(`  ${link.status || "ERR"} ${link.url}  from ${link.parent || ""}`);
  process.exit(1);
}
console.log("Link check passed. No broken internal links.");
process.exit(0);
