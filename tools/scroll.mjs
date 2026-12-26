// node tools/scroll.mjs [<address of the pages>] — the page and the chat go on when somebody scrolls over the card. card=<file> tries another card in the chat.
//
// Wheel turns of three notches and swipes with the finger go in where the browser takes real ones, so what they move is what a person's would move.
// At 390 and 1280 wide, on the front page, on the sample and in a chat on another address, which holds the card in a frame within a frame as chat apps do:
// 1. Over the card: the first turn right after it has come, one down, one up, a swipe. All of them move the page or the chat as far as beside the card.
//    The chat names no height for the card, or 700 pixels, or 5000: a card with room for everything has nothing to scroll and must hold nothing.
// 2. A chat that gives the card 320 pixels and no full screen: the card's inside moves first, and at its end the chat goes on.
// 3. Full screen: the card's inside moves. The chat behind it never does, not even at the card's end.
// 4. At rest: with a computer's own scroll bars, at every fourth width around the one where the card's layout changes, the card tells the chat no new
//    height while nobody touches it. A card that goes on telling heights jumps, and takes the scroll with it.
// Exits 1 if anything stands still that should move, or moves that should stand still.
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { join } from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { browser } from "./browser.mjs";

const sleep = ms => new Promise(r => setTimeout(r, ms)), given = process.argv[2]?.startsWith("http") ? process.argv[2].replace(/\/$/, "") : "", other = process.argv.find(a => a.startsWith("card="))?.slice(5);
const read = p => readFileSync(new URL("../" + p, import.meta.url), "utf8"), win = {}; new Function("window", read("card/preview-data.js"))(win);
// The pages of this folder, unless an address is given
let pages = given, own; if (!given) { own = spawn(process.execPath, [fileURLToPath(new URL("../server/local.mjs", import.meta.url)), "8961"], { stdio: "ignore" }); process.on("exit", () => own.kill()); pages = "http://127.0.0.1:8961"; await sleep(900); }

// The card in the chat says how far its own inside has moved: the chat can't look into it
const TELL = `<script>{ const say = () => { let at = 0, room = 0; for (const e of document.querySelectorAll("*")) { const more = e.scrollHeight - e.clientHeight; if (more > 4 && (e === document.scrollingElement || /auto|scroll/.test(getComputedStyle(e).overflowY))) { room = Math.max(room, more); at = Math.max(at, e.scrollTop); } } parent.postMessage({ inside: at, room }, "*"); };
  addEventListener("scroll", say, true); addEventListener("message", e => { if (e.data?.ask) say(); if (e.data?.to) for (const x of document.querySelectorAll("*")) x.scrollTop = e.data.to === "end" ? 1e6 : 0; }); }</script>`;
const card = () => (other ? readFileSync(other, "utf8") : read("card/card.html")).replace("<head>", "<head>" + TELL), text = n => Array.from({ length: n }, (_, i) => `<p>A line of the chat, number ${i + 1}.</p>`).join("");
const MIDDLE = `<!DOCTYPE html><meta charset="utf-8"><style>html,body{margin:0;overflow:hidden}iframe{display:block;width:100%;height:100vh;border:0}</style><iframe src="/card.html"></iframe><script>const f = document.querySelector("iframe"); addEventListener("message", e => { if (e.source === f.contentWindow) parent.postMessage(e.data, "*"); else f.contentWindow.postMessage(e.data, "*"); });</script>`;
const CHAT = (cap, full, alone) => `<!DOCTYPE html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><style>html,body{margin:0;height:100%;overflow:hidden;font:16px/1.5 serif}main{height:100%;overflow-y:auto}main>*{max-width:46rem;margin:12px auto;padding:0 12px}iframe{display:block;width:100%;height:300px;border:0}.full iframe{position:fixed;inset:0;height:100%;background:#fff}</style>
<main class="${full ? "full" : ""}">${text(8)}<div><iframe></iframe></div>${text(30)}</main><script>const f = document.querySelector("iframe"), post = x => f.contentWindow.postMessage(x, "*"), to = x => post({ jsonrpc: "2.0", ...x }); window.inside = window.room = window.told = 0;
addEventListener("message", e => { if (e.source !== f.contentWindow) return; const m = e.data; if ("inside" in m) { window.inside = m.inside; window.room = m.room; return; }
  if (m.method === "ui/initialize") { to({ id: m.id, result: { hostContext: { displayMode: "${full ? "fullscreen" : "inline"}", availableDisplayModes: ${alone ? `["inline"]` : `["inline", "fullscreen"]`}, ${cap ? `containerDimensions: { maxHeight: ${cap} }, ` : ""}toolInfo: { id: "scroll" + Math.random() } } } }); setTimeout(() => to({ method: "ui/notifications/tool-input", params: { arguments: ${JSON.stringify(win.PREVIEW.toolInput)} } }), 10); }
  else if (m.method === "ui/notifications/size-changed") { told++; if (!${full}) f.style.height = Math.min(${cap || 1e6}, m.params.height) + "px"; } else if (m.id != null) to({ id: m.id, result: {} }); }); f.src = "http://127.0.0.2:${deep.address().port}/middle";</script>`;
const serve = (q, r) => { const u = new URL(q.url, "http://x"), has = n => u.searchParams.has(n); r.writeHead(200, { "content-type": "text/html; charset=utf-8" }); r.end(u.pathname === "/card.html" ? card() : u.pathname === "/middle" ? MIDDLE : CHAT(Number(u.searchParams.get("cap")) || 0, has("full"), has("alone"))); };
// 127.0.0.2 is another site than 127.0.0.1, and both are this machine
const chat = createServer(serve), deep = createServer(serve); await new Promise(r => chat.listen(0, "127.0.0.1", r)); await new Promise(r => deep.listen(0, "127.0.0.2", r)); const at = `http://127.0.0.1:${chat.address().port}/`;

const { profile } = browser("answers-scroll-", { args: ["--site-per-process"], minutes: 8 }); let port; for (let i = 0; i < 150 && !port; i++) { try { port = Number(readFileSync(join(profile, "DevToolsActivePort"), "utf8").split("\n")[0]) || undefined; } catch {} if (!port) await sleep(100); }
console.log((await (await fetch(`http://127.0.0.1:${port}/json/version`)).json()).Browser); const t = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: "PUT" })).json(), ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => ws.addEventListener("open", r, { once: true }));
let id = 0; const wait = new Map(); ws.addEventListener("message", e => { const m = JSON.parse(e.data); if (wait.has(m.id)) { wait.get(m.id)(m); wait.delete(m.id); } });
const cdp = (method, params = {}) => new Promise((res, rej) => { const n = ++id; wait.set(n, m => m.error ? rej(new Error(method + ": " + m.error.message)) : res(m.result)); ws.send(JSON.stringify({ id: n, method, params })); });
const js = async x => { const r = await cdp("Runtime.evaluate", { expression: x, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
const S = `(document.querySelector("main") && getComputedStyle(document.querySelector("main")).overflowY === "auto" ? document.querySelector("main") : document.scrollingElement)`;
const page = () => js(`(() => { const s = ${S}, b = document.querySelector("iframe").getBoundingClientRect(); return { at: Math.round(s.scrollTop), room: Math.round(s.scrollHeight - s.clientHeight), x: Math.round((b.left + b.right) / 2), t: b.top, b: b.bottom }; })()`), put = y => js(`${S}.scrollTop = ${y}`);
const inside = async () => { await js(`post({ ask: 1 })`); await sleep(150); return js(`({ at: Math.round(window.inside), room: Math.round(window.room) })`); };
const wheel = async (x, y, d) => { await cdp("Input.dispatchMouseEvent", { type: "mouseMoved", x, y }); for (let i = 0; i < 3; i++) { await cdp("Input.dispatchMouseEvent", { type: "mouseWheel", x, y, deltaX: 0, deltaY: d / 3 }); await sleep(90); } await sleep(700); };
const swipe = async (x, y, d) => { const p = yy => [{ x, y: Math.round(yy), id: 1 }]; await cdp("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: p(y + d / 2) }); for (let i = 1; i <= 16; i++) { await sleep(16); await cdp("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: p(y + d / 2 - d * i / 16) }); } await sleep(120); await cdp("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(700); };
let bad = 0, n = 0; const say = (ok, what) => { n++; if (!ok) bad++; console.log(`${ok ? "ok   " : "FAIL "} ${what}`); };

await cdp("Page.enable"); for (const [w, h] of [[390, 800], [1280, 800]]) for (const [name, url] of [["front page", pages + "/?via=test"], ["sample", pages + "/preview?via=test"], ["chat", at], ["chat that names 700 px", at + "?cap=700"], ["chat that names 5000 px", at + "?cap=5000"], ["low card", at + "?cap=320&alone"], ["full screen", at + "?full"]]) {
  const inChat = url.startsWith(at), low = name === "low card", full = name === "full screen";
  await cdp("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: w < 600 }); await cdp("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 }); await cdp("Page.navigate", { url }); await sleep(500);
  if (name === "sample") { await sleep(500); await js(`[...document.querySelectorAll("button")].find(b => /start|show|ask|see|send/i.test(b.textContent) && b.offsetWidth)?.click()`); }
  for (let i = 0; i < 100; i++) { if (await js(`(document.querySelector("iframe")?.getBoundingClientRect().height || 0) > 305${inChat ? "" : ` && !!document.querySelector("iframe").contentDocument?.querySelector("#app .c")`}`).catch(() => false)) break; await sleep(50); } await sleep(inChat ? 500 : 250);
  // How far a gesture moved the page, and how far it could have: near an end there is less
  const go = async (act, d, over = true) => { let p = await page(); if (over && Math.min(p.b, h) - Math.max(p.t, 0) < 150) { await put(p.at + Math.round(p.t - 200)); p = await page(); } const y = over ? (Math.max(p.t, 0) + Math.min(p.b, h)) / 2 : p.t > 40 ? Math.min(p.t, h) / 2 : (p.b + h) / 2; await act(p.x, Math.round(y), d); return { moved: (await page()).at - p.at, could: d > 0 ? Math.min(d, p.room - p.at) : -Math.min(-d, p.at) }; };
  const whole = (what, r) => say(Math.abs(r.moved) >= Math.abs(r.could) * 0.85 && Math.abs(r.could) > 60 && Math.sign(r.moved) === Math.sign(r.could), `${name}, ${w} wide, ${what}: ${r.moved} px of ${r.could}`);
  if (!low && !full) { whole("first turn right after the card has come", await go(wheel, 300)); await put(0); whole("wheel down", await go(wheel, 300)); whole("wheel up", await go(wheel, -300)); await put(0); whole("finger", await go(swipe, 200)); await put(0); whole("beside the card, wheel", await go(wheel, 150, false)); continue; }
  for (const [what, act] of [["wheel", wheel], ["finger", swipe]]) { await js(`post({ to: "start" })`); await put(0); await sleep(300); const a = await inside(), p = await page(), y = Math.round((Math.max(p.t, 0) + Math.min(p.b, h)) / 2); if (a.room < 60) { say(false, `${name}, ${w} wide: the card has nothing to scroll there`); break; }
    await act(p.x, y, 180); const b = await inside(), q = await page(); say(b.at - a.at > 100 && q.at === p.at, `${name}, ${w} wide, ${what}: the card's inside ${b.at - a.at} px, the chat ${q.at - p.at}`);
    await js(`post({ to: "end" })`); await sleep(300); const from = await page(); await act(p.x, y, 180); const chatMoved = (await page()).at - from.at; say(full ? chatMoved === 0 : chatMoved > 100, `${name}, ${w} wide, ${what} at the card's end: the chat ${chatMoved} px`); } }
// 4
{ const restless = []; await cdp("Emulation.setTouchEmulationEnabled", { enabled: false }); for (let w = 560; w <= 660; w += 4) { await cdp("Emulation.setDeviceMetricsOverride", { width: w, height: 800, deviceScaleFactor: 1, mobile: false }); await cdp("Page.navigate", { url: at }); await sleep(1300); const a = await js("told"); await sleep(700); const more = await js("told") - a; if (more || !a) restless.push(`${w} (${more} times)`); } say(!restless.length, `at rest, 560 to 660 wide: ${restless.length ? "new heights at " + restless.join(", ") : "no new height"}`); }
chat.close(); deep.close(); console.log(bad ? `${bad} of ${n} not as they should be` : `ok: ${n} of ${n}`); process.exit(bad ? 1 : 0);
