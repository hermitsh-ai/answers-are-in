// What the stand-in chat (preview.html) sends the card: the questions Claude would have written.
(() => {
  const survey = {
    title: "Team offsite decisions",
    lead: "Five things only you can decide.",
    end: "Claude then books what's settled and shows you the plan before anything is paid for.",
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
        { id: "budget", q: "What is the ceiling per person?", why: "Last year came to 410.",
          o: [ "350", { t: "450", pick: 1 }, "600" ] }
      ] },
      { title: "Anything else", qs: [
        { id: "notes", q: "Anything else you want changed, or want to ask?", free: 1 } ] }
    ]
  };
  window.PREVIEW = {
    name: "Answers Are In",
    before: [
      ["me", "Go through the offsite plan and tell me what's still open."],
      ["ai", "I've been through it. Most of it is settled; five things are yours to decide, so I've put them on a card, with room for anything else."]
    ],
    toolInput: survey,
    toolResult: { content: [{ type: "text", text: "The card is showing 6 questions." }], structuredContent: { survey } },
    next: { href: "/#add", label: "That is all of it. Add it to Claude" },
    onMessage: text => {
      const talk = (text.match(/Wants to talk about it/g) || []).length;
      const none = /Not answered:/.test(text);
      return "(Claude would now act on the settled answers" + (talk ? `, give its view on the ${talk === 1 ? "one" : talk} you want to talk about` : "") + (none ? ", and ask again about what you skipped" : "") + ".)";
    }
  };
})();
