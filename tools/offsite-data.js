// The made-up offsite the pictures and the browser checks in this folder use. /preview shows another sample, card/preview-data.js.
(() => {
  const survey = {
    title: "Team offsite decisions",
    lead: "Five things only you can decide.",
    end: "Next, you see the updated plan. Nothing is booked until you say yes in the chat.",
    sections: [
      { title: "When and where", qs: [
        { id: "month", q: "Which month suits the team best?", why: "The venue needs eight weeks' notice.",
          o: [ { t: "May", d: "Before the busy season.", pick: 1 }, { t: "September", now: 1 }, "November" ] },
        { id: "venue", q: "Which venue?", why: "Both are free in May. The farmhouse is an hour further out.",
          o: [ { t: "The lakeside lodge", d: "Sleeps 14, one large room to work in.", pick: 1 }, { t: "The farmhouse", d: "Sleeps 20, two rooms, cheaper by a third." } ] },
        { id: "nights", q: "How many nights?",
          o: [ "One night", { t: "Two nights", pick: 1, now: 1 }, "Three nights" ] }
      ] },
      { title: "What happens there", qs: [
        { id: "extras", q: "Which extras should be booked?", multi: 1,
          o: [ { t: "A group dinner", pick: 1 }, { t: "A half-day walk", pick: 1 }, "An outside speaker" ] },
        { id: "budget", q: "What is the ceiling per person?", why: "Last year came to $410.",
          o: [ "$350", { t: "$450", pick: 1 }, "$600" ] }
      ] },
      { title: "Anything else", qs: [
        { id: "notes", q: "Anything else you want changed, or want to ask?", free: 1 } ] }
    ]
  };
  // After Send: the plan as it now stands, in plain words. Written beforehand for every answer the demo allows, so no Claude
  // is asked and nothing goes anywhere. It reads the answers from the message the card sent, by each question's id, and
  // says only what the demo's own questions say.
  const SAY = {
    month: { "May": "May", "September": "September", "November": "November" },
    venue: { "The lakeside lodge": "the lakeside lodge", "The farmhouse": "the farmhouse" },
    nights: { "One night": "one night", "Two nights": "two nights", "Three nights": "three nights" },
    extras: { "A group dinner": "a group dinner", "A half-day walk": "a half-day walk", "An outside speaker": "an outside speaker" },
    budget: { "$350": "$350", "$450": "$450", "$600": "$600" }
  };
  const ASKED = ["month", "venue", "nights", "extras", "budget"];
  const WHAT = { month: "The month", venue: "The venue", nights: "How long", extras: "The extras", budget: "The ceiling per person" };
  const OF = { month: "the month", venue: "the venue", nights: "how long", extras: "the extras", budget: "the ceiling" };
  const NOW = { month: "September", nights: "Two nights" };
  const WHY = {
    month: "The venue needs eight weeks' notice; May is before the busy season.",
    venue: "The lakeside lodge sleeps 14, with one large room to work in. The farmhouse sleeps 20 in two rooms, a third cheaper, an hour further out.",
    nights: "Two nights is the plan as it stands.",
    extras: "A group dinner and a half-day walk are the suggestion.",
    budget: "Last year came to $410."
  };
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const and = list => list.length < 2 ? list.join("") : list.slice(0, -1).join(", ") + " and " + list[list.length - 1];
  const quote = v => "\u201c" + v + "\u201d";
  function read(text) {
    const got = {};
    let id = "", open = false;
    for (const line of String(text).split("\n")) {
      if (line === "Not answered:") { open = true; continue; }
      const head = line.match(/^\d+\. \[([a-z0-9_-]+)\]/);
      if (head) { id = head[1]; got[id] = { open }; continue; }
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
  function plan(text) {
    const got = read(text), set = {}, still = [], also = [];
    for (const id of ASKED) {
      const g = got[id] || { open: true };
      if (g.talk) still.push(`${WHAT[id]}: to talk through. ${WHY[id]}`);
      else if (g.chose === undefined) still.push(`${WHAT[id]}: not answered yet.`);
      else {
        // Each part is one of the demo's own options, or what they typed under Other, which runs to the end
        const parts = g.chose.split("; "), at = parts.findIndex(p => p.startsWith("Other: "));
        const known = (at < 0 ? parts : parts.slice(0, at)).filter(p => has(SAY[id], p));
        if (known.length) set[id] = known;
        if (at >= 0) still.push(`${WHAT[id]}: you wrote ${quote(parts.slice(at).join("; ").slice(7))}, to check before it goes in.`);
      }
      if (g.note) also.push(`Your note on ${OF[id]}: ${quote(g.note)}`);
    }
    if (got.notes && got.notes.wrote) also.push(`You also wrote: ${quote(got.notes.wrote)}`);
    const say = (id, i = 0) => SAY[id][set[id][i]];
    const core = [set.nights && say("nights"), set.month && "in " + say("month"), set.venue && "at " + say("venue")].filter(Boolean).join(" ");
    const phrases = [core, set.extras && "with " + and(set.extras.map((_, i) => say("extras", i))), set.budget && `at most ${say("budget")} a head`].filter(Boolean);
    const out = [phrases.length ? `The offsite: ${phrases.join(", ")}.` : "Nothing in the plan is settled yet."];
    const changed = ["month", "nights"].filter(id => set[id] && set[id][0] !== NOW[id]).map(id => `${say(id)}, not ${SAY[id][NOW[id]]}`);
    if (changed.length) out.push(`Changed from the plan as it stood: ${changed.join("; ")}.`);
    if (still.length) out.push("Still to settle:", ...still);
    out.push(...also, "Nothing is booked until you say yes in the chat.");
    return out;
  }
  window.PREVIEW = {
    name: "Answers Are In",
    before: [
      ["me", "Go through the offsite plan and tell me what's still open."],
      ["ai", "I've been through it. Most of it is settled; five things are yours to decide, so I've put them on a card, with room for anything else."]
    ],
    toolInput: survey,
    toolResult: { content: [{ type: "text", text: "The card is showing 6 questions." }], structuredContent: { survey } },
    onMessage: plan
  };
})();
