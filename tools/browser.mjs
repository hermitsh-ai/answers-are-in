// A headless Edge or Chrome for the checks in this folder, with a profile folder of its own in the temp folder. It is stopped with everything it
// started when the check ends, fails, takes too long or is stopped with Ctrl+C. A check killed outright can't do that itself, so a small watcher,
// this file run with --watch, waits beside it: when the check is gone and the profile folder is still there, the watcher stops that browser.
// A browser is only ever found by its profile folder in its own command line, and stopped in the same moment. No process number is kept to be
// used later: the system gives a number out again once its process has ended. Set BROWSER to the browser's path if it is somewhere else.
// node tools/browser.mjs --try checks all of this, in half a minute.
import { execFileSync, spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const WIN = process.platform === "win32", ME = fileURLToPath(import.meta.url), pause = ms => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
// One of these folders, and nothing else, may be stopped and deleted: right in the temp folder, with a name mkdtemp made for a check
const isOurs = profile => /^answers-[a-z-]+-[A-Za-z0-9]{6}$/.test(basename(profile)) && resolve(dirname(profile)) === resolve(tmpdir());
// The processes with this folder in their command line: how many there are, or, with stop, stopped as they are found. null when the list of
// processes can't be read: then nothing is stopped
function holding(profile, stop) { try { return found(profile, stop); } catch { return null; } }
function found(profile, stop) {
  const name = basename(profile);
  if (WIN) {
    const seen = `@(Get-CimInstance Win32_Process | Where-Object { $_.ProcessId -ne $PID -and $_.Name -notmatch '^(powershell|node)' -and $_.CommandLine -and $_.CommandLine.Contains('--user-data-dir=') -and $_.CommandLine.Contains('${name}') })`;
    const n = parseInt(execFileSync("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", `$ErrorActionPreference = 'Stop'; $l = ${seen}; ${stop ? "$l | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }; " : ""}$l.Count`], { encoding: "utf8", windowsHide: true, stdio: ["ignore", "pipe", "ignore"] }), 10);
    return Number.isInteger(n) ? n : null;
  }
  const list = execFileSync("ps", ["-eo", "pid=,args="], { encoding: "utf8", maxBuffer: 64 << 20 }).split("\n").map(l => l.trim().match(/^(\d+) (.*)$/)).filter(m => m && m[2].includes("--user-data-dir=") && m[2].includes(name));
  if (stop) for (const [, pid] of list) { try { process.kill(Number(pid), "SIGKILL"); } catch {} }
  return list.length;
}
function end(profile) {
  if (!isOurs(profile)) return;
  let left = null; for (let i = 0; i < 3 && (left = holding(profile, true)); i++) pause(300);
  if (left === null) return console.log(`The list of processes couldn't be read, so nothing was stopped. This check's browser may still be running, with its folder ${profile}`);
  for (let i = 0; i < 20; i++) { try { rmSync(profile, { recursive: true, force: true }); break; } catch { pause(250); } }
}

// name: how the profile folder begins, "answers-" first, so that a leftover says whose it is. minutes: how long the whole check may take
export function browser(name, { args = [], minutes = 6 } = {}) {
  const exe = [process.env.BROWSER, "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "C:/Program Files/Microsoft/Edge/Application/msedge.exe", "/usr/bin/google-chrome", "/usr/bin/chromium", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"].find(p => p && existsSync(p));
  if (!exe) { console.log("No Edge or Chrome found."); process.exit(1); }
  const profile = mkdtempSync(join(tmpdir(), name));
  if (!isOurs(profile)) { rmSync(profile, { recursive: true }); throw new Error(`not a name for a check's folder: ${name}`); }
  // Without that switch Edge starts itself anew and its first process ends at once. With it, that process is this check's own child, and Windows
  // ends it with the check, even one that is killed
  spawn(exe, ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "--no-first-run", "--edge-skip-compat-layer-relaunch", ...args, "about:blank"], { stdio: "ignore" });
  spawn(process.execPath, [ME, "--watch", String(process.pid), profile], { stdio: "ignore", detached: true, windowsHide: true }).unref();
  let over = false;
  const stop = () => { if (!over) { over = true; end(profile); } };
  process.on("exit", stop);
  for (const signal of ["SIGINT", "SIGTERM", "SIGHUP", "SIGBREAK"]) process.on(signal, () => process.exit(130));
  // Said out loud: without its browser a check would wait for ever, or end without a word. The browser's own port is asked whether it is there
  let missed = 0;
  setInterval(async () => {
    let port; try { port = readFileSync(join(profile, "DevToolsActivePort"), "utf8").split("\n")[0]; } catch { return; }
    try { await (await fetch(`http://127.0.0.1:${port}/json/version`, { signal: AbortSignal.timeout(4000) })).text(); missed = 0; } catch { missed++; }
    if (missed >= 3 && !over) { console.log("failed: something stopped this check's browser"); process.exit(1); }
  }, 3000).unref();
  setTimeout(() => { console.log(`failed: not done after ${minutes} minutes`); process.exit(1); }, minutes * 60000).unref();
  return { profile, stop };
}

const [, , how, check, folder] = process.argv, direct = process.argv[1] && resolve(process.argv[1]) === resolve(ME);
if (direct && how === "--watch" && isOurs(folder)) {
  // The check's number is only looked at, never stopped
  const alive = pid => { try { process.kill(Number(pid), 0); return true; } catch (e) { return e.code === "EPERM"; } };
  const look = setInterval(() => {
    if (!existsSync(folder)) return clearInterval(look);
    if (!alive(check)) { clearInterval(look); pause(1500); if (existsSync(folder)) end(folder); }
  }, 1000);
}
if (direct && how === "--hold") { const { profile } = browser("answers-try-"); console.log(profile); process.stdin.on("end", () => process.exit(0)).resume(); }
if (direct && how === "--try") {
  let failed = 0; const say = (ok, what) => { if (!ok) failed++; console.log(`${ok ? "ok  " : "FAIL"}  ${what}`); }, wait = ms => new Promise(r => setTimeout(r, ms));
  const hold = (env = process.env) => new Promise(done => { const p = spawn(process.execPath, [ME, "--hold"], { stdio: ["pipe", "pipe", "ignore"], env }); p.stdout.once("data", d => done({ p, profile: String(d).trim() })); });
  const until = async (f, s) => { for (let i = 0; i < s * 2; i++) { if (f()) return true; await wait(500); } return f(); };
  const [a, b] = await Promise.all([hold(), hold()]), other = spawn(process.execPath, ["-e", "setInterval(() => {}, 1000)", a.profile], { stdio: "ignore" });
  await wait(5000); const were = [holding(a.profile), holding(b.profile)]; say(were.every(n => n > 1), `two checks, each with its own browser (${were.join(" and ")} processes)`);
  a.p.stdin.end(); await new Promise(r => a.p.once("exit", r));
  say(holding(a.profile) === 0 && !existsSync(a.profile), "a check that ends takes its browser and its folder with it");
  // Its helpers come and go by themselves, so it is asked, not counted
  const answers = async profile => { try { return (await fetch(`http://127.0.0.1:${readFileSync(join(profile, "DevToolsActivePort"), "utf8").split("\n")[0]}/json/version`, { signal: AbortSignal.timeout(4000) })).ok; } catch { return false; } };
  say(await answers(b.profile) && b.p.exitCode === null, "the other check's browser is untouched, and still answers");
  say(other.exitCode === null && other.signalCode === null, "and so is another program that only names the first folder");
  b.p.kill("SIGKILL"); await until(() => !existsSync(b.profile), 15);
  say(!existsSync(b.profile) && holding(b.profile) === 0, "a check killed outright: the watcher stops its browser and clears its folder");
  // One that can't reach the program that lists processes
  const c = await hold({ ...Object.fromEntries(Object.entries(process.env).filter(([k]) => k.toUpperCase() !== "PATH")), PATH: "" }); let told = ""; c.p.stdout.on("data", d => { told += d; });
  await wait(4000); const ran = holding(c.profile); c.p.stdin.end(); await new Promise(r => c.p.once("close", r)); await wait(3500);
  // Windows ends that browser with its check, so what is looked at is the folder, the other program and what was said
  say(ran > 1 && existsSync(c.profile) && other.exitCode === null && other.signalCode === null && told.includes("nothing was stopped") && c.p.exitCode === 0, "when the list of processes can't be read, nothing is stopped or deleted, and it says so");
  end(c.profile); say(holding(c.profile) === 0 && !existsSync(c.profile), "and once it can be read again, what was left is cleared");
  const strange = [join(tmpdir(), `answers-try-kept-${process.pid}`), join(mkdtempSync(join(tmpdir(), "kept-")), "answers-try-Abc123")];
  for (const f of strange) { mkdirSync(f, { recursive: true }); writeFileSync(join(f, "a.txt"), "kept"); spawn(process.execPath, [ME, "--watch", "999999", f], { stdio: "ignore" }); }
  await wait(4000); say(strange.every(f => existsSync(join(f, "a.txt"))), "a folder that isn't a check's own, by name or by place, is never deleted");
  other.kill(); rmSync(strange[0], { recursive: true }); rmSync(dirname(strange[1]), { recursive: true });
  console.log(failed ? `${failed} failed` : "ok: only a check's own browser is ever stopped"); process.exit(failed ? 1 : 0);
}
