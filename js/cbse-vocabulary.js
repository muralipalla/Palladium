(() => {
  "use strict";

  const chapters = window.cbseVocabulary;
  const byId = id => document.getElementById(id);
  const scope = byId("scope");
  const selection = byId("selection");
  const length = byId("length");
  const setup = byId("setup");
  const practice = byId("practice");
  const results = byId("results");
  const next = byId("next");
  const question = byId("question");
  const choices = byId("choices");
  const feedback = byId("feedback");
  let round = [];
  let answers = [];
  let index = 0;

  function shuffled(items) {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function sourceLink(chapter) {
    const link = document.createElement("a");
    link.href = "https://ncert.nic.in/textbook/pdf/" + chapter.pdf + ".pdf#page=" + (chapter.page || 1);
    link.textContent = chapter.title;
    return link;
  }

  scope.add(new Option("Both books", "all"));
  for (const book of new Set(chapters.map(chapter => chapter.book))) {
    const group = document.createElement("optgroup");
    group.label = book;
    group.append(new Option("All of " + book, book));
    chapters.forEach((chapter, i) => {
      if (chapter.book === book) group.append(new Option(chapter.title, String(i)));
    });
    scope.append(group);
  }

  function includedTerms(chapter) {
    return chapter.terms.filter(entry =>
      selection.value === "all" || (entry[4] || chapter.kind) !== "Chapter vocabulary"
    );
  }

  function selectedChapters() {
    return chapters.filter((chapter, i) =>
      scope.value === "all" || scope.value === chapter.book || scope.value === String(i)
    ).map(chapter => ({...chapter, terms: includedTerms(chapter)})).filter(chapter => chapter.terms.length);
  }

  function updateSetup() {
    chapters.forEach((chapter, i) => {
      scope.querySelector('option[value="' + i + '"]').disabled = !includedTerms(chapter).length;
    });
    if (scope.selectedOptions[0].disabled) scope.value = "all";
    const selected = selectedChapters();
    const total = selected.reduce((sum, chapter) => sum + chapter.terms.length, 0);
    const count = length.value === "all" ? total : Math.min(total, Number(length.value));
    byId("coverage").textContent = count + " questions from " + total + " available entries · 1 mark each";
    byId("wordList").replaceChildren(...selected.map(chapter => {
      const section = document.createElement("section");
      const heading = document.createElement("h3");
      heading.append(sourceLink(chapter));
      const list = document.createElement("ul");
      for (const [term, , , , source] of chapter.terms) {
        const item = document.createElement("li");
        item.textContent = term;
        if (source && source !== chapter.kind) item.append(" (" + source + ")");
        list.append(item);
      }
      const label = document.createElement("p");
      label.textContent = chapter.book + " · " + chapter.terms.length + " entries";
      section.append(heading, label, list);
      return section;
    }));
  }

  function showQuestion() {
    const {chapter, entry} = round[index];
    const [term, meaning, firstFoil, secondFoil, source, example] = entry;
    byId("position").textContent = "Question " + (index + 1) + " of " + round.length;
    byId("score").textContent = answers.filter(answer => answer.correct).length + " correct";
    byId("lesson").textContent = chapter.book + " · " + chapter.title + " · " + (source || chapter.kind);
    question.textContent = "What does “" + term + "” mean here?";
    const sentence = byId("example");
    sentence.hidden = !example;
    sentence.textContent = example ? "Practice sentence: " + example : "";
    feedback.textContent = "";
    next.hidden = true;
    next.textContent = index + 1 === round.length ? "See result" : "Next question";
    choices.replaceChildren(...shuffled([meaning, firstFoil, secondFoil]).map((label, i) => {
      const button = document.createElement("button");
      button.className = "option";
      button.type = "button";
      const letter = document.createElement("span");
      letter.className = "option-letter";
      letter.setAttribute("aria-hidden", "true");
      letter.textContent = String.fromCharCode(65 + i);
      button.append(letter, label);
      button.addEventListener("click", () => {
        if (answers.length > index) return;
        const correct = label === meaning;
        answers.push({label, correct});
        for (const option of choices.children) option.disabled = true;
        button.classList.add(correct ? "correct" : "incorrect");
        feedback.textContent = correct ? "Correct." : "Correct meaning: " + meaning + ".";
        byId("score").textContent = answers.filter(answer => answer.correct).length + " correct";
        next.hidden = false;
        next.focus();
      });
      return button;
    }));
    question.focus();
  }

  byId("start").addEventListener("click", () => {
    const pool = selectedChapters().flatMap(chapter => chapter.terms.map(entry => ({chapter, entry})));
    const count = length.value === "all" ? pool.length : Number(length.value);
    round = shuffled(pool).slice(0, count);
    index = 0;
    answers = [];
    setup.hidden = true;
    practice.hidden = false;
    window.ProgressStore?.startTabTracking(round.length);
    showQuestion();
  });

  function finish() {
    const score = answers.filter(answer => answer.correct).length;
    const timing = window.ProgressStore?.finishTabTracking(round.length) || {};
    practice.hidden = true;
    results.hidden = false;
    byId("summary").textContent = score + " / " + round.length + " correct (" + Math.round(100 * score / round.length) + "%)";
    byId("review").replaceChildren(...round.map(({entry, chapter}, i) => {
      const item = document.createElement("p");
      const term = document.createElement("strong");
      term.textContent = entry[0];
      item.append(term, " — " + entry[1] + ". ");
      item.append(answers[i].correct ? "Correct. " : "Your answer: " + answers[i].label + ". ");
      item.append(sourceLink(chapter));
      return item;
    }));
    byId("resultTitle").focus();
    window.ProgressStore?.recordAttempt({
      quizId: document.body.dataset.quizId, score, total: round.length, showRewards: true,
      details: {...timing, selection: scope.selectedOptions[0].textContent}
    }).catch(error => console.warn("Could not save vocabulary score.", error));
  }

  next.addEventListener("click", () => {
    if (answers.length !== index + 1 || practice.hidden) return;
    if (index + 1 === round.length) finish();
    else {
      index++;
      showQuestion();
    }
  });
  byId("restart").addEventListener("click", () => {
    results.hidden = true;
    setup.hidden = false;
    scope.focus();
  });
  scope.addEventListener("change", updateSetup);
  selection.addEventListener("change", updateSetup);
  length.addEventListener("change", updateSetup);
  updateSetup();
})();
