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
import company from "../site/company.html";
import notFound from "../site/not-found.html";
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
import beforeLight from "../site/img/before-you-send-light.png";
import beforeDark from "../site/img/before-you-send-dark.png";
import og2 from "../site/og-2.png";
import og3 from "../site/og-3.png";
import before2Light from "../site/img/before-you-send-2-light.png";
import before2Dark from "../site/img/before-you-send-2-dark.png";
import dirQuestion3 from "../directory/next-edit/1-question-3.png";
import dirNote3 from "../directory/next-edit/2-dark-note-3.png";
import dirRecordDecided3 from "../directory/next-edit/4-record-decided-3.png";
import main4light from "../site/img/main-4-light.png";
import main4dark from "../site/img/main-4-dark.png";
import before3Light from "../site/img/before-you-send-3-light.png";
import before3Dark from "../site/img/before-you-send-3-dark.png";
import og5 from "../site/og-5.png";
import main5light from "../site/img/main-5-light.png";
import main5dark from "../site/img/main-5-dark.png";
import before4Light from "../site/img/before-you-send-4-light.png";
import before4Dark from "../site/img/before-you-send-4-dark.png";
import og6 from "../site/og-6.png";
import survey1Light from "../site/img/survey-1-light.webp";
import survey1Dark from "../site/img/survey-1-dark.webp";
import survey2Light from "../site/img/survey-2-light.webp";
import survey2Light2x from "../site/img/survey-2-light-2x.webp";
import cardChat1Light from "../site/img/card-chat-1-light.webp";
import cardChat1Dark from "../site/img/card-chat-1-dark.webp";
import cardChat2Light from "../site/img/card-chat-2-light.webp";
import cardChat2Dark from "../site/img/card-chat-2-dark.webp";
import cardChat3Light from "../site/img/card-chat-3-light.webp";
import cardChat3Dark from "../site/img/card-chat-3-dark.webp";
import survey2Dark from "../site/img/survey-2-dark.webp";
import survey2Dark2x from "../site/img/survey-2-dark-2x.webp";
import best1Light from "../site/img/best-1-light.webp";
import best1Light2x from "../site/img/best-1-light-2x.webp";
import best1Dark from "../site/img/best-1-dark.webp";
import best1Dark2x from "../site/img/best-1-dark-2x.webp";
import bestPhone1Light from "../site/img/best-phone-1-light.webp";
import bestPhone1Dark from "../site/img/best-phone-1-dark.webp";
import board1Light from "../site/img/board-1-light.png";
import board1Dark from "../site/img/board-1-dark.png";
import board1Light2x from "../site/img/board-1-light-2x.png";
import board1Dark2x from "../site/img/board-1-dark-2x.png";
import phone1Light from "../site/img/phone-1-light.png";
import phone1Dark from "../site/img/phone-1-dark.png";
import done1Light from "../site/img/done-1-light.png";
import done1Dark from "../site/img/done-1-dark.png";
import main6light from "../site/img/main-6-light.png";
import main6dark from "../site/img/main-6-dark.png";
import og7 from "../site/og-7.png";
import og8 from "../site/og-8.png";
import og9 from "../site/og-9.png";
import og10 from "../site/og-10.png";
import sent1Light from "../site/img/sent-1-light.png";
import sent1Dark from "../site/img/sent-1-dark.png";
import dirBoard2 from "../docs/img/board-2-light.png";
import dirQuestion7 from "../docs/img/main-7-light.png";
import dirDarkNote7 from "../directory/next-edit/3-dark-note-7.png";
import dirPostmark2 from "../directory/next-edit/4-postmark-record-2.png";
import dirBoard1 from "../docs/img/board-1-light.png";
import dirQuestion6 from "../docs/img/main-6-light.png";
import dirDarkNote6 from "../directory/next-edit/3-dark-note-2026-12-23.png";
import dirPostmark from "../directory/next-edit/4-postmark-record.png";
import postReport from "../site/img/post/report-to-card.png";
import postReport2 from "../site/img/post/report-to-card-2.png";
import postReport3 from "../site/img/post/report-to-card-3.png";
import postPile from "../site/img/post/pile-to-card.png";
import dirAgents1 from "../docs/img/main-4-light.png";
import dirAgents2 from "../directory/next-edit/2-check-by-agent.png";
import dirAgents3 from "../directory/next-edit/3-dark-note-by-agent.png";
import dirAgents4 from "../directory/next-edit/4-record-by-agent.png";
import dirMain3 from "../docs/img/main-3-light.png";
import main3light from "../site/img/main-3-light.png";
import main3dark from "../site/img/main-3-dark.png";
import dirMain2 from "../docs/img/main-2-light.png";
import dirQuestion2 from "../directory/next-edit/1-question-2.png";
import dirNote2 from "../directory/next-edit/2-dark-note-2.png";
import dirRecordDecided2 from "../directory/next-edit/4-record-decided-2.png";
import main2light from "../site/img/main-2-light.png";
import main2dark from "../site/img/main-2-dark.png";
import hero2light from "../site/img/hero-2-light.png";
import hero2dark from "../site/img/hero-2-dark.png";
import loop3light from "../site/img/walkthrough-3-light.gif";
import loop3dark from "../site/img/walkthrough-3-dark.gif";
import still3light from "../site/img/walkthrough-3-still-light.png";
import still3dark from "../site/img/walkthrough-3-still-dark.png";
import { handle } from "./mcp.js";
import { prune } from "./rpc.js";

// The further pages and pictures, served by the shared route in rpc.js; the same list as server/files.mjs.
const files = {
  "/help": { body: help, type: "text/html; charset=utf-8" },
  "/for-your-company": { body: company, type: "text/html; charset=utf-8" },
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
  "/img/walkthrough-2-still-dark.png": { body: stillDark, type: "image/png" },
  "/img/before-you-send-light.png": { body: beforeLight, type: "image/png" },
  "/img/before-you-send-dark.png": { body: beforeDark, type: "image/png" },
  "/og-2.png": { body: og2, type: "image/png" },
  "/og-3.png": { body: og3, type: "image/png" },
  "/img/before-you-send-2-light.png": { body: before2Light, type: "image/png" },
  "/img/before-you-send-2-dark.png": { body: before2Dark, type: "image/png" },
  "/img/directory/1-question-3.png": { body: dirQuestion3, type: "image/png" },
  "/img/directory/2-dark-note-3.png": { body: dirNote3, type: "image/png" },
  "/img/directory/4-record-decided-3.png": { body: dirRecordDecided3, type: "image/png" },
  "/img/main-4-light.png": { body: main4light, type: "image/png" },
  "/img/main-4-dark.png": { body: main4dark, type: "image/png" },
  "/img/before-you-send-3-light.png": { body: before3Light, type: "image/png" },
  "/img/before-you-send-3-dark.png": { body: before3Dark, type: "image/png" },
  "/og-5.png": { body: og5, type: "image/png" },
  "/img/main-5-light.png": { body: main5light, type: "image/png" },
  "/img/main-5-dark.png": { body: main5dark, type: "image/png" },
  "/img/before-you-send-4-light.png": { body: before4Light, type: "image/png" },
  "/img/before-you-send-4-dark.png": { body: before4Dark, type: "image/png" },
  "/og-6.png": { body: og6, type: "image/png" },
  "/img/survey-1-light.webp": { body: survey1Light, type: "image/webp" },
  "/img/survey-1-dark.webp": { body: survey1Dark, type: "image/webp" },
  "/img/card-chat-1-light.webp": { body: cardChat1Light, type: "image/webp" },
  "/img/card-chat-1-dark.webp": { body: cardChat1Dark, type: "image/webp" },
  "/img/card-chat-2-light.webp": { body: cardChat2Light, type: "image/webp" },
  "/img/card-chat-2-dark.webp": { body: cardChat2Dark, type: "image/webp" },
  "/img/card-chat-3-light.webp": { body: cardChat3Light, type: "image/webp" },
  "/img/card-chat-3-dark.webp": { body: cardChat3Dark, type: "image/webp" },
  "/img/survey-2-light.webp": { body: survey2Light, type: "image/webp" },
  "/img/survey-2-light-2x.webp": { body: survey2Light2x, type: "image/webp" },
  "/img/survey-2-dark.webp": { body: survey2Dark, type: "image/webp" },
  "/img/survey-2-dark-2x.webp": { body: survey2Dark2x, type: "image/webp" },
  "/img/best-1-light.webp": { body: best1Light, type: "image/webp" },
  "/img/best-1-light-2x.webp": { body: best1Light2x, type: "image/webp" },
  "/img/best-1-dark.webp": { body: best1Dark, type: "image/webp" },
  "/img/best-1-dark-2x.webp": { body: best1Dark2x, type: "image/webp" },
  "/img/best-phone-1-light.webp": { body: bestPhone1Light, type: "image/webp" },
  "/img/best-phone-1-dark.webp": { body: bestPhone1Dark, type: "image/webp" },
  "/img/board-1-light.png": { body: board1Light, type: "image/png" },
  "/img/board-1-dark.png": { body: board1Dark, type: "image/png" },
  "/img/board-1-light-2x.png": { body: board1Light2x, type: "image/png" },
  "/img/board-1-dark-2x.png": { body: board1Dark2x, type: "image/png" },
  "/img/phone-1-light.png": { body: phone1Light, type: "image/png" },
  "/img/phone-1-dark.png": { body: phone1Dark, type: "image/png" },
  "/img/done-1-light.png": { body: done1Light, type: "image/png" },
  "/img/done-1-dark.png": { body: done1Dark, type: "image/png" },
  "/img/main-6-light.png": { body: main6light, type: "image/png" },
  "/img/main-6-dark.png": { body: main6dark, type: "image/png" },
  "/og-7.png": { body: og7, type: "image/png" },
  "/og-8.png": { body: og8, type: "image/png" },
  "/og-9.png": { body: og9, type: "image/png" },
  "/og-10.png": { body: og10, type: "image/png" },
  "/img/sent-1-light.png": { body: sent1Light, type: "image/png" },
  "/img/sent-1-dark.png": { body: sent1Dark, type: "image/png" },
  "/img/directory/board-2.png": { body: dirBoard2, type: "image/png" },
  "/img/directory/2-question-7.png": { body: dirQuestion7, type: "image/png" },
  "/img/directory/3-dark-note-7.png": { body: dirDarkNote7, type: "image/png" },
  "/img/directory/4-postmark-record-2.png": { body: dirPostmark2, type: "image/png" },
  "/img/directory/board-1.png": { body: dirBoard1, type: "image/png" },
  "/img/directory/2-question-6.png": { body: dirQuestion6, type: "image/png" },
  "/img/directory/3-dark-note-6.png": { body: dirDarkNote6, type: "image/png" },
  "/img/directory/4-postmark-record.png": { body: dirPostmark, type: "image/png" },
  "/img/post/report-to-card.png": { body: postReport, type: "image/png" },
  "/img/post/report-to-card-2.png": { body: postReport2, type: "image/png" },
  "/img/post/report-to-card-3.png": { body: postReport3, type: "image/png" },
  "/img/post/pile-to-card.png": { body: postPile, type: "image/png" },
  "/img/directory/main-4.png": { body: dirAgents1, type: "image/png" },
  "/img/directory/2-check-by-agent.png": { body: dirAgents2, type: "image/png" },
  "/img/directory/3-dark-note-by-agent.png": { body: dirAgents3, type: "image/png" },
  "/img/directory/4-record-by-agent.png": { body: dirAgents4, type: "image/png" },
  "/img/directory/main-3.png": { body: dirMain3, type: "image/png" },
  "/img/main-3-light.png": { body: main3light, type: "image/png" },
  "/img/main-3-dark.png": { body: main3dark, type: "image/png" },
  "/img/directory/main-2.png": { body: dirMain2, type: "image/png" },
  "/img/directory/1-question-2.png": { body: dirQuestion2, type: "image/png" },
  "/img/directory/2-dark-note-2.png": { body: dirNote2, type: "image/png" },
  "/img/directory/4-record-decided-2.png": { body: dirRecordDecided2, type: "image/png" },
  "/img/main-2-light.png": { body: main2light, type: "image/png" },
  "/img/main-2-dark.png": { body: main2dark, type: "image/png" },
  "/img/hero-2-light.png": { body: hero2light, type: "image/png" },
  "/img/hero-2-dark.png": { body: hero2dark, type: "image/png" },
  "/img/walkthrough-3-light.gif": { body: loop3light, type: "image/gif" },
  "/img/walkthrough-3-dark.gif": { body: loop3dark, type: "image/gif" },
  "/img/walkthrough-3-still-light.png": { body: still3light, type: "image/png" },
  "/img/walkthrough-3-still-dark.png": { body: still3dark, type: "image/png" }
};

export default {
  fetch: (request, env) => handle(request, { card, preview, previewData, landing, logo, og, llms, feedback, privacy, notFound, files }, env),
  scheduled: (controller, env, ctx) => ctx.waitUntil(prune(env, controller.scheduledTime))
};
