// node directory/check.mjs: checks the submission pack against the portal's limits. Lengths come from the code
// blocks under each heading in README.md; screenshots must be PNG, at least 1000 px wide, three to five of them.
import { readFileSync, readdirSync } from "node:fs";

const dir = new URL("./", import.meta.url);
const pack = readFileSync(new URL("README.md", dir), "utf8").replace(/\r\n/g, "\n");
const block = heading => {
  const at = pack.indexOf(heading);
  if (at < 0) throw new Error(`no "${heading}" in README.md`);
  const m = pack.slice(at).match(/```\n([\s\S]*?)\n```/);
  return m[1];
};
let bad = 0;
const check = (ok, what) => { console.log(`${ok ? "ok  " : "FAIL"} ${what}`); if (!ok) bad++; };

for (const [heading, max] of [["**Server name**", 100], ["**One-liner**", 200], ["**Description**", 2000]]) {
  const n = block(heading).length;
  check(n <= max, `${heading.replaceAll("*", "")}: ${n} of ${max} characters`);
}

// The next edit's line and description fit too, and the description keeps what the submitted one promises: an answer is never the
// yes, what is kept and counted, who makes it, and that Anthropic doesn't
const [line, next] = [...pack.slice(pack.indexOf("**Next edit, the words:**")).matchAll(/ {2}```\n([\s\S]*?)\n {2}```/g)].map(m => m[1].replace(/^ {2}/gm, ""));
check(line.length <= 200 && next.length <= 2000, `the next edit: ${line.length} of 200 and ${next.length} of 2000 characters`);
for (const s of ["• Get a dated record of what you decided", "An answer on the card is never the go-ahead for sending, spending, publishing, deleting or signing", "No account and no sign-in.", "What is kept: a count of how many times each step happens, with nothing about who; and what you send through the feedback form, for up to a year.", "Made by hermitsh (Woods LLC).", "Not made or endorsed by Anthropic."]) check(next.includes(s), `the next description keeps: ${s.slice(0, 60)}`);

const shots = readdirSync(new URL("screenshots/", dir)).filter(f => f.endsWith(".png")).sort();
check(shots.length >= 3 && shots.length <= 5, `${shots.length} screenshots (3 to 5)`);
for (const f of shots) {
  const b = readFileSync(new URL(`screenshots/${f}`, dir));
  const png = b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  const w = b.readUInt32BE(16), h = b.readUInt32BE(20);
  check(png && w >= 1000, `${f}: ${png ? "PNG" : "not a PNG"}, ${w} x ${h}`);
  check(pack.includes("`" + f + "`"), `${f} has a paired prompt in README.md`);
}
console.log(bad ? `${bad} problem${bad === 1 ? "" : "s"}` : "ok: the pack fits the portal's limits");
process.exit(bad ? 1 : 0);
