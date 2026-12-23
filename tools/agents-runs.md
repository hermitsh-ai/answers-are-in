# How the sample's card was made

The sample at `/preview` is about four made-up agents. Its card isn't written by hand: a fresh Claude made it from the message below,
and it is kept word for word in `agents-card.json`. The replies after Send are written for every answer the page allows, in the words
the fresh Claudes used. These are the runs, all on 22 December 2026.

**The set-up.** Each run was a new Claude (Opus 5.6) in Claude Code. It was given the connector's instructions and its tool exactly as the
server sends them, and the chat, and nothing else. It couldn't call the tool, so it wrote down the arguments it would send. It was told
not to guess what a test would like to see.

| Run | The chat | What the card had |
| --- | --- | --- |
| 1 | Claude had passed on four agents' reports in one long message. The person said "I can't keep up with this. Put everything you need from me on one card." | 8 questions, 6 picks, the two only the person can answer first. Grouped by topic: the agents' names were lost |
| | *Then one sentence was added to the tool, where it describes a group's title: "When the questions come from several agents or chats, give each its own group and use its name here, so the person sees who asked."* | |
| 2, 4 | A shorter version of the same, then "I can't keep up with this. Put it all on one card." | Both: 8 questions, 6 picks, the same two first, a group for each agent by name |
| 3, 5 | In an empty chat: "I run several agents and can't keep up. I'll paste their latest messages. Put everything they need from me on one card, with your pick on each." Claude asked for the paste, and was given it | Both: the same. Both offered a short reply for each agent, to paste back |
| 6, 7 | The message below, in one go | Both: the same. **Run 6 made the sample's card** |
| 8, 9 | The four agents' messages, then only "Put everything they need from me on one card, with your pick on each." | Both: the same |

Eight runs out of eight with the sentence named the agents. That is a good sign, not a promise: Claude writes a new card each time.

**After the answers.** Runs 6 and 7 were then sent answers as the card sends them. Nobody asked for replies. Both wrote one for each agent,
ready to paste. In run 7 one question had no answer: Claude held back that agent's reply, asked again, and said of the others "I can't send
them from here." From run 6, whole:

> **Release agent:** No customer has been promised a launch date, and nobody but me has to agree. Suggest the earliest date you think is safe, allowing for the 3 tickets still open and the move of the old bookings. Don't go live until I've said yes to the date.
>
> **Code agent:** Move the last 12 months of bookings and leave the older ones out. Keep the old login working for 30 days after launch, then stop it. Tell the release agent when the last 3 tickets and the bookings move will be done.
>
> **Design agent:** Use the calendar home page. Leave the 31 old blog posts where they are.
>
> **Pricing agent:** The free plan allows 10 bookings a month. Current customers keep their old price for good, so the new price is for new customers only.

## The message, as the page shows it

I run several agents and can't keep up. Here are their latest messages. Put everything they need from me on one card, with your pick on each.

Release agent: The checklist is drafted and the rollback is tested. I can't set the launch date. Has a customer been promised one, this month or next? And who else has to agree before it goes live: nobody, your business partner, or a client?

Code agent: 41 of 44 tickets are closed. The old bookings go back to 2019. I'd move the last 12 months. All of them adds two days, or we move none. I'd keep the old login for 30 days. 90 means running both systems, and stopping it on launch day brings support mail.

Design agent: Both home pages are done. The calendar one took fewer taps to book, so I'd use it. The photo one looks better in screenshots. 31 old blog posts still get visits. I'd leave them where they are. They could move into the help pages, or go.

Pricing agent: I'd allow 10 bookings a month on the free plan. 5 feels stingy, 25 removes the reason to pay. Current customers: I'd keep their old price for a year. Or the new price at once, or the old one for good.

## What Claude said under the card

> The card is up, grouped by agent, with my pick marked on everything except the release agent's two questions, since only you know those answers.
