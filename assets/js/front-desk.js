const treatments = {
  swedish: ["Swedish Massage (1 Hour)", "swedish-massage-1-hour", "A gentler full-hour massage when you want to unwind."],
  deep: ["Deep Tissue Massage (1 Hour)", "deep-tissue-massage-1-hour", "A full-hour session for guests who prefer firmer pressure."],
  stone: ["Hot Stone Massage (90 Minutes)", "hot-stone-massage-90-minutes", "A full massage session with the warmth you selected."],
  foot: ["Foot Massage (20 Minutes)", "foot-massage-20-minutes", "A quick session focused on your feet."],
  back: ["Back Massage (30 Minutes)", "back-massage-30-minutes", "A short, focused session for your back."],
  head: ["Head Massage (20 Minutes)", "head-massage-20-minutes", "A quick session focused on your head."],
  couplesSwedish: ["Couples Swedish Massage, Body Scrub & Steam Bath", "couples-swedish-massage-body-scrub-and-steam-bath", "A gentler massage with a scrub and steam bath for two."],
  couplesDeep: ["Couples Deep Tissue Massage, Body Scrub & Steam Bath", "couples-deep-tissue-massage-body-scrub-and-steam-bath", "Firmer massage with a scrub and steam bath for two."],
  couplesAroma: ["Couples Aromatherapy Massage, Body Scrub & Steam Bath", "couples-aromatherapy-massage-body-scrub-and-steam-bath", "Aromatherapy massage paired with body scrub and a warm steam bath for two."],
  couplesBath: ["Couples Moroccan Bath", "couples-moroccan-bath", "A full spa ritual for two with massage, steam, scrub, and Moroccan soap exfoliation."]
};

const questions = [
  ["First up, is this a little me-time or a treat for two?", [["solo", "Just me"], ["two", "Two of us"]]],
  ["What feels right today?", [["gentle", "Gentle and relaxing"], ["firm", "Firm and focused"], ["warm", "Warm and soothing"]]]
];
const finalQuestion = {
  solo: ["How much time can you steal for yourself?", [["full", "A full massage session"], ["head", "A quick head massage"], ["back", "A short session for my back"], ["foot", "A quick foot massage"]]],
  two: ["What sounds like your kind of spa date?", [["steam", "Massage, body scrub, and steam"], ["ritual", "A full Moroccan Bath ritual"]]]
};
const soloMatch = {gentle: "swedish", firm: "deep", warm: "stone"};
const coupleMatch = {gentle: "couplesSwedish", firm: "couplesDeep", warm: "couplesAroma"};
const select = (key) => document.querySelector("[data-quiz-" + key + "]");
const intro = select("intro");
const form = select("questions");
const result = select("result");
const start = select("start");
const answers = [];
const replies = [];

function show(panel) {
  for (const section of [intro, form, result]) section.hidden = section !== panel;
}

function showQuestion() {
  const step = answers.length;
  const [question, options] = questions[step] ?? finalQuestion[answers[0]];
  const heading = select("question");
  show(form);
  heading.textContent = question;
  const reply = select("reply");
  reply.hidden = step === 0;
  reply.textContent = replies[step - 1] || "";
  form.querySelector("progress").value = step + 1;
  document.getElementById("quiz-progress-label").textContent = "Question " + (step + 1) + " of 3";
  select("choices").replaceChildren(...options.map(([value, label]) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "quiz-choice";
    button.textContent = label;
    button.addEventListener("click", () => {
      answers.push(value);
      replies.push(label);
      if (answers.length === 3) showResult();
      else showQuestion();
    });
    return button;
  }));
  heading.focus();
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    document.querySelector(".quiz-avatar").animate(
      [{ transform: "translateY(4px) scale(.82)", opacity: .5 }, { transform: "translateY(-6px) scale(1.13)", opacity: 1 }, { transform: "translateY(0) scale(1)", opacity: 1 }],
      { duration: 780, easing: "ease-out" }
    );
  }
}

function showResult() {
  const [party, feeling, choice] = answers;
  const key = party === "solo"
    ? (choice === "full" ? soloMatch[feeling] : choice)
    : (choice === "ritual" ? "couplesBath" : coupleMatch[feeling]);
  const [name, slug, reason] = treatments[key];
  const title = select("treatment");
  title.textContent = name;
  const finding = party === "two"
    ? (choice === "ritual" ? "You wanted a full ritual for two." : "You chose a shared session with massage, scrub, and steam.")
    : (choice === "full" ? "You wanted a full session that feels " + ({gentle:"gentle", firm:"firm", warm:"warm"})[feeling] + "." : "You wanted a shorter visit with one area of focus.");
  select("reason").textContent = finding + " " + reason;
  select("detail").href = "/treatments/" + slug;
  const query = new URLSearchParams({service: name});
  select("book").href = window.matchMedia("(max-width: 767px)").matches
    ? "/mobile/book?" + query
    : "/?" + query + "#reservation-form";
  show(result);
  title.focus();
}

start.addEventListener("click", showQuestion);
select("back").addEventListener("click", () => {
  if (answers.length) {
    answers.pop();
    replies.pop();
    showQuestion();
  } else {
    show(intro);
    start.focus();
  }
});
select("restart").addEventListener("click", () => {
  answers.length = 0;
  replies.length = 0;
  showQuestion();
});
