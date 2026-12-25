// node tools/first-try.mjs — checks in a real browser, with real presses and keys, what a person trying the card for the first time ran
// into (23 December 2026). It runs the connector in this process and plays the sample at /preview in a phone's window:
// - an answer that asks for a note has its box right under it, on the screen, with Next beside it; any other answer moves on by itself;
// - pressing twice on such an answer, or on another one while its box is open, answers once and never presses Next;
// - "Anything else?" opens ready to write in, and letters typed while any box is open go into it, wherever the keyboard was;
// - after Send the page stops at the card, with its stamp and "Your answers went to the chat" on the screen, and stays there;
// - "Keep a record" shows the card from its top, with nothing cut in half.
// - on a computer the way to the whole board says "See all 8 side by side", and on a phone it is the corner's icon, named;
// - an answer moves the page on without leaving the next question's option looking chosen under a finger;
// - come back to with some answers given, the card opens at the first question still open, and on the list when none is.
// - "Let's talk about it" has a box for what about, and what is typed straight away goes into it;
// - two taps on the same spot half a second apart never answer a question nobody has read;
// - on the board a question's mark, its dot and the count agree while the answer is still being typed;
// - a card changed after it was sent says when answers went, and its new message says so in its second line;
// - on a phone the last question's way on is a row of its own.
// - answers that have just come up are faint until a tap on them counts;
// - the arrow keys move among a question's answers and along the dots, each of them one Tab stop, and answer nothing by themselves;
// - how many questions are the person's own keeps up while an answer is typed.
// - a note asked for just after an answer, when the card has moved on by itself, goes to that answer, in the chat and on the board.
// Its four parts don't need each other: node tools/first-try.mjs 1, 2, 3 or 4 runs one alone, so two can run side by side; 3 has
// presses timed to a twentieth of a second, so give it the computer to itself. Without a number, all.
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
const server = createServer(async (req, res) => {
  const assets = { card: text("card/card.html"), preview: text("card/preview.html"), previewData: text("card/preview-data.js"), landing: text("site/landing.html"), logo: text("site/logo.svg"), og: read("site/og.png"), privacy: text("site/privacy.html"), files: files() };
  const out = await handle(new Request(`http://127.0.0.1:${server.address().port}${req.url}`, { method: req.method, headers: req.headers }), assets, {});
  res.writeHead(out.status, Object.fromEntries(out.headers)); res.end(Buffer.from(await out.arrayBuffer()));
});
await new Promise(r => server.listen(0, "127.0.0.1", r));

// A browser of its own, stopped by its own profile folder when this ends
const { profile } = browser("answers-first-try-");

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
  await cdp("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  const card = `document.querySelector("iframe").contentDocument`;
  const at = async sel => js(`(() => { const f = document.querySelector("iframe").getBoundingClientRect(), e = ${sel}; if (!e) return null; const r = e.getBoundingClientRect(); return { x: f.left + r.left + Math.min(r.width / 2, 60), y: f.top + r.top + r.height / 2 }; })()`);
  let clicks = 0, lastAt = 0;
  // As a mouse or a finger does: a press on the same spot soon after the last one is the second of a double
  const press = async p => { const now = Date.now(); clicks = now - lastAt < 500 ? clicks + 1 : 1; lastAt = now; for (const type of ["mousePressed", "mouseReleased"]) await cdp("Input.dispatchMouseEvent", { type, x: p.x, y: p.y, button: "left", clickCount: clicks }); };
  const opt = t => `[...${card}.querySelectorAll(".opt")].find(o => o.dataset.opt === ${JSON.stringify(t)})`, act = a => `${card}.querySelector('[data-act="${a}"]')`;
  const open = async (fresh = true) => {
    if (fresh) { await cdp("Storage.clearDataForOrigin", { origin, storageTypes: "local_storage" }); await js("sessionStorage.clear(); true").catch(() => {}); }
    await cdp("Page.navigate", { url: origin + "/preview" });
    for (let i = 0; i < 100; i++) { if (await js(`!!(${act("next")} || ${card}.querySelector(".sent"))`).catch(() => false)) break; await sleep(100); }
    await sleep(900); await js(`document.querySelector("iframe").scrollIntoView({ block: "start" }); true`); await sleep(300); lastAt = 0;
  };
  const check = (ok, what, seen) => { if (!ok) failed++; console.log(`${ok ? "ok  " : "FAIL"}  ${what}${ok ? "" : ": " + JSON.stringify(seen)}`); };
  const origin = `http://127.0.0.1:${server.address().port}`;
  await cdp("Page.navigate", { url: origin + "/preview" }); await sleep(800);

  const D = `(${card})`, W = "document.querySelector('iframe').contentWindow";
  // Where something in the card is on the person's screen
  const box = sel => js(`(() => { const f = document.querySelector("iframe").getBoundingClientRect(), e = ${sel}; if (!e) return null; const r = e.getBoundingClientRect(); return { top: f.top + r.top, bottom: f.top + r.bottom, left: f.left + r.left, right: f.left + r.right, h: innerHeight, cut: r.top < 0 || f.top + r.bottom > f.bottom + 1 }; })()`);
  const on = b => !!b && !b.cut && b.top >= 0 && b.bottom <= b.h;
  const one = sel => `${D}.querySelector(${JSON.stringify(sel)})`;
  const now = () => js(`(() => { const d = ${card}; return { q: (d.querySelector("h2")?.childNodes[0]?.textContent || "").trim(), count: d.querySelector(".count")?.textContent, checked: [...d.querySelectorAll('.opt[aria-checked="true"]')].map(o => o.dataset.opt).join(), here: d.querySelectorAll(".notebox").length, quick: d.querySelector(".quick")?.textContent || "", next: d.querySelectorAll('[data-act="next"], [data-act="done"]').length, focus: d.activeElement?.tagName + " " + (d.activeElement?.dataset?.note || ""), kept: JSON.stringify(Object.values(localStorage)) }; })()`);
  const type = async t => { for (const c of t) { await cdp("Input.dispatchKeyEvent", { type: "keyDown", key: c, text: c, unmodifiedText: c }); await cdp("Input.dispatchKeyEvent", { type: "keyUp", key: c }); } };
  const line = q => `[...${D}.querySelectorAll(".rowb")].find(r => r.textContent.includes(${JSON.stringify(q)}))`;
  const see = async sel => { await js(`${sel}.scrollIntoView({ block: "center" }); true`); await sleep(250); return at(sel); };
  const THIS = "Yes, a date this month", NEXT = "Yes, a date next month", NO = "No, nobody has been promised a date", Q1 = "Has a customer already been promised a launch date?", Q2 = "Who else has to agree before the site goes live?";
  const way = act("next"), list = async () => { await press(await see(one(".rev"))); await sleep(800); }, over = () => js(`${one(".just .t")}?.textContent || ""`);
  const asked = process.argv.slice(2).map(Number).filter(Boolean), part = n => !asked.length || asked.includes(n);
  let s;

  if (part(1)) {
  for (const height of [844, 600]) {
    await cdp("Emulation.setDeviceMetricsOverride", { width: 390, height, deviceScaleFactor: 1, mobile: true });
    await open(); await js(`document.querySelector("iframe").scrollIntoView({ block: "start" }); true`); await sleep(200);
    const tapped = await at(opt(THIS)); await press(tapped); await sleep(800); s = await now();
    const note = await box(one(".notebox textarea")), go = await box(way);
    check(s.q === Q1 && s.checked === THIS && s.here === 1 && s.next === 1, `an answer that asks for a note waits, with one way on (${height} high)`, s);
    check(on(note) && note.top - tapped.y < 60, `its box is on the screen, right under the tap (${height} high)`, { tapped, note });
    check(height < 700 || on(go), `and Next is where it always is, on the screen (${height} high)`, go);
    await type("the 30th"); await sleep(150); s = await now();
    check(s.kept.includes("the 30th") && s.focus.startsWith("TEXTAREA"), "what is typed straight away goes into the note, from its first letter", s);
    await press(await see(way)); await sleep(500); s = await now();
    check(s.q === Q2 && s.count === "1 of 8 decided" && s.kept.includes("the 30th"), "Next moves on, and the note is kept", s);
  }
  await cdp("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await open(); await press(await at(opt(NO))); await sleep(700); s = await now(); check(s.q === Q2, "an answer that asks for nothing moves on by itself", s);
  for (const gap of [0, 90, 180, 320]) {
    await open(); const p = await at(opt(THIS)); await press(p); await sleep(gap); await press(p); await sleep(700); s = await now();
    check(s.q === Q1 && s.checked === THIS && s.here === 1 && !s.quick, `pressed twice, ${gap} ms apart, it is answered once and waits`, s);
    await sleep(600); const other = await at(opt(NEXT)); await press(other); await sleep(gap); await press(other); await sleep(700); s = await now();
    check(s.q === Q1 && s.checked === NEXT && s.here === 1, `another one pressed twice, ${gap} ms apart, while the first one's box is open: that one, and Next isn't pressed`, s);
  }
  await sleep(600); await press(await at(opt(NO))); await sleep(700); s = await now(); check(s.q === Q2 && s.count === "1 of 8 decided", "changed to one that asks for nothing, it moves on", s);

  }

  if (part(2)) {
  // On the list: the same rule, and the box at the end
  await open(); await press(await at(act("picks"))); await sleep(900); await list();
  await press(await see(line(Q1))); await sleep(700); await press(await see(opt(THIS))); await sleep(700); s = await now();
  check(s.here === 1 && s.checked === THIS && (await box(one('.notebox [data-act="done"]')) || {}).bottom > 0, "on the list too, its box is right under it", s);
  await press(await see(one('.notebox [data-act="done"]'))); await sleep(700);
  check(await js(`${line(Q2)}.getAttribute("aria-expanded") === "true"`), "and Done opens the next one still open", await now());
  await sleep(600); await press(await see(line("Anything else?"))); await sleep(500); s = await now();
  check(s.focus === "TEXTAREA anything_else", "Anything else? opens ready to write in", s);
  await type("Weekly notes, please"); await sleep(200); s = await now(); check(s.kept.includes("Weekly notes, please") && await js(`${line("Anything else?")}.getAttribute("aria-expanded") === "true"`), "and every letter typed straight away is kept", s);
  await js(`${line("Anything else?")}.focus(); true`); await type("!"); await sleep(150); s = await now(); check(s.kept.includes("Weekly notes, please!"), "typed with the keyboard on its line, the letters still go into the box", s);

  // Send: the page stops where the stamp is
  for (const [width, height] of [[390, 844], [1280, 900]]) {
    await cdp("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width < 500 });
    await open(); await press(await at(opt(NO))); await sleep(700); await press(await see(opt("Nobody else, just me"))); await sleep(700); await press(await see(act("picks"))); await sleep(1000);
    await press(await see(act("send")));
    for (const wait of [1200, 2600]) { await sleep(wait); const stamp = await box(one(".post")), said = await box(one(".sent .after")), rest = await js(`(() => { const m = document.querySelector(".msg.note"); return m ? m.getBoundingClientRect().top < innerHeight : false; })()`);
      check(on(stamp) && on(said) && rest, `after Send, ${wait === 1200 ? "at once" : "and seconds later"}, the stamp and "Your answers went to the chat" are on the screen, with what follows under them (${width} wide)`, { stamp, said, rest }); }
    await press(await see(act("record"))); await sleep(700);
    const first = await box(one(".bar")), copy = await box(one(".sent .links"));
    check(!first.cut && !copy.cut && await js(`${W}.scrollY === 0 && ${one("#app")}.scrollTop === 0`), `Keep a record: the card is whole from its top to the end of the record (${width} wide)`, { first, copy });
  }


  // The way to the whole board
  for (const [width, words] of [[1280, "See all 8 side by side"], [390, ""]]) {
    await cdp("Emulation.setDeviceMetricsOverride", { width, height: 900, deviceScaleFactor: 1, mobile: width < 500 }); await open();
    const seen = await js(`(() => { const b = ${act("full")}, w = b.querySelector(".wide"), t = b.querySelector(".thin"); return { words: w.getClientRects().length ? w.textContent : "", named: b.innerText.trim() || t.textContent, wide: document.documentElement.scrollWidth }; })()`);
    check(seen.words === words && seen.named && seen.wide <= width, `the way to the whole board ${words ? "says so" : "is an icon with a name"} (${width} wide)`, seen);
  }
  await cdp("Emulation.setDeviceMetricsOverride", { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false }); await open(); await press(await at(act("full"))); await sleep(900);
  check(await js(`${D}.documentElement.dataset.mode === "fullscreen" && ${D}.querySelectorAll(".col").length === 4`), "and it opens the board, four side by side", await now());
  // A mouse resting where the next question's option comes up darkens its ring, and only an answer has the fill
  await open(); { const p = await at(opt(NO)); await cdp("Input.dispatchMouseEvent", { type: "mouseMoved", x: p.x, y: p.y }); await press(p); await sleep(700); await cdp("Input.dispatchMouseEvent", { type: "mouseMoved", x: p.x + 1, y: p.y }); await sleep(150); }
  const fills = await js(`[...${D}.querySelectorAll(".opt")].filter(o => ${W}.getComputedStyle(o).backgroundColor !== "rgba(0, 0, 0, 0)").length`); check((await now()).q === Q2 && fills === 0, "nothing on the next question looks chosen", { fills });

  // Come back to
  await cdp("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await open(); await press(await at(opt(NO))); await sleep(700); await press(await see(opt("Nobody else, just me"))); await sleep(700); await open(false); s = await now();
  check(s.q === "How many of the old bookings should move to the new site?" && s.count === "2 of 8 decided", "after a reload it opens at the first question still open", s);
  await press(await see(act("picks"))); await sleep(900); await cdp("Page.navigate", { url: origin + "/preview" }); await sleep(2200); s = await now();
  check(s.q === "Booking site launch decisions" && s.count === "8 of 8 decided", "and on the list when nothing is open", s);

  }

  if (part(3)) {
  // What the third first try ran into
  const TALK = "Let's talk about it", OLD = "How many of the old bookings should move to the new site?";
  await open(); await press(await at(opt(NO))); await sleep(900); await press(await see(opt("Nobody else, just me"))); await sleep(900); await press(await see(opt(TALK))); await sleep(700); s = await now();
  check(s.q === OLD && s.checked === TALK && s.here === 1, "Let's talk about it opens a box and waits", s);
  await type("the two extra days"); await sleep(150); await press(await see(way)); await sleep(700); s = await now();
  check(s.q !== OLD && s.kept.includes("the two extra days") && s.count === "2 of 8 decided", "what about is typed straight away, kept, and Next moves on", s);
  for (const gap of [450, 500, 600, 700]) { await open(); await press(await at(opt(NO))); await sleep(900); const p = await see(opt("Nobody else, just me")); await press(p); await sleep(gap); await press(p); await sleep(700); s = await now(); check(s.count === "2 of 8 decided" && s.q === OLD, `two taps on the same spot ${gap} ms apart don't answer the question that came up between them`, s); }

  await cdp("Emulation.setDeviceMetricsOverride", { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false }); await open(); await press(await at(act("full"))); await sleep(900);
  if (!(await js(`${line(Q1)}.getAttribute("aria-expanded") === "true"`))) { await press(await see(line(Q1))); await sleep(700); }
  await press(await see(opt("Other"))); await sleep(500); await type("The second week of January"); await sleep(200);
  const agree = () => js(`(() => { const d = ${card}; return { count: d.querySelector(".count").textContent, dots: d.querySelectorAll(".lane-h .marks i.done").length, line: d.getElementById("b-promised_date").className, does: d.querySelector("#b-promised_date .do").textContent, send: d.querySelector('[data-act="send"]').textContent }; })()`);
  s = await agree(); check(s.count === "1 of 8 decided" && s.dots === 1 && s.line === "ln open set" && s.does === "Done" && s.send === "Send 1, leave 7 open", "typed beside Other on the board: the count, the dot, the mark and Send agree", s);
  for (let i = 0; i < 26; i++) { await cdp("Input.dispatchKeyEvent", { type: "keyDown", key: "Backspace", code: "Backspace", windowsVirtualKeyCode: 8 }); await cdp("Input.dispatchKeyEvent", { type: "keyUp", key: "Backspace", code: "Backspace", windowsVirtualKeyCode: 8 }); } await sleep(200);
  s = await agree(); check(s.count === "0 of 8 decided" && s.dots === 0 && s.line === "ln open you" && s.does === "Close", "and taken out again, they agree too", s);

  await cdp("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true }); await open(); await press(await at(act("picks"))); await sleep(1000); await list(); await press(await see(act("send"))); await sleep(2000);
  const sentText = () => js(`[...document.querySelectorAll(".msg.me pre")].map(p => p.textContent)`), AGAIN = "These take the place of the answers sent before from this card. Before you go on, tell me what you have already done from the earlier ones.";
  check(!(await sentText())[0].includes(AGAIN) && !(await js(`!!${one(".went")}`)), "a first message says nothing of an earlier one", await sentText());
  await js(`document.querySelector(".unfold")?.click(); true`); await sleep(400); await press(await see(act("reopen"))); await sleep(700);
  check(/^You already sent answers, on .+\. Sent again, the message tells Claude to go by the new ones, and to say first what it has already done\.$/.test(await js(`${one(".went")}?.textContent || ""`)), "changed after it was sent, the card says it went once, and when", await js(`${one(".went")}?.textContent`));
  await open(false); check(await js(`!!${one(".went")}`), "after a reload too", await now());
  await press(await see(act("send"))); await sleep(2000); { const all = await sentText(), last = all[all.length - 1] || ""; check(last.split("\n")[0] === 'Answers are in: "Booking site launch decisions"' && last.split("\n")[1] === AGAIN, "and the new message says it takes the place of the first", all); }

  await cdp("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await open(); for (let i = 0; i < 8; i++) { await press(await see(act("next"))); await sleep(600); } s = await now();
  const row = await js(`(() => { const f = ${one(".foot")}, r = e => e && e.getBoundingClientRect(), b = r(f.querySelector('[data-act="go"]')), p = r(f.querySelector(".picks")), n = r(f.querySelector('[data-act="next"]')), w = r(f); return { under: n.top >= b.bottom && n.top >= p.bottom, wide: n.width > w.width - 40, beside: Math.abs(b.top - p.top) < 4 }; })()`);
  check(s.q === "Anything else?" && row.under && row.wide && row.beside, "on a phone the last question's way on is a whole row, under the others", { s, row });

  }

  if (part(4)) {
  const TALK = "Let's talk about it";
  // What a person who runs agents all day ran into
  const key = async (k, code = k) => { const n = { Tab: 9, Enter: 13, " ": 32, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40 }[k], text = k === "Enter" ? "\r" : k === " " ? " " : undefined; await cdp("Input.dispatchKeyEvent", { type: "keyDown", key: k, code, windowsVirtualKeyCode: n, ...(text ? { text } : {}) }); await cdp("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: n }); await sleep(60); };
  const has = () => js(`(() => { const e = ${D}.activeElement; return e.dataset.opt || (e.dataset.tick ? "dot " + e.dataset.tick : e.dataset.act || e.tagName); })()`);
  const faint = () => js(`Number(${W}.getComputedStyle(${one(".pane .opts")}).opacity)`);
  await cdp("Emulation.setDeviceMetricsOverride", { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
  await open(); s = { first: await faint() }; await js(`(() => { const d = ${D}, w = ${W}; w.seen = []; new w.MutationObserver(() => { if (d.querySelector("h2")?.textContent.startsWith("Who else") && !w.seen.length) for (const t of [30, 200, 700]) w.setTimeout(() => w.seen.push(Number(w.getComputedStyle(d.querySelector(".pane .opts")).opacity)), t); }).observe(d.getElementById("app"), { childList: true }); })(); true`);
  await press(await at(opt(NO))); await sleep(1500); s.seen = await js(`${W}.seen`);
  check(s.first === 1 && s.seen[0] < 0.5 && s.seen[1] < 0.6 && s.seen[2] === 1, "answers that have just come up are faint, and plain once a tap on them counts", s);
  await open(); await js(`${W}.focus(); ${opt(NO)}.focus(); true`); let went = [await has()];
  for (const k of ["ArrowDown", "ArrowRight", "ArrowUp", "ArrowLeft", "ArrowLeft"]) { await key(k); went.push(await has()); } s = await now();
  check(went[0] === NO && new Set(went.slice(0, 3)).size === 3 && went[3] === went[1] && went[4] === NO && went[5] === TALK && s.checked === "" && s.q === Q1, "the arrow keys move among the answers, round the end too, and answer nothing", { went, s });
  await js(`${opt(NO)}.focus(); true`); await key(" ", "Space"); await sleep(800); s = await now(); check(s.q === Q2 && s.count === "1 of 8 decided", "Space answers, and the card moves on", s);
  await js(`${one("[data-tick]")}.focus(); true`); went = []; await key("ArrowRight"); went.push(await has()); await key("ArrowRight"); went.push(await has()); s = await now(); check(went.join() === "dot 1,dot 2" && s.q === Q2, "they move along the dots, and open nothing by themselves", { went, s });
  s = await js(`(() => { const d = ${D}, n = l => [...d.querySelectorAll(l)].filter(e => e.tabIndex === 0).length; return { answers: n('.pane [role="radio"]'), dots: n("[data-tick]") }; })()`); check(s.answers === 1 && s.dots === 1, "a question's answers are one Tab stop, and so are the dots", s);
  // What the panel of 25 December ran into
  await open(); await press(await at(act("picks"))); await sleep(900); s = await now(); const taken = await over();
  check(s.q === Q1 && s.count === "6 of 8 decided" && taken === "Claude's 6 picks", "after the picks the card comes to the first question that is the person's own", { s, taken });
  await press(await see(opt(NO))); await sleep(900); s = await now(); check(s.q === Q2 && s.count === "7 of 8 decided", "then to the other one", s);
  await press(await see(opt("Other"))); await sleep(400); await type("Two clients"); await sleep(150); await key("Enter"); await sleep(700); s = await now();
  check(s.q === "Booking site launch decisions" && s.count === "8 of 8 decided", "and from there to the list, not to a question that is done", s);
  const foot = () => js(`(() => { const b = ${act("next")}, r = b.getBoundingClientRect(); return [Math.round(r.top), Math.round(r.width), b.textContent.trim(), b.className].join("|"); })()`), tall = () => js(`Math.round(${D}.querySelector(".pane .opt").getBoundingClientRect().top)`);
  await open(); const tops = [await tall()], before = await foot(); await js(`${opt(NO)}.click(); true`); await sleep(120); const during = await foot();
  check(before === during, "while the card is about to move on, its buttons keep their place and their words", { before, during });
  await sleep(700); for (let i = 1; i < 7; i++) { tops.push(await tall()); await press(await see(way)); await sleep(600); } check(new Set(tops).size === 1, "the first answer stands at one height on every question", tops);
  await open(); await press(await at(opt(NO))); await sleep(800); await press(await see(opt("Nobody else, just me"))); await sleep(800); const was = (await now()).q; await press(await see(one('[data-tick="0"]'))); await sleep(700); await press(await see(opt(NEXT))); await sleep(500); await press(await see(opt(NO))); await sleep(800); s = await now();
  check(s.q === was && (await over()) === NO, "an earlier answer changed: back to where they were, with what they changed and Undo", { was, s, over: await over() });
  await press(await see(act("takeback"))); await sleep(600); s = await now(); check(s.q === Q1 && s.checked === NO, "Undo gives back the answer from before the change", s);
  await open(); await js(`${W}.focus(); ${opt(NO)}.focus(); true`); await key("1"); for (let i = 0; i < 60 && (await now()).q !== Q2; i++) await sleep(10); await key("2"); await sleep(500); s = await now();
  check(s.q === Q2 && s.count === "1 of 8 decided" && s.checked === "", "a second key, pressed as the next question comes up, answers nothing", s); await sleep(300); await key("2"); await sleep(800); s = await now(); check(s.count === "2 of 8 decided", "and pressed again, it answers", s);
  await open(); await js(`${W}.focus(); ${opt(NO)}.focus(); true`); await key("1"); await sleep(800); const hit = (await now()).count; for (const k of ["keyDown", "keyUp"]) await cdp("Input.dispatchKeyEvent", { type: k, key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, modifiers: 2 }); await sleep(600); const up = (await now()).q; for (const k of ["keyDown", "keyUp"]) await cdp("Input.dispatchKeyEvent", { type: k, key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, modifiers: 2 }); await sleep(700);
  check(hit === "1 of 8 decided" && up === "Booking site launch decisions" && await js(`!${one(".sent")} && ${line(Q2)}.getAttribute("aria-expanded") === "true"`), "a number answers; Ctrl+Enter goes to the list and, with something open, to that and sends nothing", { hit, up, s: await now() });
  await open(); for (const t of [NO, "Nobody else, just me"]) { await press(await see(opt(t))); await sleep(800); } for (let i = 0; i < 3; i++) { await press(await see(one(".pane .opt"))); await sleep(800); } await press(await see(act("picks"))); await sleep(900);
  s = await js(`(() => { const d = ${D}, l = [...d.querySelectorAll(".board .ln")]; return { mine: d.querySelector(".mine-h")?.childNodes[0].textContent.trim(), seen: l.filter(e => !e.classList.contains("own")).length, after: d.querySelector(".end").getBoundingClientRect().top > d.querySelector(".board").getBoundingClientRect().bottom - 1, sends: d.querySelectorAll('[data-act="send"]').length }; })()`);
  check(/^\d you answered$/.test(s.mine) && s.seen === 3 && s.after && s.sends === 1, "on the list what they haven't chosen comes first, their own answers are one line, and Send is under it", s);

  // A note comes after the answer, when the card has already moved on by itself: it belongs to that answer, never to the question that came up
  const notes = () => js(`(() => { const w = ${W}, all = {}; for (const st of [w.localStorage, w.sessionStorage]) for (let i = 0; i < st.length; i++) { let v; try { v = JSON.parse(st.getItem(st.key(i))); } catch { continue; } for (const [k, a] of Object.entries(v?.a || {})) if (a?.note) all[k] = a.note; } return all; })()`);
  const noteLink = () => js(`${one('[data-act="note"]')}?.textContent || ""`), WORDS = "Tell the two who asked";
  for (const [width, height] of [[390, 844], [1280, 900]]) {
    await cdp("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width < 500 });
    await open(); await press(await at(opt(NO))); await sleep(1200); s = { up: (await now()).q, link: await over() };
    await press(await see(one('[data-act="note"]'))); await sleep(500); await type(WORDS); await sleep(250); s.notes = await notes(); s.q = (await now()).q;
    check(s.up === Q2 && JSON.stringify(s.notes) === JSON.stringify({ promised_date: WORDS }), `a note asked for a second after an answer goes to that answer (${width} wide)`, s);
    check(s.q === Q1 && s.link.includes(NO), `it stands beside the answer it is for, and its box opens at that answer's question (${width} wide)`, s);
    await sleep(500); await press(await see(act("next"))); await sleep(700); s = await now(); check(s.q === Q2 && s.count === "1 of 8 decided", `and Next goes back to the question that had come up (${width} wide)`, s);
    check((await noteLink()) === "", `a question without an answer has no note to add (${width} wide)`, await noteLink());
  }
  await open(); await press(await at(act("full"))); await sleep(900); if (!(await js(`${line(Q1)}.getAttribute("aria-expanded") === "true"`))) { await press(await see(line(Q1))); await sleep(700); }
  await press(await see(opt(NO))); await sleep(1200); s = { link: await noteLink(), other: await js(`${line(Q2)}.getAttribute("aria-expanded")`) };
  await press(await see(line(Q1))); await sleep(700); await press(await see(one('.ln.open [data-act="note"]'))); await sleep(600); await type(WORDS); await sleep(250); s.notes = await notes(); s.open = await js(`${line(Q1)}.getAttribute("aria-expanded")`);
  check(s.other === "true" && s.link === "" && s.open === "true" && JSON.stringify(s.notes) === JSON.stringify({ promised_date: WORDS }), "on the board an answer's note is on its own line", s);
  }
  ws.close();
} catch (e) { failed++; console.log("failed: " + (e.stack || e.message)); }
console.log(failed ? `${failed} failed` : "ok: a first try goes as it should");
process.exit(failed ? 1 : 0);
