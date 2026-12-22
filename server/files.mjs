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
  "/img/main-light.png": ["../site/img/main-light.png", "image/png"],
  "/img/main-dark.png": ["../site/img/main-dark.png", "image/png"],
  "/img/hero-light.png": ["../site/img/hero-light.png", "image/png"],
  "/img/hero-dark.png": ["../site/img/hero-dark.png", "image/png"],
  "/img/walkthrough-2-light.gif": ["../site/img/walkthrough-2-light.gif", "image/gif"],
  "/img/walkthrough-2-dark.gif": ["../site/img/walkthrough-2-dark.gif", "image/gif"],
  "/img/walkthrough-2-still-light.png": ["../site/img/walkthrough-2-still-light.png", "image/png"],
  "/img/walkthrough-2-still-dark.png": ["../site/img/walkthrough-2-still-dark.png", "image/png"]
};

export const files = () => Object.fromEntries(Object.entries(FILES).map(([path, [file, type]]) => {
  const bytes = readFileSync(new URL(file, import.meta.url));
  return [path, { body: type.startsWith("text/") ? bytes.toString("utf8") : bytes, type }];
}));
