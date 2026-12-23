// The app's further pages and pictures, served by the shared route in rpc.js (assets.files): read from disk here for
// server/local.mjs and server/test.mjs. server/index.js bundles the same files for the Worker; the tests check the two
// lists match. The pictures are the site's narrower copies in site/img; a picture already published never changes under
// its name. The icons are the app's own mark, drawn from site/logo.svg, where browsers and listings look for one.
import { readFileSync } from "node:fs";

export const FILES = {
  "/help": ["../site/help.html", "text/html; charset=utf-8"],
  "/favicon.ico": ["../site/favicon.ico", "image/x-icon"],
  "/favicon-32.png": ["../site/favicon-32.png", "image/png"],
  "/apple-touch-icon.png": ["../site/apple-touch-icon.png", "image/png"],
  // The Directory listing's carousel, which takes addresses: the pictures the wording check passed, from their own files. A
  // retaken picture gets a new address; the old one stays.
  "/img/directory/main.png": ["../docs/img/main-light.png", "image/png"],
  "/img/directory/1-question.png": ["../directory/screenshots/1-question.png", "image/png"],
  "/img/directory/2-dark-note.png": ["../directory/screenshots/2-dark-note.png", "image/png"],
  "/img/directory/4-record.png": ["../directory/screenshots/4-record.png", "image/png"],
  "/img/directory/4-record-decided.png": ["../directory/next-edit/4-record-decided.png", "image/png"],
  "/img/main-light.png": ["../site/img/main-light.png", "image/png"],
  "/img/main-dark.png": ["../site/img/main-dark.png", "image/png"],
  "/img/hero-light.png": ["../site/img/hero-light.png", "image/png"],
  "/img/hero-dark.png": ["../site/img/hero-dark.png", "image/png"],
  "/img/walkthrough-2-light.gif": ["../site/img/walkthrough-2-light.gif", "image/gif"],
  "/img/walkthrough-2-dark.gif": ["../site/img/walkthrough-2-dark.gif", "image/gif"],
  "/img/walkthrough-2-still-light.png": ["../site/img/walkthrough-2-still-light.png", "image/png"],
  "/img/walkthrough-2-still-dark.png": ["../site/img/walkthrough-2-still-dark.png", "image/png"],
  // Card 0.4.4's pictures: the box to write in stands apart from the count, and the budget is in dollars. The ones above stay,
  // since listings, posts and saved pages may still ask for them.
  "/img/before-you-send-light.png": ["../site/img/before-you-send-light.png", "image/png"],
  "/img/before-you-send-dark.png": ["../site/img/before-you-send-dark.png", "image/png"],
  "/og-2.png": ["../site/og-2.png", "image/png"],
  // From card 0.4.8: the link card as it is now
  "/og-3.png": ["../site/og-3.png", "image/png"],
  // Card 0.4.6: each line of the check list says it can be changed
  "/img/before-you-send-2-light.png": ["../site/img/before-you-send-2-light.png", "image/png"],
  "/img/before-you-send-2-dark.png": ["../site/img/before-you-send-2-dark.png", "image/png"],
  "/img/directory/1-question-3.png": ["../directory/next-edit/1-question-3.png", "image/png"],
  "/img/directory/2-dark-note-3.png": ["../directory/next-edit/2-dark-note-3.png", "image/png"],
  "/img/directory/4-record-decided-3.png": ["../directory/next-edit/4-record-decided-3.png", "image/png"],
  // The card a fresh Claude made from four agents' reports, on card 0.4.9
  "/img/main-4-light.png": ["../site/img/main-4-light.png", "image/png"],
  "/img/main-4-dark.png": ["../site/img/main-4-dark.png", "image/png"],
  "/img/before-you-send-3-light.png": ["../site/img/before-you-send-3-light.png", "image/png"],
  "/img/before-you-send-3-dark.png": ["../site/img/before-you-send-3-dark.png", "image/png"],
  "/og-5.png": ["../site/og-5.png", "image/png"],
  // The sample as one chat: Claude ran the agents, and its card. The pictures before it stay at their addresses
  "/img/main-5-light.png": ["../site/img/main-5-light.png", "image/png"],
  "/img/main-5-dark.png": ["../site/img/main-5-dark.png", "image/png"],
  "/img/before-you-send-4-light.png": ["../site/img/before-you-send-4-light.png", "image/png"],
  "/img/before-you-send-4-dark.png": ["../site/img/before-you-send-4-dark.png", "image/png"],
  "/og-6.png": ["../site/og-6.png", "image/png"],
  // Card 0.5.0: the whole card on a computer, the card at a phone's width, and the postmark
  "/img/survey-1-light.webp": ["../site/img/survey-1-light.webp", "image/webp"],
  "/img/survey-1-dark.webp": ["../site/img/survey-1-dark.webp", "image/webp"],
  "/img/survey-2-light.webp": ["../site/img/survey-2-light.webp", "image/webp"],
  "/img/survey-2-light-2x.webp": ["../site/img/survey-2-light-2x.webp", "image/webp"],
  "/img/card-chat-1-light.webp": ["../site/img/card-chat-1-light.webp", "image/webp"],
  "/img/card-chat-1-dark.webp": ["../site/img/card-chat-1-dark.webp", "image/webp"],
  "/img/card-chat-2-light.webp": ["../site/img/card-chat-2-light.webp", "image/webp"],
  "/img/card-chat-2-dark.webp": ["../site/img/card-chat-2-dark.webp", "image/webp"],
  "/img/survey-2-dark.webp": ["../site/img/survey-2-dark.webp", "image/webp"],
  "/img/survey-2-dark-2x.webp": ["../site/img/survey-2-dark-2x.webp", "image/webp"],
  "/img/best-1-light.webp": ["../site/img/best-1-light.webp", "image/webp"],
  "/img/best-1-light-2x.webp": ["../site/img/best-1-light-2x.webp", "image/webp"],
  "/img/best-1-dark.webp": ["../site/img/best-1-dark.webp", "image/webp"],
  "/img/best-1-dark-2x.webp": ["../site/img/best-1-dark-2x.webp", "image/webp"],
  "/img/best-phone-1-light.webp": ["../site/img/best-phone-1-light.webp", "image/webp"],
  "/img/best-phone-1-dark.webp": ["../site/img/best-phone-1-dark.webp", "image/webp"],
  "/img/board-1-light.png": ["../site/img/board-1-light.png", "image/png"],
  "/img/board-1-dark.png": ["../site/img/board-1-dark.png", "image/png"],
  "/img/board-1-light-2x.png": ["../site/img/board-1-light-2x.png", "image/png"],
  "/img/board-1-dark-2x.png": ["../site/img/board-1-dark-2x.png", "image/png"],
  "/img/phone-1-light.png": ["../site/img/phone-1-light.png", "image/png"],
  "/img/phone-1-dark.png": ["../site/img/phone-1-dark.png", "image/png"],
  "/img/done-1-light.png": ["../site/img/done-1-light.png", "image/png"],
  "/img/done-1-dark.png": ["../site/img/done-1-dark.png", "image/png"],
  "/img/main-6-light.png": ["../site/img/main-6-light.png", "image/png"],
  "/img/main-6-dark.png": ["../site/img/main-6-dark.png", "image/png"],
  "/og-7.png": ["../site/og-7.png", "image/png"],
  "/og-8.png": ["../site/og-8.png", "image/png"],
  "/img/sent-1-light.png": ["../site/img/sent-1-light.png", "image/png"],
  "/img/sent-1-dark.png": ["../site/img/sent-1-dark.png", "image/png"],
  "/img/directory/board-2.png": ["../docs/img/board-2-light.png", "image/png"],
  "/img/directory/2-question-7.png": ["../docs/img/main-7-light.png", "image/png"],
  "/img/directory/3-dark-note-7.png": ["../directory/next-edit/3-dark-note-7.png", "image/png"],
  "/img/directory/4-postmark-record-2.png": ["../directory/next-edit/4-postmark-record-2.png", "image/png"],
  "/img/directory/board-1.png": ["../docs/img/board-1-light.png", "image/png"],
  "/img/directory/2-question-6.png": ["../docs/img/main-6-light.png", "image/png"],
  "/img/directory/3-dark-note-6.png": ["../directory/next-edit/3-dark-note-2026-12-23.png", "image/png"],
  "/img/directory/4-postmark-record.png": ["../directory/next-edit/4-postmark-record.png", "image/png"],
  "/img/post/report-to-card.png": ["../site/img/post/report-to-card.png", "image/png"],
  "/img/post/report-to-card-2.png": ["../site/img/post/report-to-card-2.png", "image/png"],
  "/img/post/pile-to-card.png": ["../site/img/post/pile-to-card.png", "image/png"], // for a post; no page shows it
  "/img/directory/main-4.png": ["../docs/img/main-4-light.png", "image/png"],
  "/img/directory/2-check-by-agent.png": ["../directory/next-edit/2-check-by-agent.png", "image/png"],
  "/img/directory/3-dark-note-by-agent.png": ["../directory/next-edit/3-dark-note-by-agent.png", "image/png"],
  "/img/directory/4-record-by-agent.png": ["../directory/next-edit/4-record-by-agent.png", "image/png"],
  "/img/directory/main-3.png": ["../docs/img/main-3-light.png", "image/png"],
  "/img/main-3-light.png": ["../site/img/main-3-light.png", "image/png"],
  "/img/main-3-dark.png": ["../site/img/main-3-dark.png", "image/png"],
  "/img/directory/main-2.png": ["../docs/img/main-2-light.png", "image/png"],
  "/img/directory/1-question-2.png": ["../directory/next-edit/1-question-2.png", "image/png"],
  "/img/directory/2-dark-note-2.png": ["../directory/next-edit/2-dark-note-2.png", "image/png"],
  "/img/directory/4-record-decided-2.png": ["../directory/next-edit/4-record-decided-2.png", "image/png"],
  "/img/main-2-light.png": ["../site/img/main-2-light.png", "image/png"],
  "/img/main-2-dark.png": ["../site/img/main-2-dark.png", "image/png"],
  "/img/hero-2-light.png": ["../site/img/hero-2-light.png", "image/png"],
  "/img/hero-2-dark.png": ["../site/img/hero-2-dark.png", "image/png"],
  "/img/walkthrough-3-light.gif": ["../site/img/walkthrough-3-light.gif", "image/gif"],
  "/img/walkthrough-3-dark.gif": ["../site/img/walkthrough-3-dark.gif", "image/gif"],
  "/img/walkthrough-3-still-light.png": ["../site/img/walkthrough-3-still-light.png", "image/png"],
  "/img/walkthrough-3-still-dark.png": ["../site/img/walkthrough-3-still-dark.png", "image/png"]
};

export const files = () => Object.fromEntries(Object.entries(FILES).map(([path, [file, type]]) => {
  const bytes = readFileSync(new URL(file, import.meta.url));
  return [path, { body: type.startsWith("text/") ? bytes.toString("utf8") : bytes, type }];
}));
