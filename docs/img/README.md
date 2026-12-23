# Pictures

Made by `node tools/pictures.mjs` from the real card in the stand-in chat at `/preview`, with the sample it shows: four made-up agents, and the card a fresh Claude made from their messages (`tools/agents-runs.md`). No real person's answers appear in any of them. Run the script again after a change to the card; it needs Edge or Chrome and nothing else. Run one at a time: runs started close together no longer stop each other, but they write the same files. Update a checkout before making pictures: an older checkout still has the old start-up sweep, which stops any run's browser, a newer run's included. With `ORG_OUT` naming a file outside this repository, a run also makes the hermitsh organisation page's picture: the top of the light hero, 900 pixels wide.

A rerun can change a picture's bytes when nothing in the card changed, and the tests then fail, because a published picture never changes under its name. Discard such a difference with `git checkout -- docs/img site/img site/og-7.png`. If the card really changed, give each changed picture a new name (at the top of the script) and point the README and the site at it.

The card is 480 pixels wide on screen, so its words stay readable in a phone's 309-pixel column, and is photographed at 3.43 times that, 1646 pixels, so it is sharp in the 823-pixel column on a laptop. Show each picture at `width="100%"`, at its full address on raw.githubusercontent.com, never a relative one: GitHub's API hands the README's HTML to apps with picture addresses exactly as written, and a relative one shows nothing there. Those addresses are cached, so a picture already on main never changes: a changed picture gets a new name. The tests check both. The page behind the card is see-through, so the card's rounded corners sit on GitHub's own white or black.

## Alt text

**board-1-light.png, board-1-dark.png** (1646 by 1452; the site's copies in site/img, 1040 and 2080 wide): The whole card on a computer, a column for each of four agents: Release, Code, Design and Pricing. Eight questions, six decided, and one open with Claude's pick marked. Its caption: "Four made-up agents. A fresh Claude made this card." The front page also shows `phone-1-*`, the card at a phone's width; `done-1-*`, the card three taps in, with Send in view; and `sent-1-*`, the postmark. `node tools/pictures.mjs --board` makes only these.

**main-6-light.png, main-6-dark.png** (1646 by 2013; the site's copies in site/img, 1040 wide): The card on question 3 of 8, from Code: how many of the old bookings should move to the new site? Three choices, the last 12 months marked as Claude's pick, and a button that takes Claude's picks for the rest.

**social-8.png**, also `site/og-7.png` (1280 by 640): Answers Are In: Your agents have questions. Answer them all on one card. Beside it, the card with Code's question and Claude's pick marked. It says "A made-up example.", because people see it with no page around it. `node tools/pictures.mjs --link` makes this one alone.

**walkthrough-6-light.gif, walkthrough-6-dark.gif** (1646 by 2013; 5 frames of one height, 6 seconds, the last held for 2, looping): The card in use: Release's second question is answered by hand, Use Claude's picks for the rest is pressed on Code's question and fills in the other six, the board shows each answer under its agent, and the answers are handed to the chat under a postmark that says Decided.

If the loop is ever retaken, keep the sent screen's line "If you don't see them there, look in your message box, or allow them if the chat asks." in frame.

**The same names with a lower number, or none, and `hero-*`, `check-*` and `org-*`**: earlier cards and an earlier story, a team offsite. The README and the site no longer show them. They stay, because listings, posts and saved pages may still ask for them.

## Light and dark

```html
<p><picture>
  <source media="(prefers-color-scheme: dark)"
    srcset="https://raw.githubusercontent.com/hermitsh-ai/answers-are-in/main/docs/img/board-1-dark.png">
  <img src="https://raw.githubusercontent.com/hermitsh-ai/answers-are-in/main/docs/img/board-1-light.png"
    alt="…" width="100%">
</picture></p>
```

## The site's copies

The same run writes narrower copies of the main picture for answers.hermitsh.ai into `site/img`, 1040 pixels wide, the most its page column needs.

`before-you-send-3-*.png` (750 by 806), in step 3 of the front page, are the last four lines of the same card's check list, cut on its own lines. They were answered by hand: "No, nobody has been promised a date", "Nobody else, just me", Claude's picks, then "Their old price for good" in place of Claude's pick for current customers.

## Why a GIF

GitHub's documentation names GIF as the moving picture a README shows, and lets a reader stop it: by default it follows the computer's reduced-motion setting, and then shows the first frame. So the loop starts on a frame that is whole on its own and differs from the main picture: the Release agent's question, already answered. A video plays only when uploaded through GitHub's own editor, not from a file in the repository.


## The social preview

`site/og-5.png` is the landing page's `og:image`, served at `/og-5.png`. The older ones stay at their addresses, where shared links and posts already use them. GitHub's own link preview for the repository is set by hand: Settings, General, Social preview, upload `docs/img/social-6.png`.
