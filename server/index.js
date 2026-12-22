// The Worker: hands each request to mcp.js with the card's page and the pages that introduce it, bundled as text.
// Once a day it also deletes feedback older than a year (rpc.js, prune).
import card from "../card/card.html";
import preview from "../card/preview.html";
import previewData from "../card/preview-data.js";
import landing from "../site/landing.html";
import logo from "../site/logo.svg";
import og from "../site/og.png";
import llms from "../site/llms.txt";
import feedback from "../site/feedback.html";
import privacy from "../site/privacy.html";
import help from "../site/help.html";
import { handle } from "./mcp.js";
import { prune } from "./rpc.js";

// The further pages and pictures, served by the shared route in rpc.js; the same list as server/files.mjs.
const files = {
  "/help": { body: help, type: "text/html; charset=utf-8" }
};

export default {
  fetch: (request, env) => handle(request, { card, preview, previewData, landing, logo, og, llms, feedback, privacy, files }, env),
  scheduled: (controller, env, ctx) => ctx.waitUntil(prune(env, controller.scheduledTime))
};
