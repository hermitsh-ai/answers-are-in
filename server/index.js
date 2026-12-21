// The Worker: hands each request to mcp.js with the card's page (card/card.html, bundled as text).
import card from "../card/card.html";
import { handle } from "./mcp.js";

export default { fetch: request => handle(request, card) };
