// The Worker: hands each request to mcp.js with the card's page and the pages that introduce it, bundled as text.
import card from "../card/card.html";
import preview from "../card/preview.html";
import previewData from "../card/preview-data.js";
import landing from "../site/landing.html";
import logo from "../site/logo.svg";
import llms from "../site/llms.txt";
import feedback from "../site/feedback.html";
import { handle } from "./mcp.js";

export default { fetch: (request, env) => handle(request, { card, preview, previewData, landing, logo, llms, feedback }, env) };
