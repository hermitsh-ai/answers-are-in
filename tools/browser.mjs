// A headless Edge or Chrome for the checks in this folder, with a profile folder of its own in the temp folder. It is stopped with everything it
// started when the check ends, fails, takes too long or is stopped with Ctrl+C. A check killed outright can't do that itself, so a small watcher,
// this file run with --watch, waits beside it: when the check is gone and the profile folder is still there, the watcher stops that browser.
// Only processes with that profile folder in their command line are ever stopped. Set BROWSER to the browser's path if it is somewhere else.
import { execFileSync, spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { fileURLToPath } from "node:url";

const WIN = process.platform === "win32", pause = ms => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
const using = profile => {
  const list = WIN ? execFileSync("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", "Get-CimInstance Win32_Process | ForEach-Object { [string]$_.ProcessId + ' ' + $_.CommandLine }"], { encoding: "utf8", maxBuffer: 64 << 20, windowsHide: true })
    : execFileSync("ps", ["-eo", "pid=,args="], { encoding: "utf8", maxBuffer: 64 << 20 });
  return list.split(/\r?\n/).map(l => l.trim().match(/^(\d+) (.*)$/)).filter(m => m && m[2].includes("--user-data-dir=") && m[2].toLowerCase().includes(basename(profile).toLowerCase())).map(m => Number(m[1]));
};
const kill = pid => { try { if (WIN) execFileSync("taskkill", ["/PID", String(pid), "/T", "/F"], { stdio: "ignore", windowsHide: true }); else process.kill(pid, "SIGKILL"); } catch {} };
function end(profile, pid) {
  if (pid) kill(pid);
  for (const other of using(profile)) kill(other);
  for (let i = 0; i < 20; i++) { try { rmSync(profile, { recursive: true, force: true }); break; } catch { pause(250); } }
}

// name: how the profile folder begins, so that a leftover says whose it is. minutes: how long the whole check may take
export function browser(name, { args = [], minutes = 6 } = {}) {
  const exe = [process.env.BROWSER, "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "C:/Program Files/Microsoft/Edge/Application/msedge.exe", "/usr/bin/google-chrome", "/usr/bin/chromium", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"].find(p => p && existsSync(p));
  if (!exe) { console.log("No Edge or Chrome found."); process.exit(1); }
  const profile = mkdtempSync(join(tmpdir(), name));
  const proc = spawn(exe, ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "--no-first-run", ...args, "about:blank"], { stdio: "ignore" });
  spawn(process.execPath, [fileURLToPath(import.meta.url), "--watch", String(process.pid), profile], { stdio: "ignore", detached: true, windowsHide: true }).unref();
  let over = false;
  const stop = () => { if (!over) { over = true; end(profile, proc.pid); } };
  process.on("exit", stop);
  for (const signal of ["SIGINT", "SIGTERM", "SIGHUP", "SIGBREAK"]) process.on(signal, () => process.exit(130));
  // Said out loud: without its browser a check would wait for ever, or end without a word. Edge starts itself anew and its first process ends, so
  // it is the browser's port that is asked, not that process
  let missed = 0;
  setInterval(async () => {
    let port; try { port = readFileSync(join(profile, "DevToolsActivePort"), "utf8").split("\n")[0]; } catch { return; }
    try { await (await fetch(`http://127.0.0.1:${port}/json/version`, { signal: AbortSignal.timeout(4000) })).text(); missed = 0; } catch { missed++; }
    if (missed >= 3 && !over) { console.log("failed: something stopped this check's browser"); process.exit(1); }
  }, 3000).unref();
  setTimeout(() => { console.log(`failed: not done after ${minutes} minutes`); process.exit(1); }, minutes * 60000).unref();
  return { profile, stop };
}

if (process.argv[2] === "--watch") {
  const [, , , check, profile] = process.argv, alive = pid => { try { process.kill(Number(pid), 0); return true; } catch { return false; } };
  const look = setInterval(() => {
    if (!existsSync(profile)) return clearInterval(look);
    if (!alive(check)) { clearInterval(look); pause(1500); if (existsSync(profile)) end(profile); }
  }, 1000);
}
