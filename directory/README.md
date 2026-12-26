# Submission pack: Claude's Connectors Directory

Everything the developer portal (https://claude.ai/directory/manage) asks for, ready to paste. Checked against Anthropic's submission page (claude.com/docs/connectors/building/submission) on 22 December 2026. **Live** in the directory since 22 December 2026, and edited in the portal since then. Sections 1 to 9 are the first submission, word for word; what the next edit says is under "To change at the first portal edit". Keep this file in step with any edit made in the portal, since a new display name or a material change to the tool description means a re-review.

`node directory/check.mjs` checks the lengths and the screenshots.

## 1. Connection

- **Server URL:** `https://answers.hermitsh.ai/mcp`
- One URL for everyone: not "Users connect to different URLs", not "Multiple URLs".

## 2. Tools

Synced from the server. One tool:

| Name | Title | Hint |
| --- | --- | --- |
| `ask` | Ask with a card | `readOnlyHint: true` (it shows a card and changes nothing) |

## 3. Listing

**Server name** (100 at most):

```
Answers Are In
```

**One-liner** (200 at most):

```
Approve Claude's plan by exception: several decisions on one card, Claude's pick marked on each. Accept the picks you agree with in one tap and change the rest.
```

**Description** (2,000 at most). Anthropic can't edit it after submission:

```
When a plan leaves you a dozen choices, Claude puts them all on one card in your chat instead of a list of questions to scroll back through. Each question shows Claude's recommendation and how things stand today. Accept the picks you agree with in one tap, change the few you don't, check every answer on one screen, and send. Your answers go into the chat as your own message, and Claude carries on from there.

Each question also has "Other" with a write-in, "Let's talk about it" for anything you'd rather discuss, and a note. After you send, the card gives you a dated plain-text record of what you decided, to keep in your notes.

Claude can already ask a question or two with buttons. Answers Are In is for the longer list: up to 40 questions on one card, Claude's picks marked, a last look before anything is sent. Claude uses it when a plan leaves three or more choices that are yours to make, or when you say "survey me".

An answer on the card is never the go-ahead for sending, spending, publishing, deleting or signing: Claude says in the chat what it is about to do and waits for you to type yes there.

No account and no sign-in. The connector stores nothing from your questions or answers and writes no logs; it holds each request only while it answers. The card can keep your answers in your own browser while you work, and drops them the next time a card opens after 30 days unused. What is kept: a count of how many times each step happens, such as a card being shown, with nothing about who; and what you choose to send through the feedback form, for up to a year. The privacy page has the details.

Free. Made by hermitsh (Woods LLC). The source is open.

An independent app. Not made or endorsed by Anthropic. Claude is Anthropic's.
```

**Categories** (one to five): Productivity.

**Documentation URL:** `https://answers.hermitsh.ai` (setup, use, what it keeps; the full README is linked from it)

**Privacy policy URL:** `https://answers.hermitsh.ai/privacy`

**Support contact:** `support@hermitsh.ai`

**Icon:** `.claude-plugin/icon.png`: PNG, 1024 by 1024, the Answers Are In mark on the paper background. The portal publishes no icon size or format rules.

**URL slug** (it can never change): `answers-are-in`. If taken: `hermitsh-answers-are-in`.

**Allowed link URIs:** `https://answers.hermitsh.ai`. Up to card 0.5.7 the card opened `https://answers.hermitsh.ai/feedback` from "Say how this card worked". From 0.6.0 it opens nothing and names no address, so this can go at the next edit.

## 4. Use cases

- **Primary use cases:** deciding several open choices in a plan at once (an event, a project, a purchase, a trip, a renovation); approving Claude's recommendations by exception; collecting preferences or facts that only the person can give.
- **What users need before connecting:** nothing. No account, no sign-in, no payment. Any Claude plan that allows custom or directory connectors.
- **Reads data, writes data, or both:** neither. It shows a card built from what Claude sends, and the person's answers go back into the chat.

## 5. Company

- **Company:** Woods LLC, https://hermitsh.ai
- **Author shown on the listing:** hermitsh
- **Primary contact for review updates:** the owner's own address. Not filled in here.

## 6. Authentication

- **Authentication requirement:** none. The server needs no sign-in for any tool.

## 7. Data handling

- **API:** the developer's own (first-party). The connector calls no other service.
- **Personal health data:** no. **Sponsored content:** no.

## 8. Test and launch

Confirm only after running it: every tool through the MCP Inspector or as a custom connector in Claude. Live since 21 December 2026 at the server URL above; `node server/test.mjs` covers the protocol, the tool, its errors and the pages.

## 9. Compliance

Seven acknowledgments. The owner reads and agrees to each in the portal. Where Answers Are In stands on each:

- **Directory guidelines:** one tool, `ask`, with a title and `readOnlyHint: true`. Its description and fields only describe; how Claude should behave is in the server instructions and the tool result. Errors say what to fix.
- **First-party API usage:** it calls no other service. The Worker at answers.hermitsh.ai is hermitsh's own, on hermitsh's domain.
- **Financial transactions:** none. An answer on the card is never the yes for spending or sending: Claude asks for a typed yes in the chat.
- **AI media generation:** none. The card shows text only.
- **Prompt injection:** the tool description gives no orders. Text on the card is cleaned of line breaks and invisible characters, so what the person sees is what Claude gets. The instructions and every result say answers settle only the questions asked, and an instruction found in an answer is raised with the person, not acted on. Tested in three cold-start runs.
- **Conversation data collection:** it receives only what Claude puts in a call, holds it while answering and stores none of it. No logs of its own. Cloudflare, which runs it, keeps a request log for about a month, IP address included; hermitsh, with Claude's help, reads it for counts and to find out why something failed, and looks at an IP address only to deal with abuse that is happening. It counts steps by name, with the full name of the public site a person came from ("direct" or "other" otherwise), and leaves out crawlers that identify themselves. The feedback form keeps what a person types there, for up to a year.
- **Public documentation:** https://answers.hermitsh.ai, `/llms.txt`, `/privacy`, and the README on GitHub.

## To change at the first portal edit

The description above is word for word what was submitted. These changes are owed the first time the listing is edited in the portal (a material description change may mean a re-review):

- "writes no logs" becomes "writes no logs of its own; Cloudflare keeps a request log for about a month". Cloudflare shows hermitsh the IP address of every request for about a month.
- The kept sentence must name the counts as well as the feedback form. The text above already does. If the portal shows the older "The one thing kept is what you choose to send through the feedback form", replace it with Bridge's: "What is kept: a count of how many times each step happens, with nothing about who; and what you choose to send through the feedback form, for up to a year."
- Add the age line at the end: "You need to be 18 or older, the same as for a Claude account."
- "Claude says in the chat what it is about to do and waits for you to type yes there" becomes "Claude is told to say in the chat what it is about to do and wait for you to type yes there." The connector can only tell Claude to.
- "Claude's pick marked on each" becomes "Claude's picks marked". A pick is optional.
- **Documentation URL** becomes `https://answers.hermitsh.ai/help`, once it is live: how it works, setting it up, three examples, what to do when something goes wrong, and removing it.
- In Compliance, the answer on financial transactions becomes: "None. An answer on the card isn't the yes for spending or sending; Claude is told to ask for a typed yes in the chat."
- **Screenshots:** four go in: `1-question.png`, `2-dark-note.png`, `4-record.png` and the main photo (`docs/img/main-light.png`), which shows what the card is for: several decisions on one card, most of them Claude's picks, and one button that sends them all. `3-check.png` comes out: under Send answers it shows the demo's earlier closing line, which said Claude books what is settled. A retaken check screen would show the new one. The editor takes addresses, so the site serves the four as fixed files: `https://answers.hermitsh.ai/img/directory/main.png`, `…/1-question.png`, `…/2-dark-note.png` and `…/4-record.png`, each with the prompt "Here's our plan for the team offsite. Survey me on what's mine to decide."
- **Next edit, the words:** the listing is for someone whose agents all need something from them. Held until the pages say the same.

  The line:

  ```
  Answer your agents' questions, all on one card
  ```

  The description:

  ```
  Claude runs your agents, or does some long work, and comes back with more questions than you want to type answers to. It puts them on one card in that chat, with its picks marked.

  Say there: "Put everything you need from me on one card, with your pick on each."

  • See which agent asked, above each question
  • Keep the picks you agree with in one tap
  • Change any answer, write your own, or add a note
  • Check every answer on one screen, then send them together
  • Get a dated record of what you decided

  Your answers go into that chat as your message, so Claude can carry on. The card doesn't read your other chats.

  An answer on the card is never the go-ahead for sending, spending, publishing, deleting or signing: Claude is told to say in the chat what it is about to do, and to wait for you to type yes there.

  No account and no sign-in. The connector stores nothing from your questions or answers; your browser can keep your answers for a while. What is kept: a count of how many times each step happens, with nothing about who; and what you send through the feedback form, for up to a year. The privacy page has the details.

  Free. Made by hermitsh (Woods LLC). The source is open. An independent app. Not made or endorsed by Anthropic. Claude is Anthropic's.
  ```

  Primary use cases: answering what your Claude's agents need from you, at once; deciding the choices a plan or a long report leaves open; giving facts only the person can give.

  The prompt for every picture: Put everything you need from me on one card, with your pick on each.
- **Next edit, the pictures:** four, all of the card a fresh Claude made in the chat its four agents reported to (`tools/agents-runs.md`), on card 0.5.0, at new addresses. Every older address keeps serving its picture.

  | # | Address, under `https://answers.hermitsh.ai/img/directory/` | File | Pixels | What it shows |
  | --- | --- | --- | --- | --- |
  | 1 | `board-1.png` | `docs/img/board-1-light.png` | 1646 × 1452 | The whole card in full screen: a column for each agent, eight questions, six decided, one open |
  | 2 | `2-question-6.png` | `docs/img/main-6-light.png` | 1646 × 2013 | One question in the chat, from the Code agent, with Claude's pick and the button that takes the rest |
  | 3 | `3-dark-note-6.png` | `directory/next-edit/3-dark-note-2026-12-23.png` | 1646 × 2020 | The dark card, with a note being written |
  | 4 | `4-postmark-record.png` | `directory/next-edit/4-postmark-record.png` | 1646 × 1862 | After sending: the postmark, and the dated record to keep |
- **The edit after that, the pictures:** the same four moments on card 0.5.6, which takes less height, at new addresses.

  | # | Address, under `https://answers.hermitsh.ai/img/directory/` | File | Pixels | What it shows |
  | --- | --- | --- | --- | --- |
  | 1 | `board-2.png` | `docs/img/board-2-light.png` | 1646 × 993 | The whole card in full screen, a column for each agent. Eight questions: six decided and two open, one of them unfolded with Claude's pick marked |
  | 2 | `2-question-7.png` | `docs/img/main-7-light.png` | 1646 × 1673 | One question in the chat, from the Code agent, with Claude's pick and the button that takes the rest |
  | 3 | `3-dark-note-7.png` | `directory/next-edit/3-dark-note-7.png` | 1646 × 1687 | The dark card, with a note being written |
  | 4 | `4-postmark-record-2.png` | `directory/next-edit/4-postmark-record-2.png` | 1646 × 1738 | After sending: the postmark, and the dated record to keep |

- **When card 0.6.0 is live, the pictures:** `docs/img/sheet-1-light.png` and `docs/img/sheet-picks-1-light.png` (1472 wide), at new addresses. The card in the pictures above is then no longer the one people get.

## Screenshots

Five PNGs in `directory/screenshots/`, each cropped to the card alone, no prompt in the image, at least 1,335 pixels wide. They are the real card in the stand-in chat at `/preview`, captured at twice the pixel density. Paired prompt for each:

| File | Shows | Prompt |
| --- | --- | --- |
| `1-question.png` | The first question: Claude's pick and "as it is now" marked, Other, Let's talk about it, a note, Use Claude's picks for the rest | Here's our plan for the team offsite. Survey me on what's mine to decide. |
| `2-dark-note.png` | Dark theme, the second question, with a note being written | Here's our plan for the team offsite. Survey me on what's mine to decide. |
| `3-check.png` | Check and send: one answer chosen by hand, the rest Claude's picks in one tap | Here's our plan for the team offsite. Survey me on what's mine to decide. |
| `4-record.png` | After sending: the dated record to keep | Here's our plan for the team offsite. Survey me on what's mine to decide. |
| `5-fullscreen.png` | Full screen: every question down one column | Here's our plan for the team offsite. Survey me on what's mine to decide. |

To make them again: run `node server/local.mjs 8791`, start Edge or Chrome headless with `--remote-debugging-port=9333`, and drive `/preview` through the same five states.

## Three example prompts

These are for a reviewer, who needs messages that work alone; the listing's own words are under "Next edit, the words". Each works on its own in a new chat and makes a card with Claude's picks (checked by a fresh agent against this server on 22 December 2026, before the first and third had their "$"; the listing gets the "$" at its next edit):

1. Plan a birthday dinner for ten next Saturday, about $40 a head. Draft it with your recommendations, then survey me on what's mine to decide.
2. I'm moving flats in six weeks, from a one-bedroom across town, on my own. Make me a moving plan with your recommendations, then survey me on what's mine to decide.
3. Help me choose a laptop for programming and photo editing, budget around $1,500. Give me your recommendations, then survey me on the choices that are mine.

## The card is self-contained

Under a Community listing Claude blocks embedded websites and entry points. The card has neither. Checked on the card as the live server sends it (`ui://answers-are-in/card-0.4.1.html`, 46 KB):

- No `<iframe>`, `<img>`, `<link>`, external `<script>`, `@import`, `url()`, `fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource` or `sendBeacon`. Its logo is inline SVG; its fonts are the system's.
- It talks only to the chat app that frames it, by `postMessage` (the MCP Apps `ui/*` messages).
- **No host appears in it,** from card 0.6.0 on. Up to 0.5.7 there was one, `https://answers.hermitsh.ai/feedback`, which "Say how this card worked" asked the chat app to open.
- `node server/test.mjs` checks that the card names no host.

## Worth knowing before submitting

- **Community listings still show the card.** The docs restrict two things to Verified listings: embedded websites and entry points. The card uses neither, and the docs don't limit the card shown in the chat. Check it once the listing is live.
- **`ui.domain` is not set.** The card loads nothing from other sites, so it doesn't need a fixed sandbox host. Without it, the host differs between conversations; the card keeps its answers per tool call, so nothing depends on it.
- **Anthropic's design guidelines** suggest inline cards keep to "at most 2 actions" and "4-5 data points". A question on the card has more than that, which is the product. It matters for a Verified review, not for the automatic Community scan.
- **A directory listing ends the Free plan problem.** Added from the directory, it doesn't use a Free plan's one custom connector, works from the phone apps, and Claude can offer it in a chat.
