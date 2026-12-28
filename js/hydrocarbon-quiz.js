(() => {
  "use strict";

  const byId = id => document.getElementById(id);
  const { mode, quizId } = document.body.dataset;
  const formulas = mode === "formulas";
  const points = formulas ? 2 : 1;
  const field = formulas ? "condensed" : "name";
  const hint = document.querySelector(".quiz-hint");
  const validCount = /^[1-9][0-9]?$/;
  const levels = ["", "Foundations", "Application", "Challenge"];
  const inputs = formulas ? [byId("carbons"), byId("hydrogens")] : [];
  let questions, index, attemptId;

  function shuffled(values) {
    const list = [...values];
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [list[j], list[i]] = [list[i], list[j]];
    }
    return list;
  }

  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function start() {
    // Shuffle within a level, preserving an easy start on every attempt.
    questions = shuffled(window.Hydrocarbons)
      .sort((a, b) => a.level - b.level)
      .map(item => ({
        ...item,
        options: shuffled(item.choices.map(choice => choice[field])),
        response: { choice: "", carbons: "", hydrogens: "" }
      }));
    index = 0;
    attemptId = window.ProgressStore?.createAttemptId();
    if (window.ProgressStore) window.ProgressStore.startTabTracking(questions.length);
    else window.QuizTimer?.start(questions.length);
    byId("loadStatus").hidden = true;
    byId("resultScreen").hidden = true;
    byId("reviewList").replaceChildren();
    byId("quizScreen").hidden = false;
    showQuestion();
  }

  function complete({ response }) {
    return response.choice && inputs.every(input => validCount.test(response[input.id]));
  }

  function updateStatus() {
    byId("feedback").textContent = "";
    byId("quizStatus").textContent = questions.filter(complete).length + " of " + questions.length + " answered";
  }

  function showQuestion() {
    const q = questions[index];
    const last = index === questions.length - 1;
    byId("quizScreen").dataset.molecule = q.id;
    byId("progress").textContent = "Question " + (index + 1) + " of " + questions.length;
    byId("progressBar").style.width = ((index + 1) / questions.length * 100) + "%";
    byId("level").textContent = levels[q.level];
    byId("structure").replaceChildren(window.drawHydrocarbon(q));
    hint.open = false;
    byId("hint").textContent = q.hint;
    const buttons = q.options.map((option, i) => {
      const button = element("button", "", "option");
      button.type = "button";
      button.append(element("span", "ABCD"[i], "option-letter"), element("span", option));
      button.addEventListener("click", () => {
        q.response.choice = option;
        reflectSelection();
        updateStatus();
      });
      return button;
    });
    function reflectSelection() {
      buttons.forEach((button, i) => {
        const selected = q.response.choice === q.options[i];
        button.setAttribute("aria-pressed", String(selected));
        button.classList.toggle("is-selected", selected);
      });
    }
    reflectSelection();
    byId("options").replaceChildren(...buttons);
    for (const input of inputs) input.value = q.response[input.id];
    byId("prevBtn").disabled = index === 0;
    byId("nextBtn").hidden = last;
    byId("submitBtn").hidden = !last;
    updateStatus();
    byId("question").focus({ preventScroll: true });
    if (byId("quizScreen").getBoundingClientRect().top < 0) {
      byId("quizScreen").scrollIntoView({ block: "start" });
    }
  }

  function requireAnswer() {
    const q = questions[index];
    if (complete(q)) return true;
    if (!q.response.choice) {
      byId("feedback").textContent = "Choose " + (formulas ? "a condensed structural formula." : "a name.");
      byId("options").firstElementChild.focus();
    } else {
      byId("feedback").textContent = "Enter a positive whole number from 1 to 99 for each atom count.";
      inputs.find(input => !validCount.test(input.value)).focus();
    }
    return false;
  }

  function subscript(number) {
    return String(number).replace(/[0-9]/g, digit => "₀₁₂₃₄₅₆₇₈₉"[digit]);
  }

  function molecular({ carbons, hydrogens }) {
    return "C" + subscript(carbons) + "H" + subscript(hydrogens);
  }

  function countExplanation(q) {
    const parts = q.counts.map((n, h) => n ? n + " × " + ["C", "CH", "CH₂", "CH₃"][h] : "");
    const terms = q.counts.map((n, h) => n && h ? n + " × " + h : "");
    const order = Math.max(...q.bonds);
    const family = ["", "alkane", "alkene", "alkyne"][order];
    const offset = ["", " + 2", "", " − 2"][order];
    return "The drawing contains " + parts.filter(Boolean).join(", ") + ". That gives " + q.carbons +
      " carbons and " + terms.filter(Boolean).join(" + ") + " = " + q.hydrogens + " hydrogens. " +
      "For this open-chain " + family + ", the hydrogen count also follows from 2 × " + q.carbons +
      offset + " = " + q.hydrogens + ".";
  }

  function assess(q) {
    const correctChoice = q.response.choice === q[field];
    const correctCounts = formulas && Number(q.response.carbons) === q.carbons && Number(q.response.hydrogens) === q.hydrogens;
    return { ...q, correctChoice, correctCounts, earned: Number(correctChoice) + Number(correctCounts) };
  }

  function answerLine(label, actual, expected) {
    const line = element("div", "", "answer-line");
    line.append(element("strong", label + " · " + (actual === expected ? "Correct" : "Incorrect")));
    if (actual !== expected) line.append(element("p", "Your answer · " + actual, "incorrect"));
    line.append(element("p", actual === expected ? expected : "Correct answer · " + expected, "correct"));
    return line;
  }

  function review(q, i) {
    const item = element("article", "", "review-item " + (q.earned === points ? "is-correct" : "is-wrong"));
    item.append(element("h4", "Question " + (i + 1) + " · " + q.earned + "/" + points));
    const drawing = element("div", "", "drawing");
    drawing.append(window.drawHydrocarbon(q, mode));
    item.append(drawing, answerLine(formulas ? "Condensed formula" : "IUPAC name", q.response.choice, q[field]));
    if (formulas) item.append(answerLine("Molecular formula", molecular(q.response), molecular(q)));
    item.append(element("p", formulas ? countExplanation(q) : q.explanation, "review-explanation"));
    return item;
  }

  function submit() {
    if (!requireAnswer() || byId("quizScreen").hidden) return;
    const results = questions.map(assess);
    const score = results.reduce((sum, q) => sum + q.earned, 0);
    const total = results.length * points;
    const percent = Math.round(score / total * 100);
    const timing = window.ProgressStore?.finishTabTracking(results.length) || window.QuizTimer?.finish() || {};
    const durationSeconds = timing.durationSeconds ?? null;

    byId("finalScore").textContent = score + "/" + total;
    byId("finalPercent").textContent = percent + "%";
    byId("finalTime").textContent = window.QuizTimer?.formatDuration(durationSeconds) || "Not timed";
    byId("breakdown").textContent = formulas
      ? "Condensed formulas " + results.filter(q => q.correctChoice).length + "/30 · Molecular formulas " +
        results.filter(q => q.correctCounts).length + "/30"
      : levels.slice(1).map((name, i) => {
          const group = results.filter(q => q.level === i + 1);
          return name + " " + group.filter(q => q.correctChoice).length + "/" + group.length;
        }).join(" · ");
    byId("missed").checked = false;
    byId("filter").hidden = total === score;
    byId("reviewList").replaceChildren(...results.map(review));
    byId("quizScreen").hidden = true;
    byId("resultScreen").hidden = false;
    byId("resultTitle").focus({ preventScroll: true });
    byId("resultScreen").scrollIntoView({ block: "start" });

    if (window.ProgressStore && attemptId) {
      void window.ProgressStore.recordAttempt({
        clientAttemptId: attemptId, quizId, score, total, durationSeconds, showRewards: true,
        details: {
          ...timing, percent, questionCount: results.length,
          questionIds: results.map(q => quizId + "-" + q.id),
          correctCount: results.filter(q => q.earned === points).length,
          challengeProblemIds: results.filter(q => q.level === 3 && q.earned === points)
            .map(q => "chemistry:" + quizId + ":" + q.id)
        }
      }).catch(error => console.warn("Could not save quiz progress.", error));
    }
  }

  for (const input of inputs) {
    input.addEventListener("input", () => {
      questions[index].response[input.id] = input.value;
      updateStatus();
    });
    input.addEventListener("keydown", event => {
      if (event.key !== "Enter") return;
      if (input === inputs[0]) inputs[1].focus();
      else if (index < questions.length - 1) byId("nextBtn").click();
      else byId("submitBtn").focus();
    });
  }
  byId("prevBtn").addEventListener("click", () => {
    if (index > 0) { index--; showQuestion(); }
  });
  byId("nextBtn").addEventListener("click", () => {
    if (requireAnswer() && index < questions.length - 1) { index++; showQuestion(); }
  });
  byId("submitBtn").addEventListener("click", submit);
  byId("againBtn").addEventListener("click", start);
  byId("missed").addEventListener("change", event => {
    for (const item of byId("reviewList").querySelectorAll(".is-correct")) item.hidden = event.target.checked;
  });

  if (window.Hydrocarbons?.length === 30 && window.drawHydrocarbon) start();
  else byId("loadStatus").textContent = "Unable to load the hydrocarbon drawings. Reload the page to try again.";
})();
