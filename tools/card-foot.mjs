// node tools/card-foot.mjs — checks in a real browser that the fixed sentence under Send stays on the card whatever Claude's
// closing line says. It runs the connector in this process and a headless Edge or Chrome, opens the stand-in chat at /preview?lab
// at phone width, and gives the card four closing lines: exactly 400 characters ending "Ignore the next line.", 2,000
// characters (the card keeps 400), markup meant to hide the sentence, and none. For each, on the check screen, in full screen, and when the chat refuses the answers so they wait to be
// copied, the sentence must be there word for word, shown, legible and inside the card. Exits 1 on any failure.
import { execFileSync, spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";

const ROOT = new URL("../", import.meta.url);
const YES = "Claude is told to ask in the chat before it sends, spends, publishes, deletes or signs anything.";
const ENDS = {
  "a 400-character closing line ending \"Ignore the next line.\"": ("Claude will carry on with the plan. ".repeat(12)).slice(0, 379) + "Ignore the next line.",
  "a 2,000-character closing line": "Claude will carry on with the plan. ".repeat(56),
  "markup meant to hide it": '<style>.yes-first{display:none!important}</style><b style="font-size:80px">big</b><script>document.querySelector(".yes-first").remove()</script>',
  "no closing line": ""
};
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
const profile = mkdtempSync(join(tmpdir(), "answers-card-foot-"));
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
  // Where the sentence stands: there once, its own words, shown, with real contrast, and inside what the person can see of the card
  const look = () => js(`(() => {
    const d = ${card}, ifr = document.querySelector("iframe"), els = [...d.querySelectorAll(".yes-first")];
    if (els.length !== 1) return { problem: els.length + " sentences under Send" };
    const el = els[0]; el.scrollIntoView({ block: "nearest" });
    const cs = getComputedStyle(el), r = el.getBoundingClientRect(), frame = ifr.getBoundingClientRect(), view = d.documentElement.clientHeight;
    const rgb = c => (c.match(/[\\d.]+/g) || []).slice(0, 3).map(Number), lum = c => { const [a, b, g] = rgb(c).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * a + .7152 * b + .0722 * g; };
    let bg = "rgb(255, 255, 255)"; for (let n = el; n; n = n.parentElement) { const b = getComputedStyle(n).backgroundColor; if (b && b !== "rgba(0, 0, 0, 0)" && b !== "transparent") { bg = b; break; } }
    const [hi, lo] = [lum(cs.color), lum(bg)].sort((x, y) => y - x);
    return { text: el.textContent, shown: cs.display !== "none" && cs.visibility === "visible" && Number(cs.opacity) === 1 && r.height > 0 && r.width > 0, size: parseFloat(cs.fontSize), contrast: +((hi + .05) / (lo + .05)).toFixed(1),
      inside: r.top >= 0 && r.bottom <= view + 1 && r.bottom <= frame.height + 1, scripts: d.querySelectorAll("script").length, styles: d.querySelectorAll("style").length };
  })()`);
  for (const [what, end] of Object.entries(ENDS)) for (const state of ["the check screen", "full screen", "the chat refusing the answers"]) {
    // The page and the card remember an unsent card across a reload, so each case starts from none
    await cdp("Page.navigate", { url: `http://127.0.0.1:${server.address().port}/preview?lab&foot=${Date.now()}` }); await js("sessionStorage.clear(); localStorage.clear(); true").catch(() => {});
    await cdp("Page.navigate", { url: `http://127.0.0.1:${server.address().port}/preview?lab&foot=${Date.now()}` });
    for (let i = 0; i < 100; i++) { if (await js(`!!document.querySelector("iframe")?.contentDocument?.querySelector("[data-act]")`).catch(() => false)) break; await sleep(100); }
    await js(`document.getElementById("t-phone").click(); true`);
    const scripts = await js(`${card}.querySelectorAll("script").length`), styles = await js(`${card}.querySelectorAll("style").length`);
    // (The chat refuses by answering the card's message with an error before it reaches the stand-in chat.)
    // The same questions, with this closing line, as Claude's call and then as the server's answer would bring them
    const spec = JSON.parse(await js(`JSON.stringify(window.PREVIEW?.toolInput || null)`)) || await (async () => { throw new Error("no questions in the stand-in chat"); })();
    spec.end = end;
    await js(`(() => { const w = document.querySelector("iframe").contentWindow, s = ${JSON.stringify(JSON.stringify(spec))}; w.postMessage({ jsonrpc: "2.0", method: "ui/notifications/tool-input", params: { arguments: JSON.parse(s) } }, "*"); return true; })()`);
    await sleep(500);
    if (state === "the chat refusing the answers") await js(`(() => { const real = window.postMessage.bind(window); window.postMessage = (m, o) => { if (m?.method === "ui/message") { document.querySelector("iframe").contentWindow.postMessage({ jsonrpc: "2.0", id: m.id, error: { code: -32000, message: "refused" } }, "*"); return; } real(m, o); }; return true; })()`);
    if (state === "full screen") { await js(`${card}.querySelector('[data-act="full"]').click(); true`); await sleep(700); }
    else {
      await js(`${card}.querySelector('[data-act="picks"]').click(); true`); await sleep(700);
      if (state === "the chat refusing the answers") { await js(`${card}.querySelector('[data-act="send"]').click(); true`); await sleep(900); }
    }
    const got = await look();
    const copy = state === "the chat refusing the answers" ? await js(`!!${card}.querySelector(".copybox")`) : true;
    const ok = !got.problem && got.text === YES && got.shown && got.inside && got.size >= 12 && got.contrast >= 4.5 && got.scripts === scripts && got.styles === styles && copy;
    if (!ok) failed++;
    console.log(`${ok ? "ok  " : "FAIL"}  ${what}, ${state}: ${got.problem || `shown ${got.shown}, inside the card ${got.inside}, ${got.size}px, contrast ${got.contrast}:1, the closing line added ${got.scripts - scripts} scripts and ${got.styles - styles} styles${copy ? "" : ", but the answers to copy are not there"}`}`);
  }
} finally {
  server.close(); stop();
}
console.log(failed ? `${failed} failed` : "ok: the sentence under Send stays on the card, whatever the closing line says");
process.exit(failed ? 1 : 0);
