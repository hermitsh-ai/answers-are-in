// node tools/survey-page.mjs [out folder] — checks in a real browser the survey page (skills/survey/template.html) with
// pictures to choose between. It makes a survey in a temporary folder: three options that are pictures, a question with
// words only, and a write-in. It serves it on 127.0.0.1, opens it in a headless Edge or Chrome at phone and computer width,
// and stands in for claude.ai's database and embed, recording what the page asks of them. It checks:
// - the three pictures sit in one row, or two to a row on a phone, each loaded, each with words for its alt;
// - a tap on a picture shows it larger in an overlay, never a link or a new tab, and Escape closes it;
// - from a wide screen to a phone inside a board (280 pixels), three or four pictures go as many to a row as fit, two at most on
//   a phone: no word is broken, each badge stays inside its box on one line, and each picture is at least 100 pixels wide;
// - choosing a picture's label saves that label as the answer, and a note saves beside it;
// - "That's all" saves what is waiting, says so, and tells the page around it { answered: true } and nothing else;
// - shown inside another page, it asks to follow its own height; and there, in a frame from another site as tall as the survey
//   with the page around it scrolling, a picture still opens where the person is looking, with its Close button;
// - Escape, which the page around it can't hear once the person clicks in the survey, is passed on as { close: true } and nothing
//   else, after words just typed are saved; not with a picture open, for a held key, in text being composed, or once used;
// - it asks the person to tell Claude "answers are in", but not where a board shows it and says so, since the board does that;
// - an answer given in another tab, or on a board, shows here by itself, and a note added here afterwards keeps it; words not
//   saved yet from here stay;
// - words just typed are saved at once when the person leaves the box, the tab or the page;
// - the count is of the questions with options, as on the card: "Other" counts once something is written beside it, and boxes to
//   write in count only when there is nothing else;
// - a survey set up with an SVG, a web address, a picture with no words, or options half with pictures, says so and loads
//   none of them.
// With an out folder, it also writes pictures of the phone and computer views there. Exits 1 on any failure.
import { execFileSync, spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { extname, join } from "node:path";
import { deflateSync } from "node:zlib";

const ROOT = new URL("../", import.meta.url);
const OUT = process.argv[2];
const sleep = ms => new Promise(r => setTimeout(r, ms));
let failed = 0;
const ok = (cond, what) => { if (!cond) failed++; console.log(`${cond ? "ok  " : "FAIL"} ${what}`); };

// ── A survey folder, with three plain pictures made here ──
const CRC = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
const crc32 = buf => { let c = -1; for (const x of buf) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
const chunk = (type, data) => { const out = Buffer.alloc(12 + data.length); out.writeUInt32BE(data.length, 0); out.write(type, 4, "latin1"); data.copy(out, 8); out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, "latin1"), data])), 8 + data.length); return out; };
function png(w, h, [r, g, b]) {
  const raw = Buffer.alloc(h * (w * 3 + 1));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * (w * 3 + 1) + 1 + x * 3, band = Math.floor(y / (h / 8)) % 2; raw[i] = band ? r : 255; raw[i + 1] = band ? g : 255; raw[i + 2] = band ? b : 255; }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
}
const dir = mkdtempSync(join(tmpdir(), "answers-survey-page-"));
mkdirSync(join(dir, "good", "img"), { recursive: true }); mkdirSync(join(dir, "bad", "img"), { recursive: true }); mkdirSync(join(dir, "boxes"), { recursive: true }); mkdirSync(join(dir, "narrow", "img"), { recursive: true });
for (const name of ["a", "b", "c", "d"]) writeFileSync(join(dir, "narrow", "img", name + ".png"), png(400, 520, [200, 190, 170]));
const FOUR = [{ t: "A: the market at dawn", img: "img/a.png" }, { t: "B: the garden gate", img: "img/b.png", pick: 1, now: 1 }, { t: "C: a watercolour illustration", d: "The slowest to print.", img: "img/c.png" }, { t: "D: the harbour, photographed", img: "img/d.png" }];
writeFileSync(join(dir, "narrow", "survey.json"), JSON.stringify({ title: "Covers", lead: "Two questions.", sections: [{ title: "Covers", qs: [{ id: "three", q: "Which of three?", o: FOUR.slice(0, 3) }, { id: "four", q: "Which of four?", o: FOUR }, { id: "long", q: "One very long word?", o: [{ t: "Donaudampfschifffahrtsgesellschaftskapitän", img: "img/a.png" }, { t: "Short", img: "img/b.png" }] }] }] }));
for (const [name, colour] of [["a", [200, 180, 160]], ["b", [160, 180, 200]], ["c", [180, 200, 160]]]) writeFileSync(join(dir, "good", "img", `mock-${name}.png`), png(390, 844, colour));
const template = readFileSync(new URL("skills/survey/template.html", ROOT));
writeFileSync(join(dir, "good", "index.html"), template); writeFileSync(join(dir, "bad", "index.html"), template); writeFileSync(join(dir, "boxes", "index.html"), template); writeFileSync(join(dir, "narrow", "index.html"), template);
writeFileSync(join(dir, "boxes", "survey.json"), JSON.stringify({ title: "Two boxes", lead: "Facts only you have.", sections: [{ title: "Facts", qs: [{ id: "date", q: "Which date?", free: 1 }, { id: "place", q: "Which place?", free: 1 }] }] }));
writeFileSync(join(dir, "good", "survey.json"), JSON.stringify({
  title: "The new homepage", lead: "Three layouts to choose between.",
  sections: [{ title: "Layout", qs: [
    { id: "layout", q: "Which layout for the front page?", why: "Same words and photos in all three.", o: [
      { t: "A: one big photo", img: { src: "img/mock-a.png", alt: "Layout A: one large photo above the words" } },
      { t: "B: a grid of six", img: "img/mock-b.png", pick: 1 },
      { t: "C: a list, small photos", img: { src: "img/mock-c.png", alt: "Layout C: a list with small photos" } } ] },
    { id: "colour", q: "Which colour for the button?", o: ["Red", { t: "Black", pick: 1 }] },
    { id: "constructor", q: "Which constructor should build it?", o: ["Hill & Son", "Marsh"] },
    { id: "else", q: "Anything else?", free: 1 } ] }]
}));
writeFileSync(join(dir, "bad", "img", "mock.svg"), "<svg xmlns='http://www.w3.org/2000/svg'/>");
writeFileSync(join(dir, "bad", "img", "mock-a.png"), png(40, 80, [200, 0, 0]));
writeFileSync(join(dir, "bad", "survey.json"), JSON.stringify({
  title: "Set up wrong", lead: "Each of these pictures is refused.",
  sections: [{ title: "Wrong", qs: [
    { id: "svg", q: "An SVG option?", o: [{ t: "A", img: "img/mock.svg" }, { t: "B", img: "img/mock-a.png" }] },
    { id: "web", q: "A picture from the web?", img: { src: "https://example.com/a.png", alt: "a picture" }, o: ["Yes", "No"] },
    { id: "noalt", q: "A picture with no words?", img: { src: "img/mock-a.png" }, o: ["Yes", "No"] },
    { id: "half", q: "Half with pictures?", o: [{ t: "A", img: "img/mock-a.png" }, "B"] } ] }]
}));

// ── Served as claude.ai would: the folder's files, nothing else ──
const TYPES = { ".html": "text/html; charset=utf-8", ".json": "application/json", ".png": "image/png", ".svg": "image/svg+xml" };
const asked = [];
// A page around the survey, as a Bridge board is: a pop-up that scrolls, and in it the survey in a frame that takes its height
const AROUND = `<!DOCTYPE html><meta name="viewport" content="width=device-width"><body style="margin:0"><div id="pop" style="position:fixed;inset:3vh 12px;overflow:auto"><iframe id="f" style="display:block;width:100%;height:300px;border:0"></iframe></div><script>
const f = document.getElementById("f"); f.src = "http://localhost:" + location.port + "/good/?framed"; let n = 0;
window.heard = []; addEventListener("keydown", e => heard.push("key " + e.key));
addEventListener("message", e => { if (e.source !== f.contentWindow) return; if (e.data.fit) f.style.height = e.data.fit + "px"; if (e.data.emit) heard.push(JSON.stringify(e.data.emit)); });
window.inside = code => new Promise((ok, no) => { const id = ++n; setTimeout(() => no(new Error("the framed page did not answer")), 5000); addEventListener("message", function h(e) { if (e.data.ran === id) { removeEventListener("message", h); ok(e.data.result); } }); f.contentWindow.postMessage({ run: code, id }, "*"); });
</script>`;
const server = createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (path === "/around") { res.writeHead(200, { "content-type": "text/html; charset=utf-8" }); return res.end(AROUND); }
  // A frame from another site is a browser process of its own, so the stand-in goes into the page here
  if (req.url === "/good/?framed") { res.writeHead(200, { "content-type": "text/html; charset=utf-8" }); return res.end(String(template).replace("<script>", () => `<script>${STUB}</script><script>`)); }
  asked.push(path);
  const f = join(dir, path.replace(/\/$/, "/index.html"));
  if (!f.startsWith(dir) || !existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "content-type": TYPES[extname(f)] || "application/octet-stream" }); res.end(readFileSync(f));
});
// Both 127.0.0.1 and localhost, so the frame can come from another site; still this machine only
await new Promise(r => server.listen(0, "localhost", r));
const also = createServer((req, res) => server.emit("request", req, res));
if (server.address().address !== "127.0.0.1") await new Promise(r => also.listen(server.address().port, "127.0.0.1", r));
const base = `http://127.0.0.1:${server.address().port}`;

// ── A browser of its own, stopped by its own profile folder when this ends ──
const profile = mkdtempSync(join(tmpdir(), "answers-survey-browser-"));
const exe = ["C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "C:/Program Files/Microsoft/Edge/Application/msedge.exe", "/usr/bin/google-chrome", "/usr/bin/chromium", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"].find(existsSync);
if (!exe) { console.log("No Edge or Chrome found."); process.exit(1); }
const proc = spawn(exe, ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "--no-first-run", "--hide-scrollbars", "about:blank"], { stdio: "ignore" });
const ours = () => process.platform !== "win32" ? [] : execFileSync("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", "Get-CimInstance Win32_Process | ForEach-Object { [string]$_.ProcessId + ' ' + $_.CommandLine }"], { encoding: "utf8", maxBuffer: 64 << 20 }).split(/\r?\n/).map(l => l.trim().match(/^(\d+) (.*)$/)).filter(m => m && m[2].toLowerCase().includes(profile.toLowerCase())).map(m => m[1]);
const stop = () => {
  for (const pid of [String(proc.pid), ...ours()]) { try { if (process.platform === "win32") execFileSync("taskkill", ["/PID", pid, "/T", "/F"], { stdio: "ignore" }); else process.kill(Number(pid)); } catch {} }
  for (const d of [profile, dir]) for (let i = 0; i < 20; i++) { try { rmSync(d, { recursive: true, force: true }); break; } catch { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 250); } }
};
process.on("exit", stop);

// What stands in for claude.ai: a database kept in the page, and an embed that records what it is asked
const STUB = `(() => {
  const store = {}; window.__calls = [];
  const all = name => Object.entries(store).filter(([k]) => k.startsWith(name + "/")).map(([k, v]) => ({ id: k.slice(name.length + 1), data: () => v }));
  const told = []; const tell = (own, cached) => { for (const [name, fn] of told) fn({ docs: all(name), metadata: { fromCache: !!cached, hasPendingWrites: own } }); };
  // An answer saved from somewhere else: another tab, or the survey on a board
  window.__elsewhere = (id, doc, cached) => { store["answers/" + id] = Object.freeze({ question: "", choice: "", other: "", note: "", at: Date.now() + 1, ...doc }); tell(false, cached); };
  window.claude = { use: async kind => {
    if (kind === "db") return {
      collection: name => ({ get: async () => ({ docs: all(name) }), onSnapshot: fn => { told.push([name, fn]); setTimeout(() => fn({ docs: all(name), metadata: { fromCache: false, hasPendingWrites: false } }), 20); return () => {}; } }),
      doc: path => ({ set: async v => { if (window.__hang) return new Promise(() => {}); if (window.__fail) throw new Error("no"); store[path] = JSON.parse(JSON.stringify(v)); window.__calls.push(["set", path, store[path]]); tell(true); await new Promise(r => setTimeout(r, 30)); tell(false); } })
    };
    if (kind === "embed") return { input: () => ({ "?board": { board: true }, "?other": { board: "yes" } })[location.search] || null, fit: x => window.__calls.push(["fit", x]), emit: x => { window.__calls.push(["emit", JSON.parse(JSON.stringify(x))]); if (location.search === "?framed") parent.postMessage({ emit: x }, "*"); } };
    return null;
  } };
  // In the frame: its height goes to the page around it, and the check asks things of it by message
  if (location.search === "?framed") {
    addEventListener("DOMContentLoaded", () => new ResizeObserver(() => parent.postMessage({ fit: Math.ceil(document.body.getBoundingClientRect().height) }, "*")).observe(document.body));
    addEventListener("message", async e => { if (e.data?.run) parent.postMessage({ ran: e.data.id, result: await (0, eval)("(async () => {" + e.data.run + "})()") }, "*"); });
  }
})();`;

try {
  let port; for (let i = 0; i < 150 && !port; i++) { try { port = Number(readFileSync(join(profile, "DevToolsActivePort"), "utf8").split("\n")[0]) || undefined; } catch {} if (!port) await sleep(100); }
  const target = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: "PUT" })).json();
  const ws = new WebSocket(target.webSocketDebuggerUrl); await new Promise(r => ws.addEventListener("open", r, { once: true }));
  let id = 0; const waiting = new Map(); const opened = [];
  ws.addEventListener("message", e => { const m = JSON.parse(e.data); if (m.id && waiting.has(m.id)) { waiting.get(m.id)(m); waiting.delete(m.id); } if (m.method === "Page.windowOpen" || m.method === "Page.frameRequestedNavigation") opened.push(m.params?.url); });
  const cdp = (method, params = {}) => new Promise((res, rej) => { const i = ++id; waiting.set(i, m => m.error ? rej(new Error(method + ": " + m.error.message)) : res(m.result)); ws.send(JSON.stringify({ id: i, method, params })); });
  const js = async expr => { const r = await cdp("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
  await cdp("Page.enable"); await cdp("Network.enable"); await cdp("Network.setCacheDisabled", { cacheDisabled: true });
  await cdp("Page.addScriptToEvaluateOnNewDocument", { source: STUB });
  await cdp("Emulation.setFocusEmulationEnabled", { enabled: true });   // as the tab a person is in, so leaving a box is heard
  const load = async (path, w, h, mobile) => {
    await cdp("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 2, mobile });
    await cdp("Page.navigate", { url: base + path });
    for (let i = 0; i < 100; i++) { if (await js(`document.getElementById("count")?.textContent.includes("answered") && [...document.images].every(i => i.complete)`).catch(() => false)) break; await sleep(100); }
    await sleep(400);
  };
  const click = async sel => { const r = await js(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); e.scrollIntoView({block: "center"}); const b = e.getBoundingClientRect(); return {x: b.left + b.width / 2, y: b.top + b.height / 2}; })()`); for (const type of ["mousePressed", "mouseReleased"]) await cdp("Input.dispatchMouseEvent", { type, x: r.x, y: r.y, button: "left", clickCount: 1 }); await sleep(250); };
  // A picture opens once the browser has said what is on screen, or after 300 ms; longer on a busy computer
  const enlarge = async n => { await click(`#q-layout .tile:nth-child(${n}) .zoom`); for (let i = 0; i < 30 && !(await js(`document.getElementById("big").open`)); i++) await sleep(100); };
  const esc = (type, more = {}) => cdp("Input.dispatchKeyEvent", { type, key: "Escape", code: "Escape", windowsVirtualKeyCode: 27, ...more });
  const escape = async () => { await esc("keyDown"); await esc("keyUp"); await sleep(200); };
  const emitted = async () => (await js("window.__calls")).filter(c => c[0] === "emit").map(c => JSON.stringify(c[1])).join(" ");
  const type = (id, words) => js(`(() => { const t = document.querySelector('[data-note="${id}"]'); t.focus(); t.value = ${JSON.stringify(words)}; t.dispatchEvent(new Event("input", {bubbles: true})); })()`);
  const shot = async name => { if (!OUT) return; mkdirSync(OUT, { recursive: true }); const h = await js("document.documentElement.scrollHeight"); const w = await js("innerWidth"); const s = await cdp("Page.captureScreenshot", { format: "png", captureBeyondViewport: true, clip: { x: 0, y: 0, width: w, height: Math.min(h, 2400), scale: 1 } }); writeFileSync(join(OUT, name), Buffer.from(s.data, "base64")); await sleep(500); };   // the browser puts the page's scroll back after a full-page picture

  for (const [label, w, h, mobile] of [["phone", 390, 844, true], ["computer", 1280, 900, false]]) {
    console.log(`— ${label}, ${w} wide`);
    await load("/good/", w, h, mobile);
    const tiles = await js(`[...document.querySelectorAll("#q-layout .tile")].map(t => { const b = t.getBoundingClientRect(), i = t.querySelector("img"); return {top: Math.round(b.top), w: Math.round(b.width), loaded: i.complete && i.naturalWidth > 0, alt: i.alt, label: t.querySelector("label").textContent}; })`);
    ok(tiles.length === 3, `three pictures to choose between (${tiles.length})`);
    ok(tiles.filter(t => t.top === tiles[0].top).length === (label === "phone" ? 2 : 3), label === "phone" ? "they go two to a row" : "they sit in one row");
    ok(tiles.every(t => t.loaded), "each picture loads");
    ok(tiles.every(t => t.alt.length >= 3) && tiles[1].alt === "B: a grid of six", "each has words for its alt, its label when it gives none");
    ok(await js(`!!document.querySelector("#q-layout .tile .tag.pick")`), "Claude's pick is marked on its picture");
    ok(await js(`document.querySelectorAll("#q-layout a, .tiles a").length === 0`), "no picture is a link");
    ok(await js(`[...document.querySelectorAll("#q-layout .opt input")].map(i => i.value).join("|") === "Other|Let's talk about it"`), "Other and Let's talk about it stay as rows under the pictures");
    // Larger: the same file in an overlay, and Escape closes it
    await enlarge(2);
    const big = await js(`({open: document.getElementById("big").open, src: document.getElementById("bigimg").getAttribute("src"), cap: document.getElementById("bigcap").textContent})`);
    ok(big.open && big.src === "img/mock-b.png" && big.cap === "B: a grid of six", "a tap shows the picture larger, with its label");
    ok(!(await js(`document.querySelector("#q-layout input:checked")`)), "looking at a picture doesn't choose it");
    if (label === "phone") await shot("survey-page-phone-larger.png");
    await esc("keyDown"); await sleep(100); await esc("keyDown", { autoRepeat: true }); await esc("keyUp"); await sleep(200);
    ok(!(await js(`document.getElementById("big").open`)), "Escape closes it");
    ok(await emitted() === "", "and only it: the page around the survey hears nothing, with the key held down too");
    await enlarge(3); await click("#bigclose");
    ok(!(await js(`document.getElementById("big").open`)), "so does its Close button");
    ok(opened.length === 0, "nothing opened a new tab or window");
    // Choosing, and a note
    await click("#q-layout .tile:nth-child(2) label");
    await sleep(300);
    let calls = await js("window.__calls");
    const saved = calls.filter(c => c[0] === "set" && c[1] === "answers/layout").pop();
    ok(saved?.[2]?.choice === "B: a grid of six", `the label is the answer saved (${saved?.[2]?.choice})`);
    await js(`(() => { const t = document.querySelector('[data-note="layout"]'); t.focus(); t.value = "Only if the photos are sharp"; t.dispatchEvent(new Event("input", {bubbles: true})); })()`);
    if (label === "computer") await shot("survey-page-computer.png"); else await shot("survey-page-phone.png");
    // "That's all": the note, still waiting, is saved first; then the page around it hears answered, and only that
    await click("#done");
    for (let i = 0; i < 30 && !(await js(`document.getElementById("donemsg").textContent.startsWith("Done")`)); i++) await sleep(100);
    calls = await js("window.__calls");
    const last = calls.filter(c => c[0] === "set" && c[1] === "answers/layout").pop();
    ok(last?.[2]?.note === "Only if the photos are sharp", "That's all saves what was still waiting");
    ok(await js(`document.getElementById("donemsg").textContent`) === "Done. 1 of 3 answered. Tell Claude “answers are in”.", "and says so, with how many are answered while some are not");
    const emits = calls.filter(c => c[0] === "emit");
    ok(emits.length === 1 && JSON.stringify(emits[0][1]) === '{"answered":true}', `it tells the page around it { answered: true } and nothing else (${JSON.stringify(emits.map(e => e[1]))})`);
    ok(calls.some(c => c[0] === "fit" && c[1] === true), "shown in another page, it follows its own height");
    // Escape on the survey itself: passed on, after the words just typed are saved
    await type("colour", "Matt black"); await escape();
    calls = (await js("window.__calls")).slice(-2);
    ok(calls[0][0] === "set" && calls[0][2].note === "Matt black" && JSON.stringify(calls[1]) === '["emit",{"close":true}]', `Escape saves the words just typed, then tells the page around it { close: true } and nothing else (${JSON.stringify(calls[1])})`);
    const before = await emitted();
    await js(`document.activeElement.dispatchEvent(new KeyboardEvent("keydown", {key: "Escape", isComposing: true, bubbles: true, cancelable: true}))`); await sleep(150);
    ok(await emitted() === before, "Escape in text being composed stays there");
    await js(`document.getElementById("form").addEventListener("keydown", e => e.preventDefault(), {once: true})`); await escape();
    ok(await emitted() === before, "and so does one the page has used");
    // A save that never finishes: after five seconds it counts as not saved, so "Done" is never said early, and nothing is heard
    await js("window.__hang = true");
    await js(`(() => { const t = document.querySelector('[data-note="colour"]'); t.focus(); t.value = "Darker"; t.dispatchEvent(new Event("input", {bubbles: true})); })()`);
    await click("#done");
    for (let i = 0; i < 80 && !(await js(`/didn't save/.test(document.getElementById("donemsg").textContent)`)); i++) await sleep(100);
    ok(await js(`document.getElementById("donemsg").textContent`) === "Some answers didn't save. Try again in a moment.", "an answer still saving after five seconds is not called done");
    ok(await emitted() === before, "and the page around it hears nothing more");
    if (label === "computer") {
      const t = Date.now(); await escape(); while (await emitted() === before && Date.now() - t < 6000) await sleep(100);
      ok(await emitted() === before + ' {"close":true}' && Date.now() - t < 4000, `Escape waits about two seconds for it, then closes all the same (${Date.now() - t} ms)`);
    }
    const foot = await js(`({text: document.querySelector(".foot").textContent, terms: document.querySelector('.foot a[href="https://hermitsh.ai/terms"]')?.textContent})`);
    ok(foot.text === "Answers Are In, from hermitsh · Terms. An independent app. Not made or endorsed by Anthropic. Claude is Anthropic’s." && foot.terms === "Terms", "the foot says whose it is, with the terms");
  }

  for (const [label, w, h, mobile] of [["phone", 390, 844, true], ["computer", 1280, 900, false]]) {
    console.log(`— inside another page, from another site, ${label}`);
    await cdp("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile });
    await cdp("Page.navigate", { url: `http://127.0.0.1:${server.address().port}/around` });
    for (let i = 0; i < 80 && !(await js(`document.getElementById("f")?.getBoundingClientRect().height > 1000`).catch(() => false)); i++) await sleep(100);
    await sleep(300);
    const inside = code => js(`window.inside(${JSON.stringify(code)})`);
    ok(await js(`(() => { try { return !document.getElementById("f").contentDocument; } catch { return true; } })()`), "the survey is in a frame from another site");
    for (const [where, tile, down] of [["at the top", 1, 0], ["scrolled down", 3, 500]]) {
      await js(`document.getElementById("pop").scrollTop = ${down}`); await sleep(150);
      const p = await inside(`document.querySelector(".tile:nth-child(${tile}) .zoom").click(); await new Promise(r => setTimeout(r, 400)); const at = i => { const b = document.getElementById(i).getBoundingClientRect(); return [b.top, b.bottom]; }; return { open: document.getElementById("big").open, box: at("big"), pic: at("bigimg"), close: at("bigclose") };`);
      const v = await js(`(() => { const f = document.getElementById("f").getBoundingClientRect(), b = document.getElementById("pop").getBoundingClientRect(); return { top: b.top - f.top, bottom: b.bottom - f.top }; })()`);
      ok(p.open && p.box[0] >= v.top - 1 && p.box[1] <= v.bottom + 1 && p.close[1] <= p.box[1] && p.pic[1] - p.pic[0] > 200, `${where}, a picture and its Close button open where the person is looking (${p.box.map(Math.round)} of ${Math.round(v.top)},${Math.round(v.bottom)})`);
      await inside(`document.getElementById("bigclose").click()`);
    }
    // A real click in the survey, then a real Escape: the key is heard in the frame only, and the survey passes it on
    await js(`document.getElementById("pop").scrollTop = 0`); await sleep(150);
    const at = await inside(`const b = document.getElementById("title").getBoundingClientRect(); return [b.left + 20, b.top + 10];`);
    const frame = await js(`(() => { const b = document.getElementById("f").getBoundingClientRect(); return [b.left, b.top]; })()`);
    for (const type of ["mousePressed", "mouseReleased"]) await cdp("Input.dispatchMouseEvent", { type, x: frame[0] + at[0], y: frame[1] + at[1], button: "left", clickCount: 1 });
    await sleep(200); await escape();
    ok(JSON.stringify(await js("heard")) === JSON.stringify(['{"close":true}']), `after a click in the survey, the page around it hears { close: true } and never the key (${JSON.stringify(await js("heard"))})`);
  }

  console.log("— on a board that says so");
  const TELL = "Tell Claude “answers are in”.", LATER = "When you're done, tell Claude “answers are in”.";
  const NOTHING = "Nothing is answered yet.";
  for (const [query, what, next, noted, some, every] of [
    ["?board", "it leaves telling Claude to the board", "When you're done, press “That's all”.", "Done. 0 of 3 answered. Your notes are saved.", "Done. 1 of 3 answered. Your answers are saved.", "Done. Your answers are saved."],
    ["?other", "anything but true changes nothing", LATER, "Done. 0 of 3 answered. " + TELL, "Done. 1 of 3 answered. " + TELL, "Done. " + TELL],
    ["", "on its own, it says to tell Claude", LATER, "Done. 0 of 3 answered. " + TELL, "Done. 1 of 3 answered. " + TELL, "Done. " + TELL]]) {
    await load("/good/" + query, 1280, 900, false);
    const said = [], told = [];
    for (const pick of [[], null, ['#q-layout .tile label'], ['#q-colour input[value="Red"]', '#q-constructor input[value="Marsh"]']]) {
      if (pick) for (const sel of pick) await click(sel); else await type("else", "One question first");
      await js(`document.getElementById("donemsg").textContent = ""`); await click("#done");
      for (let i = 0; i < 30 && !(await js(`document.getElementById("donemsg").textContent.match(/^(Done|Nothing)/)`)); i++) await sleep(100);
      said.push(await js(`document.getElementById("donemsg").textContent`)); told.push((await emitted()).split('{"answered":true}').length - 1);
    }
    ok(await js(`document.getElementById("next").textContent`) === next && JSON.stringify(said) === JSON.stringify([NOTHING, noted, some, every]) && told.join() === "0,1,2,3", `${what}, with how many are answered while some are not, and with nothing at all it hands in nothing (${said.join(" | ")})`);
  }
  const says = () => js(`document.getElementById("donemsg").textContent`), after = [];
  await sleep(300); after.push(await says());
  for (const change of [() => click('#q-colour input[value="Black"]'), () => type("else", "And one more thing"), () => js(`window.__elsewhere("layout", { choice: "C: a list, small photos" })`)]) {
    await change(); await sleep(60); after.push(await says()); await sleep(900); await click("#done"); await sleep(300); after.push(await says());
  }
  ok(JSON.stringify(after) === JSON.stringify(["Done. " + TELL, "", "Done. " + TELL, "", "Done. " + TELL, "", "Done. " + TELL]), `what it said goes when an answer changes, here or elsewhere, and stays until then (${after.map(s => s || "–").join(" | ")})`);
  ok(await js(`getComputedStyle(document.documentElement).scrollbarGutter`) === "stable", "the scroll bar's space is always kept, so the page has one height");

  console.log("— answered somewhere else as well");
  await load("/good/", 1280, 900, false);
  const sets = async id => (await js("window.__calls")).filter(c => c[0] === "set" && c[1] === "answers/" + id).map(c => c[2]);
  const shown = id => js(`({picked: document.querySelector("#q-${id} input:checked")?.value || "", note: document.querySelector('[data-note="${id}"]').value, count: document.getElementById("count").textContent})`);
  ok((await shown("layout")).count === "0 of 3 answered", "nothing is answered when it opens");
  await js(`window.__elsewhere("layout", { choice: "C: a list, small photos" }, true)`); await sleep(50);
  ok((await shown("layout")).picked === "", "a copy the store has not confirmed is not shown");
  await js(`window.__elsewhere("layout", { choice: "C: a list, small photos" })`); await sleep(50);
  let now = await shown("layout");
  ok(now.picked === "C: a list, small photos" && now.count === "1 of 3 answered", `an answer given elsewhere shows here, and counts (${now.count})`);
  ok((await sets("layout")).length === 0, "and showing it writes nothing");
  await type("layout", "Only if it loads fast"); await sleep(900);
  let kept = (await sets("layout")).pop();
  ok(kept?.choice === "C: a list, small photos" && kept.note === "Only if it loads fast", `a note added here keeps the answer given there (${JSON.stringify(kept?.choice)})`);
  // Words still waiting to save, and words that didn't save, are not replaced
  await type("colour", "Typed here"); await js(`window.__elsewhere("colour", { choice: "Red", note: "Typed there" })`); await sleep(50);
  ok((await shown("colour")).note === "Typed here", "words being typed here stay");
  await sleep(900); kept = (await sets("colour")).pop();
  ok(kept?.choice === "Red" && kept.note === "Typed here", `and are saved with the answer that arrived meanwhile (${JSON.stringify([kept?.choice, kept?.note])})`);
  await js(`document.querySelector('#q-colour input[value="Black"]').click(); window.__elsewhere("colour", { choice: "Red", note: "Typed there" })`); await sleep(400);
  kept = (await sets("colour")).pop();
  ok(kept?.choice === "Black", `an option just chosen here stays too (${JSON.stringify(kept?.choice)})`);
  await js("window.__fail = true"); await type("colour", "Typed here, not saved"); await sleep(900);
  await js(`document.activeElement.blur(); window.__elsewhere("colour", { choice: "Red", note: "Typed there" })`); await sleep(50);
  ok((await shown("colour")).note === "Typed here, not saved", "words that didn't save stay too");
  await js("window.__fail = false");
  // A question's id may be any plain word
  await click('#q-constructor input[value="Marsh"]'); await sleep(300);
  ok((await sets("constructor")).pop()?.choice === "Marsh", 'a question called "constructor" saves like any other');

  console.log("— pictures to choose between, from wide to narrow");
  await load("/narrow/", 1280, 900, false);
  for (const w of [1280, 600, 390, 375, 340, 300, 280]) {
    await cdp("Emulation.setDeviceMetricsOverride", { width: w, height: 900, deviceScaleFactor: 1, mobile: false }); await sleep(250);
    const seen = await js(`["three", "four"].map(id => { const tiles = [...document.querySelectorAll("#q-" + id + " .tile")], tops = tiles.map(t => Math.round(t.getBoundingClientRect().top)), bad = [];
      for (const t of tiles) { const b = t.getBoundingClientRect(); for (const e of t.querySelectorAll(".tag, label, .zoom")) { const r = e.getBoundingClientRect(); if (r.right > b.right || r.left < b.left || r.bottom > b.bottom) bad.push("outside: " + e.textContent); if (e.matches(".tag") && r.height > 26) bad.push("two lines: " + e.textContent); }
        const walk = document.createTreeWalker(t, NodeFilter.SHOW_TEXT); for (let n; (n = walk.nextNode());) for (const m of n.data.matchAll(/\\S+/g)) { const r = document.createRange(); r.setStart(n, m.index); r.setEnd(n, m.index + m[0].length); if (new Set([...r.getClientRects()].map(c => Math.round(c.top))).size > 1) bad.push("broken: " + m[0]); } }
      return { row: tops.filter(y => y === tops[0]).length, picture: Math.round(tiles[0].querySelector("img").getBoundingClientRect().width), bad }; })`);
    ok(seen.every(s => !s.bad.length && s.picture >= 100) && (w > 400 || seen.every(s => s.row <= 2)), `${w} wide: three go ${seen[0].row} to a row, four go ${seen[1].row}, no word broken and nothing outside its box (${JSON.stringify(seen.flatMap(s => s.bad))}; pictures ${seen.map(s => s.picture).join(" and ")} wide)`);
    if (w === 300) await shot("survey-page-300.png");
  }
  ok(await js(`(() => { const t = document.querySelector("#q-long .tile"), s = t.querySelector("label span"); return document.querySelector("#q-long .tiles").classList.contains("one") && s.getBoundingClientRect().right <= t.getBoundingClientRect().right && document.documentElement.scrollWidth <= innerWidth; })()`), "a word too long for any box goes one to a row, and stays inside");

  console.log("— left while still typing");
  await load("/good/", 1280, 900, false);
  for (const [how, leave] of [["another box", `document.querySelector('[data-note="else"]').focus()`], ["another tab", `dispatchEvent(new Event("blur"))`], ["the page", `dispatchEvent(new Event("pagehide"))`]]) {
    const words = "On the way to " + how, was = (await sets("layout")).length;
    await type("layout", words); const before = (await sets("layout")).length; await js(leave); await sleep(100);
    ok(before === was && (await sets("layout")).pop()?.note === words, `leaving for ${how} saves what was just typed`);
  }

  console.log("— what is counted");
  const count = () => js(`document.getElementById("count").textContent`);
  await load("/good/", 1280, 900, false);
  await click('#q-colour input[value="Other"]');
  ok(await count() === "0 of 3 answered", `"Other" with nothing beside it is not an answer (${await count()})`);
  await js(`(() => { const t = document.querySelector('[data-other="colour"]'); t.value = "Green"; t.dispatchEvent(new Event("input", {bubbles: true})); })()`);
  ok(await count() === "1 of 3 answered", `with something written, it is (${await count()})`);
  await type("else", "No, thanks");
  ok(await count() === "1 of 3 answered", "a box to write in is not counted beside questions with options");
  await load("/boxes/", 1280, 900, false);
  const none = await count(); await type("date", "3 May");
  ok(none === "0 of 2 answered" && await count() === "1 of 2 answered", `where boxes are all there is, they are counted (${none}, then ${await count()})`);

  console.log("— set up wrong");
  asked.length = 0;
  await load("/bad/", 390, 844, true);
  const problems = await js(`[...document.querySelectorAll("#problems li")].map(l => l.textContent)`);
  ok(problems.some(p => /question svg, option "A".*PNG, JPEG, GIF or WebP/.test(p)), "an SVG is refused");
  ok(problems.some(p => /question web: each picture needs "src", a PNG/.test(p)), "a web address is refused");
  ok(problems.some(p => /question noalt: each picture needs "cap" or "alt"/.test(p)), "a picture with no words is refused");
  ok(problems.some(p => /question half: give every option a picture, or none/.test(p)), "options half with pictures are shown as words, and said");
  ok(!asked.some(p => p.endsWith(".svg")), "the SVG is never fetched");
  ok(await js(`document.querySelectorAll(".tile").length === 0`), "no question there shows picture options");
  ws.close();
} catch (e) { failed++; console.log("FAIL", e.message); }
server.close(); also.close();
console.log(failed ? `${failed} failed` : "ok: the survey page shows pictures to choose between as it should");
process.exit(failed ? 1 : 0);
