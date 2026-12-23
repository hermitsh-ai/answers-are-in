// The plumbing every hermitsh card connector shares: MCP over HTTP (JSON-RPC 2.0, one JSON answer per POST),
// one tool, one card, and a few static pages. No sessions, no storage, no logs. This file is the same in
// each connector's repository; what differs is in mcp.js.

import TAGS from "./tags.json" with { type: "json" };

const CARD_MIME = "text/html;profile=mcp-app";
const PROTOCOLS = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];
const HEADERS = { "access-control-allow-origin": "*", "x-content-type-options": "nosniff", "cache-control": "no-store" };

export const isObj = v => !!v && typeof v === "object" && !Array.isArray(v);
/** One line of plain text: control characters, line breaks and direction marks become spaces. What the person
 *  sees on the card is then exactly what the card later sends into the chat in their name. */
// Compatibility forms are folded together first; then everything invisible goes: controls, format and direction
// marks, unassigned and private-use characters, lone surrogates, variation selectors, and the blank letters that draw
// as empty space.
const UNSEEN = /[\p{Cc}\p{Cf}\p{Cs}\p{Co}\p{Cn}\p{Zl}\p{Zp}\u034f\u115f\u1160\u17b4\u17b5\u180b-\u180f\u2800\u3164\ufe00-\ufe0f\uffa0\u{e0100}-\u{e01ef}]+/gu;
// The same, keeping line breaks: for words a person typed in a box.
const UNSEEN_KEEP_LINES = /[\p{Cf}\p{Cs}\p{Co}\p{Cn}\u0000-\u0009\u000b\u000c\u000e-\u001f\u007f-\u009f\u034f\u115f\u1160\u2800\u3164\ufe00-\ufe0f\uffa0]+/gu;
export const one = v => typeof v === "string" ? v.normalize("NFKC").replace(UNSEEN, " ").replace(/\s+/g, " ").trim() : "";
export const text = v => one(v) !== "";
export const cut = (v, n) => one(v).slice(0, n);
/** An id that is safe as a key anywhere: a string that fits the pattern and isn't a name every object has. */
export const safeId = (v, pattern) => typeof v === "string" && pattern.test(v) && !["__proto__", "constructor", "prototype"].includes(v);
/** The first few problems, and how many more there were. */
export const some = (list, n = 12) => list.length > n ? [...list.slice(0, n), `and ${list.length - n} more`] : list;

// How a chat app should frame the card: with a border, in the chat first, full screen on request.
const UI = { prefersBorder: true, availableDisplayModes: ["inline", "fullscreen"], preferredDisplayMode: "inline" };
const ok = (id, result) => ({ jsonrpc: "2.0", id, result });
const fail = (id, code, message) => ({ jsonrpc: "2.0", id, error: { code, message } });
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...HEADERS, "content-type": "application/json" } });
const plain = (body, status, extra = {}) => new Response(body, { status, headers: { ...HEADERS, "content-type": "text/plain; charset=utf-8", ...extra } });
// The pages load nothing from anywhere else, and only this site may frame them (the preview frames the card).
const CSP = "default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'unsafe-inline'; img-src 'self' data:; frame-src 'self'; frame-ancestors 'self'; base-uri 'none'; form-action 'none'";
const page = (body, type) => new Response(body, { headers: { "content-type": type, "x-content-type-options": "nosniff", "cache-control": "public, max-age=300", "referrer-policy": "no-referrer", "content-security-policy": CSP } });
const fixed = (body, type) => new Response(body, { headers: { "content-type": type, "x-content-type-options": "nosniff", "cache-control": "public, max-age=86400", "referrer-policy": "no-referrer", "content-security-policy": "default-src 'none'" } });

/** One JSON-RPC message in, its answer out (or null for a notification). */
export function answer(msg, s) {
  if (!isObj(msg) || msg.jsonrpc !== "2.0" || typeof msg.method !== "string") return fail(null, -32600, "Not a JSON-RPC request.");
  if (msg.id === undefined) return null;
  if (!(typeof msg.id === "string" && msg.id.length <= 256) && !(typeof msg.id === "number" && Number.isFinite(msg.id))) return fail(null, -32600, "A request's id must be a short string or a number.");
  const p = isObj(msg.params) ? msg.params : {};
  switch (msg.method) {
    case "initialize":
      return ok(msg.id, {
        protocolVersion: PROTOCOLS.includes(p.protocolVersion) ? p.protocolVersion : PROTOCOLS[0],
        capabilities: { tools: {}, resources: {} },
        serverInfo: s.info,
        instructions: s.instructions
      });
    case "ping":
      return ok(msg.id, {});
    case "tools/list":
      return ok(msg.id, { tools: [s.tool] });
    case "tools/call":
      if (p.name !== s.tool.name) return fail(msg.id, -32602, `There is no tool named ${cut(p.name, 60) || "that"}. The one tool here is ${s.tool.name}.`);
      return ok(msg.id, s.call(p.arguments));
    case "resources/list":
      return ok(msg.id, { resources: [{ uri: s.cardUri, name: s.cardName, mimeType: CARD_MIME, _meta: { ui: UI } }] });
    case "resources/templates/list":
      return ok(msg.id, { resourceTemplates: [] });
    case "resources/read":
      if (typeof p.uri !== "string" || !p.uri.startsWith(s.uriPrefix)) return fail(msg.id, -32002, "There is no such resource.");
      return ok(msg.id, { contents: [{ uri: p.uri, mimeType: CARD_MIME, text: s.assets.card, _meta: { ui: UI } }] });
    case "prompts/list":
      return ok(msg.id, { prompts: [] });
    default:
      return fail(msg.id, -32601, `Method not found: ${cut(msg.method, 60)}`);
  }
}

// ── feedback: the one thing here that is kept ──
// A page with a short form, a human check, and a table to put what people send in. The connector itself still
// keeps nothing: this is only what someone chooses to type into the form.
const KINDS = ["broke", "confusing", "idea", "liked"];
const FEEDBACK_CSP = "default-src 'none'; script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com; style-src 'unsafe-inline'; img-src 'self' data:; frame-src https://challenges.cloudflare.com; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'";

// The feedback table is shared by every hermitsh tool, and the form is open to anyone: at most this many messages a day
// go in, counted across all of them from midnight UTC. The limit is part of the save, one statement after the person
// check, so messages that arrive together can't all slip under it. Past it the form says so and points to the support
// address.
export const FEEDBACK_DAY_MAX = 200;
async function feedback(request, s, env) {
  if (!env?.FEEDBACK || !env?.TURNSTILE_SECRET) return json({ ok: false, error: "Feedback isn't set up here." }, 503);
  const raw = await read(request, 8000);
  if (raw === null) return json({ ok: false, error: "That is too long." }, 413);
  let b;
  try { b = JSON.parse(raw); } catch { return json({ ok: false, error: "That didn't arrive in one piece. Try again." }, 400); }
  const words = typeof b?.text === "string" ? b.text.replace(UNSEEN_KEEP_LINES, " ").trim().slice(0, 2000) : "";
  const kind = KINDS.includes(b?.kind) ? b.kind : "";
  const contact = cut(b?.contact, 120);
  if (!kind) return json({ ok: false, error: "Choose what kind of feedback it is." }, 400);
  if (words.length < 3) return json({ ok: false, error: "Write a few words first." }, 400);
  if (typeof b?.token !== "string" || !b.token || b.token.length > 4000) return json({ ok: false, error: "Tick the box that shows you're a person." }, 400);
  let human = false;
  try {
    const check = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ secret: env.TURNSTILE_SECRET, response: b.token }) });
    human = (await check.json())?.success === true;
  } catch {}
  if (!human) return json({ ok: false, error: "The check that you're a person didn't pass. Try it again." }, 403);
  let saved;
  const now = Date.now();
  try { saved = await env.FEEDBACK.prepare("INSERT INTO feedback (app, kind, text, contact, at) SELECT ?, ?, ?, ?, ? WHERE (SELECT COUNT(*) FROM feedback WHERE at >= ?) < ?").bind(s.info.name, kind, words, contact, now, now - (now % 86400000), FEEDBACK_DAY_MAX).run(); }
  catch { return json({ ok: false, error: "That couldn't be saved just now. Try again in a minute." }, 500); }
  if (saved?.meta?.changes === 0) return json({ ok: false, error: "Your message wasn't sent: this form has taken all it can today. Write to support@hermitsh.ai, or try again tomorrow." }, 429);
  return json({ ok: true });
}

/** Feedback is kept for up to a year. A daily cron calls this; it clears the whole shared table, every app's rows,
 *  so whichever Worker runs it first keeps the promise for all of them. Returns how many rows went. */
export const KEEP_FEEDBACK_MS = 365 * 24 * 60 * 60 * 1000;
export async function prune(env, now = Date.now()) {
  if (!env?.FEEDBACK) return 0;
  const r = await env.FEEDBACK.prepare("DELETE FROM feedback WHERE at < ?").bind(now - KEEP_FEEDBACK_MS).run();
  return r?.meta?.changes ?? 0;
}

/** Reads a request's body up to a limit, whatever its content-length says. Null when it is larger. */
async function read(request, max) {
  if (Number(request.headers.get("content-length") || 0) > max) return null;
  const reader = request.body?.getReader();
  if (!reader) return "";
  const parts = [];
  let n = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    n += value.length;
    if (n > max) { try { await reader.cancel(); } catch {} return null; }
    parts.push(value);
  }
  const all = new Uint8Array(n);
  let at = 0;
  for (const part of parts) { all.set(part, at); at += part.length; }
  return new TextDecoder().decode(all);
}

// ── counts: how many people get how far, with nothing about who they are ──
// Each count is written to Workers Analytics Engine, which keeps it three months:
//   blob1  the step: view, preview, privacy, feedback, add, add-tried, custom, start, tour, preview-tour (a person's
//          browser), initialize, card (Claude). add is the main button: the app's page in Claude's connectors directory
//          when it has one, else Claude's add dialog; add-tried, the same button pressed at the end of a finished try;
//          custom, the add dialog as the second way, once there is a listing; tour, an app's own page that shows it before
//          and after; preview-tour, the preview opened from there.
//   blob2  for a browser step, the full name of the public site the person came from ("news.example.com"),
//          "direct" when there was no referrer, or "other" when it was not a public web site: another scheme
//          (file:, android-app:), a name without a dot, a numeric address in any form, or a private name such as
//          .local, .internal or .corp. Never the path or query. Empty for Claude's steps.
//          The zone sends strict-origin-when-cross-origin on every page (over the Worker's own no-referrer), so a
//          press of /add or /start on this site's own page records this site's name; from elsewhere, that site's.
//   blob3  for a browser step, the label on the link that brought the person (see labelOf below): a label from
//          hermitsh's list, "other" for anything else after ?via=, or "none". Claude's steps have no blob3.
// No address, no browser details, no text from a request. Without the EVENTS binding (tests, local runs) nothing
// is written.
export const STEPS = ["view", "preview", "privacy", "feedback", "add", "add-tried", "custom", "start", "initialize", "card", "tour", "preview-tour"];
export function count(env, step, from = "", label) {
  if (!STEPS.includes(step)) return;
  try { env?.EVENTS?.writeDataPoint({ blobs: label === undefined ? [step, from] : [step, from, label], doubles: [1], indexes: [step] }); } catch {}
}

// Labels on links: a link hermitsh puts in another place ends in ?via= and a short label naming that place, from
// hermitsh's list (tags.json, the same file in every app). Read once from the address asked for: the first via only,
// 1 to 16 letters, digits or hyphens, lower-cased, then matched whole against the list. From then on only the list's
// own string is used, so nothing a person typed goes into a count, a page or a link. "none" when there is no via,
// "other" for anything else. It is carried only by the pages' own links (fill's {{VIA}}): no cookie, no storage, and
// never into an address that goes to Claude.
const LABELS = Object.freeze(TAGS.filter(t => typeof t === "string" && /^[a-z0-9-]{1,16}$/.test(t)));
export function labelOf(url) {
  const v = url.searchParams.get("via");
  if (v === null) return "none";
  if (!/^[A-Za-z0-9-]{1,16}$/.test(v)) return "other";
  const low = v.toLowerCase();
  return LABELS.find(t => t === low) ?? "other";
}

// A person's browser opening a page: a GET that asks for HTML, not a crawler, a tool, a link preview or a prefetch.
// The user agent is only looked at here, never kept.
// "bot" but not Cubot phones; Slack and Telegram's link fetchers but not their in-app browsers, which are people.
// A user agent that carries a web address is a program that names its owner, never a browser.
const NOT_A_PERSON = /(?<!cu)bot|crawl|spider|slurp|scrap|curl|wget|python|node|undici|deno|java\/|go-http|okhttp|axios|libwww|httpclient|ruby|php|perl|postman|insomnia|httpie|headless|phantom|puppeteer|playwright|selenium|lighthouse|preview|monitor|uptime|pingdom|litellm|-user\b|facebookexternalhit|meta-external|embedly|whatsapp\/|slack-imgproxy|google-inspectiontool|googleother|mediapartners-google|censys|nmap|zgrab|masscan|ia_archiver|https?:\/\//i;
export function isPerson(request) {
  if (request.method !== "GET") return false;
  const h = request.headers;
  if (!(h.get("accept") || "").includes("text/html")) return false;
  const agent = h.get("user-agent") || "";
  if (!agent || NOT_A_PERSON.test(agent)) return false;
  if (/prefetch|prerender/i.test([h.get("sec-purpose"), h.get("purpose"), h.get("x-purpose"), h.get("x-moz")].join(" "))) return false;
  const dest = h.get("sec-fetch-dest");
  return !dest || dest === "document";
}
/** Where a person came from: a public site's full name, "direct", or "other" (see blob2 above). */
const PRIVATE_NAME = /\.(local|localhost|internal|intranet|lan|home|corp|private|test|arpa)$/;
export function cameFrom(request) {
  const r = request.headers.get("referer");
  if (!r) return "direct";
  let u;
  try { u = new URL(r); } catch { return "other"; }
  if (u.protocol !== "http:" && u.protocol !== "https:") return "other";
  const host = u.hostname.toLowerCase().replace(/\.$/, "");
  // A dotted name of letters, digits and hyphens whose last label starts with a letter: that rules out every
  // numeric address, however it is written, since the URL parser turns those into dotted numbers or [v6].
  if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(host) || host.length > 100) return "other";
  if (!/\.[a-z][a-z0-9-]*$/.test(host) || PRIVATE_NAME.test(host)) return "other";
  return host;
}
const seen = (env, request, step, label) => { if (isPerson(request)) count(env, step, cameFrom(request), label); };

/** Claude's "add custom connector" dialog with this connector's name and address filled in. */
export const addLink = (title, origin) => `https://claude.ai/customize/connectors?modal=add-custom-connector&connectorName=${encodeURIComponent(title)}&connectorUrl=${encodeURIComponent(origin + "/mcp")}`;
/** A new Claude chat with the first message typed. Not documented by Anthropic, so the pages always show the text too. */
export const startLink = prompt => `https://claude.ai/new?q=${encodeURIComponent(prompt)}`;
const html = v => String(v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const away = to => new Response(null, { status: 302, headers: { location: to, "cache-control": "no-store", "referrer-policy": "no-referrer", "x-content-type-options": "nosniff" } });

/** The connector's whole surface: /mcp, and the pages that introduce it. */
export async function serve(request, s, env) {
  try {
    const url = new URL(request.url);
    const path = url.pathname;
    const label = labelOf(url);
    if (path.replace(/\/+$/, "") !== "/mcp") {
      if (path === "/feedback" && request.method === "POST") return feedback(request, s, env);
      if (request.method !== "GET" && request.method !== "HEAD") return plain("Not found", 404);
      if (path === "/feedback" && s.assets.feedback) seen(env, request, "feedback", label);
      if (path === "/feedback" && s.assets.feedback) return new Response(s.assets.feedback.replaceAll("{{SITEKEY}}", env?.FEEDBACK_SITEKEY || ""), { headers: { "content-type": "text/html; charset=utf-8", "x-content-type-options": "nosniff", "cache-control": "no-store", "referrer-policy": "no-referrer", "content-security-policy": FEEDBACK_CSP } });
      const a = s.assets;
      const fill = t => t.replaceAll("{{ORIGIN}}", url.origin).replaceAll("{{ADD_LINK}}", html(addLink(s.info.title, url.origin))).replaceAll("{{FIRST_PROMPT}}", html(s.firstPrompt || "")).replaceAll("{{VIA}}", LABELS.includes(label) ? "?via=" + label : "").replaceAll("{{AND_VIA}}", LABELS.includes(label) ? "&amp;via=" + label : "");
      if (path === "/" && a.landing) seen(env, request, "view", label);
      if (path === "/" && a.landing) return page(fill(a.landing), "text/html; charset=utf-8");
      // The buttons go through here so each press is counted, then on to Claude: Add to Claude to the app's page in Claude's
      // connectors directory when it has one (s.listing), else to the add dialog; /add/custom always to the add dialog.
      // /add/tried is the same button at the end of a finished try, on the preview, counted as its own step.
      if (path === "/add" || path === "/add/tried") { seen(env, request, path === "/add" ? "add" : "add-tried", label); return away(s.listing || addLink(s.info.title, url.origin)); }
      if (path === "/add/custom") { seen(env, request, "custom", label); return away(addLink(s.info.title, url.origin)); }
      if (path === "/start" && s.firstPrompt) { seen(env, request, "start", label); return away(startLink(s.firstPrompt)); }
      // /preview?from=tour is the same preview, opened from the app's tour page, counted as its own step.
      if (path === "/preview" && a.preview) { seen(env, request, url.searchParams.get("from") === "tour" ? "preview-tour" : "preview", label); return page(fill(a.preview), "text/html; charset=utf-8"); }
      if (path === "/privacy" && a.privacy) { seen(env, request, "privacy", label); return page(a.privacy, "text/html; charset=utf-8"); }
      if (path === "/card.html") return page(a.card, "text/html; charset=utf-8");
      if (path === "/preview-data.js" && a.previewData) return page(a.previewData, "text/javascript; charset=utf-8");
      if (path === "/logo.svg" && a.logo) return page(a.logo, "image/svg+xml");
      // The picture link previews show (og:image), 1280 x 640: one fixed file, kept a day, with a closed content policy.
      if (path === "/og.png" && a.og) return fixed(a.og, "image/png");
      // An app's own further pages and pictures (assets.files: path -> { body, type }). A page is filled in like the main
      // page and gets the pages' headers; anything else is a fixed file, kept a day, that can run nothing. Counted only when it names a step.
      const file = a.files && Object.hasOwn(a.files, path) ? a.files[path] : null;
      if (file?.step) seen(env, request, file.step, label);
      if (file) return file.type.startsWith("text/html") ? page(fill(file.body), file.type) : fixed(file.body, file.type);
      // For crawlers and for assistants reading about the tool before they use it.
      if (path === "/llms.txt" && a.llms) return page(a.llms.replaceAll("{{ORIGIN}}", url.origin), "text/plain; charset=utf-8");
      if (path === "/robots.txt") return page(`User-agent: *\nAllow: /\nDisallow: /mcp\nDisallow: /add\nDisallow: /start\n\nSitemap: ${url.origin}/sitemap.xml\n`, "text/plain; charset=utf-8");
      if (path === "/sitemap.xml") return page(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${url.origin}/</loc></url>\n  <url><loc>${url.origin}/preview</loc></url>\n  <url><loc>${url.origin}/privacy</loc></url>\n${Object.entries(a.files || {}).filter(([, f]) => f.type.startsWith("text/html")).map(([p]) => `  <url><loc>${url.origin}${p}</loc></url>\n`).join("")}</urlset>\n`, "application/xml; charset=utf-8");
      return plain("Not found", 404);
    }
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: { ...HEADERS, "access-control-allow-methods": "POST, OPTIONS", "access-control-allow-headers": "*", "access-control-max-age": "86400" } });
    if (request.method !== "POST") return plain("Send MCP requests with POST.", 405, { allow: "POST, OPTIONS" });
    const raw = await read(request, s.maxBytes);
    if (raw === null) return json(fail(null, -32600, "That is too large."), 413);
    let body;
    try { body = JSON.parse(raw); } catch { return json(fail(null, -32700, "That isn't JSON."), 400); }
    if (Array.isArray(body)) return json(fail(null, -32600, "Batches are not supported. Send one request at a time."), 400);
    const out = answer(body, s);
    if (body?.method === "initialize" && out?.result) count(env, "initialize");
    if (body?.method === "tools/call" && out?.result && !out.result.isError) count(env, "card");
    return out ? json(out) : new Response(null, { status: 202, headers: HEADERS });
  } catch {
    return json(fail(null, -32603, "Something went wrong on this server, not in your request. Send the same request once more."), 500);
  }
}
