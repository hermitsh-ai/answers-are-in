// node tools/pictures.mjs — makes the README's pictures and the link-preview card from the real card, as it stands on the front page with the
// made-up questions it shows there. Nothing here is a real person's answers.
//
// It runs the connector in this process and a headless Edge or Chrome, and writes, light and dark:
//   docs/img/sheet-1-*.png       the whole card, two questions answered by hand
//   docs/img/sheet-1-phone-*.png the top of the same card on a phone, its first two questions, as wide as a README is there
//   docs/img/sheet-picks-1-*.png the same after "Use Claude's picks": whose each answer is, and what is still open
// and docs/img/social-11.png, also site/og-10.png: the 1280 x 640 card for link previews, one question of the card under the name and
// the top line, its smallest words 39 pixels high: readable where a link is shown 350 wide.
//
// A picture already on main is never changed under its name, because its address is cached: changed pictures get new names below, and
// the README and the site point at them. The card is 736 wide, as on a computer, photographed at twice that, and
// 343 wide on a phone, at three times that. PNGs are cut to 256 colours,
// which keeps the card's text sharp at a fraction of the size. Set BROWSER to the browser's path if Edge or Chrome is somewhere else.
import { readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { join } from "node:path";
import { deflateSync, inflateSync } from "node:zlib";
import { browser } from "./browser.mjs";

const ROOT = new URL("../", import.meta.url), SHEET = "sheet-1", PICKS = "sheet-picks-1", LINK = ["docs/img/social-11.png", "site/og-10.png"], sleep = ms => new Promise(r => setTimeout(r, ms));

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

const { handle } = await import("../server/mcp.js"), { files } = await import("../server/files.mjs"), read = p => readFileSync(new URL(p, ROOT)), text = p => read(p).toString("utf8");
const server = createServer(async (req, res) => {
  const assets = { card: text("card/card.html"), landing: text("site/landing.html"), logo: text("site/logo.svg"), og: read("site/og.png"), privacy: text("site/privacy.html"), files: files() };
  const out = await handle(new Request(`http://127.0.0.1:${server.address().port}${req.url}`, { method: req.method, headers: req.headers }), assets, {});
  res.writeHead(out.status, Object.fromEntries(out.headers)); res.end(Buffer.from(await out.arrayBuffer()));
});
await new Promise(r => server.listen(0, "127.0.0.1", r));
const { profile } = browser("answers-pictures-", { args: ["--hide-scrollbars"] });
try {
  let port; for (let i = 0; i < 150 && !port; i++) { try { port = Number(readFileSync(join(profile, "DevToolsActivePort"), "utf8").split("\n")[0]) || undefined; } catch {} if (!port) await sleep(100); }
  const target = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: "PUT" })).json(), ws = new WebSocket(target.webSocketDebuggerUrl); await new Promise(r => ws.addEventListener("open", r, { once: true }));
  let id = 0; const waiting = new Map(); ws.addEventListener("message", e => { const m = JSON.parse(e.data); if (m.id && waiting.has(m.id)) { waiting.get(m.id)(m); waiting.delete(m.id); } });
  const cdp = (method, params = {}) => new Promise((res, rej) => { const i = ++id; waiting.set(i, m => m.error ? rej(new Error(method + ": " + m.error.message)) : res(m.result)); ws.send(JSON.stringify({ id: i, method, params })); });
  const js = async expr => { const r = await cdp("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
  await cdp("Page.enable");
  const D = `document.querySelector("iframe").contentDocument`, press = async s => { if (!await js(`(() => { const b = ${D}.querySelector(${JSON.stringify(s)}); b?.click(); b?.blur(); ${D}.activeElement?.blur(); return !!b; })()`)) throw new Error("not on the card: " + s); await sleep(250); };
  const open = async (dark, width = 1280, deviceScaleFactor = 2) => {
    await cdp("Emulation.setDeviceMetricsOverride", { width, height: 1400, deviceScaleFactor, mobile: false }); await cdp("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: dark ? "dark" : "light" }] });
    await cdp("Page.navigate", { url: `http://127.0.0.1:${server.address().port}/` }); await sleep(400); await js("sessionStorage.clear(); localStorage.clear(); true"); await cdp("Page.navigate", { url: `http://127.0.0.1:${server.address().port}/?${dark}` });
    for (let i = 0; i < 80; i++) { if (await js(`!!${D}?.querySelector(".cols")`).catch(() => false)) break; await sleep(50); } await sleep(900);
  };
  const shot = async (clip, png = true) => { const { data } = await cdp("Page.captureScreenshot", { format: "png", captureBeyondViewport: true, clip: { ...clip, scale: 1 } }), b = Buffer.from(data, "base64"); return png ? small(decodePNG(b)) : b; };
  const card = () => js(`(() => { const r = document.querySelector(".shot").getBoundingClientRect(); return { x: r.left + scrollX, y: r.top + scrollY, width: r.width, height: r.height }; })()`);
  const save = (name, b) => { writeFileSync(new URL(name, ROOT), b); console.log(name, b.readUInt32BE(16), "x", b.readUInt32BE(20), Math.round(b.length / 1024), "KB"); };
  for (const dark of [false, true]) {
    await open(dark); await press('[data-q="day"][data-opt="Tuesday 13"]'); await press('[data-q="tone"][data-opt="Warm and chatty"]'); save(`docs/img/${SHEET}-${dark ? "dark" : "light"}.png`, await shot(await card()));
    await press('.hd [data-act="picks"]'); await sleep(300); save(`docs/img/${PICKS}-${dark ? "dark" : "light"}.png`, await shot(await card()));
  }
  // On a phone: down to the line under the second question
  for (const dark of [false, true]) {
    await open(dark, 343, 3); await press('[data-q="day"][data-opt="Tuesday 13"]'); const c = await card(), h = await js(`document.querySelector("iframe").contentDocument.querySelector('[data-at="bank"]').getBoundingClientRect().bottom`);
    save(`docs/img/${SHEET}-phone-${dark ? "dark" : "light"}.png`, await shot({ ...c, height: Math.round(h) + 1 }));
  }
  // The link preview: one question of the real card, large enough to read where links are shown about 350 wide, under the name and the top line
  await open(false, 440, 3); const q = await js(`(() => { const f = document.querySelector("iframe").getBoundingClientRect(), r = ${D}.querySelector('[data-at="day"]').getBoundingClientRect(), row = ${D}.querySelector('[data-at="day"] .c').getBoundingClientRect(); return { x: f.left + r.left + scrollX, y: f.top + r.top + scrollY + 4, width: r.width, height: Math.ceil(row.bottom - r.top) - 3 }; })()`), one = (await shot(q, false)).toString("base64"), { frameTree } = await cdp("Page.getFrameTree");
  await cdp("Emulation.setDeviceMetricsOverride", { width: 1280, height: 640, deviceScaleFactor: 1, mobile: false }); await cdp("Page.navigate", { url: "about:blank" }); await sleep(300);
  await cdp("Page.setDocumentContent", { frameId: frameTree.frame.id, html: `<!DOCTYPE html><meta charset="utf-8"><style>body{margin:0;width:1280px;height:640px;overflow:hidden;background:#fbf8f1;color:#171512;font-family:Charter,"Bitstream Charter","Iowan Old Style","Palatino Linotype",Palatino,Georgia,serif}.t{background:#f0ebe0;border-bottom:3px solid #171512;padding:38px 24px 34px}.n{display:flex;align-items:center;gap:18px;font-size:46px;line-height:1}svg{width:60px;height:60px}h1{font-weight:400;font-size:66px;line-height:1.06;letter-spacing:-.015em;margin:22px 0 0}p{position:absolute;right:24px;bottom:26px;margin:0;font-size:40px;line-height:1;color:#5f5749}img{display:block;margin:26px 0 0 24px;width:${Math.round(q.width * 3)}px}</style><div class="t"><div class="n">${text("site/logo.svg").replace("<svg", '<svg aria-hidden="true"')}Answers Are In</div><h1>Everything your Claude chat needs from you, on one card.</h1></div><img alt="" src="data:image/png;base64,${one}"><p>Made-up example.</p>` });
  await sleep(700); const link = await shot({ x: 0, y: 0, width: 1280, height: 640 }); for (const name of LINK) save(name, link);
  ws.close(); process.exitCode = 0;
} catch (e) { console.log("failed:", e.stack || e); process.exitCode = 1; }
process.exit();
