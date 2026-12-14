// Builds a survey page from a spec. Usage: node build.mjs <spec.json> <out/index.html>
// The spec (see SKILL.md):
// { "title": "...", "lead": "...", "meta": "...", "end": "...", "search": "...",
//   "sections": [ { "id": "dates", "title": "Dates", "qs": [
//     { "id": "launch", "q": "When...?", "why": "optional", "multi": 1,
//       "o": [ "plain option", { "t": "option", "d": "what it means", "pick": 1, "now": 1 } ] },
//     { "id": "notes", "q": "Anything else?", "free": 1 } ] } ] }
// A question may carry pictures: "img": [ { "src": "shots/cover.jpg", "cap": "Cover, first version" } ]. Each needs a "cap" or an "alt".
// Paths are relative to the spec. They are copied to <out folder>/img/, and <out folder>/files.json lists every file to publish.
// This script reads the spec and its pictures and writes the out folder. It uses no packages and makes no network calls.
import { readFileSync, writeFileSync, mkdirSync, existsSync, copyFileSync, statSync } from "node:fs";
import { dirname, join, resolve, basename, extname } from "node:path";
import { fileURLToPath } from "node:url";

const [, , specPath, outPath] = process.argv;
if (!specPath || !outPath) {
  console.error("Usage: node build.mjs <spec.json> <out/index.html>");
  process.exit(2);
}
const stop = (msg) => { console.error(msg); process.exit(1); };
let text;
try { text = readFileSync(specPath, "utf8"); } catch (e) { stop(`Can't read the spec at ${specPath}: ${e.code ?? e.message}`); }
let spec;
try { spec = JSON.parse(text); } catch (e) { stop(`The spec at ${specPath} is not valid JSON: ${e.message}`); }
if (!spec || typeof spec !== "object" || Array.isArray(spec)) stop(`The spec at ${specPath} must be a JSON object with "title", "lead" and "sections".`);

const problems = [];
const need = (cond, msg) => { if (!cond) problems.push(msg); };
const isObj = (v) => !!v && typeof v === "object" && !Array.isArray(v);
const text1 = (v) => typeof v === "string" && v.trim();
const ID = /^[a-z0-9_-]{1,40}$/;
// A misspelt field would otherwise be dropped without a word, and a recommendation or a picture with it.
const known = (thing, where, keys) => {
  for (const k of Object.keys(thing)) need(keys.includes(k), `${where}: unknown field "${k}" (the fields here are ${keys.join(", ")})`);
};

known(spec, "the spec", ["title", "lead", "meta", "end", "search", "sections"]);
need(text1(spec.title), "title is missing");
need(text1(spec.lead), "lead is missing");
for (const k of ["meta", "end", "search"]) need(spec[k] === undefined || text1(spec[k]), `${k} must be text when given`);
need(Array.isArray(spec.sections) && spec.sections.length, "sections is missing: give a list of sections, each with id, title and qs");
const sections = Array.isArray(spec.sections) ? spec.sections : [];
const ids = new Set();
const sectionIds = new Set();
sections.forEach((s, si) => {
  if (!isObj(s)) { problems.push(`section ${si + 1} must be an object with id, title and qs`); return; }
  const sName = `section ${ID.test(s.id ?? "") ? s.id : si + 1}`;
  known(s, sName, ["id", "title", "qs"]);
  need(ID.test(s.id ?? ""), `section id "${s.id}" must be 1 to 40 lowercase letters, digits, - or _`);
  need(!sectionIds.has(s.id), `section id "${s.id}" is used twice`);
  sectionIds.add(s.id);
  need(text1(s.title), `${sName} has no title`);
  need(Array.isArray(s.qs) && s.qs.length, `${sName} has no questions: give "qs", a list of questions`);
  (Array.isArray(s.qs) ? s.qs : []).forEach((q, qi) => {
    if (!isObj(q)) { problems.push(`${sName}, question ${qi + 1} must be an object with id and q`); return; }
    const qName = `question ${ID.test(q.id ?? "") ? q.id : `${qi + 1} in ${sName}`}`;
    known(q, qName, ["id", "q", "why", "o", "multi", "free", "img"]);
    need(ID.test(q.id ?? ""), `question id "${q.id}" must be 1 to 40 lowercase letters, digits, - or _`);
    need(!ids.has(q.id), `question id "${q.id}" is used twice`);
    ids.add(q.id);
    need(text1(q.q), `${qName} has no text: give "q"`);
    need(q.why === undefined || text1(q.why), `${qName}: "why" must be text when given`);
    if (q.img !== undefined) {
      q.img = (Array.isArray(q.img) ? q.img : [q.img]).map((p) => (typeof p === "string" ? { src: p } : isObj(p) ? { ...p } : { src: null }));
      for (const p of q.img) {
        known(p, `${qName}, picture "${p.src}"`, ["src", "cap", "alt"]);
        const file = resolve(dirname(specPath), String(p.src ?? ""));
        const ext = extname(file).toLowerCase();
        const found = typeof p.src === "string" && existsSync(file) && statSync(file).isFile();
        need(found, `${qName}: picture "${p.src}" was not found (paths are relative to the spec)`);
        need(!found || [".jpg", ".jpeg", ".png", ".gif", ".webp"].includes(ext), `${qName}: picture "${p.src}" must be a .jpg, .png, .gif or .webp`);
        need(text1(p.cap) || text1(p.alt), `${qName}: picture "${p.src}" needs a "cap" (shown under it) or an "alt" (for screen readers)`);
        p.file = file;
      }
    }
    if (q.free) {
      need(q.o === undefined, `${qName} is free text ("free": 1), so it takes no options: remove "o"`);
      need(!q.multi, `${qName} is free text ("free": 1), so "multi" does not apply`);
      return;
    }
    const o = Array.isArray(q.o) ? q.o : [];
    need(o.length >= 2 && o.length <= 6, `${qName} needs 2 to 6 options in "o" (Other and "Let's talk about it" are added for you); for a write-in question with no options, give "free": 1`);
    o.forEach((x, oi) => { if (isObj(x)) known(x, `${qName}, option ${text1(x.t) ? `"${x.t}"` : oi + 1}`, ["t", "d", "pick", "now"]); });
    const texts = o.map((x) => (typeof x === "string" ? x : isObj(x) ? x.t : undefined));
    need(texts.every((t) => text1(t)), `${qName} has an empty option: each option is text, or an object with "t"`);
    need(new Set(texts).size === texts.length, `${qName} has two options with the same text`);
    need(!texts.some((t) => t === "Other" || t === "Let's talk about it"), `${qName}: don't add "Other" or "Let's talk about it"; they're added for you`);
    // One recommendation and one status quo per question, unless several answers can be true at once.
    need(q.multi || o.filter((x) => isObj(x) && x.pick).length <= 1, `${qName} has more than one "pick" (only a "multi" question may have several)`);
    need(q.multi || o.filter((x) => isObj(x) && x.now).length <= 1, `${qName} has more than one "now" (only a "multi" question may have several)`);
  });
});
if (problems.length) stop("The spec has problems:\n- " + problems.join("\n- "));

// Pictures: copy each one beside the page, once, and note its size so the page doesn't jump as they load.
const outDir = dirname(outPath);
const size = (file) => {
  const d = readFileSync(file);
  if (d.length > 24 && d.readUInt32BE(0) === 0x89504e47) return { w: d.readUInt32BE(16), h: d.readUInt32BE(20) };
  if (d.length > 10 && d.toString("latin1", 0, 3) === "GIF") return { w: d.readUInt16LE(6), h: d.readUInt16LE(8) };
  if (d.length > 4 && d[0] === 0xff && d[1] === 0xd8) {
    for (let i = 2; i + 9 < d.length; ) {
      if (d[i] !== 0xff) { i++; continue; }
      const m = d[i + 1];
      if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return { w: d.readUInt16BE(i + 7), h: d.readUInt16BE(i + 5) };
      i += 2 + (m === 0xd8 || (m >= 0xd0 && m <= 0xd7) || m === 0x01 ? 0 : d.readUInt16BE(i + 2));
    }
  }
  return {};
};
const copied = new Map();
const taken = new Set();
let bytes = 0;
for (const s of spec.sections) for (const q of s.qs) for (const p of q.img ?? []) {
  if (!copied.has(p.file)) {
    const ext = extname(p.file).toLowerCase();
    const stem = basename(p.file, extname(p.file)).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "picture";
    let name = stem + ext;
    for (let n = 2; taken.has(name); n++) name = `${stem}-${n}${ext}`;
    taken.add(name);
    mkdirSync(join(outDir, "img"), { recursive: true });
    copyFileSync(p.file, join(outDir, "img", name));
    bytes += statSync(p.file).size;
    copied.set(p.file, { as: "img/" + name, ...size(p.file) });
  }
  const c = copied.get(p.file);
  p.src = c.as; if (c.w) { p.w = c.w; p.h = c.h; }
  delete p.file;
}

const html = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
// Safe inside a <script>: no "</script>" or HTML comment openers can end it early.
const json = JSON.stringify(spec.sections).replace(/</g, "\\u003c").replaceAll(String.fromCharCode(0x2028), "\\u2028").replaceAll(String.fromCharCode(0x2029), "\\u2029");
const here = dirname(fileURLToPath(import.meta.url));
const fill = {
  TITLE: html(spec.title),
  SEARCH: html(spec.search ?? `A short questionnaire: ${spec.title}. Each question has choices, a write-in and notes, and answers save as you go.`),
  LEAD: html(spec.lead),
  META: html(spec.meta ?? "“My pick” is Claude's recommendation. “Now” is how things are today. Pick “Let's talk about it” for anything you'd rather discuss."),
  END: html(spec.end ?? "Claude then reads your answers, acts on the settled ones and talks through the rest with you."),
  SECTIONS: json,
};
// One pass, with a function, so a "$" in the text stays a "$" and filled-in text is never filled in again.
const page = readFileSync(join(here, "template.html"), "utf8").replace(/__(TITLE|SEARCH|LEAD|META|END|SECTIONS)__/g, (m, k) => fill[k]);
mkdirSync(outDir, { recursive: true });
writeFileSync(outPath, page);
const files = [{ as: "index.html", path: resolve(outPath) }, ...[...copied.values()].map((c) => ({ as: c.as, path: resolve(outDir, c.as) }))];
writeFileSync(join(outDir, "files.json"), JSON.stringify(files, null, 1));
const count = spec.sections.reduce((n, s) => n + s.qs.length, 0);
console.log(`Wrote ${outPath}: ${count} questions in ${spec.sections.length} sections.` + (copied.size ? ` ${copied.size} pictures (${(bytes / 1048576).toFixed(1)} MB) in ${join(outDir, "img")}. Publish every file listed in ${join(outDir, "files.json")}.` : ` Publish the file listed in ${join(outDir, "files.json")}.`));
if (bytes > 5 * 1048576) console.log(`Note: the pictures add up to ${(bytes / 1048576).toFixed(1)} MB. Under about 5 MB loads better on a phone; save them smaller if you can.`);
