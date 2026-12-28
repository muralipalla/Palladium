(() => {
  "use strict";

  const byId = id => document.getElementById(id);
  // Each pair uses the same grading and review flow.
  const { mode, quizId, family } = document.body.dataset;
  const rings = family === "rings";
  const functional = family === "functional-groups";
  const fullFormula = rings || functional;
  const bank = rings ? window.RingCompounds : functional ? window.FunctionalGroups : window.Hydrocarbons;
  const draw = rings ? window.drawRingCompound : functional ? window.drawFunctionalGroup : window.drawHydrocarbon;
  const formulas = mode === "formulas";
  const points = formulas ? 2 : 1;
  const field = formulas ? "condensed" : "name";
  const hint = document.querySelector(".quiz-hint");
  const validCount = /^[1-9][0-9]?$/;
  const levels = ["", "Foundations", "Application", "Challenge"];
  const inputs = Array.from(document.querySelectorAll("#molecular input"));
  const firstPrompt = byId("question").textContent;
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
    questions = shuffled(bank).map(item => ({
      ...item,
      level: formulas ? item.formulaLevel : item.level,
      hint: formulas ? item.formulaHint : item.hint,
      explanation: formulas ? item.formulaExplanation : item.explanation,
      options: shuffled(item.choices.map(choice => choice[field])),
      response: { choice: "", locked: false }
    })).sort((a, b) => a.level - b.level);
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
    return response.choice && (!formulas || response.locked);
  }

  function updateStatus() {
    byId("feedback").textContent = "";
    byId("quizStatus").textContent = questions.filter(complete).length + " of " + questions.length + " answered";
  }

  // Break long answers at bonds or between whole groups, never inside a
  // subscript or the locant sequence of a substituted benzene.
  function formulaParts(formula) {
    if (rings) return formula.split(/(?<=\[)|(?=–)|(?<=[)₄₃])(?=\()/u);
    return functional
      ? formula.split(/(COOH|CONH₂|C≡N|HC≡C|CHO|=?(?:HC|CH[₂₃]?|C)(?:\([A-Za-z₂₃=]+\)₂?)*(?:OH|NH₂|Br|Cl)?|H₂N|HO|Br|O)/u).filter(Boolean)
      : formula.split(/([=≡]?(?:HC|CH[₂₃]?|C)(?:\([CH₂₃]+\)₂?)*)/u).filter(Boolean);
  }

  function condensedText(formula) {
    const text = element("span", "", "condensed");
    for (const group of formulaParts(formula)) {
      if (text.childNodes.length) text.append(document.createElement("wbr"));
      text.append(element("span", group));
    }
    return text;
  }

  function showOptions(q) {
    const buttons = q.options.map((option, i) => {
      const button = element("button", "", "option");
      button.type = "button";
      button.append(element("span", "ABCD"[i], "option-letter"), formulas ? condensedText(option) : element("span", option));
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
  }

  function showQuestion() {
    const q = questions[index];
    const last = index === questions.length - 1;
    const counting = formulas && !q.response.locked;
    byId("quizScreen").dataset.molecule = q.id;
    byId("progress").textContent = "Question " + (index + 1) + " of " + questions.length;
    byId("progressBar").style.width = ((index + 1) / questions.length * 100) + "%";
    byId("level").textContent = levels[q.level];
    byId("structure").replaceChildren(draw(q));
    hint.open = false;
    byId("hint").textContent = formulas && !counting && q.structureHint ? q.structureHint : q.hint;
    if (formulas) {
      byId("step").textContent = counting ? "Step 1 of 2" : "Step 2 of 2";
      byId("question").textContent = counting ? firstPrompt : "Which condensed structural formula matches this drawing?";
      byId("molecular").hidden = !counting;
      byId("savedFormula").hidden = counting;
      byId("enteredFormula").textContent = counting ? "" : molecular(q.response);
      byId("showChoicesBtn").hidden = !counting;
      for (const input of inputs) {
        input.disabled = !counting;
        input.value = q.response[input.id] || "";
      }
    }
    byId("options").hidden = counting;
    if (counting) byId("options").replaceChildren();
    else showOptions(q);
    byId("prevBtn").disabled = index === 0;
    byId("nextBtn").hidden = counting || last;
    byId("submitBtn").hidden = counting || !last;
    updateStatus();
    byId("question").focus({ preventScroll: true });
    if (byId("quizScreen").getBoundingClientRect().top < 0) {
      byId("quizScreen").scrollIntoView({ block: "start" });
    }
  }

  function lockCounts() {
    const { response } = questions[index];
    if (response.locked) return;
    if (fullFormula) {
      response.molecular = window.readMolecularFormula(response.formulaInput || "", message => {
        byId("feedback").textContent = message;
      });
      if (!response.molecular) {
        byId("formulaInput").focus();
        return;
      }
    } else {
      const invalid = inputs.find(input => !validCount.test(response[input.id]));
      if (invalid) {
        byId("feedback").textContent = "Enter a whole number from 1 to 99 for each atom count.";
        invalid.focus();
        return;
      }
    }
    // Seeing the choices can reveal the atom totals. Keep the first answer
    // locked for the entire attempt, including visits via Previous.
    response.locked = true;
    showQuestion();
  }

  function requireAnswer() {
    if (complete(questions[index])) return true;
    byId("feedback").textContent = "Choose " + (formulas ? "a condensed structural formula." : "a name.");
    byId("options").firstElementChild.focus();
    return false;
  }

  function subscript(number) {
    return String(number).replace(/[0-9]/g, digit => "₀₁₂₃₄₅₆₇₈₉"[digit]);
  }

  function molecular(answer) {
    if (fullFormula) return answer.molecular;
    return "C" + subscript(answer.carbons) + "H" + subscript(answer.hydrogens);
  }

  function countExplanation(q) {
    if (fullFormula) return q.countExplanation;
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
    const correctCounts = formulas && molecular(q.response) === molecular(q);
    return { ...q, correctChoice, correctCounts, earned: Number(correctChoice) + Number(correctCounts) };
  }

  function answerLine(label, actual, expected, explanation, condensed = false) {
    const line = element("div", "", "answer-line");
    line.append(element("strong", label + " · " + (actual === expected ? "Correct" : "Incorrect")));
    function answer(value, prefix, className) {
      const p = element("p", prefix, className);
      p.append(condensed ? condensedText(value) : value);
      line.append(p);
    }
    if (actual !== expected) answer(actual, "Your answer · ", "incorrect");
    answer(expected, actual === expected ? "" : "Correct answer · ", "correct");
    line.append(element("p", explanation, "review-explanation"));
    return line;
  }

  function review(q, i) {
    const item = element("article", "", "review-item " + (q.earned === points ? "is-correct" : "is-wrong"));
    const title = "Question " + (i + 1) + " · " + levels[q.level] + " · " + q.earned + "/" + points;
    item.append(element("h4", title + (rings && formulas ? " · " + q.name : "")));
    const drawing = element("div", "", "drawing");
    drawing.append(draw(q, mode));
    item.append(drawing);
    if (formulas) item.append(answerLine("Molecular formula", molecular(q.response), molecular(q), countExplanation(q)));
    let explanation = q.explanation;
    if (rings && !q.correctChoice) {
      const chosen = q.choices.find(choice => choice[field] === q.response.choice);
      const match = chosen.molecular === q.molecular;
      const comparison = match
        ? "Both structures have the molecular formula " + q.molecular + ". "
        : "Your choice has the molecular formula " + chosen.molecular + ". ";
      explanation = (formulas ? "You selected " + chosen.name + ". " : "") + comparison + explanation;
    }
    item.append(answerLine(formulas ? "Condensed formula" : "IUPAC name", q.response.choice, q[field], explanation, formulas));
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
      ? "Molecular formulas " + results.filter(q => q.correctCounts).length + "/30 · Condensed formulas " +
        results.filter(q => q.correctChoice).length + "/30"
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

  if (formulas) byId("showChoicesBtn").addEventListener("click", lockCounts);
  for (const input of inputs) {
    input.addEventListener("input", () => {
      if (questions[index].response.locked) return;
      questions[index].response[input.id] = input.value;
      updateStatus();
    });
    input.addEventListener("keydown", event => {
      if (event.key !== "Enter") return;
      event.preventDefault();
      const next = inputs[inputs.indexOf(input) + 1] || byId("showChoicesBtn");
      next.focus();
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

  if (bank?.length === 30 && draw) start();
  else byId("loadStatus").textContent = "Unable to load the molecular drawings. Reload the page to try again.";
})();
