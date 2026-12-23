# How the sample's card was made

The sample at `/preview` is about four made-up agents. Its card isn't written by hand: a fresh Claude made it in the chat below, where it
had run the agents itself, and it is kept word for word in `agents-card.json`. The page folds each agent's part to a line. What Claude says after Send is written for every answer
the page allows, from what two fresh Claudes said. These are the runs, all on 22 December 2026.

**The set-up.** Each run was a new Claude (Opus 5.6) in Claude Code. It was given the connector's instructions and its tool exactly as the
server sends them, and the chat, and nothing else. It couldn't call the tool, so it wrote down the arguments it would send. It was told
not to guess what a test would like to see.

| Run | The chat | What the card had |
| --- | --- | --- |
| 1 | Claude had passed on four agents' reports in one long message. The person said "I can't keep up with this. Put everything you need from me on one card." | 8 questions, 6 picks, the two only the person can answer first. Grouped by topic: the agents' names were lost |
| | *Then one sentence was added to the tool, where it describes a group's title: "When the questions come from several agents or chats, give each its own group and use its name here, so the person sees who asked."* | |
| 2, 4 | A shorter version of the same, then "I can't keep up with this. Put it all on one card." | Both: 8 questions, 6 picks, the same two first, a group for each agent by name |
| 3, 5 | In an empty chat: "I run several agents and can't keep up. I'll paste their latest messages. Put everything they need from me on one card, with your pick on each." Claude asked for the paste, and was given it | Both: the same. Both offered a short reply for each agent, to paste back |
| 6, 7 | An earlier sample's message, in one go: the four reports, then the same sentence | Both: the same. Run 6 made the earlier sample's card |
| 8, 9 | The four agents' messages, then only "Put everything they need from me on one card, with your pick on each." | Both: the same |
| 10, 11 | The chat below: Claude had run the four agents itself, and reported in one long message. Then "Put your questions for me on one card, with your pick on each." | Both: the same, a group for each agent's part |
| 14, 15 | The same chat, then "Put everything you need from me on one card, with your pick on each." | Both: the same. **Run 14 made the sample's card** |
| 16, 17 | The same chat and the same words as 14 and 15, after the tool's line on what stands under a question was changed (below) | Both: the same, and every question can be decided without looking back at the report |

Fourteen runs out of fourteen with the sentence kept each agent's questions together under its name. That is a good sign, not a promise: Claude writes a new card each time.

**What stands under a question.** A tester found too little there to decide on: under the third question the sample's card says only "They go back to
2019." The tool asked for "What is at stake, in a sentence or two. Optional." It now asks for what the person needs to know to decide without looking back
at the chat, in Claude's own words and never copied from a report. Runs 14 and 15 left three and four of the eight questions with nothing under them, and wrote 5 to 22
words under the rest. Runs 16 and 17 wrote 19 to 39 words under every one. Under the third, run 16: "The old bookings go back to 2019. The last 12 months are the ones
people are most likely to need, and moving only those avoids two extra days of work."

**After the answers.** Runs 12 and 13: two more fresh Claudes were given the same chat, run 10's card, and the answers as the card sends them: the two questions
only the person can answer, five picks taken, and "The old price for good" chosen. They were told that they could write to the four agents.
Both wrote to all four agents first, then told the person what each does next, asked for nothing already settled, and kept the launch
for a typed yes. One of them, whole:

> Thanks, that settles everything the agents were waiting on. I've sent all four back to finish, working on the test copy only.
>
> - **Code** is moving the last 12 months of bookings and closing the last three tickets. I also told it to bring over every upcoming booking, so none get lost. The old login stops 30 days after launch.
> - **Design** is finishing the calendar home page and checking that the 31 blog posts still open at their current addresses.
> - **Pricing** is setting the free plan at 10 bookings a month and changing its plan so current customers keep the old price for good. That needs a few rules, such as what someone pays if they change plan, or leave and come back. If any of those is a real choice, I'll bring it to you with a suggestion.
> - **Release** is updating the checklist. With no date promised and nobody else to ask, the launch date now depends on how much work Code has left.
>
> You don't need to do anything right now. Next I'll bring you a suggested launch date, and nothing goes live until you say yes here.

The sample says less: only what each agent is on next, from the answers alone.

## The chat, as the page shows it

> We launch the new booking site soon. Can you send out agents to get it ready? One on the release, one on the code, one on design, one on pricing. Tell me when they're back.

*(Claude ran the four agents. The runs were told so; no agent really ran.)*

> All four are back. Here is where things stand.
>
> The release side is in good shape. The checklist is drafted and the rollback has been run through once on the test copy, and it took under two minutes. What the release agent couldn't do is set the launch date, because it doesn't know whether a customer has already been promised one, this month or next, or who else has to agree before it goes live: nobody, your business partner, or a client.
>
> On the code, 41 of 44 tickets are closed, and the last three are small. The old bookings go back to 2019, and the code agent would move the last 12 months of them. Moving all of them adds two days, and moving none is also possible. It would keep the old login working for 30 days after launch. Keeping it for 90 means running both systems for that long, and stopping it on launch day will bring support mail.
>
> Design finished both home pages and tried them out. The one with the calendar took fewer taps to book, so the design agent would use that one, though the one with the big photo looks better in screenshots. It also found that 31 old blog posts still get visits. It would leave them where they are, but they could be moved into the help pages or removed.
>
> Pricing compared five similar tools. The pricing agent would allow 10 bookings a month on the free plan: 5 feels stingy, and 25 removes the reason to pay. For current customers it would keep the old price for a year. The other ways are the new price at once, or the old price for good.
>
> Nothing has been published or changed on the live site. Once these are settled, the agents can finish their parts.

> Put everything you need from me on one card, with your pick on each.

## What Claude said under the card

> The card is up, with my pick marked on six of the eight. The two release questions have no pick because only you know those answers.

## The survey page, seen working

22 December 2026. A session in the Code tab of Claude's desktop app made a survey page with pictures: two questions and "anything else". A person answered the two on the page, and typed "answers are in" in the chat. The same
session then read the answers from the page itself, not from the chat, and acted on them. In which app or browser the page was answered wasn't noted.
