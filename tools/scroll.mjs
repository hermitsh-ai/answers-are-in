// node tools/scroll.mjs [<address of the pages>] — the page goes on when somebody scrolls over the card. A wheel turn and a swipe with the finger, over the card and beside
// it, on the front page, on the sample chat and in a chat on another address, which embeds the card in a frame within a frame as chat apps do. At 375 and 1280 wide, down and up.
// The gestures go in where the browser takes real ones, so what they move is what a person's would move. card=<file> tries another card in the chat.
// Exits 1 if anything stands still that should move.
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { join } from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { browser } from "./browser.mjs";

const sleep = ms => new Promise(r => setTimeout(r, ms)), given = process.argv[2]?.startsWith("http") ? process.argv[2].replace(/\/$/, "") : "", other = process.argv.find(a => a.startsWith("card="))?.slice(5);
const read = p => readFileSync(new URL("../" + p, import.meta.url), "utf8"), win = {}; new Function("window", read("card/preview-data.js"))(win);
// The pages of this folder, unless an address is given
let pages = given, own; if (!given) { own = spawn(process.execPath, [fileURLToPath(new URL("../server/local.mjs", import.meta.url)), "8961"], { stdio: "ignore" }); pages = "http://127.0.0.1:8961"; await sleep(900); }
// The chat: text, the card, text. The card sits two frames deep, on another address than the chat (127.0.0.2 is another site than 127.0.0.1, and both are this machine)
const card = () => other ? readFileSync(other, "utf8") : read("card/card.html"), text = n => Array.from({ length: n }, (_, i) => `<p>A line of the chat, number ${i + 1}.</p>`).join("");
const serve = (q, r) => { const u = q.url.split("?")[0]; r.writeHead(200, { "content-type": "text/html; charset=utf-8" }); r.end(u === "/card.html" ? card()
  : u === "/middle" ? `<!DOCTYPE html><meta charset="utf-8"><style>html,body{margin:0;overflow:hidden}iframe{display:block;width:100%;height:100vh;border:0}</style><iframe src="/card.html"></iframe><script>const f = document.querySelector("iframe"); addEventListener("message", e => { if (e.source === f.contentWindow) parent.postMessage(e.data, "*"); else f.contentWindow.postMessage(e.data, "*"); });</script>`
  : `<!DOCTYPE html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><style>html,body{margin:0;height:100%;overflow:hidden;font:16px/1.5 serif}main{height:100%;overflow-y:auto}main>*{max-width:46rem;margin:12px auto;padding:0 12px}iframe{display:block;width:100%;height:300px;border:0}</style><main>${text(8)}<div><iframe></iframe></div>${text(30)}</main><script>
  const f = document.querySelector("iframe"); addEventListener("message", e => { if (e.source !== f.contentWindow) return; const m = e.data, to = x => f.contentWindow.postMessage({ jsonrpc: "2.0", ...x }, "*");
  if (m.method === "ui/initialize") { to({ id: m.id, result: { hostContext: { displayMode: "inline", availableDisplayModes: ["inline", "fullscreen"], toolInfo: { id: "scroll" } } } }); setTimeout(() => to({ method: "ui/notifications/tool-input", params: { arguments: ${JSON.stringify(win.PREVIEW.toolInput)} } }), 10); }
  else if (m.method === "ui/notifications/size-changed") f.style.height = m.params.height + "px"; else if (m.id != null) to({ id: m.id, result: {} }); }); f.src = "http://127.0.0.2:${deep.address().port}/middle";</script>`); };
const chat = createServer(serve), deep = createServer(serve); await new Promise(r => chat.listen(0, "127.0.0.1", r)); await new Promise(r => deep.listen(0, "127.0.0.2", r)); const CHAT = `http://127.0.0.1:${chat.address().port}/`;

const { profile } = browser("answers-scroll-", { args: ["--site-per-process"], minutes: 6 }); let port; for (let i = 0; i < 150 && !port; i++) { try { port = Number(readFileSync(join(profile, "DevToolsActivePort"), "utf8").split("\n")[0]) || undefined; } catch {} if (!port) await sleep(100); }
const version = (await (await fetch(`http://127.0.0.1:${port}/json/version`)).json()).Browser, t = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: "PUT" })).json(), ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => ws.addEventListener("open", r, { once: true }));
let id = 0; const wait = new Map(); ws.addEventListener("message", e => { const m = JSON.parse(e.data); if (wait.has(m.id)) { wait.get(m.id)(m); wait.delete(m.id); } });
const cdp = (method, params = {}) => new Promise((res, rej) => { const n = ++id; wait.set(n, m => m.error ? rej(new Error(method + ": " + m.error.message)) : res(m.result)); ws.send(JSON.stringify({ id: n, method, params })); });
const js = async x => { const r = await cdp("Runtime.evaluate", { expression: x, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
const S = `(document.querySelector("main") && getComputedStyle(document.querySelector("main")).overflowY === "auto" ? document.querySelector("main") : document.scrollingElement)`, at = () => js(`Math.round(${S}.scrollTop)`);
await cdp("Page.enable"); let bad = 0, n = 0; console.log(version);
const wheel = async (x, y, d) => { await cdp("Input.dispatchMouseEvent", { type: "mouseMoved", x, y }); await cdp("Input.dispatchMouseEvent", { type: "mouseWheel", x, y, deltaX: 0, deltaY: d }); await sleep(900); };
const swipe = async (x, y, d) => { const p = yy => [{ x, y: Math.round(yy), id: 1 }]; await cdp("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: p(y) }); for (let i = 1; i <= 16; i++) { await sleep(16); await cdp("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: p(y - d * i / 16) }); } await sleep(120); await cdp("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(700); };
for (const [name, url] of [["front page", pages + "/?via=test"], ["sample", pages + "/preview?via=test"], ["chat", CHAT]]) for (const [w, h] of [[375, 812], [1280, 800]]) {
  await cdp("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: w < 600 }); await cdp("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 }); await cdp("Page.navigate", { url }); await sleep(2600);
  if (name === "sample") { await js(`[...document.querySelectorAll("button")].find(b => /start|show|ask|see|send/i.test(b.textContent) && b.offsetWidth)?.click()`); await sleep(2600); }
  const r = await js(`(() => { ${S}.scrollTop = 0; const f = document.querySelector("iframe"); if (!f) return null; const b = f.getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, h: b.height, room: ${S}.scrollHeight - ${S}.clientHeight }; })()`); if (!r) { console.log(`${name}, ${w}: no card there`); bad++; continue; }
  // Down from the top, up from the end; over the card in the middle of what is in sight of it, beside it in the words above and below. Where a page has no such place, that one is left out
  const one = async (what, act, over, d) => { const box = () => js(`(() => { const b = document.querySelector("iframe").getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, b: b.bottom }; })()`); await js(`${S}.scrollTop = ${over ? Math.max(0, Math.min(r.room - 260, Math.round(r.t - 60))) + (d < 0 ? 260 : 0) : d > 0 ? 0 : r.room}`); await sleep(300); const b = await box(), x = Math.round((b.l + b.r) / 2);
    let y; if (over) { const from = Math.max(b.t, 0), to = Math.min(b.b, h); if (to - from < 80) return; y = Math.round((from + to) / 2); } else if (d > 0) { if (b.t < 40) return; y = Math.round(Math.min(b.t, h) / 2); } else { if (h - b.b < 40) return; y = Math.round((Math.max(b.b, 0) + h) / 2); }
    const was = await at(); await act(x, Math.max(20, Math.min(h - 20, y)), d); const moved = await at() - was; n++; const ok = d > 0 ? moved > 60 : moved < -60; if (!ok) bad++; console.log(`${ok ? "ok   " : "FAIL "} ${name}, ${w} wide, ${what} ${over ? "over the card" : "beside the card"}, ${d > 0 ? "down" : "up"}: ${Math.abs(moved)} px`); };
  for (const [what, act] of [["wheel", wheel], ["finger", swipe]]) for (const over of [false, true]) for (const d of [200, -200]) await one(what, act, over, d); }
own?.kill(); chat.close(); deep.close(); console.log(bad ? `${bad} of ${n} stand still` : `ok: ${n} gestures, and the page goes on under every one`); process.exit(bad ? 1 : 0);
