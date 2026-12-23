// node tools/quick-taps.mjs — checks in a real browser, with real mouse presses, that the card keeps what a person gives it. It
// runs the connector in this process and a headless Edge or Chrome, and plays the sample at /preview at phone width:
// - a quick person, who answers the next question as soon as it appears, is heard, at every speed;
// - the second half of a double tap, on the same spot of a screen that has just changed, does nothing and says so;
// - a quick correction of the last answer, landing on Send as the check list comes up, sends nothing and says so;
// - a question with no answer stands out on the check list and above Send;
// - a box says when it is nearly full and when it is full, and nothing typed is cut without a word;
// - after a reload the answers are still there, and after sending, a reload starts afresh.
// Exits 1 on any failure.
import { execFileSync, spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";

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
const profile = mkdtempSync(join(tmpdir(), "answers-quick-taps-"));
const exe = ["C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "C:/Program Files/Microsoft/Edge/Application/msedge.exe", "/usr/bin/google-chrome", "/usr/bin/chromium", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"].find(existsSync);
if (!exe) { console.log("No Edge or Chrome found."); process.exit(1); }
const proc = spawn(exe, ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "--no-first-run", "about:blank"], { stdio: "ignore" });
const ours = () => process.platform !== "win32" ? [] : execFileSync("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", "Get-CimInstance Win32_Process | ForEach-Object { [string]$_.ProcessId + ' ' + $_.CommandLine }"], { encoding: "utf8", maxBuffer: 64 << 20 }).split(/\r?\n/).map(l => l.trim().match(/^(\d+) (.*)$/)).filter(m => m && m[2].toLowerCase().includes(profile.toLowerCase())).map(m => m[1]);
const stop = () => {
  for (const pid of [String(proc.pid), ...ours()]) { try { if (process.platform === "win32") execFileSync("taskkill", ["/PID", pid, "/T", "/F"], { stdio: "ignore" }); else process.kill(Number(pid)); } catch {} }
  for (let i = 0; i < 20; i++) { try { rmSync(profile, { recursive: true, force: true }); break; } catch { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 250); } }
};
process.on("exit", stop);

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
  const see = () => js(`(() => { const d = ${card}; return { count: d.querySelector(".count")?.textContent, q: d.querySelector("h2")?.textContent, on: [...d.querySelectorAll('.opt[aria-checked="true"]')].map(o => o.dataset.opt).join(), quick: d.querySelector(".quick")?.textContent || "", gaps: d.querySelector(".gaps")?.textContent || "", red: d.querySelectorAll(".rowb .gap").length, sent: !!d.querySelector(".sent") }; })()`);
  const open = async (fresh = true) => {
    if (fresh) { await cdp("Storage.clearDataForOrigin", { origin, storageTypes: "local_storage" }); await js("sessionStorage.clear(); true").catch(() => {}); }
    await cdp("Page.navigate", { url: origin + "/preview" });
    for (let i = 0; i < 100; i++) { if (await js(`!!${act("next")}`).catch(() => false)) break; await sleep(100); }
    await sleep(900); await js(`document.querySelector("iframe").scrollIntoView({ block: "start" }); true`); await sleep(300); lastAt = 0;
  };
  const check = (ok, what, seen) => { if (!ok) failed++; console.log(`${ok ? "ok  " : "FAIL"}  ${what}${ok ? "" : ": " + JSON.stringify(seen)}`); };
  const origin = `http://127.0.0.1:${server.address().port}`;
  await cdp("Page.navigate", { url: origin + "/preview" }); await sleep(800);

  // The next question's third choice sits where the first one's first choice was; its last choice is somewhere else
  const FIRST = "No, nobody has been promised a date", NEXT = "A client", AWAY = "Both my business partner and a client";
  for (const [wait, to] of [[0, AWAY], [60, AWAY], [170, NEXT], [170, AWAY], [300, NEXT], [600, NEXT]]) {
    await open(); await press(await at(opt(FIRST)));
    for (let i = 0; i < 100 && !(await at(opt(to))); i++) await sleep(10);
    await sleep(wait); await press(await at(opt(to))); await sleep(700);
    const s = await see(); check(s.count === "2 of 8 answered", `a quick answer ${wait} ms after the next question appears, ${to === NEXT ? "on the same spot" : "somewhere else"}, is counted`, s);
  }
  for (const gap of [90, 180, 320, 390]) {        // the card's own limit is 450 ms, and a press takes a moment to arrive
    await open(); const p = await at(opt(FIRST)); await press(p); await sleep(gap); await press(p); await sleep(500);
    const s = await see(); check(s.count === "1 of 8 answered" && s.q === "Who else has to agree before the site goes live?" && s.on === "", `a double tap ${gap} ms apart answers one question, not two`, s);
    if (gap > 380) check(s.quick === "That second tap didn't count. Tap again.", "and the second tap says it didn't count", s);
  }
  await open(); const picks = await at(act("picks")); await press(picks); await sleep(120); await press(picks); await sleep(250);
  let s = await see(); check(s.count === "6 of 8 answered" && !s.sent && s.q === "Booking site launch decisions", "a double tap on Claude's picks opens nothing and sends nothing", s);
  check(s.red === 2 && s.gaps === "2 questions have no answer yet. They go as not answered.", "the two with no answer stand out, on their lines and above Send", s);
  await sleep(500); await press(await at(act("send"))); await sleep(900); s = await see(); check(s.sent, "and Send, pressed on its own, sends", s);

  // The check list comes up by itself 300 ms after an answer. A second press meant for another answer can land where Send is
  const EARLY = "That tap didn't count: this list had only just come up. Check it, then tap again.", LAST = "The new price at once";
  const line = q => `[...${card}.querySelectorAll(".rowb")].find(r => r.textContent.includes(${JSON.stringify(q)}))`;
  const correct = async (first, ms, what) => {
    await press(await at(opt(first))); const t = Date.now(); let send = null;
    while (Date.now() - t < ms || !send) { await sleep(5); send = await at(act("send")); } // where Send is by then
    await press(send); await sleep(150); const s = await see(); check(!s.sent && s.quick === EARLY, `${what}, then a press on Send ${ms} ms later, sends nothing and says so`, s);
  };
  const toLast = async () => { await press(await at(act("picks"))); await sleep(900); };
  endsOnChoices = true;
  for (const ms of [320, 420, 600, 800]) {
    await open(); for (const o of [FIRST, NEXT, "Move all bookings, back to 2019", "90 days after launch", "The home page with the big photo", "Remove the 31 posts", "5 bookings a month"]) { await press(await at(opt(o))); await sleep(700); }
    await correct(LAST, ms, "the last question answered");
  }
  await sleep(1000); await press(await at(act("send"))); await sleep(900); s = await see(); check(s.sent, "and Send, pressed once the list has been up for a second, sends", s);
  endsOnChoices = false;
  for (const ms of [320, 420, 600, 800]) {
    await open(); await toLast(); await press(await at(line("What should current customers pay after launch?"))); await sleep(700);
    await correct(LAST, ms, "an answer changed from the list");
  }
  await sleep(1000); await press(await at(act("send"))); await sleep(900); s = await see(); check(s.sent, "and a second later Send sends", s);
  // The link on the list that takes Claude's picks waits too
  await open(); await press(await at(`${card}.querySelector(".rev")`)); await sleep(80);
  const link = await at(act("picks")); if (link) await press(link); await sleep(150); s = await see(); check(!!link && s.count === "0 of 8 answered" && s.quick === EARLY, "Claude's picks, pressed as the list comes up, takes none and says so", s);
  await sleep(900); await press(await at(act("picks"))); await sleep(400); s = await see(); check(s.count === "6 of 8 answered", "and a second later it takes them", s);
  await open(); await toLast(); await js(`${act("send")}.focus(); true`); // a key press has no spot and is never left out
  await cdp("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, text: "\r" }); await cdp("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 }); await sleep(900); s = await see(); check(s.sent, "Send by the Enter key sends", s);

  await open(); await press(await at(opt("Other"))); await sleep(300);
  const box = `${card}.querySelector("[data-other]")`, room = `${card}.querySelector(".room").textContent`, type = async n => { await js(`${box}.focus(); true`); await cdp("Input.insertText", { text: "x".repeat(n) }); await sleep(150); };
  await type(1200); check((await js(room)) === "", "plenty of room, and nothing said", await js(room));
  await type(150); check((await js(room)) === "150 characters left", "nearly full, and it says so", await js(room));
  await type(400); check((await js(`${box}.value.length`)) === 1500 && (await js(room)) === "This box is full at 1,500 characters. Anything after that isn't in it: put the rest in the chat.", "full, and it says what isn't in it", [await js(`${box}.value.length`), await js(room)]);

  await open(); await press(await at(opt(FIRST))); await sleep(800); await press(await at(opt(NEXT))); await sleep(800);
  await open(false); s = await see(); check(s.count === "2 of 8 answered", "after a reload, the two answers are still there", s);
  await press(await at(act("picks"))); await sleep(700); await press(await at(act("send"))); await sleep(1500); await open(false); s = await see();
  check(s.count === "0 of 8 answered", "after sending, a reload starts afresh", s);
  ws.close();
} catch (e) { failed++; console.log("failed: " + (e.stack || e.message)); }
console.log(failed ? `${failed} failed` : "ok: the card keeps what a person gives it");
process.exit(failed ? 1 : 0);
