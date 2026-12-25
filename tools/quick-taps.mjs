// node tools/quick-taps.mjs — checks in a real browser, with real mouse presses, that the card keeps what a person gives it. It
// runs the connector in this process and a headless Edge or Chrome, and plays the sample at /preview at phone width:
// - a tap on a question that came up less than 450 ms ago was meant for the one before it: it does nothing and says so. After that, a quick
//   person is heard;
// - the second half of a double tap, on the same spot of a screen that has just changed, does nothing and says so;
// - a quick correction of the last answer, landing on Send as the board comes up or its lines move, sends nothing and says so;
// - the same for keys: Ctrl+Enter held, or pressed twice, never sends a list that has only just come up, and Enter held on an answer gives one;
// - on the board one line is open at a time, a pick is taken from its line in one tap, and the next open question opens by itself;
// - a question that is the person's to answer stands out on the board, and what is open is said above Send;
// - a box says when it is nearly full and when it is full, and nothing typed is cut without a word;
// - after a reload the answers are still there, a sent card is still sent, and Start again starts afresh.
// Exits 1 on any failure.
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { join } from "node:path";
import { browser } from "./browser.mjs";

const ROOT = new URL("../", import.meta.url);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const { handle } = await import("../server/mcp.js");
const { files } = await import("../server/files.mjs");
const read = p => readFileSync(new URL(p, ROOT)), text = p => read(p).toString("utf8");
// The sample ends on a box to write in. With this on, it ends on the question before, which has choices
let endsOnChoices = false;
const BOX = /,\s*\{ title: "Last one", qs: \[\s*\{ id: "anything_else", q: "Anything else\?", free: 1 \}\s*\] \}/;
if (!BOX.test(text("card/preview-data.js"))) { console.log("The sample's last box has moved: this check needs to know where it is."); process.exit(1); }
const server = createServer(async (req, res) => {
  const assets = { card: text("card/card.html"), preview: text("card/preview.html"), previewData: endsOnChoices ? text("card/preview-data.js").replace(BOX, "") : text("card/preview-data.js"), landing: text("site/landing.html"), logo: text("site/logo.svg"), og: read("site/og.png"), privacy: text("site/privacy.html"), files: files() };
  const out = await handle(new Request(`http://127.0.0.1:${server.address().port}${req.url}`, { method: req.method, headers: req.headers }), assets, {});
  res.writeHead(out.status, Object.fromEntries(out.headers)); res.end(Buffer.from(await out.arrayBuffer()));
});
await new Promise(r => server.listen(0, "127.0.0.1", r));

// A browser of its own, stopped by its own profile folder when this ends
const { profile } = browser("answers-quick-taps-");

let failed = 0;
try {
  let port; for (let i = 0; i < 150 && !port; i++) { try { port = Number(readFileSync(join(profile, "DevToolsActivePort"), "utf8").split("\n")[0]) || undefined; } catch {} if (!port) await sleep(100); }
  const target = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: "PUT" })).json();
  const ws = new WebSocket(target.webSocketDebuggerUrl); await new Promise(r => ws.addEventListener("open", r, { once: true }));
  let id = 0; const waiting = new Map();
  ws.addEventListener("message", e => { const m = JSON.parse(e.data); if (m.id && waiting.has(m.id)) { waiting.get(m.id)(m); waiting.delete(m.id); } });
  const cdp = (method, params = {}) => new Promise((res, rej) => { const i = ++id; waiting.set(i, m => m.error ? rej(new Error(method + ": " + m.error.message)) : res(m.result)); ws.send(JSON.stringify({ id: i, method, params })); });
  const js = async expr => { const r = await cdp("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
  await cdp("Page.enable");
  await cdp("Network.enable"); await cdp("Network.setCacheDisabled", { cacheDisabled: true }); // the sample's questions change between cases
  await cdp("Emulation.setDeviceMetricsOverride", { width: 390, height: 2600, deviceScaleFactor: 1, mobile: true });
  const card = `document.querySelector("iframe").contentDocument`;
  const at = async sel => js(`(() => { const f = document.querySelector("iframe").getBoundingClientRect(), e = ${sel}; if (!e) return null; const r = e.getBoundingClientRect(); return { x: f.left + r.left + Math.min(r.width / 2, 60), y: f.top + r.top + r.height / 2 }; })()`);
  let clicks = 0, lastAt = 0;
  // As a mouse or a finger does: a press on the same spot soon after the last one is the second of a double
  const press = async p => { const now = Date.now(); clicks = now - lastAt < 500 ? clicks + 1 : 1; lastAt = now; for (const type of ["mousePressed", "mouseReleased"]) await cdp("Input.dispatchMouseEvent", { type, x: p.x, y: p.y, button: "left", clickCount: clicks }); };
  const opt = t => `[...${card}.querySelectorAll(".opt")].find(o => o.dataset.opt === ${JSON.stringify(t)})`, act = a => `${card}.querySelector('[data-act="${a}"]')`;
  const see = () => js(`(() => { const d = ${card}; return { count: d.querySelector(".count")?.textContent, q: (d.querySelector("h2")?.childNodes[0]?.textContent || "").trim(), open: [...d.querySelectorAll('.rowb[aria-expanded="true"] .q')].map(e => e.textContent).join(), left: d.querySelector("[data-next]")?.textContent || "", on: [...d.querySelectorAll('.opt[aria-checked="true"]')].map(o => o.dataset.opt).join(), quick: d.querySelector(".quick")?.textContent || "", gaps: d.querySelector(".gaps")?.textContent || "", red: d.querySelectorAll(".rowb .gap").length, sent: !!d.querySelector(".sent") }; })()`);
  const open = async (fresh = true) => {
    if (fresh) { await cdp("Storage.clearDataForOrigin", { origin, storageTypes: "local_storage" }); await js("sessionStorage.clear(); true").catch(() => {}); }
    await cdp("Page.navigate", { url: origin + "/preview" });
    for (let i = 0; i < 100; i++) { if (await js(`!!(${act("next")} || ${card}.querySelector(".sent"))`).catch(() => false)) break; await sleep(100); }
    await sleep(900); await js(`document.querySelector("iframe").scrollIntoView({ block: "start" }); true`); await sleep(300); lastAt = 0;
  };
  const check = (ok, what, seen) => { if (!ok) failed++; console.log(`${ok ? "ok  " : "FAIL"}  ${what}${ok ? "" : ": " + JSON.stringify(seen)}`); };
  const origin = `http://127.0.0.1:${server.address().port}`;
  await cdp("Page.navigate", { url: origin + "/preview" }); await sleep(800);

  // The next question's third choice sits where the first one's first choice was; its last choice is somewhere else
  const FIRST = "No, nobody has been promised a date", NEXT = "A client", AWAY = "Both my business partner and a client";
  const NEW = "That tap didn't count: this question had only just come up. Tap again.";
  for (const [wait, to] of [[0, AWAY], [60, NEXT], [170, NEXT], [170, AWAY], [300, NEXT], [500, NEXT], [500, AWAY], [700, NEXT]]) {
    await open(); await press(await at(opt(FIRST)));
    for (let i = 0; i < 100 && !(await at(opt(to))); i++) await sleep(10);
    await sleep(wait); await press(await at(opt(to))); await sleep(700);
    const s = await see(), late = wait >= 500; check(late ? s.count === "2 of 8 decided" : s.count === "1 of 8 decided" && s.quick === NEW, `an answer ${wait} ms after the next question comes up, ${to === NEXT ? "on the same spot" : "somewhere else"}, ${late ? "is counted" : "is not, and the card says so"}`, s);
    if (!late) { await press(await at(opt(to))); await sleep(700); check((await see()).count === "2 of 8 decided", "and pressed again, it counts", await see()); }
  }
  for (const gap of [90, 180, 320, 390]) {        // the card's own limit is 450 ms, and a press takes a moment to arrive
    await open(); const p = await at(opt(FIRST)); await press(p); await sleep(gap); await press(p); await sleep(500);
    const s = await see(); check(s.count === "1 of 8 decided" && s.q === "Who else has to agree before the site goes live?" && s.on === "", `a double tap ${gap} ms apart answers one question, not two`, s);
    if (gap > 380) check(s.quick === NEW, "and the second tap says it didn't count", s);
  }
  await open(); const picks = await at(act("picks")); await press(picks); await sleep(120); await press(picks); await sleep(250);
  let s = await see(); check(s.count === "6 of 8 decided" && !s.sent && s.q === "Has a customer already been promised a launch date?", "a double tap on Claude's picks takes them once, skips nothing and sends nothing", s);
  await sleep(600); await press(await at(`${card}.querySelector(".rev")`)); await sleep(700); s = await see();
  check(s.red === 2 && s.gaps === "6 decided, 2 open. The open ones go as not answered.", "the two with no answer stand out, on their lines and above Send", s);
  await sleep(500); await press(await at(act("send"))); await sleep(900); s = await see(); check(s.sent, "and Send, pressed on its own, sends", s);

  // The board comes up by itself 300 ms after an answer, and a line changed on it closes as soon. A second press meant for another answer can land where Send is
  const EARLY = "That tap didn't count: the card had only just changed. Check it, then tap again.", LAST = "The new price at once";
  const line = q => `[...${card}.querySelectorAll(".rowb")].find(r => r.textContent.includes(${JSON.stringify(q)}))`;
  const correct = async (first, ms, what) => {
    await press(await at(opt(first))); const t = Date.now(); let send = null;
    while (Date.now() - t < ms || !send) { await sleep(5); send = await at(act("send")); } // where Send is by then
    await press(send); await sleep(150); const s = await see(); check(!s.sent && s.quick === EARLY, `${what}, then a press on Send ${ms} ms later, sends nothing and says so`, s);
  };
  const toLast = async () => { await press(await at(act("picks"))); await sleep(900); await press(await at(`${card}.querySelector(".rev")`)); await sleep(900); };
  endsOnChoices = true;
  for (const ms of [320, 420, 600, 800]) {
    await open(); for (const o of [FIRST, NEXT, "Move all bookings, back to 2019", "90 days after launch", "The home page with the big photo", "Remove the 31 posts", "5 bookings a month"]) { await press(await at(opt(o))); await sleep(900); }
    await correct(LAST, ms, "the last question answered");
  }
  await sleep(1000); await press(await at(act("send"))); await sleep(900); s = await see(); check(s.sent, "and Send, pressed once the list has been up for a second, sends", s);
  endsOnChoices = false;
  for (const ms of [320, 420, 600, 800]) {
    await open(); await toLast(); await press(await at(line("What should current customers pay after launch?"))); await sleep(700);
    await correct(LAST, ms, "an answer changed from the list");
  }
  await sleep(1000); await press(await at(act("send"))); await sleep(900); s = await see(); check(s.sent, "and a second later Send sends", s);
  // The button on the board that takes Claude's picks waits too
  await open(); await press(await at(`${card}.querySelector(".rev")`)); await sleep(80);
  const link = await at(act("picks")); if (link) await press(link); await sleep(150); s = await see(); check(!!link && s.count === "0 of 8 decided" && s.quick === EARLY, "Claude's picks, pressed as the list comes up, takes none and says so", s);
  await sleep(900); await press(await at(act("picks"))); await sleep(400); s = await see(); check(s.count === "6 of 8 decided", "and a second later it takes them", s);
  await open(); await toLast(); await js(`${act("send")}.focus(); true`); // a key press has no spot and is never left out
  await cdp("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, text: "\r" }); await cdp("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 }); await sleep(900); s = await see(); check(s.sent, "Send by the Enter key sends", s);

  // Keys. Held down, a key repeats by itself about 30 times a second, and each repeat used to count as a press
  const KEY = "That key didn't count: the card had only just changed. Check it, then press it again.", NEWKEY = "That key didn't count: this question had only just come up. Press it again.";
  const key = async (k, { ctrl = false, repeats = 0 } = {}) => {
    const e = { key: k, code: k === "Enter" ? k : "Space", windowsVirtualKeyCode: k === "Enter" ? 13 : 32, modifiers: ctrl ? 2 : 0, ...(ctrl ? {} : { text: k === "Enter" ? "\r" : k }) };
    await cdp("Input.dispatchKeyEvent", { type: "keyDown", ...e }); for (let i = 0; i < repeats; i++) { await sleep(33); await cdp("Input.dispatchKeyEvent", { type: "keyDown", autoRepeat: true, ...e }); }
    await cdp("Input.dispatchKeyEvent", { type: "keyUp", ...e, text: undefined });
  };
  const last = async box => { // everything answered, on the last question, the keyboard in its box or outside it
    await open(); await press(await at(opt(FIRST))); await sleep(900); await press(await at(opt(NEXT))); await sleep(900); await press(await at(act("picks"))); await sleep(1000);
    await press(await at(`${card}.querySelector(".rev")`)); await sleep(900); await press(await at(`[...${card}.querySelectorAll("[data-tick]")].pop()`)); await sleep(900); await press(await at(act("next"))); await sleep(900);
    await js(`document.querySelector("iframe").contentWindow.focus(); ${card}.querySelector(${box ? '".pane textarea"' : '"h2"'}).focus(); true`);
    const s = await see(); if (s.count !== "8 of 8 decided" || s.q !== "Anything else?") check(false, "everything answered, on the last question", s);
  };
  for (const box of [true, false]) {
    const from = box ? "from a box" : "from outside a box";
    await last(box); await key("Enter", { ctrl: true }); await sleep(130); await key("Enter", { ctrl: true }); await sleep(250); s = await see();
    check(!s.sent && s.quick === KEY && s.q !== "Anything else?", `Ctrl+Enter pressed twice ${from} goes to the list, sends nothing and says so`, s);
    await sleep(1000); await key("Enter", { ctrl: true }); await sleep(900); s = await see(); check(s.sent, "and pressed again a second later, it sends", s);
    await last(box); await key("Enter", { ctrl: true, repeats: 30 }); await sleep(600); s = await see();
    check(!s.sent && s.q !== "Anything else?", `Ctrl+Enter held for a second ${from} goes to the list and sends nothing`, s);
    await sleep(700); await key("Enter", { ctrl: true }); await sleep(900); s = await see(); check(s.sent, "and pressed once more, it sends", s);
  }
  const onFirst = async () => { await open(); await js(`document.querySelector("iframe").contentWindow.focus(); ${opt(FIRST)}.focus(); true`); };
  await onFirst(); await key("Enter", { repeats: 30 }); await sleep(700); s = await see(); check(s.count === "1 of 8 decided" && s.q === "Who else has to agree before the site goes live?", "Enter held on an answer gives that answer and no other", s);
  await onFirst(); await key("Enter"); for (let i = 0; i < 100 && (await see()).q !== "Who else has to agree before the site goes live?"; i++) await sleep(10); await sleep(60); await key("Enter"); await sleep(200); s = await see();
  check(s.count === "1 of 8 decided" && s.quick === NEWKEY, "Enter pressed again as the next question comes up answers nothing and says so", s);
  await sleep(600); await key("Enter"); await sleep(700); s = await see(); check(s.count === "2 of 8 decided", "and a moment later it answers", s);
  await onFirst(); await key("Enter"); await sleep(900); await js(`${act("next")}.focus(); true`); await key("Enter"); await sleep(60); await key(" "); await sleep(200); s = await see();
  check(s.count === "1 of 8 decided" && s.quick === NEWKEY, "and the space bar, straight after Skip, answers nothing either", s);

  // On the board: one line open at a time, picks from their lines, and the next open question by itself
  const press2 = async (sel, ms = 900) => { await press(await at(sel)); await sleep(ms); }, use = q => `${line(q)}.parentElement.querySelector(".use")`, PROMISED = "Has a customer already been promised a launch date?", AGREE = "Who else has to agree before the site goes live?", LOGIN = "How long should the old login keep working after launch?", HOME = "Which home page should the new site use?";
  await open(); await press2(`${card}.querySelector(".rev")`); s = await see(); check(s.open === "" && s.left === "Six are open, each with Claude's pick. Two are yours to answer.", "All shows every question, none open, and says what is left to do", s);
  await press2(line(LOGIN)); await press2(line(HOME)); s = await see(); check(s.open === HOME, "opening one line closes the other", s);
  await press2(line(HOME)); s = await see(); check(s.open === "" && s.count === "0 of 8 decided", "a tap on an open line closes it and answers nothing", s);
  await press2(use(LOGIN)); s = await see(); check(s.open === "" && s.count === "1 of 8 decided" && s.left === "Five are open, each with Claude's pick. Two are yours to answer.", "Use it takes that one pick and opens nothing", s);
  await press2(line(PROMISED)); await press2(opt(FIRST)); s = await see(); check(s.open === AGREE && s.count === "2 of 8 decided", "an answer closes its line and opens the next one still to answer", s);
  await press2(opt(NEXT)); s = await see(); check(s.open === "How many of the old bookings should move to the new site?", "and the one after that", s);
  await press2(act("picks")); s = await see(); check(s.open === "" && s.count === "8 of 8 decided" && s.left === "Six of the answers are Claude's picks. Check them, then send." && s.gaps === "", "the picks button takes the rest, and the card says what is left to do", s);
  { const p = await at(line(HOME)); await press(p); await sleep(150); await press(p); await sleep(500); s = await see(); check(s.open === HOME && s.quick === "", "a double tap on a line opens it once", s); }

  // Back from the board goes to the question it was opened from; Send is under the list, whatever is open: it used to change places with the last answer
  await open(); await press2(opt(FIRST)); await press2(`${card}.querySelector(".rev")`); await press2(`${card}.querySelector(".rev")`); s = await see(); check(s.q === AGREE, "Back from the board goes to the question it was opened from", s);
  const order = () => js(`(() => { const b = ${card}.querySelector('[data-act="send"]').getBoundingClientRect().top, l = ${card}.querySelector(".board").getBoundingClientRect().top; return b < l; })()`);
  await press2(`${card}.querySelector(".rev")`); check((await order()) === false, "with something open, Send is under the list"); await press2(act("picks"), 1000); await press2(line(PROMISED)); await press2(opt(FIRST), 1000); await press2(line(AGREE)); await press2(opt(NEXT), 1000); check((await order()) === false, "and with nothing open, in the same place");
  // An option that asks for a note opens it and waits; "Let's talk about it" is counted as to discuss, in one way everywhere
  await open(); await press2(opt("Yes, a date this month")); s = await see(); check(s.q === PROMISED && s.count === "1 of 8 decided" && await js(`!!${card}.querySelector("[data-note]")`), "a date this month asks for the day in the note, so the note opens and the question stays", s);
  await press2(opt(FIRST)); s = await see(); check(s.q === AGREE, "a no asks for nothing, and moves on", s);
  await press2(opt("Let's talk about it")); await press2(act("picks"), 1000); s = await see(); check(s.count === "7 of 8 decided" && s.gaps === "7 decided, 1 to discuss.", "one to talk about is to discuss, not decided", s);
  await press2(act("send"), 1500); check((await js(`${card}.querySelector(".post")?.getAttribute("aria-label") || ""`)).startsWith("7 of 8 decided"), "and the postmark counts the same", await see());
  await open(false); s = await see(); check(s.sent, "a sent card is still sent after a reload", s); await sleep(700); check(await js(`[...document.querySelectorAll(".does")].length`) === 4, "with what each agent is on under it", await js("document.querySelectorAll('.does').length"));

  await open(); await press(await at(opt("Other"))); await sleep(300);
  const box = `${card}.querySelector("[data-other]")`, room = `${card}.querySelector(".room").textContent`, type = async n => { await js(`${box}.focus(); true`); await cdp("Input.insertText", { text: "x".repeat(n) }); await sleep(150); };
  await type(1200); check((await js(room)) === "", "plenty of room, and nothing said", await js(room));
  await type(150); check((await js(room)) === "150 characters left", "nearly full, and it says so", await js(room));
  await type(400); check((await js(`${box}.value.length`)) === 1500 && (await js(room)) === "This box is full at 1,500 characters. Anything after that isn't in it: put the rest in the chat.", "full, and it says what isn't in it", [await js(`${box}.value.length`), await js(room)]);

  await open(); await press(await at(opt(FIRST))); await sleep(800); await press(await at(opt(NEXT))); await sleep(800);
  await open(false); s = await see(); check(s.count === "2 of 8 decided", "after a reload, the two answers are still there", s);
  await press(await at(act("picks"))); await sleep(700); await press(await at(act("send"))); await sleep(2500); await js(`document.querySelector(".again").click(); true`); await sleep(1500); s = await see();
  check(s.count === "0 of 8 decided", "Start again starts afresh", s);
  ws.close();
} catch (e) { failed++; console.log("failed: " + (e.stack || e.message)); }
console.log(failed ? `${failed} failed` : "ok: the card keeps what a person gives it");
process.exit(failed ? 1 : 0);
