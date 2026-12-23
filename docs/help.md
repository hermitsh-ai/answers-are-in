# Help

## What it is for

When several agents need answers from you, or one long message is full of questions, Claude puts them all on one card in your chat, with its own picks marked. You accept the picks you agree with in one tap, change the few you don't, check the list and send. Your answers go into the chat as your own message, so Claude can carry on. After you send, the card gives you a dated record of what you decided, to keep in your notes.

The card holds what the Claude in that chat knows is open: what its own agents reported back, what other chats sent it, or what you pasted. It doesn't read your other chats. The card shows on claude.ai and in the Claude desktop app, its Code tab included.

This card answers what your agents ask. To see where all of their work stands, hermitsh also makes [Bridge](https://bridge.hermitsh.ai/), a board in your chat. Each works without the other.

Claude can already ask a question or two with buttons. The card is for the longer list: up to 40 questions, Claude's recommendation and how things stand today marked where either applies, and a last look before anything is sent.

## Adding it

Try it without adding anything: [answers.hermitsh.ai/preview](https://answers.hermitsh.ai/preview) is the real card in a stand-in chat.

**[Add to Claude](https://answers.hermitsh.ai/add)** opens Answers Are In in Claude's connectors directory. Sign in there if it asks, press the button at the top to add it, then Connect if it is shown. It opens Claude in the browser you are using, so check it is signed in to the Claude account you want. There is no sign-in here and nothing to pay.

Do it in a browser at claude.ai, on a phone too, or in the Claude desktop app. On a phone, use its browser for this step, not the Claude app. After that it works in the phone app as well.

If that doesn't work for you, [add it as a custom connector](https://answers.hermitsh.ai/add/custom) instead: it opens Claude's add dialog with the name and address filled in. A free Claude plan has room for one connector you add yourself. By hand, the address is `https://answers.hermitsh.ai/mcp`. **Add it in Claude.** In a browser, open [Claude's connectors page](https://claude.ai/customize/connectors). In the Claude desktop app, choose Customize, then Connectors. Choose Add, then Add custom connector. Paste the address, give it any name, and confirm.

In Claude Code, run this in a terminal. Where no card shows, Claude is told to put the same thing in the chat.

```
claude mcp add --transport http --scope user answers-are-in https://answers.hermitsh.ai/mcp
```

To remove it, open [your connectors](https://claude.ai/customize/connectors/yours) in Claude and choose Answers Are In, or the name you gave it. Open its three-dot menu, choose Remove, and confirm.

On a free Claude plan you can add one custom connector. On a Team or Enterprise plan, an owner adds it for the organization, then each person connects it. An owner also removes it.

## Using it

Tell Claude what to gather:

- "I run several agents and can't keep up. I'll paste their latest messages. Put everything they need from me on one card, with your pick on each."
- In a chat your agents already report to: "Put everything you need from me on one card."
- "Read this report and put every decision it leaves to me on one card, with your picks."
- "Review this plan and survey me on everything that's mine to decide."
- "Survey me." (Claude asks what about.)

After the first time, Claude is told to offer a card on its own when three or more choices are open. For one or two quick questions it asks in chat.

## What the card does

- When several agents asked, each one's name stands above its questions, and on the check list too.
- One question at a time, with Claude's pick and how things are today marked. One tap answers and moves on.
- "Use Claude's picks for the rest" fills every question you haven't answered, where Claude has a recommendation. Those answers are marked "Accepted Claude's pick" in what is sent, so Claude knows you accepted them rather than chose them.
- "Other" with a write-in, "Let's talk about it" and a note on every question.
- A last look at every answer, then "Send answers": they go into the chat as your own message, starting "Answers are in:".
- "Keep a record" after sending: the title, the date, each question and what you decided, as plain text to copy. It is made on the card and goes nowhere else.
- Full screen shows every question down one column.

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
