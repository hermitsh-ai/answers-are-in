# Pictures

Made by `node tools/pictures.mjs` from the real card in the stand-in chat at `/preview`, with the made-up offsite questions in `tools/offsite-data.js`. No real person's answers appear in any of them. Run the script again after a change to the card; it needs Edge or Chrome and nothing else. Run one at a time: runs started close together no longer stop each other, but they write the same files. Update a checkout before making pictures: an older checkout still has the old start-up sweep, which stops any run's browser, a newer run's included. With `ORG_OUT` naming a file outside this repository, a run also makes the hermitsh organisation page's picture: the top of the light hero, 900 pixels wide.

A rerun can change a picture's bytes when nothing in the card changed, and the tests then fail, because a published picture never changes under its name. Discard such a difference with `git checkout -- docs/img site/og-2.png`. If the card really changed, give each changed picture a new name (at the top of the script) and point the README and the site at it.

The card is 480 pixels wide on screen, so its words stay readable in a phone's 309-pixel column, and is photographed at 3.43 times that, 1646 pixels, so it is sharp in the 823-pixel column on a laptop. Show each picture at `width="100%"`, at its full address on raw.githubusercontent.com, never a relative one: GitHub's API hands the README's HTML to apps with picture addresses exactly as written, and a relative one shows nothing there. Those addresses are cached, so a picture already on main never changes: a changed picture gets a new name. The tests check both. The page behind the card is see-through, so the card's rounded corners sit on GitHub's own white or black.

## Alt text

**main-3-light.png, main-3-dark.png** (1646 wide; the site's copies in site/img, 1040 wide): The card before sending: five decisions for a made-up team offsite. Four are Claude's picks; the month, September, was chosen by hand, and the last row says why. Each line can be changed, and one button sends them all. Its caption: “Five decisions: four are Claude's picks, one was chosen by hand. Made-up content.” The main photo: the whole card at its check screen, every decision on one surface, most already answered by Claude's picks. The README and the landing page show it first. `node tools/pictures.mjs --main` makes this one alone. It is from card 0.4.6 and the others above and below from 0.4.8, whose check list looks the same. Lower numbers are older cards, kept for whoever still asks for them.

**social-4.png**, also `site/og-3.png` (1280 by 640): Answers Are In: Claude makes the plan. You only touch the choices you'd change. Beside it, the card before sending: five made-up decisions, four marked as Claude's pick.

**org-3.png** (900 by 507): the same picture at the organisation page's size, with the same alt text; the hermitsh organisation page keeps its own copy.

**hero-3-light.png, hero-3-dark.png** (1646 by 1075): The card asks which month suits the team best. May is marked as Claude's pick, September as how it is now.

**check-3-light.png, check-3-dark.png** (1646 by 1183): The last screen of the card lists each decision with its answer. One was chosen by hand; the others are marked as Claude's pick.

**walkthrough-4-light.gif, walkthrough-4-dark.gif** (5 frames of one height, 6 seconds, the last held for 2, looping): The card in use: September is chosen by hand, then Use Claude's picks for the rest is pressed and fills in the other four decisions, the last screen lists each answer, and the answers are handed to the chat.

If the loop is ever retaken, keep the sent screen's line "If you don't see them there, look in your message box, or allow them if the chat asks." in frame.

**The same names without a number, or with a lower one** (`main-*.png`, `hero-*.png`, `check-*.png`, `walkthrough-2-*.gif`, `social-2.png`, `org-2.png`, and `site/og.png`): the card before version 0.4.4. Its list of six rows stood under "5 of 5 answered", and the budget had no currency. The README and the site no longer show them. They stay, because listings, posts and saved pages may still ask for them.

**walkthrough-light.gif, walkthrough-dark.gif**: the earlier loop, which never showed the picks button pressed. The README no longer uses them; they stay for one release, because their addresses may still be cached.

**social.png** (1280 by 640): the earlier link preview, no longer used.

## Light and dark

```html
<p><picture>
  <source media="(prefers-color-scheme: dark)"
    srcset="https://raw.githubusercontent.com/hermitsh-ai/answers-are-in/main/docs/img/hero-3-dark.png">
  <img src="https://raw.githubusercontent.com/hermitsh-ai/answers-are-in/main/docs/img/hero-3-light.png"
    alt="…" width="100%">
</picture></p>
```

## The site's copies

The same run writes narrower copies for answers.hermitsh.ai into `site/img`, at most 1040 pixels wide, the most its page column needs: `main-3-*.png`, `hero-3-*.png`, `walkthrough-4-*.gif`, and `walkthrough-4-still-*.png`, a still of the loop's first frame. The page shows the still until the loop is on screen, keeps it for anyone who asked for less motion or less data, and has Pause under the loop. A rerun's byte differences there are discarded the same way: `git checkout -- site/img`.

`before-you-send-2-*.png` (750 by 566; the ones without a number are the same lines on card 0.4.5), in step 3 of the front page, are four rows of a real card's check screen, cut on its own lines. A fresh Claude made the card from the page's first message on 22 December 2026; its questions, word for word, are in `tools/birthday-card.json`. They were answered by hand: Claude's picks, then "Someone else's, and they know about the dinner", "All adults", "Roast chickens with lemon and herbs" and "Bake one at home". The front page no longer shows the loop; its files stay, for the README and for whoever still asks for them.

## Why a GIF

GitHub's documentation names GIF as the moving picture a README shows, and lets a reader stop it: by default it follows the computer's reduced-motion setting, and then shows the first frame. So the loop starts on a frame that is whole on its own and differs from the hero: September already chosen. A video plays only when uploaded through GitHub's own editor, not from a file in the repository.

`check-3-*.png` is the still for wherever a loop can't go.

## The social preview

`site/og-3.png` is the landing page's `og:image`, served at `/og-3.png`. The older `site/og.png` and `site/og-2.png` stay at `/og.png` and `/og-2.png`, where shared links and posts already use it. GitHub's own link preview for the repository is set by hand: Settings, General, Social preview, upload `docs/img/social-3.png`.
