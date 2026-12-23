// node tools/last-screen.mjs — checks in a real browser the card's last screen, after the answers are handed to the chat.
// It runs the connector in this process and a headless Edge or Chrome, opens the stand-in chat at /preview?lab at phone
// width, light and dark, and sends: with Claude's picks for all; with one of its five decisions left to talk about; and with all
// five left to talk about. Each question must read as one line of words, question then answer, and the postmark must say
// "Decided" when all are, how many when some are, and be absent when none are; shown, legible and inside the card. Exits 1 on
// any failure. On the board before it, the count must be out of as many questions as its lanes hold, with the box to
// write in under a heading of its own, "In your words", and outside the count on every screen.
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
const server = createServer(async (req, res) => {
  const assets = { card: text("card/card.html"), preview: text("card/preview.html"), previewData: text("tools/offsite-data.js"), landing: text("site/landing.html"), logo: text("site/logo.svg"), og: read("site/og.png"), privacy: text("site/privacy.html"), files: files() };
  const out = await handle(new Request(`http://127.0.0.1:${server.address().port}${req.url}`, { method: req.method, headers: req.headers }), assets, {});
  res.writeHead(out.status, Object.fromEntries(out.headers)); res.end(Buffer.from(await out.arrayBuffer()));
});
await new Promise(r => server.listen(0, "127.0.0.1", r));

// A browser of its own, stopped by its own profile folder when this ends
const profile = mkdtempSync(join(tmpdir(), "answers-last-screen-"));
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
  await cdp("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 3, mobile: true });
  const card = `document.querySelector("iframe").contentDocument`;

  const CASES = { "Claude's picks for all": [0, "Decided"], "one left to talk about": [1, "4 of 5 decided"], "all left to talk about": [5, null] };
  for (const dark of [false, true]) for (const [what, [talk, want]] of Object.entries(CASES)) {
    // The card keeps answers in the browser, so each case starts from none
    await cdp("Storage.clearDataForOrigin", { origin: `http://127.0.0.1:${server.address().port}`, storageTypes: "local_storage" });
    await cdp("Page.navigate", { url: `http://127.0.0.1:${server.address().port}/preview?lab&last=${Date.now()}` });
    for (let i = 0; i < 100; i++) { if (await js(`!!document.querySelector("iframe")?.contentDocument?.querySelector("[data-act]")`).catch(() => false)) break; await sleep(100); }
    await js(`document.getElementById("t-phone").click(); true`);
    if (dark) { await js(`document.getElementById("t-dark").click(); true`); await sleep(400); }
    await sleep(2000);   // the stand-in chat hands the card its questions after it loads
    // Leave the first n questions to talk about, one at a time, then Claude's picks for the rest, then send
    for (let i = 0; i < talk; i++) {
      const ok = await js(`(() => { const b = [...${card}.querySelectorAll(".opt")].find(b => b.dataset.opt === "Let's talk about it"); if (!b) return false; b.click(); return true; })()`);
      if (!ok) throw new Error("no way to leave question " + (i + 1) + " to talk about");
      await sleep(600);
    }
    if (talk < 5) { await js(`(() => { const b = ${card}.querySelector('[data-act="picks"]'); b?.click(); return !!b; })()`); await sleep(700); }
    await js(`(() => { if (!${card}.querySelector('[data-act="send"]')) ${card}.querySelector(".ticks .rev")?.click(); return true; })()`); await sleep(500);
    const check = await js(`(() => {
      const d = ${card}, lists = [...d.querySelectorAll(".board .lane")].map(r => r.querySelectorAll(".ln").length);
      return { count: d.querySelector(".count").textContent, lists, own: d.querySelector(".lane.own .lane-h")?.textContent, last: [...d.querySelectorAll(".board .rowb .a")].pop().textContent, ticks: d.querySelectorAll(".ticks [data-tick]").length };
    })()`);
    const agree = /^\d of 5 decided$/.test(check.count) && check.lists.pop() === 1 && check.lists.reduce((a, b) => a + b) === 5 && check.own === "In your words" && check.last === "Left blank" && check.ticks === 5;
    if (!agree) failed++;
    console.log(`${agree ? "ok  " : "FAIL"}  ${dark ? "dark" : "light"}, ${what}: the check screen counts what it lists (${JSON.stringify(check)})`);
    await js(`${card}.querySelector('[data-act="send"]').click(); true`); await sleep(1200);
    const got = await js(`(() => {
      const d = ${card}, pane = d.querySelector(".pane.sent"); if (!pane) return { problem: "no last screen" };
      const rows = [...pane.querySelectorAll(".rowb")].map(r => { const q = r.querySelector(".q"), a = r.querySelector(".a"); return { inline: getComputedStyle(q).display === "inline" && getComputedStyle(a).display === "inline", words: (q.textContent + " " + a.textContent).replace(/\\s+/g, " ").trim() }; });
      const st = pane.querySelectorAll(".post"); if (st.length > 1) return { problem: st.length + " postmarks" };
      const el = st[0]; if (!el) return { rows, stamp: null };
      el.scrollIntoView({ block: "nearest" });
      const cs = getComputedStyle(el), r = el.getBoundingClientRect(), view = d.documentElement.clientHeight, width = d.documentElement.clientWidth;
      const rgb = c => (c.match(/[\\d.]+/g) || []).slice(0, 3).map(Number), lum = c => { const [a, b, g] = rgb(c).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * a + .7152 * b + .0722 * g; };
      let bg = "rgb(255, 255, 255)"; for (let n = el; n; n = n.parentElement) { const b = getComputedStyle(n).backgroundColor; if (b && b !== "rgba(0, 0, 0, 0)" && b !== "transparent") { bg = b; break; } }
      const [hi, lo] = [lum(cs.color), lum(bg)].sort((x, y) => y - x);
      const w = el.querySelector(".w"), title = pane.querySelector("h2"), range = d.createRange(); range.selectNodeContents(title); const over = [...range.getClientRects()].some(t => t.right > r.left + 4 && t.top < r.bottom - 4 && t.bottom > r.top + 4);
      return { rows, over, dated: /, .*\\d/.test(el.getAttribute("aria-label")), stamp: el.getAttribute("aria-label").split(",")[0], shown: cs.display !== "none" && cs.visibility === "visible" && r.height > 0, inside: r.top >= 0 && r.bottom <= view + 1 && r.left >= 0 && r.right <= width + 1, contrast: +((hi + .05) / (lo + .05)).toFixed(1), size: +(parseFloat(getComputedStyle(w).fontSize) * w.getScreenCTM().a / Math.cos(7 * Math.PI / 180)).toFixed(1) };
    })()`);
    const lines = got.rows || [];
    const ok = !got.problem && lines.length >= 5 && lines.every(l => l.inline && /[?:.!] \S/.test(l.words)) && got.stamp === want && (want === null || (got.shown && got.inside && got.dated && !got.over && got.contrast >= 4.5 && got.size >= 12));
    if (!ok) failed++;
    console.log(`${ok ? "ok  " : "FAIL"}  ${dark ? "dark" : "light"}, ${what}: ${got.problem || `stamp ${JSON.stringify(got.stamp)}${got.stamp ? `, shown ${got.shown}, inside ${got.inside}, ${got.size}px, contrast ${got.contrast}:1` : ""}; ${lines.filter(l => l.inline).length} of ${lines.length} decisions on one line, the first: "${lines[0]?.words}"`}`);
  }
} finally {
  server.close(); stop();
}
console.log(failed ? `${failed} failed` : "ok: the last screen says each decision in one line and stamps what was decided");
process.exit(failed ? 1 : 0);
