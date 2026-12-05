import { readdir, readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const pagesDir = path.join(root, "src", "pages");
const includesDir = path.join(root, "src", "_includes");
const discoverIds = new Set(["quizzes", "museum", "teach"]);
const aboutIds = new Set(["team"]);

async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...(await walk(full)));
    else if (entry.name.endsWith(".html")) files.push(full);
  }
  return files;
}

function parseSource(raw) {
  const metaMatch = raw.match(/<!--\s*@meta\s*([\s\S]*?)-->/);
  const meta = {};
  if (metaMatch) {
    for (const line of metaMatch[1].split("\n")) {
      const m = line.match(/^\s*([A-Za-z]+):\s*(.*)$/);
      if (m) meta[m[1]] = m[2].trim();
    }
  }
  function section(name) {
    const re = new RegExp(`<!--\\s*@${name}\\s*-->([\\s\\S]*?)(?=<!--\\s*@|$)`);
    const m = raw.match(re);
    return m ? m[1].trim() : "";
  }
  return {
    meta,
    head: section("head"),
    footerExtra: section("footer-extra"),
    content: section("content"),
    after: section("after"),
  };
}

async function loadIncludes() {
  const names = ["layout", "header", "nav", "footer"];
  const includes = {};
  for (const name of names) {
    includes[name] = await readFile(path.join(includesDir, `${name}.html`), "utf8");
  }
  return includes;
}

function applyIncludes(html, includes, seen = new Set()) {
  return html.replace(/@@include:([a-z]+)@@/g, (_, name) => {
    if (seen.has(name)) throw new Error(`Include loop at ${name}`);
    if (!includes[name]) throw new Error(`Missing include ${name}`);
    return applyIncludes(includes[name], includes, new Set([...seen, name]));
  });
}

function buildPage(rel, source, includes) {
  const depth = rel.split("/").length - 1;
  const rootPrefix = depth ? "../".repeat(depth) : "";
  const id = source.meta.id || "";
  let html = applyIncludes(includes.layout, includes);
  const tokens = {
    "@@HEAD@@": source.head,
    "@@CONTENT@@": source.content,
    "@@AFTER@@": source.after,
    "@@FOOTER_EXTRA@@": source.footerExtra,
    "@@ROOT@@": rootPrefix,
    "@@HEADER_EXTRA@@": source.meta.headerExtra ? ` ${source.meta.headerExtra}` : "",
    "@@FOOTER_CLASS@@": source.meta.footerClass || "site-footer",
    "@@FOOTER_NAV_CLASS@@": source.meta.footerNavClass || "footer-nav",
    "@@BODY_ATTRS@@": source.meta.bodyClass ? ` class="${source.meta.bodyClass}"` : "",
    "@@DISCOVER_CLASS@@": discoverIds.has(id) ? " is-current" : "",
    "@@ABOUT_CLASS@@": aboutIds.has(id) ? " is-current" : "",
  };
  for (const [token, value] of Object.entries(tokens)) html = html.replaceAll(token, value);
  html = html.replace(/@@ARIA:([a-z]+)@@/g, (_, key) => (key === id ? ' aria-current="page"' : ""));
  if (html.includes("@@")) {
    const leftover = html.match(/@@[^@\n]+@@/);
    throw new Error(`${rel} still has an unfilled token ${leftover && leftover[0]}`);
  }
  const note = `<!-- Built from src/pages/${rel}. Edit that file, then run npm run build. -->\n`;
  return note + html;
}

const includes = await loadIncludes();
const files = await walk(pagesDir);
if (!files.length) {
  console.error("No pages in src/pages");
  process.exit(1);
}
for (const file of files) {
  const rel = path.relative(pagesDir, file).split(path.sep).join("/");
  const raw = await readFile(file, "utf8");
  // The December 5 homepage is a complete saved document. Copy it through so
  // the shared layout cannot replace that page on the next build.
  if (rel === "index.html") {
    if (!/^\s*<!DOCTYPE html>/i.test(raw)) {
      throw new Error("src/pages/index.html must be the full homepage document");
    }
    const out = path.join(root, rel);
    await mkdir(path.dirname(out), { recursive: true });
    await writeFile(out, raw);
    console.log("copied", rel);
    continue;
  }
  const source = parseSource(raw);
  const html = buildPage(rel, source, includes);
  const out = path.join(root, rel);
  await mkdir(path.dirname(out), { recursive: true });
  await writeFile(out, html);
  console.log("built", rel);
}
console.log(`Built ${files.length} pages`);
