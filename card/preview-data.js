// What the stand-in chat (preview.html) sends the card: eight of the twelve questions on a card Claude really made, from the
// main page's first message, on 22 December 2026 (all of it is in tools/birthday-card.json). The questions and their options are
// word for word, with one exception: the date question's two dates are worked out from today, so its reason and the small print
// under its options are reworded to stay true. The two that only the person can answer come first, and the closing line says what
// this page does next.
(() => {
  // "Next Saturday" could be the coming one or the one after: both, as the real card wrote them. On a Saturday, the coming one is a week away
  const day = add => { const d = new Date(); d.setDate(d.getDate() + ((6 - d.getDay() + 7) % 7 || 7) + add); return d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" }); };
  const LATER = day(7), SOON = day(0);
  const survey = {
    title: "Birthday dinner for ten",
    lead: "The draft plan is in the chat; these are the parts only you can settle.",
    end: "Next, you see the updated plan. Nothing is booked until you say yes in the chat.",
    sections: [
      { title: "Only you know", qs: [
        { id: "birthday", q: "Whose birthday is it?", why: "It changes the invitation, the toast and who gets a say in the menu.",
          o: [ "Mine", "Someone else's, and they know about the dinner", { t: "Someone else's, and it's a surprise", d: "I'll add a cover story and an arrival plan" } ] },
        { id: "guests", q: "Who are the ten?", why: "The draft assumes adults. Children would change the drinks, the timing and the amount of food.",
          o: [ "All adults", "Mostly adults, with one to three children", "Four or more children" ] }
      ] },
      { title: "The plan", qs: [
        { id: "date", q: "Which Saturday is the dinner?", why: "\"Next Saturday\" could mean either one.",
          o: [ { t: LATER, d: "More time to invite people, order a cake and shop", pick: 1 }, { t: SOON, d: "Only days away: invite people today" } ] },
        { id: "place", q: "Where should it be?",
          o: [ { t: "At my home", d: "$400 covers dinner, wine and a cake", pick: 1 }, { t: "At a friend's or relative's home", d: "Same budget, but the food has to travel" }, { t: "At a restaurant", d: "About $30 each on the menu before tax and tip, and a table for ten to book right away" } ] },
        { id: "diets", q: "Which allergies or diets do we need to cook around?", why: "The draft has one meat-free main. An allergy could change the whole menu.", multi: 1,
          o: [ { t: "I'm not sure yet, so ask everyone in the invitation", pick: 1 }, "Vegetarian", "Vegan", "Gluten-free", "Nut allergy", "None, I've already checked" ] },
        { id: "main", q: "What should the main dish be?",
          o: [ { t: "Beef braised in red wine, with mashed potatoes", d: "About $75 for the beef; made the day before", pick: 1 }, { t: "Roast chickens with lemon and herbs", d: "About $45 for three; has to be cooked while guests are there" }, { t: "Slow-roasted pork tacos, build your own", d: "About $55 with toppings; relaxed and good for a buffet" }, { t: "Vegetable lasagna for everyone", d: "About $45 for two trays; no separate meat-free main needed" } ] },
        { id: "cake", q: "What should we do for the cake?",
          o: [ { t: "Order one from a bakery", d: "About $55, and one less job that week", pick: 1 }, { t: "Bake one at home", d: "About $15, and can be made the day before" }, { t: "Skip the cake and put candles in another dessert", d: "For someone who doesn't like cake" } ] },
        { id: "time", q: "What time should it start?",
          o: [ { t: "Arrive at 6:30 pm, eat at 7:30 pm", pick: 1 }, { t: "Arrive at 5:00 pm, eat at 6:00 pm", d: "Better if children are coming or people have a long drive home" }, { t: "Arrive at 7:30 pm, eat at 8:30 pm", d: "A later night, with more time to cook" } ] },
        { id: "anything_else", q: "Anything else?", why: "For example, a favorite dish or cake flavor, something they can't stand, or a tradition to keep.", free: 1 }
      ] }
    ]
  };
  // After Send: the plan as it now stands and the invitation, in plain words. Written beforehand for every answer the demo
  // allows, so no Claude is asked and nothing goes anywhere. It reads the answers from the message the card sent, by each
  // question's id, and says only what the demo's own questions say; the cost is the draft's $400 with their prices put in.
  // Each question: its name in the reply, and what the card says about it, for someone who wants to talk it through.
  const NAME = {
    birthday: ["Whose birthday it is", "It changes the invitation, the toast and who gets a say in the menu."],
    guests: ["Who the ten are", "Children would change the drinks, the timing and the amount of food."],
    date: ["The date", "The later Saturday gives more time to invite people, order a cake and shop."],
    place: ["The place", "At your home, $400 covers dinner, wine and a cake. A restaurant is about $30 each before tax and tip."],
    diets: ["Allergies and diets", "An allergy could change the whole menu."],
    main: ["The main dish", "The beef is about $75 and made the day before. The chickens are about $45 and cook while guests are there."],
    cake: ["The cake", "One from a bakery is about $55. Baking is about $15, the day before."],
    time: ["The time", "Earlier suits children and a long drive home. Later gives more time to cook."]
  };
  // How each option reads in the plan, in the options' own order, and what it costs
  const WHO = ["ten adults", "ten, one to three of them children", "ten, four or more of them children"];
  const WHERE = ["at your home", "at a friend's or relative's home", "at a restaurant"], OURS = ["my place", "[address]", "[restaurant]"];
  const DIETS = ["", "vegetarian", "vegan", "gluten-free", "nut allergy"];
  const MAIN = [["beef braised in red wine, with mashed potatoes", 75], ["roast chickens with lemon and herbs", 45], ["slow-roasted pork tacos, build your own", 55], ["vegetable lasagna for everyone", 45]];
  const CAKE = [["a cake from a bakery", 55], ["a cake baked at home", 15], ["candles in another dessert, not a cake", 0]];
  const ASKED = survey.sections.flatMap(s => s.qs).filter(q => !q.free);
  const options = q => q.o.map(o => typeof o === "string" ? { t: o } : o);
  const and = list => list.length < 2 ? list.join("") : list.slice(0, -1).join(", ") + " and " + list[list.length - 1];
  const quote = v => "“" + v + "”";
  const low = s => s[0].toLowerCase() + s.slice(1);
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
    const got = read(text), set = {}, still = [], also = [], changed = [], say = [];
    const away = !!got.place && got.place.chose === "At a restaurant";     // which settles the main dish by itself
    for (const q of ASKED) {
      const [name, why] = NAME[q.id], g = got[q.id] || {}, o = options(q);
      if (g.note) also.push(`Your note on ${low(name)}: ${quote(g.note)}`);
      if (away && q.id === "main") continue;
      if (g.talk) { still.push(`${name}: to talk through. ${why}`); continue; }
      if (g.chose === undefined) { still.push(`${name}: not answered yet.`); continue; }
      // Each part is one of the demo's own options, or what they typed under Other, which runs to the end
      const parts = g.chose.split("; "), at = parts.findIndex(p => p.startsWith("Other: "));
      const known = (at < 0 ? parts : parts.slice(0, at)).map(p => o.findIndex(x => x.t === p)).filter(i => i >= 0);
      if (at >= 0) still.push(`${name}: you wrote ${quote(parts.slice(at).join("; ").slice(7))}, to check before it goes in.`);
      // "None" beside anything else can't both be so: say it, and leave it open
      if (q.id === "diets" && known.length > 1 && known.includes(5)) { still.push(`${name}: you chose “none” and ${and(known.filter(i => i !== 5).map(i => DIETS[i] || "asking everyone"))}, to check.`); continue; }
      if (!known.length) continue;
      set[q.id] = q.multi ? known : known[0];
      if (at < 0 && o.some(x => x.pick) && known.some(i => !o[i].pick)) changed.push(low(name));
    }
    const { birthday, guests, date, place, diets, main, cake, time } = set, is = v => v !== undefined;
    const when = is(date) && [LATER, SOON][date], [, come, eat] = is(time) ? options(ASKED.find(q => q.id === "time"))[time].t.match(/^Arrive at (.*), eat at (.*)$/) : [];
    // The plan
    if (is(guests) || is(place) || when) say.push(`Dinner for ${is(guests) ? WHO[guests] : "ten"}${is(place) ? ", " + WHERE[place] : ""}${when ? ", on " + when : ""}.${come ? ` Arrive at ${come}, eat at ${eat}.` : ""}`);
    else if (come) say.push(`Arrive at ${come}, eat at ${eat}.`);
    if (guests > 0) say.push("With children coming, the drinks, the timing and the amount of food need another look.");
    if (away) say.push("A restaurant is about $30 each on the menu before tax and tip, with a table for ten to book right away. The main dish drops out of the plan.");
    const food = [!away && is(main) && MAIN[main][0], is(cake) && CAKE[cake][0]].filter(Boolean);
    // The draft's $400 is built on the beef and the bakery's cake
    const less = !away && is(place) && is(main) && is(cake) ? MAIN[0][1] - MAIN[main][1] + CAKE[0][1] - CAKE[cake][1] : undefined;
    const cost = less ? ` That comes to about $${400 - less}, $${less} under the draft${cake === 2 ? ", before the other dessert" : ""}.` : less === 0 ? " That comes to about $400, as in the draft." : "";
    if (food.length) say.push(`${away ? "To finish" : "On the table"}: ${food.join(", then ")}.${cost}`);
    const invite = !!when || is(place);
    if (diets) {
      const list = diets.filter(i => i > 0 && i < 5).map(i => DIETS[i]), ask = diets.includes(0);
      if (diets.includes(5)) say.push("No allergies or diets to cook around.");
      else if (list.length) say.push(`To cook around: ${and(list)}. The menu gets checked against ${list.length > 1 ? "them" : "it"}${ask ? ", and the invitation asks everyone else" : ""}.`);
      else if (!invite) say.push("The invitation asks everyone about allergies and diets.");     // otherwise the invitation below shows it
    }
    // What the first question says it changes: the toast, the menu and, below, the invitation
    if (is(birthday)) say.push(["It's your birthday, so the menu is yours to say, and the toast is somebody else's job.", "They know about it, so ask them about the menu. You might plan a toast.", "It's a surprise, so the plan gets a cover story and an arrival plan, and the menu is yours to pick. You might plan a toast."][birthday]);
    // The invitation, with a gap to fill where something isn't settled
    if (invite) {
      const whose = birthday === 0 ? "It's my birthday" : birthday === 1 ? "It's [name]'s birthday" : birthday === 2 ? "It's a surprise for [name]'s birthday" : "It's a birthday dinner";
      const words = quote(`${whose}. Come to dinner at ${is(place) ? OURS[place] : "[the place]"} on ${when || "[the date]"}. ${come ? `Arrive at ${come}, and we eat at ${eat}.` : "Arrive at [the time]."}${diets && diets.includes(0) ? " Tell me about any allergies or diets." : ""}${birthday === 2 ? " Please keep it a secret." : ""}`);
      say.push(words.includes("[") ? "The invitation. Fill the gaps and send it:" : "The invitation, for you to send:", words);
    }
    if (!say.length) say.push("Nothing in the plan is settled yet.");
    if (changed.length) say.push(`Changed from the draft: ${and(changed)}.`);
    if (still.length) say.push("Still to settle:", ...still);
    if (got.anything_else && got.anything_else.wrote) also.push(`You also wrote: ${quote(got.anything_else.wrote)}`);
    say.push(...also, "Nothing is booked until you say yes in the chat.");
    return say;
  }
  window.PREVIEW = {
    name: "Answers Are In",
    before: [
      ["me", "Plan a birthday dinner for ten next Saturday, about $40 a head. Draft it with your recommendations, then survey me on what's mine to decide."],
      ["ai", "Here's the draft: braised beef at your home, $400 in all. Two things only you know come first. I have a pick for the other six."]
    ],
    toolInput: survey,
    toolResult: { content: [{ type: "text", text: "The card is showing 9 questions." }], structuredContent: { survey } },
    onMessage: plan
  };
})();
