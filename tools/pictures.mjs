// node tools/pictures.mjs — makes the README's pictures and the link-preview card from the real card, in /preview,
// with the sample it shows (card/preview-data.js): four made-up agents, and the card a fresh Claude made from their reports. Nothing
// here is a real person's answers.
//
// It runs the connector in this process and starts a headless Edge or Chrome, each on a free port, drives the stand-in
// chat over the DevTools protocol, and writes, light and dark:
//   docs/img/main-6-*.png       the main photo: the whole card on the Code agent's first question, after the two only the person
//                               can answer: the agent's name, Claude's pick, and "Use Claude's picks for the rest"
//   docs/img/walkthrough-6-*.gif  the second answer given by hand; the Code agent's question, then "Use Claude's picks for the
//                               rest" pressed (the card's own focus and hover look); the check list, by agent; sent, held for 2
//                               seconds; 6 seconds, looping. Every frame is the question's height; a longer screen is closed with the
//                               card's own border at the last line that fits and cuts no text.
// and, for the site, narrower copies in site/img, at most 1040 pixels wide (the most a page column needs): main-6-*.png;
// docs/img/social-8.png, also site/og-7.png: the 1280 x 640 card for link previews, the name and the top line beside the main photo.
// For the front page and the README, from the same sample: board-1-*.png, the whole card in full screen on a computer, six of its eight
// answers in and one line open (1040 wide in site/img, with a 2x copy for sharp screens, and 1646 in docs/img); phone-1-*.png, the card
// in the chat at the width a phone gives it; done-1-*.png, three taps in, with all eight decided and Send in view; sent-1-*.png, the postmark after Send, down to the end of an agent's answers. With --board
// it makes only these.
// FRAMES_OUT, if set, names a folder outside this repository for each frame of the light loop as a PNG, to check them one by one.
//
// A picture already on main is never changed under its name, because its address is cached: changed pictures get new
// names in MAIN, LOOP and LINK below, and the README and the site point at them. With --main it makes only the main
// photo and its site copies, and leaves the others as they are.
//
// The card is 480 pixels wide on screen, as the README standard asks, so its words stay readable in a phone's 309-pixel
// column; it is photographed at 1646 / 480 = 3.43 times, so it is sharp at the 823-pixel column on a laptop too. The
// page behind the card is see-through, so its rounded corners sit on GitHub's own white or black. PNGs are cut to 256
// colours, which keeps the card's text sharp at a fraction of the size, and the GIF is encoded here, so nothing needs
// installing. Set BROWSER to the browser's path if Edge or Chrome is somewhere else.
//
// It leaves nothing running. The browser has its own profile folder, named answers-pictures-..., in the temp folder, and is
// stopped with everything it started when the script ends, fails, or is stopped with Ctrl+C. A run killed outright can't
// do that, so each run writes its own process id into its folder, and the next run stops the browsers of any run that
// has ended and removes its folder. A run that is still going is left alone, so runs started close together don't stop
// each other (they do write the same pictures, so the last one to finish wins).
import { execFileSync, spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { basename, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { deflateSync, inflateSync } from "node:zlib";

const ROOT = new URL("../", import.meta.url);
const OUT = new URL("docs/img/", ROOT);
const PROFILE = "answers-pictures-", RUN = "answers-pictures-run.json";
let PORT;
const CARD = 480, DENSITY = 1646 / 480;
const ONLY_MAIN = process.argv.includes("--main"), ONLY_LINK = process.argv.includes("--link");
const ONLY_BOARD = process.argv.includes("--board");
const MAIN = "6", LOOP = "walkthrough-6", LINK = ["social-8.png", "og-7.png"], BOARD = "1", BOARD_W = 1120, PHONE = 346;
const SITE = new URL("site/img/", ROOT), SITE_WIDTH = 1040;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const sleepNow = ms => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

// ── PNG in and out, and 256 colours with see-through ──
const CRC = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
const crc32 = buf => { let c = -1; for (const b of buf) c = CRC[(c ^ b) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
function decodePNG(buf) {
  let at = 8, width, height, type; const idat = [];
  while (at < buf.length) {
    const len = buf.readUInt32BE(at), kind = buf.toString("latin1", at + 4, at + 8), data = buf.subarray(at + 8, at + 8 + len);
    if (kind === "IHDR") { width = data.readUInt32BE(0); height = data.readUInt32BE(4); type = data[9]; if (data[8] !== 8 || data[12]) throw new Error("only 8-bit, non-interlaced PNGs"); }
    if (kind === "IDAT") idat.push(data);
    at += 12 + len;
  }
  const bpp = type === 6 ? 4 : type === 2 ? 3 : 0;
  if (!bpp) throw new Error("only RGB or RGBA PNGs");
  const raw = inflateSync(Buffer.concat(idat)), stride = width * bpp, out = Buffer.alloc(width * height * 4);
  let prev = Buffer.alloc(stride);
  for (let y = 0; y < height; y++) {
    const f = raw[y * (stride + 1)], line = Buffer.from(raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1)));
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? line[x - bpp] : 0, b = prev[x], c = x >= bpp ? prev[x - bpp] : 0;
      const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
      line[x] = (line[x] + [0, a, b, (a + b) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? b : c][f]) & 255;
    }
    for (let x = 0; x < width; x++) { const s = x * bpp, d = (y * width + x) * 4; out[d] = line[s]; out[d + 1] = line[s + 1]; out[d + 2] = line[s + 2]; out[d + 3] = bpp === 4 ? line[s + 3] : 255; }
    prev = line;
  }
  return { width, height, rgba: out };
}
const chunk = (kind, data) => { const head = Buffer.alloc(8); head.writeUInt32BE(data.length); head.write(kind, 4, "latin1"); const tail = Buffer.alloc(4); tail.writeUInt32BE(crc32(Buffer.concat([head.subarray(4), data]))); return Buffer.concat([head, data, tail]); };
function encodePNG({ width, height }, indices, pal) {
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(width); ihdr.writeUInt32BE(height, 4); ihdr[8] = 8; ihdr[9] = 3;
  const raw = Buffer.alloc((width + 1) * height);
  for (let y = 0; y < height; y++) indices.copy(raw, y * (width + 1) + 1, y * width, (y + 1) * width);
  const alpha = pal.map(c => c[3]); while (alpha.length && alpha[alpha.length - 1] === 255) alpha.pop();
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk("IHDR", ihdr), chunk("PLTE", Buffer.from(pal.flatMap(c => c.slice(0, 3)))),
    ...(alpha.length ? [chunk("tRNS", Buffer.from(alpha))] : []), chunk("IDAT", deflateSync(raw, { level: 9 })), chunk("IEND", Buffer.alloc(0))]);
}
// The most-used colours (counted in 5-bit buckets, with 8 steps of see-through, each bucket's mean taken), and every pixel
// mapped to the nearest. A card is flat colour and anti-aliased text, so this keeps it sharp.
function palette(images, size = 256, solidOnly = false) {
  const sum = new Map();
  for (const { rgba } of images) for (let i = 0; i < rgba.length; i += 4) {
    if (solidOnly && rgba[i + 3] < 128) continue;
    const a = solidOnly ? 255 : rgba[i + 3];
    const k = (((rgba[i] >> 3) << 10) | ((rgba[i + 1] >> 3) << 5) | (rgba[i + 2] >> 3)) * 8 + (a >> 5);
    const s = sum.get(k); if (s) { s[0] += rgba[i]; s[1] += rgba[i + 1]; s[2] += rgba[i + 2]; s[3] += a; s[4]++; } else sum.set(k, [rgba[i], rgba[i + 1], rgba[i + 2], a, 1]);
  }
  return [...sum.values()].sort((a, b) => b[4] - a[4]).slice(0, size).map(([r, g, b, a, n]) => [r, g, b, a].map(v => Math.round(v / n)));
}
function mapTo(pal, { rgba }, clear = -1) {
  const out = Buffer.alloc(rgba.length / 4), seen = new Map();
  for (let i = 0, p = 0; i < rgba.length; i += 4, p++) {
    if (clear >= 0 && rgba[i + 3] < 128) { out[p] = clear; continue; }
    const a = clear >= 0 ? 255 : rgba[i + 3], key = ((rgba[i] << 16) | (rgba[i + 1] << 8) | rgba[i + 2]) * 256 + a;
    let best = seen.get(key);
    if (best === undefined) {
      let d = Infinity;
      pal.forEach(([r, g, b, pa], j) => { if (j >= clear && clear >= 0) return; const e = (r - rgba[i]) ** 2 + (g - rgba[i + 1]) ** 2 + (b - rgba[i + 2]) ** 2 + 2 * (pa - a) ** 2; if (e < d) { d = e; best = j; } });
      seen.set(key, best);
    }
    out[p] = best;
  }
  return out;
}
const small = img => { const pal = palette([img]); return encodePNG(img, mapTo(pal, img), pal); };

// ── GIF: one shared palette with a see-through colour, LZW, looping without end ──
function lzw(indices) {
  const out = [], CLEAR = 256, END = 257;
  let bits = 9, next = 258, dict = new Map(), acc = 0, n = 0;
  const put = code => { acc |= code << n; n += bits; while (n >= 8) { out.push(acc & 255); acc >>>= 8; n -= 8; } };
  put(CLEAR);
  let w = indices[0];
  for (let i = 1; i < indices.length; i++) {
    const k = indices[i], key = (w << 8) | k, hit = dict.get(key);
    if (hit !== undefined) { w = hit; continue; }
    put(w);
    if (next < 4096) { dict.set(key, next++); if (next > (1 << bits) && bits < 12) bits++; }
    else { put(CLEAR); dict = new Map(); next = 258; bits = 9; }
    w = k;
  }
  put(w); put(END);
  if (n > 0) out.push(acc & 255);
  return Buffer.from(out);
}
function encodeGIF(frames) {
  const width = frames[0].width, height = Math.max(...frames.map(f => f.height));
  const pal = palette(frames, 255, true), clear = pal.length;
  while (pal.length < 256) pal.push([0, 0, 0, 0]);
  const head = Buffer.alloc(13); head.write("GIF89a", "latin1"); head.writeUInt16LE(width, 6); head.writeUInt16LE(height, 8); head[10] = 0xf7;
  const parts = [head, Buffer.from(pal.flatMap(c => c.slice(0, 3))), Buffer.from([0x21, 0xff, 0x0b, ...Buffer.from("NETSCAPE2.0"), 3, 1, 0, 0, 0])];
  for (const f of frames) {
    const full = { width, height, rgba: Buffer.alloc(width * height * 4) }; f.rgba.copy(full.rgba);   // a shorter frame: see-through below
    const gce = Buffer.from([0x21, 0xf9, 4, (2 << 2) | 1, 0, 0, clear, 0]); gce.writeUInt16LE(Math.round(f.ms / 10), 4);
    const desc = Buffer.alloc(10); desc[0] = 0x2c; desc.writeUInt16LE(width, 5); desc.writeUInt16LE(height, 7);
    const data = lzw(mapTo(pal, full, clear)), blocks = [];
    for (let i = 0; i < data.length; i += 255) { const piece = data.subarray(i, i + 255); blocks.push(Buffer.from([piece.length]), piece); }
    parts.push(gce, desc, Buffer.from([8]), ...blocks, Buffer.from([0]));
  }
  parts.push(Buffer.from([0x3b]));
  return Buffer.concat(parts);
}

// ── the connector, in this process, on a free port ──
async function connector() {
  const { handle } = await import("../server/mcp.js");
  const read = p => readFileSync(new URL(p, ROOT)), text = p => read(p).toString("utf8");
  const server = createServer(async (req, res) => {
    try {
      const chunks = []; for await (const c of req) chunks.push(c);
      const body = req.method === "GET" || req.method === "HEAD" ? undefined : Buffer.concat(chunks);
      const assets = { card: text("card/card.html"), preview: text("card/preview.html"), previewData: text("card/preview-data.js"), landing: text("site/landing.html"), logo: text("site/logo.svg"), og: read("site/og.png"), llms: text("site/llms.txt"), feedback: text("site/feedback.html"), privacy: text("site/privacy.html") };
      const out = await handle(new Request(`http://127.0.0.1:${PORT}${req.url}`, { method: req.method, headers: req.headers, body }), assets, {});
      res.writeHead(out.status, Object.fromEntries(out.headers)); res.end(Buffer.from(await out.arrayBuffer()));
    } catch (e) { res.writeHead(500); res.end(String(e)); }
  });
  await new Promise((ok, fail) => server.once("error", fail).listen(0, "127.0.0.1", ok));
  PORT = server.address().port;
  return server;
}

// ── the browser ──
// Every process running now, and of those, the ones whose command line names exactly the profile folder `folder` in the
// temp folder. The browser writes the folder bare on its own command line and in quotes on its helpers'; Windows ignores
// case. Only this script makes folders named answers-pictures-, so nothing else is touched.
function processes() {
  const out = process.platform === "win32"
    ? execFileSync("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", "Get-CimInstance Win32_Process | ForEach-Object { [string]$_.ProcessId + ' ' + $_.CommandLine }"], { encoding: "utf8", maxBuffer: 64 << 20 })
    : execFileSync("ps", ["-axo", "pid=,command="], { encoding: "utf8", maxBuffer: 64 << 20 });
  return out.split(/\r?\n/).map(l => l.trim().match(/^(\d+) (.*)$/)).filter(Boolean).map(m => ({ pid: Number(m[1]), command: m[2] }));
}
function using(folder, all = processes()) {
  const fold = t => process.platform === "win32" ? t.toLowerCase() : t, path = fold(join(tmpdir(), folder));
  const named = c => { for (const mark of ["--user-data-dir=" + path, "--user-data-dir=\"" + path]) { const at = c.indexOf(mark); if (at >= 0 && /^("|\s|$)/.test(c.slice(at + mark.length))) return true; } return false; };
  return all.filter(p => p.pid !== process.pid && named(fold(p.command))).map(p => p.pid);
}
const kill = (pid, tree) => { try { if (process.platform === "win32") execFileSync("taskkill", ["/PID", String(pid), ...(tree ? ["/T"] : []), "/F"], { stdio: "ignore" }); else process.kill(tree ? -pid : pid, "SIGKILL"); } catch {} };
const remove = folder => { for (let i = 0; i < 20; i++) { try { rmSync(folder, { recursive: true, force: true }); return; } catch { sleepNow(250); } } };

// Whether a run is still going: its process exists. A process id the system has since given to something else reads as
// going too, which only ever leaves a folder for later.
const going = pid => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === "EPERM"; } };
// Runs that have ended, by their folders: the run's process id in the folder is gone, or the folder has no process id (an
// older version of this script, or a run killed as it began) and is more than a minute old.
function endedRuns() {
  const out = [];
  for (const name of readdirSync(tmpdir())) {
    if (!name.startsWith(PROFILE)) continue;
    const dir = join(tmpdir(), name);
    let pid; try { pid = JSON.parse(readFileSync(join(dir, RUN), "utf8")).pid; } catch {}
    try { if (pid ? !going(pid) : Date.now() - statSync(dir).mtimeMs > 60_000) out.push(name); } catch {}
  }
  return out;
}
// Their browsers, then their folders. Runs still going are left alone.
function clearEnded() {
  const names = endedRuns(), all = names.length ? processes() : [];
  let stopped = 0;
  for (const name of names) { const pids = using(name, all); for (const pid of pids) kill(pid, true); stopped += pids.length; }
  if (stopped) sleepNow(500);
  for (const name of names) remove(join(tmpdir(), name));
  const others = readdirSync(tmpdir()).filter(n => n.startsWith(PROFILE)).length;
  if (names.length) console.log(`stopped ${stopped} browser processes from ${names.length} ended runs`);
  if (others) console.log(`${others} other runs are going; their browsers are left alone`);
}

// This run's browser, stopped by stop(): synchronous, so it also runs as the process exits.
let running = null, own = null;
function stop() {
  if (!running) return;
  const { proc, profile } = running; running = null;
  if (proc.exitCode === null && proc.signalCode === null) kill(proc.pid, true);
  for (const pid of using(basename(profile))) kill(pid, true);
  remove(profile);
}
process.on("exit", stop);
for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) process.on(signal, () => { stop(); process.exit(130); });

async function browser() {
  const found = [process.env.BROWSER, "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "C:/Program Files/Microsoft/Edge/Application/msedge.exe", "C:/Program Files/Google/Chrome/Application/chrome.exe", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/chromium", "/usr/bin/google-chrome"].find(p => p && existsSync(p));
  if (!found) throw new Error("No Edge or Chrome found: set BROWSER to its path.");
  const profile = mkdtempSync(join(tmpdir(), PROFILE));
  writeFileSync(join(profile, RUN), JSON.stringify({ pid: process.pid, started: new Date().toISOString() }));
  own = basename(profile);
  // Port 0: the browser picks a free port and writes it in its profile folder, so a busy port can't send this script to
  // some other browser. Its own process group elsewhere, so stopping it stops what it started.
  const proc = spawn(found, ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "--no-first-run", "--no-default-browser-check", "--hide-scrollbars", "about:blank"], { stdio: "ignore", detached: process.platform !== "win32" });
  running = { proc, profile };
  let devtools;
  for (let i = 0; i < 150 && !devtools; i++) { try { devtools = Number(readFileSync(join(profile, "DevToolsActivePort"), "utf8").split("\n")[0]) || undefined; } catch {} if (!devtools) await sleep(100); }
  if (!devtools) throw new Error("The browser did not start.");
  const target = await (await fetch(`http://127.0.0.1:${devtools}/json/new?about:blank`, { method: "PUT" })).json();
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((ok, fail) => { ws.addEventListener("open", ok, { once: true }); ws.addEventListener("error", fail, { once: true }); });
  let id = 0; const waiting = new Map();
  ws.addEventListener("message", e => { const m = JSON.parse(e.data); if (m.id && waiting.has(m.id)) { waiting.get(m.id)(m); waiting.delete(m.id); } });
  const cdp = (method, params = {}) => new Promise((res, rej) => { const i = ++id; waiting.set(i, m => m.error ? rej(new Error(method + ": " + m.error.message)) : res(m.result)); ws.send(JSON.stringify({ id: i, method, params })); });
  // Asks the browser to close, waits up to five seconds, then stop() makes sure.
  const close = async () => {
    try { ws.close(); const v = await (await fetch(`http://127.0.0.1:${devtools}/json/version`)).json(); const b = new WebSocket(v.webSocketDebuggerUrl); await new Promise(r => b.addEventListener("open", r, { once: true })); b.send(JSON.stringify({ id: 1, method: "Browser.close" })); } catch {}
    if (proc.exitCode === null && proc.signalCode === null) await Promise.race([new Promise(r => proc.once("exit", r)), sleep(5000)]);
    stop();
  };
  return { cdp, close };
}

// In the page: every full-width line the card draws (the borders under its rows), as distances from the card's top edge,
// and where a piece of text ends. Pictures are cut on those lines, never through a line of text.
const IN_PAGE = `
  window.cardLines = () => {
    const f = document.querySelector(".frame"), top = f.getBoundingClientRect().top, ifr = f.querySelector("iframe"), ir = ifr.getBoundingClientRect(), d = ifr.contentDocument;
    const out = [f.getBoundingClientRect().height];
    for (const el of d.querySelectorAll("*")) {
      const r = el.getBoundingClientRect(), cs = d.defaultView.getComputedStyle(el);
      if (r.width < 0.8 * ir.width || cs.display === "none") continue;
      if (parseFloat(cs.borderBottomWidth) > 0) out.push(ir.top - top + r.bottom);
      if (parseFloat(cs.borderTopWidth) > 0) out.push(ir.top - top + r.top + parseFloat(cs.borderTopWidth));
    }
    return [...new Set(out.map(y => Math.round(y * 100) / 100))].sort((a, b) => a - b);
  };
  window.cardBoxes = () => {
    const f = document.querySelector(".frame"), ifr = f.querySelector("iframe"), d = ifr.contentDocument, off = ifr.getBoundingClientRect().top - f.getBoundingClientRect().top, out = [];
    const w = d.createTreeWalker(d.body, NodeFilter.SHOW_TEXT);
    for (let n; (n = w.nextNode());) { if (!n.data.trim()) continue; const r = d.createRange(); r.selectNodeContents(n); for (const b of r.getClientRects()) if (b.height) out.push([off + b.top, off + b.bottom]); }
    for (const el of d.querySelectorAll(".btn, .tag, input, textarea")) { const b = el.getBoundingClientRect(); if (b.height) out.push([off + b.top, off + b.bottom]); }
    return { height: f.getBoundingClientRect().height, boxes: out };
  };
  window.elementEnd = sel => {
    const f = document.querySelector(".frame"), ifr = f.querySelector("iframe"), el = ifr.contentDocument.querySelector(sel);
    if (!el) throw new Error("no " + sel);
    return ifr.getBoundingClientRect().top - f.getBoundingClientRect().top + el.getBoundingClientRect().bottom;
  };
  window.elementSpan = sel => {
    const f = document.querySelector(".frame"), ifr = f.querySelector("iframe"), el = ifr.contentDocument.querySelector(sel), off = ifr.getBoundingClientRect().top - f.getBoundingClientRect().top, r = el.getBoundingClientRect();
    return [off + r.top, off + r.bottom];
  };
  window.closeAt = h => {
    const f = document.querySelector(".frame"), d = f.querySelector("iframe").contentDocument, bg = e => getComputedStyle(e).backgroundColor;
    const paper = [d.body, d.documentElement].map(bg).find(c => c && c !== "rgba(0, 0, 0, 0)" && c !== "transparent");
    Object.assign(f.style, h ? { boxSizing: "border-box", height: (h + 0.5) + "px", background: paper || "" } : { boxSizing: "", height: "", background: "" });
    return true;
  };
  window.textEnd = text => {
    const f = document.querySelector(".frame"), ifr = f.querySelector("iframe"), d = ifr.contentDocument, w = d.createTreeWalker(d.body, NodeFilter.SHOW_TEXT);
    for (let n; (n = w.nextNode());) if (n.data.trim() === text) { const r = d.createRange(); r.selectNodeContents(n); return ifr.getBoundingClientRect().top - f.getBoundingClientRect().top + r.getBoundingClientRect().bottom; }
    throw new Error("no text " + text);
  };
  true`;

async function main() {
  mkdirSync(OUT, { recursive: true });
  clearEnded();
  const made = [];
  let server, close = async () => {};
  try {
    server = await connector();
    const opened = await browser(), cdp = opened.cdp; close = opened.close;
    await cdp("Page.enable"); await cdp("Network.enable"); await cdp("Network.setCacheDisabled", { cacheDisabled: true });
    await cdp("DOM.enable"); await cdp("CSS.enable");
    const js = async expr => { const r = await cdp("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
    const card = `document.querySelector("iframe").contentDocument`;
    const click = async (sel, wait = 700) => { await js(`(() => { const el = ${card}.querySelector(${JSON.stringify(sel)}); if (!el) throw new Error("no " + ${JSON.stringify(sel)}); el.click(); return true; })()`); await sleep(wait); };
    const press = async (text, wait = 700) => { await js(`(() => { const el = [...${card}.querySelectorAll("button")].find(b => b.textContent.trim().toLowerCase() === ${JSON.stringify(text.toLowerCase())}); if (!el) throw new Error("no button " + ${JSON.stringify(text)}); el.click(); return true; })()`); await sleep(wait); };
    const frame = () => js(`(() => { const r = document.querySelector(".frame").getBoundingClientRect(); return { x: r.left + scrollX, y: r.top + scrollY, width: r.width, height: r.height }; })()`);
    const lines = () => js("cardLines()");
    const cutBelow = async text => { const end = await js(`textEnd(${JSON.stringify(text)})`); return (await lines()).find(y => y >= end); };
    const shot = async height => { const f = await frame(); return decodePNG(Buffer.from((await cdp("Page.captureScreenshot", { format: "png", captureBeyondViewport: true, clip: { x: f.x, y: f.y, width: f.width, height: height ?? f.height, scale: 1 } })).data, "base64")); };
    const save = (name, bytes) => { writeFileSync(new URL(name, OUT), bytes); made.push([name, bytes.length]); };
    const saveSite = (name, bytes) => { mkdirSync(SITE, { recursive: true }); writeFileSync(new URL(name, SITE), bytes); made.push(["../../site/img/" + name, bytes.length]); };

    async function open(dark, density = DENSITY, wide = CARD) {
      await cdp("Emulation.setDeviceMetricsOverride", { width: wide + 80, height: 1600, deviceScaleFactor: density, mobile: false });
      await cdp("Emulation.setDefaultBackgroundColorOverride", { color: { r: 0, g: 0, b: 0, a: 0 } });
      // The page and the card remember an unsent card across a reload, so each picture starts from none
      const at = `http://127.0.0.1:${PORT}/preview?lab&pictures=${Date.now()}`;
      await cdp("Page.navigate", { url: at }); await sleep(300); await js("sessionStorage.clear(); localStorage.clear(); true").catch(() => {});
      await cdp("Page.navigate", { url: at });
      await sleep(1500);
      await js(IN_PAGE);
      await js(`(() => { const s = document.createElement("style"); s.textContent = "html, body { background: transparent !important } .tools, .demo, .log { display: none !important } .chat { max-width: ${wide}px !important; padding: 0 !important }"; document.head.append(s); return true; })()`);
      if (dark) await js(`document.getElementById("t-dark").click(); true`);
      await sleep(900);
      const f = await frame(); if (Math.round(f.width) !== wide) throw new Error(`the card is ${f.width} wide, not ${wide}`);
    }
    // The card's frame closed at height h, photographed, and opened again.
    const closedShot = async h => { await js(`closeAt(${h})`); await sleep(250); await js(`document.querySelector("iframe").contentWindow.scrollTo(0, 0); true`); await sleep(100); const img = await shot(); await js("closeAt(0)"); return img; };
    // An element in the card shown in the card's own hover and keyboard-focus look, as when it is about to be pressed.
    const pressedLook = async sel => {
      const { root } = await cdp("DOM.getDocument", { depth: -1, pierce: true });
      const inside = n => n.nodeName === "IFRAME" && n.contentDocument ? n.contentDocument : (n.children || []).map(inside).find(Boolean);
      const { nodeId } = await cdp("DOM.querySelector", { nodeId: inside(root).nodeId, selector: sel });
      if (!nodeId) throw new Error("no " + sel);
      await cdp("CSS.forcePseudoState", { nodeId, forcedPseudoClasses: ["hover", "focus", "focus-visible"] });
      await sleep(250);
    };
    // The two only the person can answer, each with one tap that moves on by itself; back shows the second tap's result
    const FIRST = "No, nobody has been promised a date", SECOND = "Nobody else, just me";
    const opt = t => `[data-opt="${t}"]`;
    const toMain = async () => {
      await click(opt(FIRST), 1100); await click(opt(SECOND), 1100);
      if (!(await js(`${card}.querySelector(".where").textContent.includes("Code")`))) throw new Error("Not on the Code agent's question.");
    };

    // The board: opened to full screen, the two only the person can answer given, four picks taken from their lines, one line open
    const board = async (dark, density, to, name) => {
      await open(dark, density, BOARD_W - 80);
      await click('[data-act="full"]', 900); await click(opt(FIRST), 900); await click(opt(SECOND), 900);
      await click('#b-old_bookings .rowb', 500); for (const id of ["old_bookings", "old_login", "free_plan", "current_customers"]) await click(`#b-${id} .use`, 700);
      await click('#b-home_page .rowb', 700); await js(`${card}.activeElement?.blur(); true`);
      const tall = Math.ceil(await js(`${card}.querySelector(".end").getBoundingClientRect().bottom + ${card}.getElementById("app").scrollTop + 14`));
      await cdp("Emulation.setDeviceMetricsOverride", { width: BOARD_W, height: tall, deviceScaleFactor: density, mobile: false }); await sleep(900);
      const png = Buffer.from((await cdp("Page.captureScreenshot", { format: "png", clip: { x: 0, y: 0, width: BOARD_W, height: tall, scale: 1 } })).data, "base64");
      to(name, small(decodePNG(png)));
    };
    for (const dark of ONLY_LINK || ONLY_MAIN ? [] : [false, true]) {
      const theme = dark ? "dark" : "light";
      await board(dark, 1040 / BOARD_W, saveSite, `board-${BOARD}-${theme}.png`); await board(dark, 2080 / BOARD_W, saveSite, `board-${BOARD}-${theme}-2x.png`); await board(dark, 1646 / BOARD_W, save, `board-${BOARD}-${theme}.png`);
      await open(dark, 2, PHONE); await toMain(); saveSite(`phone-${BOARD}-${theme}.png`, small(await shot()));
      // After the third tap: everything decided, Send first, and what to check under it, down to the end of the first agent's
      await open(dark, 2, PHONE); await toMain(); await click('[data-act="picks"]', 1800); await js(`${card}.activeElement?.blur(); true`);
      const third = await js(`Math.round([...${card}.querySelectorAll(".board .lane")][0].getBoundingClientRect().bottom)`);
      saveSite(`done-${BOARD}-${theme}.png`, small(await shot(third)));
      await click('[data-act="send"]', 2500);
      const end = await js(`(() => { const r = [...${card}.querySelectorAll(".sent .rows .rowb")][1].getBoundingClientRect(); return Math.round(r.bottom); })()`);
      saveSite(`sent-${BOARD}-${theme}.png`, small(await shot(end)));
    }
    for (const dark of ONLY_LINK || ONLY_BOARD ? [] : [false, true]) {
      const theme = dark ? "dark" : "light";
      if (!ONLY_MAIN) {
        // The loop's height is the question's, whole. The check list and the last screen are longer: each is closed at its last line that
        // fits and cuts no text, and what is left under it is see-through, so every frame is the same height.
        await open(dark); await toMain();
        const tall = (await frame()).height, frames = [];
        const take = async ms => {
          const { boxes } = await js("cardBoxes()"), clear = h => boxes.every(([a, b]) => h <= a - 3 || h >= b + 3);
          const h = (await frame()).height <= tall ? 0 : (await lines()).filter(h => h <= tall && clear(h)).at(-1);
          const img = h ? await closedShot(h) : await shot(), rows = Math.round(tall * DENSITY), rgba = Buffer.alloc(img.width * rows * 4);
          img.rgba.copy(rgba, 0, 0, Math.min(img.rgba.length, rgba.length)); frames.push({ width: img.width, height: rows, rgba, ms });
        };
        await open(dark);
        await click(opt(FIRST), 1100); await click(opt(SECOND), 1100); await press("Back"); await take(1000);
        await press("Next"); await take(700);
        await pressedLook('[data-act="picks"]'); await take(900);
        await click('[data-act="picks"]', 1000); await take(1400);
        await click('[data-act="send"]', 1500); await take(2000);
        save(`${LOOP}-${theme}.gif`, encodeGIF(frames));
        if (!dark && process.env.FRAMES_OUT) {
          const dir = resolve(process.env.FRAMES_OUT);
          if (dir.toLowerCase().startsWith(resolve(fileURLToPath(ROOT)).toLowerCase())) throw new Error("FRAMES_OUT is for a folder outside this repository.");
          mkdirSync(dir, { recursive: true });
          frames.forEach((f, i) => writeFileSync(join(dir, `answers-loop-frame-${i + 1}.png`), small(f)));
        }
        console.log(`${theme}: loop ${tall.toFixed(1)} high, frames ${frames.map(f => f.width + " x " + f.height).join(", ")}`);
      }
      // The main photo: the whole card at its moment, and the site's copy at 1040 pixels wide
      await open(dark); await toMain();
      save(`main-${MAIN}-${theme}.png`, small(await shot()));
      await open(dark, SITE_WIDTH / CARD); await toMain();
      saveSite(`main-${MAIN}-${theme}.png`, small(await shot()));
    }

    // The link-preview card: the name, the top line, and the main photo beside them.
    if (ONLY_MAIN || ONLY_BOARD) return;
    await open(false, 2);
    await toMain();
    const f = await frame(), whole = (await cdp("Page.captureScreenshot", { format: "png", clip: { ...f, scale: 1 } })).data, tall = f.height / f.width;
    await js("closeAt(0)");
    const logo = await (await fetch(`http://127.0.0.1:${PORT}/logo.svg`)).text();
    // One layout at two sizes; k scales the type to the picture's height, and the card fills the height less its margins.
    const layout = async (W, H) => {
      const k = H / 640, cardW = Math.round(Math.min(440, (H - 72 * k) / tall)), side = Math.round(80 * W / 1280), textW = Math.round(Math.min(560 * W / 1280, W - 2 * side - cardW - 40 * k));
      await cdp("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: false });
      await cdp("Emulation.setDefaultBackgroundColorOverride", { color: { r: 245, g: 242, b: 235, a: 1 } });
      await cdp("Page.navigate", { url: "about:blank" }); await sleep(300);
      const { frameTree } = await cdp("Page.getFrameTree");
      await cdp("Page.setDocumentContent", { frameId: frameTree.frame.id, html: `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
        html, body { margin: 0; width: ${W}px; height: ${H}px; overflow: hidden; background: #f5f2eb; color: #141414; font-family: Charter, "Bitstream Charter", "Iowan Old Style", Georgia, serif; }
        .text { position: absolute; left: ${side}px; top: 0; bottom: 0; width: ${textW}px; display: flex; flex-direction: column; justify-content: center; }
        .mark svg { width: ${56 * k}px; height: ${56 * k}px; border-radius: ${12 * k}px; border: 1px solid rgba(0,0,0,.15); margin-bottom: ${34 * k}px; }
        h1 { font-weight: 400; font-size: ${60 * k}px; line-height: 1.05; letter-spacing: -0.015em; margin: 0 0 ${24 * k}px; }
        p { font-size: ${32 * k}px; line-height: 1.3; margin: 0; }
        .addr { margin-top: ${34 * k}px; font: 500 ${18 * k}px/1 ui-monospace, Consolas, monospace; letter-spacing: .12em; text-transform: uppercase; color: #8c2e26; }
        .made { margin-top: ${26 * k}px; font-size: ${20 * k}px; color: #5c5a56; }
        .card { position: absolute; right: ${side}px; top: 50%; transform: translateY(-50%); width: ${cardW}px; filter: drop-shadow(0 ${16 * k}px ${36 * k}px rgba(0,0,0,.13)); }
      </style></head><body>
        <div class="text"><div class="mark">${logo.replace("<svg", '<svg aria-hidden="true"')}</div>
          <h1>Answers Are In</h1><p>Your agents have questions. Answer them all on one card.</p><div class="addr">answers.hermitsh.ai</div><p class="made">A made-up example.</p></div>
        <img class="card" src="data:image/png;base64,${whole}" alt="">
      </body></html>` });
      await sleep(800);
      // Kept in full colour: the soft shadow bands at 256 colours.
      return Buffer.from((await cdp("Page.captureScreenshot", { format: "png", clip: { x: 0, y: 0, width: W, height: H, scale: 1 } })).data, "base64");
    };
    const social = await layout(1280, 640);
    save(LINK[0], social);
    writeFileSync(new URL("site/" + LINK[1], ROOT), social); made.push(["../../site/" + LINK[1], social.length]);
  } finally {
    await close(); server?.close(); stop();
    // Nothing of this run's may be left running, nor its folder. Other runs' are theirs.
    if (own) {
      const left = using(own);
      for (const pid of left) kill(pid, true);
      const folder = existsSync(join(tmpdir(), own));
      if (left.length || folder) { console.log(`Left running from this run: ${left.length} browser processes, stopped now${folder ? "; its profile folder could not be removed" : ""}.`); process.exitCode = 1; }
      else console.log("Left running from this run: none. Its profile folder is gone.");
    }
  }
  for (const [name, bytes] of made) console.log(`${name.padEnd(24)} ${(bytes / 1024).toFixed(0).padStart(5)} KB`);
}
await main();
