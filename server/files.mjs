// The app's further pages and pictures, served by the shared route in rpc.js (assets.files): read from disk here for
// server/local.mjs and server/test.mjs. server/index.js bundles the same files for the Worker; the tests check the two
// lists match. Pictures keep their docs/img names, and a picture already published never changes under its name.
import { readFileSync } from "node:fs";

export const FILES = {
  "/help": ["../site/help.html", "text/html; charset=utf-8"]
};

export const files = () => Object.fromEntries(Object.entries(FILES).map(([path, [file, type]]) => {
  const bytes = readFileSync(new URL(file, import.meta.url));
  return [path, { body: type.startsWith("text/") ? bytes.toString("utf8") : bytes, type }];
}));
