// The words a person reads on a page, for the tests that no sentence is lost when a page is rewritten: the head, scripts,
// styles and drawings left out, entities turned into their characters, one line per block, then sentences.
const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“", middot: "·", copy: "©", mdash: "—", ndash: "–", hellip: "…", times: "×" };
const BLOCK = /<\/?(p|li|ol|ul|h[1-6]|header|footer|main|nav|div|section|figure|figcaption|picture|br|button|code|span|b|label|td|th|tr)\b[^>]*>/gi;

export const pageText = html => html
  .replace(/<(head|script|style|svg)\b[\s\S]*?<\/\1>/gi, " ")
  .replace(BLOCK, "\n")
  .replace(/<[^>]+>/g, "")
  .replace(/&(#\d+|#x[0-9a-f]+|[a-z]+);/gi, (m, e) => e[0] !== "#" ? ENTITIES[e.toLowerCase()] ?? m : String.fromCodePoint(/^#x/i.test(e) ? parseInt(e.slice(2), 16) : Number(e.slice(1))))
  .split("\n").map(l => l.replace(/\s+/g, " ").trim()).filter(Boolean);

export const sentences = html => pageText(html).flatMap(l => l.split(/(?<=[.!?])\s+(?=[A-Z“"(])/)).filter(Boolean);
