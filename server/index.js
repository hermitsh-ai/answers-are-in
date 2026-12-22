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
import favicon from "../site/favicon.ico";
import favicon32 from "../site/favicon-32.png";
import touchIcon from "../site/apple-touch-icon.png";
import dirMain from "../docs/img/main-light.png";
import dirQuestion from "../directory/screenshots/1-question.png";
import dirNote from "../directory/screenshots/2-dark-note.png";
import dirRecord from "../directory/screenshots/4-record.png";
import dirRecordDecided from "../directory/next-edit/4-record-decided.png";
import mainLight from "../site/img/main-light.png";
import mainDark from "../site/img/main-dark.png";
import heroLight from "../site/img/hero-light.png";
import heroDark from "../site/img/hero-dark.png";
import loopLight from "../site/img/walkthrough-2-light.gif";
import loopDark from "../site/img/walkthrough-2-dark.gif";
import stillLight from "../site/img/walkthrough-2-still-light.png";
import stillDark from "../site/img/walkthrough-2-still-dark.png";
import { handle } from "./mcp.js";
import { prune } from "./rpc.js";

// The further pages and pictures, served by the shared route in rpc.js; the same list as server/files.mjs.
const files = {
  "/help": { body: help, type: "text/html; charset=utf-8" },
  "/favicon.ico": { body: favicon, type: "image/x-icon" },
  "/favicon-32.png": { body: favicon32, type: "image/png" },
  "/apple-touch-icon.png": { body: touchIcon, type: "image/png" },
  "/img/directory/main.png": { body: dirMain, type: "image/png" },
  "/img/directory/1-question.png": { body: dirQuestion, type: "image/png" },
  "/img/directory/2-dark-note.png": { body: dirNote, type: "image/png" },
  "/img/directory/4-record.png": { body: dirRecord, type: "image/png" },
  "/img/directory/4-record-decided.png": { body: dirRecordDecided, type: "image/png" },
  "/img/main-light.png": { body: mainLight, type: "image/png" },
  "/img/main-dark.png": { body: mainDark, type: "image/png" },
  "/img/hero-light.png": { body: heroLight, type: "image/png" },
  "/img/hero-dark.png": { body: heroDark, type: "image/png" },
  "/img/walkthrough-2-light.gif": { body: loopLight, type: "image/gif" },
  "/img/walkthrough-2-dark.gif": { body: loopDark, type: "image/gif" },
  "/img/walkthrough-2-still-light.png": { body: stillLight, type: "image/png" },
  "/img/walkthrough-2-still-dark.png": { body: stillDark, type: "image/png" }
};

export default {
  fetch: (request, env) => handle(request, { card, preview, previewData, landing, logo, og, llms, feedback, privacy, files }, env),
  scheduled: (controller, env, ctx) => ctx.waitUntil(prune(env, controller.scheduledTime))
};
