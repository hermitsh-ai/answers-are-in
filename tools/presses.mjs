// node tools/presses.mjs [quick] — presses everything on the card that can be pressed, and knows none of it by name. It finds what is there, takes
// random ways through the card (the same ones each time), and judges by what comes of a press: was a message sent, which answers changed.
//
// 1. No press lands on what has only just come: after every step, wherever something else stood a moment before, it presses for real, a quarter of
//    a second and nine tenths after the step. That may do what stood there before would have done, or nothing. Every second time the finger trembles
//    first: it comes down and moves three pixels, which is no scroll. (The presses themselves are the mouse's; the trembling is told to the page.)
// 2. Nothing outside the questions changes what it does while it stays in place: where the words on a button have changed, the old one and the new one
//    are both tried. A question that opens or folds is drawn anew, and so is the whole card when it goes to full screen or back: there 1 holds.
//    If one of them sends or answers and the other doesn't do the same, that is a fault, unless it stands in NAMED below, with its reason.
// 3. No rhythm sends: every button outside the questions is pressed over and over on its spot, every 250 or 850, every 650 and every 1100 milliseconds. Only one
//    that sends may send, once; and faster than a second it changes no answer but its own.
//
// 4. Twice is once: every button is pressed a second time 90, 300 or 500 milliseconds after the first, with the finger and with Enter. The second press
//    neither sends nor gives nor takes back an answer.
//
// 5. Nobody is refused for being quick: every question answered in its turn, one every half second, each press where its choice stands by then. All of
//    them count, on a new card and on one where half was answered before. Only where an answer moved the next choice does the next press take a second:
//    it has to be found again. "swift" tries this rule and the next alone.
//
// 6. What the chat has slid is the chat's, and no more than that. When the card gets shorter, the chat can slide it down by as much as that at most. A
//    press where another button stood on the screen before doesn't count after such a slide, nor after half of it. After a slide up, or 20 pixels
//    further down than that, it counts: that was a scroll of the person's own. The slides are told to the page, so that each is right to the pixel.
//
// One, four, eight and forty questions; 320, 390 and 1280 wide; in the chat and in full screen. It says at the end what it has pressed.
// card=<file> tries another card, such as an older one with a known fault; only=few-390-full,one-1280 some settings: all of them take a while, and
// a PC that is shared wants its browsers back in between.
// Exits 1 on any fault.
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { join } from "node:path";
import { browser } from "./browser.mjs";

// A button may change its job in its place only where neither the change nor the new job can send or answer: from the picks to the way to what is next.
// The new one is tried as well: it must do nothing but show
const NAMED = [{ was: /^Use Claude’s # picks$/, now: /^(Answer the # open|Answer the last one|See # more picks?|Go to Send)$/, why: "the head's button, once the picks are used: it only scrolls" }];

const quick = process.argv.includes("quick"), swift = process.argv.includes("swift"), TABS = 4, only = process.argv.find(a => a.startsWith("only="))?.slice(5).split(",");
const ROOT = new URL("../", import.meta.url), sleep = ms => new Promise(r => setTimeout(r, ms)), read = p => readFileSync(new URL(p, ROOT), "utf8");
const sample = {}; new Function("window", read("card/preview-data.js"))(sample);
const o = (...l) => l.map((t, i) => ({ t, ...(i === 1 ? { pick: 1 } : {}) }));
const DATA = {
  one: { title: "One thing", sections: [{ title: "", qs: [{ id: "day", q: "Which day do we launch?", o: o("Tuesday 13", "Thursday 15") }] }] },
  few: { title: "Launch week", sections: [
    { title: "Site", qs: [{ id: "day", q: "Which day do we launch?", o: o("Tuesday 13", "Thursday 15", "Monday 19") }, { id: "langs", q: "Which languages?", multi: 1, o: [{ t: "English", pick: 1 }, { t: "German", pick: 1 }, { t: "French" }] }] },
    { title: "Money", qs: [{ id: "cut", q: "Who may give a discount?", o: [{ t: "Only you" }, { t: "The whole team" }] }, { id: "price", q: "What does it cost?", o: [{ t: "$9", now: 1 }, { t: "$12", d: "Covers the mail bill.", pick: 1 }] }, { id: "more", q: "Anything else?", free: 1 }] }] },
  eight: sample.PREVIEW.toolInput,
  many: { title: "Forty at once", sections: Array.from({ length: 8 }, (_, s) => ({ title: "Agent " + (s + 1), qs: Array.from({ length: 5 }, (_, i) => ({ id: `q${s}-${i}`, q: `Agent ${s + 1}, question ${i + 1}: which one?`, multi: i === 3 ? 1 : 0, o: i % 2 ? [{ t: "The first way", d: "As it is now, with nothing to do." }, { t: "The second way", d: "Takes about a day.", pick: 1 }, { t: "The third way" }] : o("Yes", "No", "Later") })) })) } };
const HOST = `<!DOCTYPE html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><style>body{margin:0}iframe{display:block;width:100%;border:0}</style><iframe></iframe><script>
const f = document.querySelector("iframe"), p = new URLSearchParams(location.search); let mode = p.has("full") ? "fullscreen" : "inline"; window.sent = []; window.away = 0; if (mode === "fullscreen") f.style.height = innerHeight + "px";
addEventListener("message", e => { const m = e.data, to = x => f.contentWindow.postMessage({ jsonrpc: "2.0", ...x }, "*"); if (e.source !== f.contentWindow) return;
  if (m.method === "ui/initialize") { to({ id: m.id, result: { hostContext: { displayMode: mode, availableDisplayModes: ["inline", "fullscreen"], toolInfo: { id: p.get("id") } } } }); setTimeout(() => to({ method: "ui/notifications/tool-input", params: { arguments: DATA[p.get("s")] } }), 5); }
  else if (m.method === "ui/notifications/size-changed") { if (mode === "inline") f.style.height = m.params.height + "px"; }
  else if (m.method === "ui/message") { away++; setTimeout(() => { sent.push(m.params.content[0].text); to({ id: m.id, result: { isError: false } }); setTimeout(() => away--, 30); }, 40); }
  else if (m.method === "ui/request-display-mode") { mode = m.params.mode; f.style.height = mode === "fullscreen" ? innerHeight + "px" : "300px"; to({ id: m.id, result: { mode } }); }
  else if (m.id != null) to({ id: m.id, result: {} }); });
const DATA = ${JSON.stringify(DATA)};
// What can be pressed, told apart by its words and by the question or part it stands in; counts in the words don't matter outside the questions
window.T = (() => {
  const doc = () => f.contentDocument, WHAT = "button, a[href], input, select, summary, [role=button], [role=radio], [role=checkbox], [role=link], [onclick]";
  const where = e => e.closest("[data-at]")?.dataset.at || (e.closest("section") ? "part " + [...doc().querySelectorAll("section")].indexOf(e.closest("section")) : "");
  const words = e => { const t = (e.getAttribute("aria-label") || e.textContent).replace(/\\s+/g, " ").trim(); return e.closest("[data-at]") ? t : t.replace(/\\d+/g, "#"); };
  const all = seen => { const n = {}, F = f.getBoundingClientRect(), out = []; for (const e of doc().querySelectorAll(WHAT)) { if (!e.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue; const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) continue; const k = where(e) + " / " + words(e), i = n[k] = (n[k] || 0) + 1, x = r.left + r.width / 2, y = r.top + r.height / 2; e.__k = k + (i > 1 ? " " + i : "");
      if (seen) { if (y + F.top < 1 || y + F.top > innerHeight - 1) continue; const h = doc().elementFromPoint(x, y); if (!h || !(h === e || e.contains(h))) continue; }
      out.push({ k: e.__k, at: where(e), w: words(e), role: e.getAttribute("role") || "", off: !!e.disabled, l: r.left + F.left, r: r.right + F.left, t: r.top + F.top, b: r.bottom + F.top, e }); } return out; };
  const key = () => { let h = 0; const k = p.get("id"); for (let i = 0; i < k.length; i++) h = (h * 31 + k.charCodeAt(i)) | 0; return "answers-are-in:" + (h >>> 0).toString(36); };
  const bare = l => l.map(({ e, ...x }) => x), find = k => all(false).find(x => x.k === k)?.e;
  return { tremble: (x, y) => { const F = f.getBoundingClientRect(), W = f.contentWindow, on = doc().elementFromPoint(x - F.left, y - F.top) || doc().body, at = d => new W.Touch({ identifier: 1, target: on, clientX: x - F.left, clientY: y - F.top + d, screenX: x, screenY: y + d }); for (const [how, d] of [["touchstart", 0], ["touchmove", 3]]) on.dispatchEvent(new W.TouchEvent(how, { bubbles: true, touches: [at(d)], targetTouches: [at(d)], changedTouches: [at(d)] })); return true; }, mode: () => mode, busy: () => away > 0, list: seen => bare(all(seen)), later: ms => { f.contentWindow.__on += ms; return true; }, press: k => { const e = find(k); if (!e || e.disabled) return false; e.click(); return true; },
    place: k => { const e = find(k), a = doc().querySelector("#app"); return e ? Math.round(e.getBoundingClientRect().top - a.getBoundingClientRect().top + a.scrollTop) : null; }, settle: async () => { const since = performance.now(), app = doc().querySelector("#app"), frame = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); for (;;) { await frame(); if (mode === "fullscreen" ? Math.abs(f.getBoundingClientRect().height - innerHeight) < 2 : Math.abs(f.getBoundingClientRect().height - app.getBoundingClientRect().height) < 2 && !doc().scrollingElement.scrollTop) return true; if (performance.now() - since > 2000) throw new Error("the frame never got the card's height"); } }, bring: async k => { await T.settle(); const e = find(k); if (!e) return null; e.scrollIntoView({ block: "center" }); await T.settle(); return true; }, spot: k => bare(all(true)).find(x => x.k === k) || null,
    look: async () => { const a = doc().querySelector("#app"), full = mode === "fullscreen", s = full ? a : document.scrollingElement; for (let y = 0; y < s.scrollHeight; y += 180) { s.scrollTop = y; await new Promise(r => setTimeout(r, 45)); } s.scrollTop = 0; return true; },
    state: () => { let d = {}; try { d = JSON.parse(localStorage.getItem(key()) || "{}"); } catch {} const a = {}; for (const [q, x] of Object.entries(d.a || {})) { const v = JSON.stringify([x.choice || "", x.choices || []]); if (v !== '["",[]]') a[q] = v; } return { sent: sent.length, a, p: Object.keys(d.p || {}).filter(q => d.p[q]).sort() }; },
    // Answers one question after the other until the card gets shorter by it; then the card stands lower on the screen by so many times that much and so many px more, and 0.3 s after the press another choice, which hasn't moved on the card, is pressed where a button had stood on the screen
    slide: async (times, more, near) => { const app = doc().querySelector("#app"), W = f.contentWindow, wait = ms => new Promise(r => setTimeout(r, ms)), tap = (b, x, y, top) => b.dispatchEvent(new W.MouseEvent("click", { bubbles: true, cancelable: true, detail: 1, clientX: x, clientY: y, screenX: x, screenY: y + top })), name = b => [b.dataset.act, b.dataset.q, b.dataset.opt, b.dataset.g].join("|");
      const see = () => [...doc().querySelectorAll("button")].filter(b => b.offsetWidth && !b.disabled && !b.classList.contains("gone")).map(b => { const r = b.getBoundingClientRect(); return { b, n: name(b), q: b.dataset.q, opt: b.dataset.opt, l: r.left, r: r.right, t: r.top, d: r.bottom }; }), done = new Set();
      for (const q of new Set(see().filter(x => x.opt).map(x => x.q))) { W.__on += 5000; const before = see(), high = app.scrollHeight, a = before.find(x => x.opt && x.q === q), ax = (a.l + a.r) / 2, ay = (a.t + a.d) / 2, at = performance.now(); done.add(q); tap(a.b, ax, ay, 100); await wait(60); const shorter = high - app.scrollHeight; if (shorter < 24) continue;
        const down = Math.round(shorter * times + more), all = [];
        for (const x of see().filter(x => x.opt && !done.has(x.q) && before.some(w => w.n === x.n && Math.abs(w.t - x.t) < 1 && Math.abs(w.l - x.l) < 1))) for (let y = x.t + 3; y < x.d - 2; y += 2) { const px = Math.min(Math.max(ax, x.l + 3), x.r - 3), was = before.find(w => w.n !== x.n && px > w.l + 4 && px < w.r - 4 && y + down > w.t + 4 && y + down < w.d - 4); if (was) all.push({ x, px, y, was, far: Math.hypot(px - ax, y + down - ay) }); }
        const pick = all.filter(o => near || o.far > 90).sort((p, r) => p.far - r.far)[0]; if (!pick) return { shorter, down, none: true }; await wait(Math.max(0, 300 - (performance.now() - at))); tap(pick.x.b, pick.px, pick.y, 100 + down); const after = Math.round(performance.now() - at); await wait(170);
        let d = {}; try { d = JSON.parse(localStorage.getItem(key()) || "{}"); } catch {} return { shorter, down, after, far: Math.round(pick.far), pressed: pick.x.n, stood: pick.was.n, counted: d.a?.[pick.x.q]?.choice === pick.x.opt || !!d.a?.[pick.x.q]?.choices?.includes(pick.x.opt), said: !!doc().querySelector(".quick") }; }
      return { none: true }; },
    focus: k => { const e = find(k); f.contentWindow.focus(); e?.focus({ preventScroll: true }); return !!e && doc().activeElement === e; } };
})();
f.src = "/card.html";</script>`;
// The card's own pauses are over at once where nothing is being tried: its clock is put forward. Every press that is judged happens in real time
const from = process.argv.find(a => a.startsWith("card="))?.slice(5), card = (from ? readFileSync(from, "utf8") : read("card/card.html")).replace("<head>", "<head><script>{ const now = performance.now.bind(performance); window.__on = 0; performance.now = () => now() + window.__on; }</script>"), server = createServer((q, r) => { r.writeHead(200, { "content-type": "text/html; charset=utf-8" }); r.end(q.url.startsWith("/chat") ? HOST : card); });
await new Promise(r => server.listen(0, "127.0.0.1", r)); const origin = `http://127.0.0.1:${server.address().port}`;
const { profile } = browser("answers-presses-", { args: ["--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows"], minutes: 55 });
let port; for (let i = 0; i < 150 && !port; i++) { try { port = Number(readFileSync(join(profile, "DevToolsActivePort"), "utf8").split("\n")[0]) || undefined; } catch {} if (!port) await sleep(100); }

const rng = seed => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const diff = (a, b) => ({ sent: b.sent - a.sent, q: [...new Set([...Object.keys(a.a), ...Object.keys(b.a)])].filter(q => a.a[q] !== b.a[q]).sort() });
const kindOf = d => (d.sent ? "sends" : d.q.length ? "answers" : "shows");
let nth = 0, tries = 0; const count = { finger: 0, enter: 0, steps: 0, quick: 0, moved: 0, trembled: 0 }; const pressed = new Set(), met = new Set(), named = new Set(), keyed = new Set(), faults = [], waits = [], slid = [];

async function tab() {
  const b = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json(), ws = new WebSocket(b.webSocketDebuggerUrl); await new Promise(r => ws.addEventListener("open", r, { once: true }));
  let id = 0, session; const wait = new Map(); ws.addEventListener("message", e => { const m = JSON.parse(e.data); if (m.id && wait.has(m.id)) { wait.get(m.id)(m); wait.delete(m.id); } });
  const cdp = (method, params = {}, own = true) => new Promise((res, rej) => { const i = ++id; wait.set(i, m => m.error ? rej(new Error(method + ": " + m.error.message)) : res(m.result)); ws.send(JSON.stringify({ id: i, method, params, ...(own && session ? { sessionId: session } : {}) })); });
  const { targetId } = await cdp("Target.createTarget", { url: "about:blank", newWindow: true }, false); session = (await cdp("Target.attachToTarget", { targetId, flatten: true }, false)).sessionId;
  await cdp("Page.enable"); await cdp("Emulation.setFocusEmulationEnabled", { enabled: true });
  const js = async x => { const r = await cdp("Runtime.evaluate", { expression: x, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
  const call = (f, ...a) => js(`T.${f}(${a.map(x => JSON.stringify(x)).join()})`), press = async (x, y) => { count.finger++; for (const type of ["mousePressed", "mouseReleased"]) for (let i = 0; ; i++) try { await cdp("Input.dispatchMouseEvent", { type, x, y, button: "left", clickCount: 1 }); break; } catch (e) { if (i > 2) throw new Error(`${type} at ${x}, ${y}: ${e.message}`); await sleep(40); } };
  const size = (w, h) => cdp("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: w < 600 });
  // The card in a given state: opened anew, then the way there, without a finger
  const go = async (c, path) => { tries++; const n = "p" + ++nth; await cdp("Page.navigate", { url: `${origin}/chat?s=${c.s}&id=${n}${c.full ? "&full" : ""}` }); for (let i = 0; i < 200; i++) { if (await js(`location.search.includes("id=${n}") && !!window.T && T.list(false).length > 1`).catch(() => false)) break; await sleep(25); }
    await sleep(70); await call("settle"); for (const k of path) { await call("later", 5000); if (k === "look") await call("look"); else { const since = performance.now(); let i = 0; for (; !(await call("press", k)); i++) { if (i > 40) throw new Error("the way is gone: " + k); await sleep(50); } if (i) waits.push({ k, tries: i, ms: Math.round(performance.now() - since) }); } do await sleep(35); while (await call("busy")); } };
  const enter = async () => { count.enter++; await cdp("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, text: "\r", unmodifiedText: "\r" }); await cdp("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 }); };
  return { js, call, press, size, go, enter };
}

// Every state is reached by a random way, half of it buttons outside the questions, a look at everything now and then
async function ways(t, c, rand, meet) {
  const out = []; for (const lengths of quick ? [[0, 2, 5]] : [[0, 2, 5], [3]]) { const path = []; await t.go(c, []); for (let i = 0; i <= lengths.at(-1); i++) {
    if (lengths.includes(i)) out.push([...path]); const l = (await t.call("list", false)).filter(x => !x.off), free = l.filter(x => !x.at || x.at.startsWith("part")), inside = l.filter(x => !free.includes(x)); meet(free, path);
    let k; if (rand() < 0.15) k = "look"; else { const from = rand() < 0.5 && free.length || !inside.length ? free : inside; k = from[Math.floor(rand() * from.length)].k; }
    await t.call("later", 5000); if (k === "look") await t.call("look"); else await t.call("press", k); path.push(k); await sleep(130); } } return out;
}

async function check(t, c, seed) {
  const rand = rng(seed), name = `${c.s}, ${c.w} wide${c.full ? ", full screen" : ""}`, found = [], kinds = new Map(), beaten = new Set(); await t.size(c.w, c.h);
  const fault = (what, path, more) => { const x = `${name}: ${what}`; if (!found.some(f => f.x === x)) found.push({ x, path: path.join(" > "), ...more }); };
  const effect = async (path, k) => { await t.go(c, path); await t.call("later", 5000); const a = await t.call("state"); await t.call("press", k); await sleep(170); return diff(a, await t.call("state")); };
  const kind = async (path, x) => { const key = x.at + " / " + x.w; if (!kinds.has(key)) kinds.set(key, kindOf(await effect(path, x.k))); return kinds.get(key); };
  const step = async (path, k) => { await t.go(c, path); await t.call("bring", k); await sleep(60); await t.call("later", 5000); const p = await t.call("spot", k); if (!p || p.off) return null; const was = (await t.call("list", true)).filter(x => !x.off), before = await t.call("state"), mode = await t.call("mode"), at = performance.now(); await t.press((p.l + p.r) / 2, (p.t + p.b) / 2); return { p, was, before, mode, at }; };
  // What it meets outside the questions and hasn't pressed yet: the way there is kept, and gone afterwards
  const often = new Map(), mine = new Set(), left = new Map(), meet = (l, path) => { for (const x of l) { met.add(x.w); if (!mine.has(x.w) && !left.has(x.w)) left.set(x.w, [...path]); } }, states = swift ? [] : await ways(t, c, rand, meet);
  for (let more = 0; states.length || [...left.keys()].some(w => !mine.has(w)) && more < 4;) { if (!states.length) { more++; const w = [...left.keys()].find(w => !mine.has(w)); states.push(left.get(w)); left.delete(w); } const path = states.shift();
    try { await t.go(c, path); } catch (e) { if (!more) throw e; continue; } const l = (await t.call("list", false)).filter(x => !x.off), free = l.filter(x => !x.at || x.at.startsWith("part")), qs = [...new Set(l.filter(x => !free.includes(x)).map(x => x.at))], some = qs.sort(() => rand() - 0.5).slice(0, c.s === "few" ? 2 : 1); meet(free, path);
    for (const x of [...free, ...l.filter(x => some.includes(x.at))]) {
      // Each kind three times (with forty questions twice), each in another state: a button outside the questions is its own kind, inside them it is a choice, or what every question has
      const kindred = free.includes(x) ? x.w : x.role || (/^[^,:]{1,12}[,:]/.test(x.w) ? x.w.split(/[,:]/)[0] : "a line"); if ((often.get(kindred) || 0) >= (quick || c.s === "many" ? 2 : 3)) continue; often.set(kindred, (often.get(kindred) || 0) + 1);
      const s = await step(path, x.k); if (!s) continue; count.steps++; if (free.includes(x)) { pressed.add(x.w); mine.add(x.w); } await sleep(Math.max(0, 230 - (performance.now() - s.at)));
      const is = (await t.call("list", true)).filter(y => !y.off), over = []; meet(is.filter(y => !y.at || y.at.startsWith("part")), [...path, x.k]); for (const w of s.was) { const cx = (w.l + w.r) / 2, cy = (w.t + w.b) / 2, g = is.find(y => cx > y.l && cx < y.r && cy > y.t && cy < y.b); if (g && g.k !== w.k) over.push({ w, g, x: cx, y: cy }); }
      // 4: twice is once, with the finger and with Enter
      const same = (a, b) => a.sent === b.sent && JSON.stringify([Object.entries(a.a).sort(), a.p]) === JSON.stringify([Object.entries(b.a).sort(), b.p]), told = (a, b) => b.sent !== a.sent ? "sends" : `changes ${diff(a, b).q.join(", ") || "whose the answers are"}`;
      { const once = await t.call("state"), gap = [90, 300, 500][Math.floor(rand() * 3)], z = await step(path, x.k); if (z) { await sleep(Math.max(0, gap - (performance.now() - z.at))); await t.press((z.p.l + z.p.r) / 2, (z.p.t + z.p.b) / 2); await sleep(230); const twice = await t.call("state"); if (!same(once, twice)) fault(`"${x.w}" pressed twice, ${gap} ms apart: the second ${told(once, twice)}`, path); } }
      { const gap = [90, 300, 500][Math.floor(rand() * 3)], on = async twice => { await t.go(c, path); await t.call("later", 5000); if (!(await t.call("focus", x.k))) return null; const at = performance.now(); await t.enter(); if (twice) { await sleep(Math.max(0, gap - (performance.now() - at))); await t.enter(); } await sleep(230); return t.call("state"); }, once = await on(false), twice = once && await on(true); if (twice) { keyed.add(x.at ? "inside a question" : x.w); if (!same(once, twice)) fault(`Enter twice on "${x.w}", ${gap} ms apart: the second ${told(once, twice)}`, path); } }
      // 1: pressed for real, where something else stood
      for (const [v, gap] of over.sort(() => rand() - 0.5).slice(0, 2).flatMap((v, i, l) => (l.length > 1 ? [[v, [250, 900][i]]] : [[v, 250], [v, 900]]))) {
        const z = await step(path, x.k); if (!z) break; await sleep(Math.max(0, gap - 45 - (performance.now() - z.at))); const a = await t.call("state"); if (rand() < 0.5) { await t.call("tremble", v.x, v.y); count.trembled++; } await t.press(v.x, v.y); const late = performance.now() - z.at; await sleep(170); if (late > 985) continue; const d = diff(a, await t.call("state")); if (kindOf(d) === "shows") continue;
        // What the step itself does may still be on its way
        const own = await effect(path, x.k); d.sent -= own.sent && !diff(z.before, a).sent ? own.sent : 0; d.q = d.q.filter(q => !own.q.includes(q) || diff(z.before, a).q.includes(q)); if (kindOf(d) === "shows") continue;
        const meant = await effect(path, v.w.k); if (d.sent > 0 && !meant.sent || d.q.some(q => !meant.q.includes(q))) fault(`"${v.w.w}" stood where "${v.g.w}" came, and a press there ${gap} ms after "${x.w}" ${kindOf(d)}`, path, { d }); }
      // 2: other words on what stayed in its place
      const turned = await t.call("mode") !== s.mode; for (const w of s.was) { if (turned || w.at && !w.at.startsWith("part")) continue; const g = is.find(y => y.at === w.at && y.w !== w.w && Math.min(y.r, w.r) - Math.max(y.l, w.l) > 0.8 * Math.max(y.r - y.l, w.r - w.l) && Math.min(y.b, w.b) - Math.max(y.t, w.t) > 0.8 * Math.max(y.b - y.t, w.b - w.t)); if (!g || is.some(y => y.k === w.k)) continue;
        const a = await kind(path, w), b = await kind([...path, x.k], g).catch(() => "gone"); if (a === b || b === "gone" || a === "shows" && b === "shows") continue; const ok = b === "shows" && NAMED.find(n => n.was.test(w.w) && n.now.test(g.w)); ok ? named.add(`"${w.w}" to "${g.w}": ${ok.why}`) : fault(`"${w.w}" (${a}) became "${g.w}" (${b}) in its place, after "${x.w}"`, path); } }
    // 3: in a rhythm, once for every button outside the questions
    for (const x of free) { if (beaten.has(x.w)) continue; beaten.add(x.w); const own = await effect(path, x.k); for (const gap of [[250, 850][Math.floor(rand() * 2)], 650, 1100]) {
      const s = await step(path, x.k); if (!s) break; const cx = (s.p.l + s.p.r) / 2, cy = (s.p.t + s.p.b) / 2; for (let i = 1; i < (gap < 500 ? 7 : 6); i++) { await sleep(Math.max(0, i * gap - (performance.now() - s.at))); await t.press(cx, cy); } await sleep(200); const d = diff(s.before, await t.call("state"));
      if (d.sent > (own.sent ? 1 : 0)) fault(`"${x.w}" pressed every ${gap} ms sends ${d.sent > 1 ? d.sent + " times" : ""}`, path); if (gap < 1000 && !own.sent && d.q.some(q => !own.q.includes(q))) fault(`"${x.w}" pressed every ${gap} ms answers ${d.q.filter(q => !own.q.includes(q))}`, path); } }
  }
  // 5: quick and right
  for (const half of [false, true]) { await t.go(c, []); await t.call("later", 5000); const l = (await t.call("list", false)).filter(x => x.role && !x.off), qs = [...new Set(l.map(x => x.at))]; if (half) { for (const q of qs.filter((_, i) => i % 2)) { await t.call("later", 5000); await t.call("press", l.filter(x => x.at === q)[1].k); await sleep(35); } await t.call("later", 5000); } let at = performance.now(), taken = at; const old = {}, saw = {}, frame = () => t.js(`(() => { const c = document.querySelector("iframe"); return [c.getBoundingClientRect().top, c.contentDocument.querySelector("#app").scrollHeight]; })()`); let stoodAt = null;
    let next = null; for (const [i, q] of qs.entries()) { const which = q => l.filter(y => y.at === q)[half ? 0 : qs.indexOf(q) % 2], x = which(q), held = next; await t.call("bring", x.k); const p = await t.call("spot", x.k), place = await t.call("place", x.k); if (!p) { fault(`quick and right: "${x.w}" isn't in sight`, [q]); continue; }
      const moved = held !== null && Math.abs(held - place) > 2; await sleep(Math.max(0, moved ? 1050 - (performance.now() - taken) : 500 - (performance.now() - at))); next = qs[i + 1] ? await t.call("place", which(qs[i + 1]).k) : null; const slid = await t.call("place", x.k) - place, now = await frame(); saw[q] = `${Math.round(performance.now() - at)} ms after the one before, ${held === null ? "the first" : `its place ${Math.round(place - held)} px from where it was`}, ${Math.round(slid)} px while it waited${stoodAt ? `; since then the card slid ${Math.round(now[0] - stoodAt[0])} px on the screen and is ${Math.round(now[1] - stoodAt[1])} px taller` : ""}`; stoodAt = now; old[q] = (await t.call("state")).a[q] || ""; at = performance.now(); await t.press((p.l + p.r) / 2, (p.t + p.b) / 2); taken = performance.now(); count.quick++; if (moved) count.moved++; }
    await sleep(200); const got = (await t.call("state")).a, lost = Object.keys(old).filter(q => !got[q] || got[q] === old[q]); if (lost.length) fault(`quick and right, and still refused${half ? ", half answered before" : ""}: ${lost.map(q => `${q} (${saw[q]})`).join(", ")}`, []); }
  // 6: what the chat has slid is the chat's, and no more than that
  if (c.s === "eight" && c.w === 390 && !c.full) for (const [how, times, more, counts] of [["slid down by just that much", 1, 0, false], ["slid down by half of it", 0.5, 0, false], ["scrolled 221 px up", 0, -221, true], ["scrolled down 20 px further than that", 1, 20, true]]) { await t.go(c, []); await t.call("later", 5000); const r = await t.call("slide", times, more, !counts).catch(e => ({ shorter: "?", down: "?", none: true, why: String(e.message).split("\n")[0] })); slid.push(`the card ${r.shorter} px shorter, ${how} (${r.down} px): ${r.none ? "nothing to press" : r.counted ? "counts" : r.said ? "doesn't count, and says so" : "doesn't count"}${r.none ? "" : `, after ${r.after} ms, ${r.far} px from the press before`}`); if (r.none || r.counted !== counts || r.said === counts) fault(`shorter by ${r.shorter} px and ${how}: ${r.none ? "nothing to press there " + (r.why || "") : `"${r.pressed}" where "${r.stood}" had stood ${r.counted ? "counts" : "doesn't count"}${r.said ? ", and the card says so" : ""}`}`, []); }
  for (const f of found) faults.push(f); console.log(found.length ? found.map(f => `FAIL  ${f.x}${f.path ? "\n        after: " + f.path : ""}`).join("\n") : `ok    ${name}`);
}

const some = quick && !only, SIZES = some ? [[390, 664]] : [[390, 664], [1280, 640], [320, 568]], list = []; for (const [w, h] of SIZES) for (const s of some || w === 320 ? ["few", "eight"] : ["one", "few", "eight", "many"]) for (const full of [false, true]) list.push({ s, w, h, full });
const jobs = list.map((c, i) => [c, 1000 + i]).filter(([c]) => !only || only.includes(`${c.s}-${c.w}${c.full ? "-full" : ""}`)); let broke = 0; if (!jobs.length) { console.log("FAIL  nothing to try: " + only); process.exit(1); }
await Promise.all(Array.from({ length: Math.min(TABS, jobs.length) }, async () => { const t = await tab(); for (let j; j = jobs.shift();) try { await check(t, ...j); } catch (e) { broke++; console.log(`FAIL  ${j[0].s}, ${j[0].w} wide${j[0].full ? ", full screen" : ""}: ${e.stack || e}`); } }));
const missed = [...met].filter(w => !pressed.has(w)); console.log(`\n${count.steps} steps tried, each once and twice, with the finger and with Enter: ${count.finger} presses with the finger (${count.trembled} of them trembling), ${count.enter} with Enter; the card opened ${tries} times. ${count.quick} answers given quickly (${count.moved} of them after something had moved) and none refused, unless it says so above. Outside the questions it pressed: ${[...pressed].sort().join("; ")}${missed.length ? `\nMet and never pressed: ${missed.join("; ")}` : ""}`); const slow = [...waits].sort((a, b) => b.ms - a.ms); console.log(`On the way to a state a press had to wait ${waits.length} times${slow.length ? `, at most ${slow[0].ms} ms: ${slow.slice(0, 5).map(w => `${w.k} ${w.ms} ms, tried again ${w.tries} times`).join("; ")}` : ""}`); for (const s of slid) console.log("slide: " + s); console.log("With Enter: " + [...keyed].sort().join("; ")); for (const n of named) console.log("named: " + n);
console.log(faults.length || broke ? `${faults.length + broke} faults` : "ok: no press meets what it wasn't meant for"); process.exit(faults.length || broke ? 1 : 0);
