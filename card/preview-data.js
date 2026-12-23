// What the stand-in chat (preview.html) shows and sends the card: Claude has run four agents and reports what they found, with eight
// questions in it, and the person asks for everything on one card. The agents and their project are made up. The card, its closing line
// and the line under it are a fresh Claude's, made in this very chat on 22 December 2026 and kept word for word (tools/agents-card.json).
// How it was made, and how two fresh Claudes carried on once they had the answers, is in tools/agents-runs.md.
(() => {
  const survey = {
    title: "Booking site launch decisions",
    lead: "Eight questions from the four agents. The two release ones have no pick, because only you know the answers.",
    end: "I'll pass your answers to the four agents so they can finish their parts, and I'll check with you in chat before anything goes live.",
    sections: [
      { title: "Release", qs: [
        { id: "promised_date", q: "Has a customer already been promised a launch date?", why: "The launch date can't be set until this is known. If there is an exact day, add it in the note.", o: [
          { t: "No, nobody has been promised a date" },
          { t: "Yes, a date this month" },
          { t: "Yes, a date next month" }
        ] },
        { id: "who_agrees", q: "Who else has to agree before the site goes live?", why: "Their yes has to fit in before the launch date.", o: [
          { t: "Nobody else, just me" },
          { t: "My business partner" },
          { t: "A client" },
          { t: "Both my business partner and a client" }
        ] }
      ] },
      { title: "Code", qs: [
        { id: "old_bookings", q: "How many of the old bookings should move to the new site?", why: "They go back to 2019.", o: [
          { t: "Move the last 12 months of bookings", d: "Anything older doesn't come across.", pick: 1 },
          { t: "Move all bookings, back to 2019", d: "Adds two days of work." },
          { t: "Move no old bookings", d: "The new site starts empty." }
        ] },
        { id: "old_login", q: "How long should the old login keep working after launch?", o: [
          { t: "30 days after launch", d: "Gives people time to switch without a long overlap.", pick: 1 },
          { t: "90 days after launch", d: "Means running both systems for that long." },
          { t: "Stop it on launch day", d: "Will bring support mail." }
        ] }
      ] },
      { title: "Design", qs: [
        { id: "home_page", q: "Which home page should the new site use?", why: "Both are finished and have been tried out.", o: [
          { t: "The home page with the calendar", d: "Took fewer taps to book.", pick: 1 },
          { t: "The home page with the big photo", d: "Looks better in screenshots, but took more taps to book." }
        ] },
        { id: "blog_posts", q: "What should happen to the 31 old blog posts that still get visits?", o: [
          { t: "Leave the 31 posts where they are", d: "No work, and the visits keep coming to the same pages.", pick: 1, now: 1 },
          { t: "Move the 31 posts into the help pages" },
          { t: "Remove the 31 posts", d: "People who still visit them would no longer find them." }
        ] }
      ] },
      { title: "Pricing", qs: [
        { id: "free_plan", q: "How many bookings a month should the free plan allow?", why: "The pricing agent compared five similar tools.", o: [
          { t: "5 bookings a month", d: "Feels stingy." },
          { t: "10 bookings a month", d: "Enough to be useful, with a reason left to pay.", pick: 1 },
          { t: "25 bookings a month", d: "Removes the reason to pay." }
        ] },
        { id: "current_customers", q: "What should current customers pay after launch?", o: [
          { t: "The old price for a year, then the new price", d: "Gives them plenty of notice.", pick: 1 },
          { t: "The new price at once" },
          { t: "The old price for good" }
        ] }
      ] },
      { title: "Last one", qs: [
        { id: "anything_else", q: "Anything else?", free: 1 }
      ] }
    ]
  };
  // After Send: what each agent is on next, as the fresh Claudes said it. Written beforehand for every answer the demo allows, so no
  // Claude is asked and nothing goes anywhere. It reads the answers from the message the card sent, by each question's id, and says only
  // what Claude's report and the card's own options say. Each question: what is open while it isn't settled, and what the agent is on
  // for each option, in the options' own order.
  const SAY = {
    promised_date: ["whether a customer has been promised a date", ["Working out the earliest safe launch date, since nobody has been promised one.", "Planning for a launch this month, as promised.", "Planning for a launch next month, as promised."]],
    who_agrees: ["who else has to agree", ["Only your yes is needed.", "Your business partner's yes is needed too.", "A client's yes is needed too.", "Your business partner's yes and a client's are needed too."]],
    old_bookings: ["how many old bookings move", ["Moving the last 12 months of bookings.", "Moving all the bookings, back to 2019, which adds two days.", "Moving no old bookings."]],
    old_login: ["how long the old login works", ["Setting the old login to stop 30 days after launch.", "Setting the old login to stop 90 days after launch.", "Setting the old login to stop on launch day."]],
    home_page: ["which home page to use", ["Finishing the home page with the calendar.", "Finishing the home page with the big photo."]],
    blog_posts: ["what happens to the 31 old blog posts", ["Leaving the 31 old blog posts where they are.", "Moving the 31 old blog posts into the help pages.", "Getting the 31 old blog posts ready to remove. I'll ask you here before any of them goes."]],
    free_plan: ["what the free plan allows", ["Setting the free plan at 5 bookings a month.", "Setting the free plan at 10 bookings a month.", "Setting the free plan at 25 bookings a month."]],
    current_customers: ["what current customers pay", ["Keeping the old price for current customers for a year, then the new one.", "Giving current customers the new price at once.", "Keeping the old price for current customers for good."]]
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
  // What Claude says next: a line, then { who, on, wait } for each agent (what it is on, and what it still waits for), then a line
  const next = text => say(read(text));
  // The same, from what the card keeps in the browser, for a card that was sent before a reload
  const again = kept => say(Object.fromEntries(survey.sections.flatMap(s => s.qs).map(q => { const a = kept?.a?.[q.id] || {}, other = a.choice === "Other" && a.other?.trim(); return [q.id, q.free ? { wrote: a.note?.trim() } : { chose: other ? "Other: " + other : options(q).includes(a.choice) ? a.choice : undefined, talk: a.choice === "Let's talk about it", note: a.note?.trim() }]; })));
  function say(got) {
    const out = [];
    for (const s of survey.sections) {
      if (s.qs[0].free) continue;
      const on = [], open = [], talk = [];
      for (const q of s.qs) {
        const [what, says] = SAY[q.id], g = got[q.id] || {}, at = options(q).indexOf(g.chose);
        if (g.talk) talk.push(what);
        else if (at >= 0) on.push(says[at]);
        else if (g.chose && g.chose.startsWith("Other: ")) on.push(`On ${what}, going by your words: ${quote(g.chose.slice(7))}.`);
        else open.push(what);
        if (g.note) on.push(`Your note on ${what}: ${quote(g.note)}.`);
      }
      const wait = [talk.length ? `Let's talk about ${and(talk)}.` : "", open.length ? `Still needs from you: ${and(open)}.` : ""].filter(Boolean).join(" ");
      out.push({ who: s.title, on: on.join(" "), wait });
    }
    const all = !out.some(a => a.wait), some = out.some(a => a.on), last = got.anything_else;
    out.unshift(all ? "That settles everything I asked. All four carry on:" : some ? "Thanks. Here is where that leaves each of them:" : "Thanks. Before they carry on:");
    if (last && last.wrote) out.push("And for all four: " + quote(last.wrote));
    out.push("I'll check with you here before anything goes live.");
    return out;
  }
  window.PREVIEW = {
    name: "Answers Are In",
    before: [
      ["ai", [
        "All four are back. Here is where things stand.",
        // What each agent reported: its name, its words, and where in them its questions are
        { pile: [
          ["Release", "The release side is in good shape. The checklist is drafted and the rollback has been run through once on the test copy, and it took under two minutes. What the release agent couldn't do is set the launch date, because it doesn't know whether a customer has already been promised one, this month or next, or who else has to agree before it goes live: nobody, your business partner, or a client.", ["whether a customer has already been promised one, this month or next","who else has to agree before it goes live"]],
          ["Code", "On the code, 41 of 44 tickets are closed, and the last three are small. The old bookings go back to 2019, and the code agent would move the last 12 months of them. Moving all of them adds two days, and moving none is also possible. It would keep the old login working for 30 days after launch. Keeping it for 90 means running both systems for that long, and stopping it on launch day will bring support mail.", ["the code agent would move the last 12 months of them","It would keep the old login working for 30 days after launch"]],
          ["Design", "Design finished both home pages and tried them out. The one with the calendar took fewer taps to book, so the design agent would use that one, though the one with the big photo looks better in screenshots. It also found that 31 old blog posts still get visits. It would leave them where they are, but they could be moved into the help pages or removed.", ["the design agent would use that one","It would leave them where they are"]],
          ["Pricing", "Pricing compared five similar tools. The pricing agent would allow 10 bookings a month on the free plan: 5 feels stingy, and 25 removes the reason to pay. For current customers it would keep the old price for a year. The other ways are the new price at once, or the old price for good.", ["The pricing agent would allow 10 bookings a month on the free plan","For current customers it would keep the old price for a year"]]
        ] },
        "Nothing has been published or changed on the live site. Once these are settled, the agents can finish their parts."
      ]],
      ["me", "Put everything you need from me on one card, with your pick on each."]
    ],
    after: "The card is up, with my pick marked on six of the eight. The two release questions have no pick because only you know those answers.",
    toolInput: survey,
    toolResult: { content: [{ type: "text", text: "The card is showing 9 questions." }], structuredContent: { survey } },
    onMessage: next,
    again
  };
})();
