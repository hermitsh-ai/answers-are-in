// node server/test.mjs — speaks MCP to the connector without deploying it.
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { handle, CARD_URI } from "./mcp.js";

const card = readFileSync(new URL("../card/card.html", import.meta.url), "utf8");
let id = 0;
const rpc = async (method, params) => {
  const r = await handle(new Request("https://x/mcp", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: ++id, method, params }) }), card);
  return (await r.json());
};

const init = await rpc("initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "t", version: "1" } });
assert.equal(init.result.protocolVersion, "2025-06-18");
assert.match(init.result.instructions, /Answers are in:/);

const note = await handle(new Request("https://x/mcp", { method: "POST", body: JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }) }), card);
assert.equal(note.status, 202);

const tools = await rpc("tools/list");
assert.equal(tools.result.tools[0].name, "ask");
assert.equal(tools.result.tools[0]._meta.ui.resourceUri, CARD_URI);

const page = await rpc("resources/read", { uri: CARD_URI });
assert.equal(page.result.contents[0].mimeType, "text/html;profile=mcp-app");
assert.ok(page.result.contents[0].text.startsWith("<!DOCTYPE html>"));

const good = await rpc("tools/call", { name: "ask", arguments: { title: "T", sections: [{ title: "S", qs: [
  { id: "a", q: "A?", o: ["x", { t: "y", pick: 1 }, "Other"] },
  { id: "a", q: "again?", o: ["x", "y"] },
  { id: "b", q: "B?", o: ["only one"] },
  { id: "c", q: "C?", free: 1 } ] }] } });
assert.equal(good.result.isError, undefined);
assert.deepEqual(good.result.structuredContent.survey.sections[0].qs.map(q => q.id), ["a", "c"]);
assert.equal(good.result.structuredContent.survey.sections[0].qs[0].o.length, 2);
assert.match(good.result.content[0].text, /showing 2 questions/);
assert.match(good.result.content[0].text, /used twice/);

const bad = await rpc("tools/call", { name: "ask", arguments: { title: "T", sections: [] } });
assert.equal(bad.result.isError, true);
assert.equal((await rpc("tools/call", { name: "nope" })).error.code, -32602);
assert.equal((await rpc("nope")).error.code, -32601);
assert.equal((await handle(new Request("https://x/mcp"), card)).status, 405);
assert.equal((await handle(new Request("https://x/mcp", { method: "POST", body: "{" }), card)).status, 400);
console.log("ok: the connector answers as it should");
