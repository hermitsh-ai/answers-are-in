// node server/local.mjs [port] — runs the connector on this machine, with no Cloudflare and nothing to install.
// The pages, the card's preview and /mcp all work. The feedback form answers "isn't set up here", as it has no
// database or human check; to try that end to end, use `npx wrangler dev`.
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { handle } from "./mcp.js";
import { files } from "./files.mjs";

const file = p => readFileSync(new URL(p, import.meta.url), "utf8");
const assets = () => ({ card: file("../card/card.html"), preview: file("../card/preview.html"), previewData: file("../card/preview-data.js"), landing: file("../site/landing.html"), logo: file("../site/logo.svg"), og: readFileSync(new URL("../site/og.png", import.meta.url)), llms: file("../site/llms.txt"), feedback: file("../site/feedback.html"), privacy: file("../site/privacy.html"), files: files() });
const port = Number(process.argv[2]) || 8787;

createServer(async (req, res) => {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const body = req.method === "GET" || req.method === "HEAD" ? undefined : Buffer.concat(chunks);
  // The files are read on every request, so an edit shows on the next reload.
  const out = await handle(new Request(`http://127.0.0.1:${port}${req.url}`, { method: req.method, headers: req.headers, body }), assets(), {});
  res.writeHead(out.status, Object.fromEntries(out.headers));
  res.end(Buffer.from(await out.arrayBuffer()));
}).listen(port, "127.0.0.1", () => console.log(`Answers Are In is on http://127.0.0.1:${port} (connector at /mcp, preview at /preview)`));
