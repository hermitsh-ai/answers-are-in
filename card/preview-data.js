// What the stand-in chat (preview.html) shows and sends the card: someone who runs four agents pastes their latest messages into one
// chat and asks for everything on one card. The agents and their project are made up. The card, its closing line and the line under it
// are a fresh Claude's, made from this very message on 22 December 2026 and kept word for word (tools/agents-card.json). How it was
// made, and what Claude wrote back once it had the answers, is in tools/agents-runs.md.
(() => {
  const survey = {
    title: "What your four agents need from you",
    lead: "The release agent's two questions have no pick because only you know the answers; the rest have mine marked.",
    end: "I'll turn your answers into a short reply for each agent that you can paste.",
    sections: [
      { title: "Release agent", qs: [
        { id: "promised-date", q: "Has a customer been promised a launch date?", why: "The checklist is drafted and the rollback is tested, but the release agent can't set the launch date without knowing this.",
          o: [ "No, nobody has been promised a date", { t: "Yes, a date this month", d: "Put the day in the note if you know it." }, { t: "Yes, a date next month", d: "Put the day in the note if you know it." } ] },
        { id: "who-agrees", q: "Who else has to agree before it goes live?",
          o: [ "Nobody else, just me", "My business partner", "A client", "Both my business partner and a client" ] }
      ] },
      { title: "Code agent", qs: [
        { id: "old-bookings", q: "How many of the old bookings should move to the new system?", why: "They go back to 2019.",
          o: [ { t: "The last 12 months of bookings", d: "Keeps the recent ones without the extra two days. The code agent would do this too.", pick: 1 }, { t: "All bookings, back to 2019", d: "Adds two days." }, { t: "No old bookings", d: "The new system starts without any past bookings." } ] },
        { id: "old-login", q: "How long should the old login keep working after launch?",
          o: [ { t: "30 days after launch", d: "Gives people time to switch. The code agent would do this too.", pick: 1 }, { t: "90 days after launch", d: "Means running both systems for that long." }, { t: "Stop it on launch day", d: "Brings support mail." } ] }
      ] },
      { title: "Design agent", qs: [
        { id: "home-page", q: "Which of the two finished home pages should we use?",
          o: [ { t: "The calendar home page", d: "Took fewer taps to book. The design agent would use it too.", pick: 1 }, { t: "The photo home page", d: "Looks better in screenshots." } ] },
        { id: "blog-posts", q: "What should happen to the 31 old blog posts?", why: "They still get visits.",
          o: [ { t: "Leave the posts where they are", d: "No work, and the visits keep coming. The design agent would do this too.", pick: 1, now: 1 }, "Move the posts into the help pages", { t: "Remove the posts", d: "Visitors would no longer find them." } ] }
      ] },
      { title: "Pricing agent", qs: [
        { id: "free-limit", q: "How many bookings a month should the free plan allow?",
          o: [ { t: "5 bookings a month", d: "The pricing agent thinks this feels stingy." }, { t: "10 bookings a month", d: "Enough to be useful, with a reason left to pay. The pricing agent would do this too.", pick: 1 }, { t: "25 bookings a month", d: "The pricing agent thinks this removes the reason to pay." } ] },
        { id: "current-customers", q: "What should current customers pay once the new price starts?",
          o: [ { t: "Their old price for a year, then the new price", d: "Gives them fair warning without two prices forever. The pricing agent would do this too.", pick: 1 }, "The new price at once", "Their old price for good" ] }
      ] },
      { title: "For any of them", qs: [
        { id: "anything-else", q: "Anything else?", free: 1 }
      ] }
    ]
  };
  // After Send: one reply for each agent, ready to paste into its own chat, as the fresh Claudes wrote them. Written beforehand for
  // every answer the demo allows, so no Claude is asked and nothing goes anywhere. It reads the answers from the message the card
  // sent, by each question's id, and says only what the agents' messages and the card's own options say. Each question: what is open
  // while it isn't settled, and what the person tells the agent for each option, in the options' own order.
  const SAY = {
    "promised-date": ["whether a customer has been promised a date", ["No customer has been promised a launch date. Suggest the earliest date you think is safe.", "A customer has been promised a date this month, so plan for that.", "A customer has been promised a date next month, so plan for that."]],
    "who-agrees": ["who else has to agree", ["Nobody but me has to agree. Don't go live until I've said yes.", "My business partner has to agree too. Don't go live until we've both said yes.", "A client has to agree too. Don't go live until we've both said yes.", "My business partner and a client have to agree too. Don't go live until all of us have said yes."]],
    "old-bookings": ["how many old bookings move", ["Move the last 12 months of bookings and leave the older ones out.", "Move all the bookings, back to 2019, even with the two extra days.", "Don't move any old bookings."]],
    "old-login": ["how long the old login works", ["Keep the old login working for 30 days after launch, then stop it.", "Keep the old login working for 90 days after launch, then stop it.", "Stop the old login on launch day."]],
    "home-page": ["which home page to use", ["Use the calendar home page.", "Use the photo home page."]],
    "blog-posts": ["what happens to the 31 old blog posts", ["Leave the 31 old blog posts where they are.", "Move the 31 old blog posts into the help pages.", "Get the 31 old blog posts ready to remove, and ask me before you remove them."]],
    "free-limit": ["what the free plan allows", ["The free plan allows 5 bookings a month.", "The free plan allows 10 bookings a month.", "The free plan allows 25 bookings a month."]],
    "current-customers": ["what current customers pay", ["Current customers keep their old price for a year, then pay the new one.", "Current customers pay the new price at once.", "Current customers keep their old price for good, so the new price is for new customers only."]]
  };
  const options = q => q.o.map(o => typeof o === "string" ? o : o.t);
  const and = list => list.length < 2 ? list.join("") : list.slice(0, -1).join(", ") + " and " + list[list.length - 1];
  const quote = v => "“" + v + "”";
  function read(text) {
    const got = {};
    let id = "";
    for (const line of String(text).split("\n")) {
      if (line === "Not answered:") continue;
      const head = line.match(/^\d+\. \[([a-z0-9_-]+)\]/);
      if (head) { id = head[1]; got[id] = {}; continue; }
      if (!id) continue;
      const g = got[id];
      let m;
      if ((m = line.match(/^ {3}(?:Accepted Claude's pick|Chose): (.*)$/))) g.chose = m[1];
      else if (line === "   Wants to talk about it") g.talk = true;
      else if ((m = line.match(/^ {3}Wrote: (.*)$/))) { g.wrote = m[1]; g.last = "wrote"; }
      else if ((m = line.match(/^ {3}Note: (.*)$/))) { g.note = m[1]; g.last = "note"; }
      else if ((m = line.match(/^ {3}\| (.*)$/)) && g.last) g[g.last] += " " + m[1];
    }
    return got;
  }
  // The replies as { to, say }, and plain lines around them
  function replies(text) {
    const got = read(text), out = [], open = [], talk = [];
    for (const s of survey.sections) {
      if (s.qs[0].free) continue;
      const say = [];
      for (const q of s.qs) {
        const [what, says] = SAY[q.id], g = got[q.id] || {}, at = options(q).indexOf(g.chose), whose = `${what} (${s.title})`;
        if (g.talk) talk.push(whose);
        else if (at >= 0) say.push(says[at]);
        else if (g.chose && g.chose.startsWith("Other: ")) say.push(`On ${what}: ${quote(g.chose.slice(7))}.`);
        else open.push(whose);
        if (g.note) say.push(`My note on ${what}: ${quote(g.note)}.`);
      }
      if (say.length) out.push({ to: s.title, say: say.join(" ") });
    }
    const last = got["anything-else"];
    if (last && last.wrote) out.push({ to: "All four agents", say: last.wrote });
    if (out.length) out.unshift(out.length > 1 ? "Here is a reply for each agent, ready to paste into its own chat." : "Here is a reply, ready to paste.");
    if (talk.length) out.push(`To talk through here first: ${and(talk)}.`);
    if (open.length) out.push(`Still open: ${and(open)}.`);
    out.push("I can't send these from here. In a chat that can reach your agents, ask Claude to pass them on.");
    return out;
  }
  window.PREVIEW = {
    name: "Answers Are In",
    before: [
      ["me", [
        "I run several agents and can't keep up. Here are their latest messages. Put everything they need from me on one card, with your pick on each.",
        ["Release agent:", "The checklist is drafted and the rollback is tested. I can't set the launch date. Has a customer been promised one, this month or next? And who else has to agree before it goes live: nobody, your business partner, or a client?"],
        ["Code agent:", "41 of 44 tickets are closed. The old bookings go back to 2019. I'd move the last 12 months. All of them adds two days, or we move none. I'd keep the old login for 30 days. 90 means running both systems, and stopping it on launch day brings support mail."],
        ["Design agent:", "Both home pages are done. The calendar one took fewer taps to book, so I'd use it. The photo one looks better in screenshots. 31 old blog posts still get visits. I'd leave them where they are. They could move into the help pages, or go."],
        ["Pricing agent:", "I'd allow 10 bookings a month on the free plan. 5 feels stingy, 25 removes the reason to pay. Current customers: I'd keep their old price for a year. Or the new price at once, or the old one for good."]
      ]]
    ],
    after: "The card is up, grouped by agent, with my pick marked on everything except the release agent's two questions, since only you know those answers.",
    toolInput: survey,
    toolResult: { content: [{ type: "text", text: "The card is showing 9 questions." }], structuredContent: { survey } },
    onMessage: replies
  };
})();
