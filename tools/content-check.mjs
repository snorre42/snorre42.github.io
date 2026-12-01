/* ===========================================================================
   content-check.mjs — what is still missing before this site is finished.

   Reads assets/js/projects.js (the only file with content in it) and prints,
   per project, every field that is still TODO, every placeholder image that
   has not been replaced, and anything structurally wrong: a project with no
   page, a page with no project, a slug that does not match, a sitemap entry
   that is missing.

   Run it from the repo root:

       node tools/content-check.mjs

   Exit code 0 when the site is publishable as-is, 1 when something is broken
   (a missing page, a bad slug). TODOs alone do not fail it — draft mode hides
   them from visitors — but they are listed so you know what is left.
   =========================================================================== */

import { readFileSync, readdirSync, existsSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(join(ROOT, p), "utf8");

/* projects.js assigns onto window; give it one and take the values back. */
const win = {};
new Function("window", read("assets/js/projects.js"))(win);
const { PROJECTS = [], CATEGORIES = [], SITE = {}, TRACKS = [] } = win;
const SOUNDCLOUD = win.SOUNDCLOUD || null;   /* null = the bar player is off */

const isTodo = (v) => typeof v === "string" && /^\s*TODO\b/i.test(v.trim());
const bold = (s) => `\x1b[1m${s}\x1b[0m`;
const dim = (s) => `\x1b[2m${s}\x1b[0m`;
const red = (s) => `\x1b[31m${s}\x1b[0m`;
const yellow = (s) => `\x1b[33m${s}\x1b[0m`;
const green = (s) => `\x1b[32m${s}\x1b[0m`;

let problems = 0;
const problem = (msg) => { problems++; console.log("  " + red("✗ ") + msg); };

/* Every TODO inside a value, however deep, reported by its path. */
function todos(value, path = "") {
  if (isTodo(value)) return [path];
  if (Array.isArray(value)) return value.flatMap((v, i) => todos(v, `${path}[${i}]`));
  if (value && typeof value === "object") {
    return Object.entries(value).flatMap(([k, v]) => todos(v, path ? `${path}.${k}` : k));
  }
  return [];
}

/* A placeholder is an SVG we generated; a real photograph is not. */
function placeholders(p) {
  const out = [];
  const look = (src, where) => {
    if (!src || isTodo(src)) return;
    const file = join(ROOT, src);
    if (!existsSync(file)) { problem(`${p.slug}: ${where} points at a file that is not there — ${src}`); return; }
    if (src.endsWith(".svg") && read(src).includes("TODO")) out.push(where);
  };
  look(p.hero?.src, "hero");
  look(p.thumb, "thumb");
  (p.gallery || []).forEach((g, i) => look(g.src, `gallery[${i}]`));
  if (p.spin?.dir && !isTodo(p.spin.dir)) {
    const dir = join(ROOT, p.spin.dir);
    if (existsSync(dir) && statSync(dir).isDirectory()) {
      const frames = readdirSync(dir);
      const ph = frames.filter((f) => f.endsWith(".svg") && read(join(p.spin.dir, f)).includes("TODO"));
      if (ph.length) out.push(`spin (${ph.length}/${frames.length} frames)`);
      if (p.spin.count && frames.length < p.spin.count) {
        problem(`${p.slug}: spin.count is ${p.spin.count} but ${p.spin.dir} holds ${frames.length} files`);
      }
    } else {
      problem(`${p.slug}: spin.dir does not exist — ${p.spin.dir}`);
    }
  }
  return out;
}

console.log("\n" + bold("Content check") + dim("  ·  " + PROJECTS.length + " projects\n"));

/* --- structure ------------------------------------------------------------ */

const pages = readdirSync(join(ROOT, "projects")).filter((f) => f.endsWith(".html") && f !== "_template.html");
const sitemap = read("sitemap.xml");

console.log(bold("Structure"));
for (const p of PROJECTS) {
  const file = `${p.slug}.html`;
  if (!pages.includes(file)) { problem(`${p.slug}: no page. Copy projects/_template.html to projects/${file}`); continue; }
  const html = read(`projects/${file}`);
  const m = html.match(/data-slug="([^"]*)"/);
  if (!m || m[1] !== p.slug) problem(`projects/${file}: data-slug is ${m ? `"${m[1]}"` : "missing"}, should be "${p.slug}"`);
  if (!p.hidden && !sitemap.includes(`projects/${file}`)) problem(`sitemap.xml: no entry for projects/${file}`);
  if (p.hidden) console.log("  " + yellow("! ") + `${p.slug}: hidden from visitors (hidden: true)`);
  if (p.game && !existsSync(join(ROOT, `assets/js/${p.game}.js`))) problem(`${p.slug}: game "${p.game}" has no assets/js/${p.game}.js`);
  if (!CATEGORIES.includes(p.category)) console.log("  " + yellow("! ") + `${p.slug}: category "${p.category}" is not in CATEGORIES, so it lands under "Other"`);
}
for (const f of pages) {
  const slug = f.replace(/\.html$/, "");
  if (!PROJECTS.some((p) => p.slug === slug)) problem(`projects/${f}: no project in projects.js has the slug "${slug}"`);
}
const empty = CATEGORIES.filter((c) => !PROJECTS.some((p) => p.category === c));
if (empty.length) console.log("  " + dim(`Categories with no projects yet (hidden from visitors): ${empty.join(", ")}`));
if (!problems) console.log("  " + green("✓ ") + "pages, slugs, sitemap and games all line up");

/* --- content -------------------------------------------------------------- */

console.log("\n" + bold("Still TODO"));
let open = 0;
for (const p of PROJECTS) {
  const list = todos(p).filter((t) => t !== "slug");
  const ph = placeholders(p);
  if (!list.length && !ph.length) { console.log("  " + green("✓ ") + p.title); continue; }
  open += list.length + ph.length;
  console.log("  " + bold(p.title) + dim(`  (${p.category})`));
  if (list.length) console.log("      " + list.join(", "));
  if (ph.length) console.log("      " + dim("placeholder art: " + ph.join(", ")));
}

const site = todos(SITE, "SITE");
/* site.js hides any link whose URL merely contains TODO, not just one that starts with it. */
const links = (SITE.links || []).filter((l) => /TODO/.test(l.url || "")).map((l) => l.label);
const sc = SOUNDCLOUD !== null && isTodo(SOUNDCLOUD.url);
const tracks = TRACKS.filter((t) => todos(t).length).length;

console.log("\n" + bold("Site-wide"));
if (site.length) console.log("  " + site.join(", "));
if (links.length) console.log("  " + dim(`No real URL yet for: ${links.join(", ")} — the contact block stays hidden from visitors until one exists`));
if (sc) console.log("  " + dim("SOUNDCLOUD.url is TODO — the music player is hidden from visitors"));
if (tracks) console.log("  " + dim(`${tracks} of ${TRACKS.length} TRACKS entries are TODO`));
if (!site.length && !links.length && !sc && !tracks) console.log("  " + green("✓ ") + "nothing outstanding");

console.log(
  "\n" + (problems ? red(`${problems} problem${problems === 1 ? "" : "s"}`) : green("No structural problems")) +
  dim(`  ·  ${open} content items still TODO  ·  visitors see none of them (draft mode hides TODOs)`) + "\n"
);

process.exit(problems ? 1 : 0);
