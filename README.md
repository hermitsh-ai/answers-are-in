# Answers Are In

A Claude skill for the moment when Claude needs several decisions from you.

Instead of a list of questions in chat, Claude builds one page of questions. You tap an answer for each, on your phone or your computer, and every answer saves the moment you pick it. When you're done you say "answers are in", and Claude reads your answers back, acts on the settled ones and talks through the rest with you.

The page is a private claude.ai artifact. Only you can open it unless you choose to share it.

## In short

1. Add the plugin to Claude (see Install). It needs the claude.ai artifacts connector, which is the connector that
   lets Claude make and keep pages on claude.ai; connect it in Claude under Settings, then Connectors.
2. Say "survey me on the open decisions", or let Claude offer it.
3. Open the link, tap your answers, and say "answers are in".

## What each question gets

- Two to six concrete choices, each written as an outcome.
- Claude's recommendation, marked "Claude's pick", and how things are today, marked "as it is now", where either applies.
- "Other", with a box to write your own answer.
- "Let's talk about it", for anything you'd rather discuss than decide on the spot.
- A notes box.
- Pictures under the question, when you have to see something to decide: two layouts, a few screenshots, a mockup.

A bar at the top counts how many you have answered. You can stop and come back; your answers are still there.

## Requirements

The survey page needs both of these:

- **The claude.ai artifacts connector.** The skill uses its tools `publish_files`, `read_declaration`, `declare_capabilities`, `db_list` and `db_write` to publish the page, give it a database and read your answers.
- **A way to write and copy files**, to put the page's few files in a folder before publishing them.

Claude Code with the claude.ai artifacts connector connected has both. Where either is missing, Claude tells you the survey page can't run in that session and asks the same questions in chat instead.

The skill runs no program and installs nothing: it is instructions for Claude and one web page. (`card/` and `server/` in this repository are the optional connector described below. They run only if someone deploys them, and they are left out of the plugin's zip.)

## Install

If you found this plugin in Claude's plugin directory, add it from there: on the plugins page in claude.ai, or with `/plugin` in Claude Code.

From GitHub, in Claude Code: `/plugin marketplace add hermitsh-ai/answers-are-in`, then `/plugin install answers-are-in@hermitsh`.

From a copy of this repository:

- **Claude Code, for one session:** start it with `claude --plugin-dir <path to your copy of this repository>`.
- **claude.ai:** from the top of the repository, make a zip with `git archive --format=zip --output answers-are-in.zip HEAD` (this leaves out the `.git` folder), then on your plugins page choose Add, then Upload plugin, and pick the zip.

## Use

Ask for it ("survey me", "make me a questionnaire for these decisions"), or let Claude offer it when a review or a plan leaves three or more choices that are yours to make. In Claude Code you can also type `/answers-are-in:survey`.

1. Claude writes the questions and puts them beside the page.
2. Claude publishes it as a private artifact and gives you the claude.ai link.
3. You answer. Each answer saves as you go.
4. You say "answers are in". Claude reads the answers and replies with what it will now do, and its view on anything you marked "Other" or "Let's talk about it".

Claude is told never to fill in the survey for you, and to treat what you write there as answers to its questions, not as instructions to do something else. Before acting on an answer in a way that sends, spends, publishes or deletes something, it asks for a yes in the chat.

Three things to try:

- "Review this plan and survey me on everything that's mine to decide."
- "I need five decisions about the team offsite. Two of them need pictures of the venues. Make me a survey."
- "Answers are in." (after you've filled in a survey Claude made earlier in the conversation)

## The card in the chat (optional)

`card/` and `server/` are a small connector that asks the same questions as a card inside the conversation, with no
page to open and nothing to say afterwards:

- One question at a time, with Claude's pick and how things are today marked. One tap answers and moves on.
- "Other" with a write-in, "Let's talk about it" and a note on every question, as on the page.
- "Use Claude's picks" for everything you haven't answered, when you'd rather trust the recommendations. Those answers are marked "Accepted Claude's pick" in what is sent, so Claude knows you accepted them rather than chose them.
- A last look at every answer, then "Send answers": they go into the chat as your own message, starting "Answers are
  in:", and Claude carries on from there.
- Full screen shows every question down one column.

The connector is one tool, `ask`. The connector is a small Cloudflare Worker with no storage: it holds each request in memory only long enough to
answer it, and it writes no logs. What passes through it is what Claude sends: the questions, including anything
Claude chooses to restate there. The card itself sends your answers into the chat and nowhere else; it makes no network
request of its own. Cloudflare, which runs the Worker, records standard request details (time, address, status) but
not content.

The card keeps your answers in your own browser while you work, where the chat app allows it, so a card the chat
redraws comes back as you left it; where the chat app does not allow it, a half-answered card starts again. The page is the better
choice for a long survey, and the only choice for questions with pictures. With both the plugin and the connector,
Claude uses the card for short sets of questions and the page for long ones or ones with pictures.

hermitsh hosts one at `https://answers.hermitsh.ai/mcp`: in Claude, open Settings, then Connectors, add a custom connector and
paste that address. It needs no sign-in, and [https://answers.hermitsh.ai](https://answers.hermitsh.ai) has a preview of the card to try first.
hermitsh, as its operator, can see how many requests it gets and when, but not the questions in them.

To run your own, deploy the Worker to a Cloudflare account (`npx wrangler deploy` from the top of this repository) and
add `https://<your worker's address>/mcp` to Claude as a custom connector (in Claude: Settings, then Connectors). It
needs no sign-in. The Worker also serves a short page about itself at `/` and the card's preview at `/preview`.

To try the card before deploying anything, serve the `card` folder over http and open `preview.html`: a stand-in chat
that plays the chat app's side, with made-up questions. `node server/test.mjs` checks the connector.

## The questions file

The page, `skills/survey/template.html`, is the same for every survey. It reads its questions from a small file published beside it, `survey.json`, which Claude writes. You don't have to write one yourself, but this is what it looks like:

```json
{
  "title": "Team offsite decisions",
  "lead": "Five things only you can decide. Answer as you read; each answer saves on its own.",
  "sections": [
    { "title": "When and where", "qs": [
      { "id": "month", "q": "Which month suits the team best?",
        "why": "The venue needs eight weeks' notice.",
        "o": [ { "t": "May", "d": "Before the busy season.", "pick": 1 },
               { "t": "September", "now": 1 },
               "November" ] },
      { "id": "extras", "q": "Which extras should be booked?", "multi": 1,
        "o": [ "A group dinner", "A half-day walk", "An outside speaker" ] }
    ] },
    { "title": "Anything else", "qs": [
      { "id": "notes", "q": "Anything else you want changed, or want to ask?", "free": 1 } ] }
  ]
}
```

- `pick` marks Claude's recommendation and `now` marks how things are today: at most one of each per question, unless the question is `multi`.
- `multi` lets several options be chosen. `free` makes a question with no options, only a box to write in.
- `d` is a line of detail under an option, and `why` is a line under the question.
- "Other", "Let's talk about it" and the notes box are added to every question for you.
- If the file has a mistake, such as a repeated id or a question with fewer than two options, the page shows what is sound and lists what is wrong in a box at the top, so you can tell Claude.

## Pictures

A question can carry pictures:

```json
{ "id": "cover", "q": "Which cover?",
  "img": [ { "src": "img/cover-a.png", "cap": "A: photograph" },
           { "src": "img/cover-b.png", "cap": "B: illustration" } ],
  "o": [ "A: photograph", "B: illustration" ] }
```

- Claude puts the pictures in an `img` folder beside the page and publishes them with it. Use .jpg, .png, .gif or .webp.
- Every picture needs a caption (`cap`, shown under it) or a description for screen readers (`alt`).
- Several tall pictures become a strip you swipe through, with arrow buttons as well, and a tap makes one full width. Pictures wider than they are tall fill the column, one under another.
- Tall pictures about 780 pixels wide, wide ones about 1200, and under about 5 MB for the whole survey, load well on a phone.

## What it runs, sends and fetches

- **On your machine:** nothing runs. Claude copies the page into a working folder, writes `survey.json` beside it and copies in any pictures you gave it.
- **To claude.ai:** Claude publishes the page, `survey.json` and the pictures as an artifact through the artifacts connector, and declares a database for it with one collection, `answers`.
- **From the page:** it reads `survey.json` and the pictures from the same artifact, and saves each answer into that database. It loads nothing from anywhere else: no fonts, no scripts, no analytics.

## Privacy

- Your answers live in the artifact's own database on claude.ai, not in the plugin and not in any service of the plugin's author.
- The artifact starts private to you, and the skill never shares it. The database rule lets only the page's owner, and anyone the owner gives edit rights, read or change the answers.
- If you share the page yourself, bear in mind it holds one person's answers: someone you give edit rights can see them and overwrite them.
- The questions, their options and any pictures are part of the page, so they are uploaded to claude.ai when Claude publishes it. Tell Claude if something should stay out of a published page.
- Claude reads the answers in your own session, when you say "answers are in".
- The plugin's author receives nothing from the page: no answers, no usage figures, no requests.
- The hosted connector's feedback form (`/feedback`) is the one thing that is kept: the kind, the words, an address if one is given, and the time, behind a human check.
- The card's connector is separate, and what it sees is set out under "The card in the chat". Whoever runs a connector can see how many requests it gets, but not what they held.

## If something goes wrong

- **Claude says the survey can't run here.** The session is missing the claude.ai artifacts connector, or Claude can't write files there. Connect the connector, or use a session that has both. Claude asks the questions in chat in the meantime.
- **The page says "Not saving", or "Answers can't be saved on this copy".** You are looking at a copy of the page that isn't the claude.ai artifact, such as a local file or a preview, or the page's saved answers couldn't be reached. Open the claude.ai link Claude gave you. If you already answered on the copy, press "Copy my answers" there and paste the text into the chat.
- **Claude says some answers are missing.** The same cause, usually. Paste the "Copy my answers" text, or answer the missing questions on the claude.ai page and say "answers are in" again.
- **The page says "This survey was set up with a mistake".** Tell Claude what the box lists. Claude corrects the questions file and publishes it again; answers you already gave stay.
- **The page says "This survey didn't load".** The questions file wasn't published with the page, or you opened a copy from disk. Open the claude.ai link, and if it says the same there, tell Claude.
- **A picture says "This picture didn't load".** It wasn't published with the page, or it isn't a .jpg, .png, .gif or .webp. Tell Claude which one.

## Support

- **Questions and problems:** open an issue at https://github.com/hermitsh-ai/answers-are-in/issues.
- **Security reports:** use "Report a vulnerability" on the repository's [Security tab](https://github.com/hermitsh-ai/answers-are-in/security), which reaches the maintainers privately. Please don't put the details of a vulnerability in a public issue.

## More from hermitsh

[Bridge](https://bridge.hermitsh.ai), a live status board Claude keeps for any project. And at
[hermitsh.ai](https://hermitsh.ai): Mese, Quest and SHrimp, apps for humans and AI.

## Licence

MIT. See [LICENSE](LICENSE).
