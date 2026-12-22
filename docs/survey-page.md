# The survey page: a separate plugin

This repository also holds a second, separate thing: a Claude plugin with one skill that makes the same kind of survey as a private page on claude.ai instead of a card. Use it for questions with pictures, or a long survey to come back to over days. It does not use the connector above, and the connector does not need it.

The page is a private claude.ai artifact. Every answer saves the moment you pick it, and when you are done you say "answers are in" and Claude reads them back.

## What it needs

- **The claude.ai artifacts connector.** The skill uses its tools `publish_files`, `read_declaration`, `declare_capabilities`, `db_list` and `db_write` to publish the page, give it a database and read your answers. Connect it in Claude: in a browser, open https://claude.ai/customize/connectors; in the desktop app, choose Customize, then Connectors.
- **A way to write and copy files**, to put the page's few files in a folder before publishing them.

Claude Code with the claude.ai artifacts connector connected has both. Where either is missing, Claude says the survey page can't run in that session and asks the same questions in chat instead.

The skill runs no program and installs nothing: it is instructions for Claude and one web page. (`card/`, `server/` and `site/` are the connector and are left out of the plugin's zip.)

## Install

If you found this plugin in Claude's plugin directory, add it from there: on the plugins page in claude.ai, or with `/plugin` in Claude Code.

From GitHub, in Claude Code: `/plugin marketplace add hermitsh-ai/answers-are-in`, then `/plugin install answers-are-in@hermitsh-answers`.

Added it from GitHub? To get a newer version later, in a terminal: `claude plugin marketplace update hermitsh-answers`, then `claude plugin update answers-are-in@hermitsh-answers`. It loads in your next session. Claude Code only does this by itself if auto-update is on for this marketplace.

Its marketplace used to be called `hermitsh`. If you added Answers Are In under that name, remove it first with `/plugin marketplace remove hermitsh`, then add it again as above. That removes every plugin installed from `hermitsh`. If Bridge's was one of them, add it again from [Bridge's page](https://github.com/hermitsh-ai/bridge/blob/main/docs/board-page.md). If you have only Bridge under that name, leave it: the two no longer clash.

From a copy of this repository:

- **Claude Code, for one session:** start it with `claude --plugin-dir <path to your copy of this repository>`.
- **claude.ai:** from the top of the repository, make a zip with `git archive --format=zip --output answers-are-in.zip HEAD` (this leaves out the `.git` folder and the connector), then on your plugins page choose Add, then Upload plugin, and pick the zip.

## Use

Ask for it ("make me a survey page for these decisions"), or let Claude offer it when the questions need pictures. In Claude Code you can also type `/answers-are-in:survey`.

1. Claude writes the questions and puts them beside the page.
2. Claude publishes it as a private artifact and gives you the claude.ai link.
3. You answer. Each answer saves as you go. A bar at the top counts how many you have answered; you can stop and come back.
4. You say "answers are in". Claude reads the answers and replies with what it will now do, and its view on anything you marked "Other" or "Let's talk about it".

Each question gets the same as on the card: two to six choices written as outcomes, Claude's pick and how things are today marked where either applies, "Other" with a write-in, "Let's talk about it" and a notes box. Before acting on an answer in a way that sends, spends, publishes or deletes something, Claude is told to ask for a yes in the chat.

## The questions file

The page, `skills/survey/template.html`, is the same for every survey. It reads its questions from a small file published beside it, `survey.json`, which Claude writes:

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

The card's `ask` tool takes the same shape, without pictures.

## Pictures

A question on the page can carry pictures:

```json
{ "id": "cover", "q": "Which cover?",
  "o": [ { "t": "A: photograph", "img": { "src": "img/cover-a.png", "alt": "Cover A: a photograph of the harbour" } },
         { "t": "B: illustration", "img": { "src": "img/cover-b.png", "alt": "Cover B: a drawing of the harbour" } } ] }
```

When the choice is between pictures, each option carries its own, and the page shows two to four of them side by side. A tap on one shows it larger, over the page, and the words under it choose it. Those words are the answer Claude reads.

A question can also carry pictures to look at, with its options in words:

```json
{ "id": "cover", "q": "Which cover?",
  "img": [ { "src": "img/cover-a.png", "cap": "A: photograph" },
           { "src": "img/cover-b.png", "cap": "B: illustration" } ],
  "o": [ "A: photograph", "B: illustration" ] }
```

- Claude puts the pictures in an `img` folder beside the page and publishes them with it. Use .jpg, .png, .gif or .webp. The page refuses an SVG and a web address, and says so.
- Every picture needs a caption (`cap`, shown under it) or a description for screen readers (`alt`). An option's own words stand in when its picture has none.
- Several tall pictures become a strip you swipe through, with arrow buttons as well, and a tap makes one full width. Pictures wider than they are tall fill the column, one under another.
- Tall pictures about 780 pixels wide, wide ones about 1200, and under about 5 MB for the whole survey, load well on a phone.

## What it runs, sends and keeps

- **On your machine:** nothing runs. Claude copies the page into a working folder, writes `survey.json` beside it and copies in any pictures you gave it.
- **To claude.ai:** Claude publishes the page, `survey.json` and the pictures as an artifact through the artifacts connector, and declares a database for it with one collection, `answers`.
- **From the page:** it reads `survey.json` and the pictures from the same artifact, and saves each answer into that database. It loads nothing from anywhere else: no fonts, no scripts, no analytics.
- **Shown inside a Bridge board:** the page tells the board two things: that you pressed "That's all", and that you pressed Escape, so the board can close it. Nothing more: not your answers, not your notes.
- Your answers live in the artifact's own database on claude.ai, not in the plugin and not in any service of hermitsh's. The artifact starts private to you, and the skill never shares it. The database rule lets only the page's owner, and anyone the owner gives edit rights, read or change the answers.
- If you share the page yourself, bear in mind it holds one person's answers: someone you give edit rights can see them and overwrite them.
- The questions, their options and any pictures are part of the page, so they are uploaded to claude.ai when Claude publishes it. Tell Claude if something should stay out of a published page.
- hermitsh receives nothing from the page: no answers, no usage figures, no requests.

## If the page goes wrong

- **Claude says the survey can't run here.** The session is missing the claude.ai artifacts connector, or Claude can't write files there. Connect the connector, or use a session that has both. Claude asks the questions in chat in the meantime.
- **The page says "Not saving", or "Answers can't be saved on this copy".** You are looking at a copy of the page that isn't the claude.ai artifact, such as a local file or a preview, or the page's saved answers couldn't be reached. Open the claude.ai link Claude gave you. If you already answered on the copy, press "Copy my answers" there and paste the text into the chat.
- **Claude says some answers are missing.** The same cause, usually. Paste the "Copy my answers" text, or answer the missing questions on the claude.ai page and say "answers are in" again.
- **The page says "This survey was set up with a mistake".** Tell Claude what the box lists. Claude corrects the questions file and publishes it again; answers you already gave stay.
- **The page says "This survey didn't load".** The questions file wasn't published with the page, or you opened a copy from disk. Open the claude.ai link, and if it says the same there, tell Claude.
- **A picture says "This picture didn't load".** It wasn't published with the page, or it isn't a .jpg, .png, .gif or .webp. Tell Claude which one.
