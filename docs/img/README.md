# Pictures

Made by `node tools/pictures.mjs` from the real card on the front page, with the made-up questions it shows there. No real person's answers appear in any of them. Run the script again after a change to the card; it needs Edge or Chrome and nothing else. Run one at a time: runs started close together write the same files. Update a checkout before making pictures: an older checkout still has the old start-up sweep, which stops any run's browser, a newer run's included. With `ORG_OUT` naming a file outside this repository, a run also makes the hermitsh organisation page's picture: the top of the light hero, 900 pixels wide.

A rerun can change a picture's bytes when nothing in the card changed, and the tests then fail, because a published picture never changes under its name. Discard such a difference with `git checkout -- docs/img site/og-10.png`. If the card really changed, give each changed picture a new name (at the top of the script) and point the README and the site at it.

Show each picture at about its real size, so the card never looks blown up: it is 736 wide, photographed at twice that, so `width="736"`. A phone gets a picture of its own, the card as it stands there. A phone makes both as wide as its column. Give each its full address on raw.githubusercontent.com, never a relative one: GitHub's API hands the README's HTML to apps with picture addresses exactly as written, and a relative one shows nothing there. Those addresses are cached, so a picture already on main never changes: a changed picture gets a new name. The tests check both. The page behind the card is see-through, so the card's rounded corners sit on GitHub's own white or black.

## Alt text

**sheet-1-light.png, sheet-1-dark.png** (1472 wide), and on a phone **sheet-1-phone-light.png, sheet-1-phone-dark.png** (1029 wide): The card about a new booking site, each question with its choices beside it and Claude's picks marked. On a computer all seven, two of them answered by hand; on a phone the first two. A button uses Claude's picks for the rest.

**sheet-picks-1-light.png, sheet-picks-1-dark.png** (1472 wide): The same card after using Claude's picks: each answer on one line, with whose it is. One question without a pick is still open, and the button says Send 8, leave 1 open.

**social-11.png**, also `site/og-10.png` (1280 by 640): Everything your Claude chat needs from you, on one card. Beside it, the card. It says that the questions are made up, because people see it with no page around it.

**one-1-*.png and one-2-phone-*.png**: one question of card 0.5.7, first in the README on 25 December 2026. They stay, because saved pages may still ask for them.

**`board-*`, `main-*`, `walkthrough-*`, `social-*` with a lower number, `hero-*`, `check-*` and `org-*`**: earlier cards, which showed one question at a time. The README and the site no longer show them. They stay, because listings, posts and saved pages may still ask for them.

## Light and dark

```html
<p><picture>
  <source media="(prefers-color-scheme: dark)"
    srcset="https://raw.githubusercontent.com/hermitsh-ai/answers-are-in/main/docs/img/sheet-1-dark.png">
  <img src="https://raw.githubusercontent.com/hermitsh-ai/answers-are-in/main/docs/img/sheet-1-light.png"
    alt="…" width="736">
</picture></p>
```

## The site's copies

The front page has none: it shows the card itself. Older copies in `site/img` stay for pages that may still ask for them.

`before-you-send-3-*.png` (750 by 806), shown by an earlier front page, are the last four lines of the same card's check list, cut on its own lines. They were answered by hand: "No, nobody has been promised a date", "Nobody else, just me", Claude's picks, then "Their old price for good" in place of Claude's pick for current customers.

## Why a GIF

GitHub's documentation names GIF as the moving picture a README shows, and lets a reader stop it: by default it follows the computer's reduced-motion setting, and then shows the first frame. So the loop starts on a frame that is whole on its own and differs from the main picture: the Release agent's question, already answered. A video plays only when uploaded through GitHub's own editor, not from a file in the repository.


## The social preview

`site/og-5.png` is the landing page's `og:image`, served at `/og-5.png`. The older ones stay at their addresses, where shared links and posts already use them. GitHub's own link preview for the repository is set by hand: Settings, General, Social preview, upload `docs/img/social-6.png`.
