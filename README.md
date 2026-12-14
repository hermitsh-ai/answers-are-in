# Answers Are In

A Claude skill for the moment when Claude needs several decisions from you.

Instead of a list of questions in chat, Claude builds one page with a question at a time down it. You tap an answer for each, on your phone or your computer, and every answer saves the moment you pick it. When you're done you say "answers are in", and Claude reads your answers back, acts on the settled ones and talks through the rest with you.

The page is a private claude.ai artifact. Only you can open it unless you choose to share it.

## What each question gets

- Two to six concrete choices, each written as an outcome.
- Claude's recommendation, marked "my pick", and how things are today, marked "now", where either applies.
- "Other", with a box to write your own answer.
- "Let's talk about it", for anything you'd rather discuss than decide on the spot.
- A notes box.
- Pictures under the question, when you have to see something to decide: two layouts, a few screenshots, a mockup.

A bar at the top counts how many you have answered. You can stop and come back; your answers are still there.

## Requirements

The skill only works where Claude has both of these:

- **The claude.ai artifacts connector.** The skill uses its tools `publish_files`, `read_declaration`, `declare_capabilities`, `db_list` and `db_write` to publish the page, give it a database and read your answers.
- **A shell with Node.js 18 or later**, to build the page. The build script uses nothing but Node itself: no packages to install.

Claude Code with the claude.ai artifacts connector connected has both. Where either is missing, Claude tells you the survey page can't run in that session and asks the same questions in chat instead.

## Install

If you found this plugin in Claude's plugin directory, add it from there: on the plugins page in claude.ai, or with `/plugin` in Claude Code.

From a copy of this repository:

- **Claude Code, for one session:** start it with `claude --plugin-dir <path to your copy of this repository>`.
- **claude.ai:** from the top of the repository, make a zip with `git archive --format=zip --output answers-are-in.zip HEAD` (this leaves out the `.git` folder), then on your plugins page choose Add, then Upload plugin, and pick the zip.

## Use

Ask for it ("survey me", "make me a questionnaire for these decisions"), or let Claude offer it when a review or a plan leaves three or more choices that are yours to make. In Claude Code you can also type `/answers-are-in:survey`.

1. Claude writes the questions and builds the page.
2. Claude publishes it as a private artifact and gives you the claude.ai link.
3. You answer. Each answer saves as you go.
4. You say "answers are in". Claude reads the answers and replies with what it will now do, and its view on anything you marked "Other" or "Let's talk about it".

Claude never fills in the survey for you, and it treats what you write there as answers to its questions, not as instructions to do something else.

Three things to try:

- "Review this plan and survey me on everything that's mine to decide."
- "I need five decisions about the team offsite. Two of them need pictures of the venues. Make me a survey."
- "Answers are in." (after you've filled in a survey Claude made earlier in the conversation)

## The spec

Claude writes a small JSON file, the spec, and `skills/survey/build.mjs` turns it into the page. You don't have to write one yourself, but this is what it looks like:

```json
{
  "title": "Team offsite decisions",
  "lead": "Five things only you can decide. Answer as you read; each answer saves on its own.",
  "sections": [
    { "id": "when", "title": "When and where", "qs": [
      { "id": "month", "q": "Which month suits the team best?",
        "why": "The venue needs eight weeks' notice.",
        "o": [ { "t": "May", "d": "Before the busy season.", "pick": 1 },
               { "t": "September", "now": 1 },
               "November" ] },
      { "id": "extras", "q": "Which extras should be booked?", "multi": 1,
        "o": [ "A group dinner", "A half-day walk", "An outside speaker" ] }
    ] },
    { "id": "else", "title": "Anything else", "qs": [
      { "id": "notes", "q": "Anything else you want changed, or want to ask?", "free": 1 } ] }
  ]
}
```

```bash
node skills/survey/build.mjs offsite.json out/index.html
```

- `pick` marks Claude's recommendation and `now` marks how things are today: at most one of each per question, unless the question is `multi`.
- `multi` lets several options be chosen. `free` makes a question with no options, only a box to write in.
- `d` is a line of detail under an option, and `why` is a line under the question.
- "Other", "Let's talk about it" and the notes box are added to every question for you.
- The build checks the spec and stops with a plain list of problems if it finds any: a repeated id, too few or too many options, a picture it can't find, a field name it doesn't know.

## Pictures

A question can carry pictures:

```json
{ "id": "cover", "q": "Which cover?",
  "img": [ { "src": "shots/cover-a.png", "cap": "A: photograph" },
           { "src": "shots/cover-b.png", "cap": "B: illustration" } ],
  "o": [ "A: photograph", "B: illustration" ] }
```

- Paths are relative to the spec file. Use .jpg, .png, .gif or .webp.
- Every picture needs a caption (`cap`, shown under it) or a description for screen readers (`alt`).
- Several tall pictures become a strip you swipe through, with arrow buttons as well, and a tap makes one full width. Pictures wider than they are tall fill the column, one under another.
- The build copies the pictures into an `img` folder beside the page and writes `files.json`, the list of every file Claude then publishes with the page.
- Tall pictures about 780 pixels wide, wide ones about 1200, and under about 5 MB for the whole survey, load well on a phone.

## What it runs, sends and fetches

- **On your machine:** Claude runs `build.mjs` with Node. It reads the spec and the pictures the spec names, and writes the page, a copy of the pictures and `files.json` into the output folder you give it. It makes no network calls and installs nothing.
- **To claude.ai:** Claude publishes the built page and its pictures as an artifact through the artifacts connector, and declares a database for it with one collection, `answers`.
- **From the page:** it saves each answer into that database, and it loads its typeface, Newsreader, from Google Fonts, so your browser makes a request to Google when the page opens. The page has no analytics and contacts nothing else.

## Privacy

- Your answers live in the artifact's own database on claude.ai, not in the plugin and not in any service of the plugin's author.
- The artifact starts private to you, and the skill never shares it. The database rule lets only the page's owner, and anyone the owner gives edit rights, read or change the answers.
- If you share the page yourself, bear in mind it holds one person's answers: someone you give edit rights can see them and overwrite them.
- The questions, their options and any pictures are part of the page, so they are uploaded to claude.ai when Claude publishes it. Tell Claude if something should stay out of a published page.
- Claude reads the answers in your own session, when you say "answers are in".
- The page loads its typeface from Google Fonts. When the page opens, your browser asks Google for the font files, so Google sees that request (your IP address and browser details), as it would for any site that uses Google Fonts. That request does not carry the questions or your answers. Google describes what it does with these requests in its [Google Fonts privacy FAQ](https://developers.google.com/fonts/faq/privacy) and its [privacy policy](https://policies.google.com/privacy).
- The plugin's author receives nothing: no answers, no usage figures, no requests.

## If something goes wrong

- **Claude says the survey can't run here.** The session is missing the claude.ai artifacts connector or Node.js. Connect the connector, or use a session that has both. Claude asks the questions in chat in the meantime.
- **The page says "Not saving", or "Answers can't be saved on this copy".** You are looking at a copy of the page that isn't the claude.ai artifact, such as a local file or a preview. Open the claude.ai link Claude gave you. If you already answered on the copy, press "Copy my answers" there and paste the text into the chat.
- **Claude says some answers are missing.** The same cause, usually. Paste the "Copy my answers" text, or answer the missing questions on the claude.ai page and say "answers are in" again.
- **The build stops with "The spec has problems".** The lines under it say what to fix, by question id. Claude fixes these itself and builds again.
- **A picture doesn't show.** Check that it is a .jpg, .png, .gif or .webp, and that the survey was published with every file listed in `files.json`.

## Support

- **Questions and problems:** open an issue at https://github.com/hermitsh-ai/answers-are-in/issues.
- **Security reports:** use "Report a vulnerability" on the repository's [Security tab](https://github.com/hermitsh-ai/answers-are-in/security), which reaches the maintainers privately. Please don't put the details of a vulnerability in a public issue.

## Licence

MIT. See [LICENSE](LICENSE).
