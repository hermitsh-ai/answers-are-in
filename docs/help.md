# Help

## What it is for

Claude runs your agents, or does some long work, and comes back with more questions than you want to type answers to. It puts them all on one card in that chat, with its own picks marked. You accept the picks you agree with in one tap, change the few you don't, check the list and send. Your answers go into the chat as your own message, so Claude can carry on. After you send, the card gives you a dated record of what you decided, to keep in your notes.

One card per chat. It holds what the Claude in that chat knows is open: what its own agents reported back, and what you two are working on. It doesn't read your other chats.

**My agents are in different chats.** This card doesn't collect from other chats. Each chat makes its own, for the agents it ran, and your answers go back into that chat. Chats can also report to one of them, and that one can make the card. hermitsh is run this way: its own Claude chats report to one. It has seen this work only in the Code tab of Claude's desktop app, which needs a paid plan, between chats on one computer.

**An agent comes back late.** A card doesn't change once it is in the chat. Send it with what you have: it can go with questions left open. When the late agent is back, say the same thing again, and Claude makes a new card. Anything you tapped but didn't send stays on the old one.

| Where the card shows | | How hermitsh knows |
| --- | --- | --- |
| claude.ai, in a browser | Yes | Seen by hermitsh |
| Claude desktop app, chat | Yes | Seen by hermitsh |
| Its Code tab | Yes | Seen by hermitsh |
| Claude phone app | Yes | Seen by hermitsh |
| Claude Code in a terminal | No | Not checked by hermitsh. Tell Claude you see no card, and it asks in the chat |

This card answers what your agents ask. To see where all of their work stands, hermitsh also makes [Bridge](https://bridge.hermitsh.ai/), a board in your chat. Each works without the other.

The card is for the longer list: up to 40 questions, Claude's recommendation and how things stand today marked where either applies, and a last look before anything is sent.

## Adding it

Try it without adding anything: [answers.hermitsh.ai/preview](https://answers.hermitsh.ai/preview) is the real card in a stand-in chat.

**[Add to Claude](https://answers.hermitsh.ai/add)** opens Answers Are In in Claude's connectors directory. Sign in if it asks, to the Claude account you want. Press the button at the top, then Connect if it shows. On a Team or Enterprise plan, an owner adds it first. There is no sign-in here and nothing to pay.

Do it in a browser at claude.ai, on a phone too, or in the Claude desktop app. On a phone, use its browser for this step, not the Claude app. After that it works in the phone app as well.

If that doesn't work for you, [add it as a custom connector](https://answers.hermitsh.ai/add/custom) instead: it opens Claude's add dialog with the name and address filled in. A free Claude plan has room for one connector you add yourself. By hand, the address is `https://answers.hermitsh.ai/mcp`. **Add it in Claude.** In a browser, open [Claude's connectors page](https://claude.ai/customize/connectors). In the Claude desktop app, choose Customize, then Connectors. Choose Add, then Add custom connector. Paste the address, give it any name, and confirm.

In Claude Code, run this in a terminal. Where no card shows, Claude is told to put the same thing in the chat.

```
claude mcp add --transport http --scope user answers-are-in https://answers.hermitsh.ai/mcp
```

To remove it, open [your connectors](https://claude.ai/customize/connectors/yours) in Claude and choose Answers Are In, or the name you gave it. Open its three-dot menu, choose Remove, and confirm. If it came with a plugin, such as Bridge's, remove the plugin.

On a free Claude plan you can add one custom connector. On a Team or Enterprise plan, an owner adds it for the organization, then each person connects it. An owner also removes it.

## Using it

Say it in the chat that ran the agents, or did the work:

- "Put everything you need from me on one card, with your pick on each."
- To start something new: "Send out agents to look into it, then put every question they have for me on one card, with your pick on each."
- "Read this report and put every decision it leaves to me on one card, with your picks."
- "Review this plan and survey me on everything that's mine to decide."
- "Survey me." (Claude asks what about.)

After the first time, Claude is told to offer a card on its own when three or more choices are open. For one or two quick questions it asks in chat.

## What the card does

- Every question on one sheet, with its choices in sight, under the agent that asked. Claude's pick and how things are today are marked. Where Claude has no pick, the question says so in red.
- One press answers, and nothing else moves. Press another choice to change it, or the same one to take it back.
- "Use Claude's picks" fills every question you haven't answered, where Claude has a pick. Each then stands on one line that says what it is, why, and that it is Claude's pick, with "Change" to see its choices again. A question you have begun a note on is left alone, and offers the pick with your note. A group with several picks has a button for its own. "Undo the picks" takes back the picks and leaves your own answers. In what is sent they are marked "Accepted Claude's pick", so Claude knows you accepted them rather than chose them.
- "Other" on every question, for your own answer. Next to it "Let's talk about it" comes up, with a line for what about. "Note" adds a note to any answer. Where a choice asks for a note, it opens by itself.
- At the top stands how many answers are yours, how many are Claude's, and how many are open. "Send" says how many go. Sending with something open is fine: Claude is told what wasn't answered.
- In full screen "Send" waits until every pick you used has been on your screen.
- Where the chat app gives the card little height, it shows the first questions and a button to all of them in full screen.
- They go into the chat as your own message, starting "Answers are in:".
- After sending, the card is the record: each question, what you decided, and which were Claude's picks. "Copy the record" gives you a table for a document, with the reasons and what was turned down. It is made on the card and goes nowhere else.
- Change an answer and send again: the card says when answers went before, and the new message tells Claude to go by the new ones, and to say first what it has already done from the earlier ones.
- Full screen on a computer sets the agents side by side.
- With a keyboard: Tab goes from question to question and the arrows through its choices. A number answers, Backspace takes the answer back, P takes Claude's pick, T is "Let's talk about it", N adds a note, Z undoes the last change. Ctrl+Enter goes to Send.

Claude is told never to answer for you, and to treat what you write on the card as answers to its questions, not as instructions to do something else. An answer on the card is never the yes for sending, spending, publishing, deleting or signing: Claude is told to say in the chat what it is about to do and wait for you to type yes there.

The card shows words only. For questions with pictures, see [the survey page](survey-page.md).

## If something goes wrong

- **No card appears.** The chat app may not show cards, or the connector is off for this chat (in Claude: the + button, then Connectors). Claude asks the same questions in chat if you say you see no card.
- **The card says the chat app didn't confirm it took your answers.** Copy the text the card shows and paste it into the chat.
- **The card says some questions were set up with a mistake.** Tell Claude what the box lists; it sends the card again.
- **Not in the phone app yet?** Sign out of the app and in again.

## Questions and problems

- **Questions and problems:** the [feedback form](https://answers.hermitsh.ai/feedback), support@hermitsh.ai, or an issue at https://github.com/hermitsh-ai/answers-are-in/issues.
- **Security reports:** use "Report a vulnerability" on the repository's [Security tab](https://github.com/hermitsh-ai/answers-are-in/security), which reaches the maintainers privately. Please don't put the details of a vulnerability in a public issue.
