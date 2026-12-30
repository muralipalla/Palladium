(() => {
  "use strict";

  const { element, formula, prose } = MathDisplay;
  const { tracks, grades, mix, prepare, mark } = CalculusSets;
  const get = id => document.getElementById(id);
  const selected = () => Array.from(get("mixOptions").querySelectorAll("input:checked"), input => input.value);
  const label = grade => `${tracks[grade.track].title} · Grade ${grade.number}`;
  const pad = n => String(n).padStart(2, "0");
  const letters = ["A", "B", "C", "D"];
  let route, grade, items, current, active = false, retrying = false;

  function notesLink(id) {
    const link = element("a", "study-link", "Review notes ↗");
    link.href = "../mathematics/notes.html#" + id;
    link.target = "_blank";
    link.rel = "noopener";
    return link;
  }

  function show(id) {
    for (const section of ["catalog", "attempt", "results"]) get(section).hidden = section !== id;
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function bestScore(id, score) {
    const key = "palladium.calculus.best.v1." + (ProgressStore.currentOwnerId() || "guest") + "." + id;
    try {
      const best = localStorage.getItem(key);
      if (score != null && (best === null || score > Number(best))) localStorage.setItem(key, score);
      return best;
    } catch {
      return null;
    }
  }

  function catalog(track) {
    show("catalog");
    const notes = document.querySelector(".notes-link");
    notes.textContent = "Calculus notes ↗";
    notes.hash = track === "mixed" ? "calculus" : tracks[track].grades[0].id;
    document.title = "Graded Calculus Practice | Palladium";
    document.querySelectorAll(".track-nav a").forEach(link => {
      if (link.hash === "#" + track) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
    get("grades").hidden = track === "mixed";
    get("mix").hidden = track !== "mixed";
    if (track === "mixed") return;

    const group = tracks[track];
    document.title = group.title + " | Calculus practice | Palladium";
    get("trackName").textContent = group.title + " · " + group.grades.length + " grades";
    get("trackMix").href = "#mix-24-" + group.grades.map(entry => entry.id).join("-");
    get("trackMix").setAttribute("aria-label", "Mix 24 questions from " + group.title);
    const intro = {
      "standard-integrals": "Choose the form you want to recognise. The first six grades cover reciprocals, the next four use general quadratics and the last two put the square root in the numerator.",
      "multi-concept": "Each integral needs more than one technique. Grades 1–8 cover indefinite integrals and grades 9–12 cover definite integrals. Mix these grades to choose the methods yourself."
    }[track];
    get("trackIntro").hidden = !intro;
    get("trackIntro").textContent = intro || "";
    let completed = 0;
    get("gradeList").replaceChildren(...group.grades.map(entry => {
      const card = element("a", "grade");
      card.href = "#" + entry.id;
      const badge = element("span", "grade-number");
      badge.append(element("small", "", "Grade"), element("b", "", pad(entry.number)));
      const copy = element("div");
      copy.append(element("strong", "", entry.title));
      if (entry.form) copy.append(formula(entry.form, true));
      copy.append(element("p", "", entry.goal));
      const best = bestScore(entry.id);
      if (best != null) {
        completed++;
        copy.append(element("small", "best", `Best score · ${best}/${entry.questions.length}`));
      }
      card.append(badge, copy);
      return card;
    }));
    get("trackScore").textContent = completed ? `${completed} of ${group.grades.length} attempted on this device` : "24 questions per grade";
  }

  function setupMix() {
    for (const track of Object.values(tracks)) {
      const group = element("fieldset");
      const heading = element("legend", "", track.title);
      const toggle = element("button", "text-btn", "Clear");
      toggle.type = "button";
      toggle.onclick = () => toggleGroup(group);
      const only = element("button", "text-btn", "Only this topic");
      only.type = "button";
      only.setAttribute("aria-label", "Select only " + track.title);
      only.onclick = () => {
        get("mixOptions").querySelectorAll("input").forEach(input => { input.checked = group.contains(input); });
        update();
      };
      const controls = element("div", "mix-controls");
      controls.append(toggle, only);
      group.append(heading, controls);
      for (const entry of track.grades) {
        const row = element("label");
        const input = element("input");
        input.type = "checkbox";
        input.value = entry.id;
        input.checked = true;
        row.append(input, element("span", "", pad(entry.number)), entry.title);
        group.append(row);
      }
      get("mixOptions").append(group);
    }

    function toggleGroup(group) {
      const inputs = [...group.querySelectorAll("input")];
      const checked = !inputs.every(input => input.checked);
      inputs.forEach(input => { input.checked = checked; });
      update();
    }

    function update() {
      const ids = selected();
      const count = ids.length;
      const capacity = available(ids);
      for (const option of get("size").options) option.disabled = Number(option.value) > capacity;
      if (count && Number(get("size").value) > capacity) get("size").value = String(capacity);
      get("mixCount").textContent = count === 0 ? "Select at least one grade" :
        `${count} grade${count === 1 ? "" : "s"} selected`;
      get("mix").querySelector("[type=submit]").disabled = !count;
      get("toggleAll").textContent = count === grades.size ? "Clear all" : "Select all";
      for (const group of get("mixOptions").children) {
        const text = group.querySelector("input:not(:checked)") ? "Select all" : "Clear";
        const button = group.querySelector("button");
        button.textContent = text;
        button.setAttribute("aria-label", text + " " + group.querySelector("legend").firstChild.textContent + " grades");
      }
    }
    get("toggleAll").onclick = () => toggleGroup(get("mixOptions"));
    get("mix").addEventListener("change", update);
    get("mix").onsubmit = event => {
      event.preventDefault();
      if (selected().length) location.hash = ["mix", get("size").value, ...selected()].join("-");
    };
    update();
    return update;
  }

  function available(ids) {
    return ids.reduce((sum, id) => sum + grades.get(id).questions.length, 0);
  }

  function start(questions, retry = false) {
    items = prepare(questions);
    active = true;
    retrying = retry;
    const title = grade ? grade.title : "Mixed practice";
    const notes = document.querySelector(".notes-link");
    notes.textContent = grade ? "Notes for this grade ↗" : "Calculus notes ↗";
    notes.hash = grade?.id || "calculus";
    get("mode").textContent = (grade ? label(grade) : "Calculus") + (retry ? " · Retry" : "");
    get("skill").textContent = title;
    document.title = title + " | Calculus | Palladium";
    for (const id of ["back", "return"]) {
      get(id).href = grade ? "#" + grade.track : "#mixed";
      get(id).textContent = grade ? "← All grades" : "← Change mix";
    }
    get("numbers").replaceChildren(...items.map((item, i) => {
      const button = element("button", "", i + 1);
      button.type = "button";
      button.onclick = () => display(i);
      return button;
    }));
    get("meter").max = items.length;
    ProgressStore.startTabTracking(items.length);
    show("attempt");
    display(0);
  }

  function prompt(q, context = "question") {
    const block = element("div", "expression");
    if (q.instruction && context !== "question") block.append(prose("p", q.instruction, "task-text"));
    let tex = q.tex;
    if (q.gradeId.startsWith("d")) {
      tex = context === "worksheet" ? String.raw`\frac{d}{dx}\left[${q.tex}\right]` : "f(x)=" + q.tex;
    } else if (q.gradeId.startsWith("i")) {
      tex = String.raw`\int\! \left(${q.tex}\right)\,dx`;
    }
    if (q.instruction && /,\\q?quad\b/.test(tex)) {
      // Let separate givens wrap on small screens without shrinking the whole line.
      const givens = element("div", "givens");
      const parts = tex.split(/,\\q?quad\b\s*/);
      parts.forEach((part, i) => givens.append(formula(part + (i < parts.length - 1 ? "," : ""), true)));
      block.append(givens);
    } else if (tex) block.append(formula(tex, true));
    if (q.domain) block.append(prose("p", String.raw`For \(${q.domain}\)`, "domain"));
    return block;
  }

  // Long antiderivatives can wrap between signed terms. Keep function arguments,
  // exponents, fractions and the final constant of integration together.
  function answerMath(q, tex) {
    const whole = formula(tex, true);
    if (!q.techniques || !whole.classList.contains("wide") || tex.includes("|")) return whole;
    const terms = [];
    let start = 0, depth = 0;
    for (let i = 0; i < tex.length; i++) {
      if ("({[".includes(tex[i])) depth++;
      if (")}]".includes(tex[i])) depth--;
      if (depth || i === 0 || !"+-".includes(tex[i]) || tex.slice(i) === "+C") continue;
      terms.push(tex.slice(start, i));
      start = i;
    }
    if (!terms.length) return whole;
    terms.push(tex.slice(start));
    const line = element("span", "math-block wide answer-sum");
    terms.forEach(term => line.append(formula(term, true)));
    return line;
  }

  function solution(item) {
    const result = document.createDocumentFragment();
    if (item.q.techniques) {
      const methods = element("div", "methods");
      methods.setAttribute("aria-label", "Techniques used in order");
      item.q.techniques.forEach((method, i) => methods.append(element("span", "", (i + 1) + ". " + method)));
      result.append(methods);
    }
    const list = element("ol", "steps");
    for (const line of item.q.steps) {
      if (item.q.techniques && line === String.raw`The result is \(${item.q.options[0]}\).`) {
        const last = element("li", "", "The result is");
        last.append(answerMath(item.q, item.q.options[0]));
        list.append(last);
      } else list.append(prose("li", line));
    }
    result.append(list);
    return result;
  }

  function updateAnswers() {
    const item = items[current];
    const buttons = [...get("answers").children];
    buttons.forEach((button, i) => {
      const choice = item.order[i];
      const chosen = item.answer === choice;
      button.setAttribute("aria-pressed", String(chosen));
      button.disabled = item.checked;
      button.classList.toggle("correct", item.checked && choice === 0);
      button.classList.toggle("wrong", item.checked && chosen && choice !== 0);
    });
    get("check").disabled = item.answer === null || item.checked;
    get("check").textContent = item.checked ? "Checked" : "Check answer";
    const answered = items.filter(entry => entry.answer !== null).length;
    get("answered").textContent = `${answered} of ${items.length} answered`;
    get("meter").value = answered;
    get("submit").disabled = answered === 0;
    get("next").disabled = answered === 0 && current === items.length - 1;
    [...get("numbers").children].forEach((button, i) => {
      const entry = items[i];
      const status = entry.checked ? entry.answer === 0 ? "correct" : "wrong"
        : entry.answer !== null ? "answered" : "unanswered";
      button.className = status;
      button.setAttribute("aria-label", `Question ${i + 1}, ${status}`);
      if (i === current) button.setAttribute("aria-current", "step");
      else button.removeAttribute("aria-current");
    });
  }

  function display(index) {
    current = index;
    const item = items[index];
    const { q } = item;
    const skill = grades.get(q.gradeId);
    get("progress").textContent = `Question ${index + 1} of ${items.length}`;
    const instruction = q.instruction || (skill.track === "derivatives"
      ? "Find the derivative with respect to x." : "Find the indefinite integral.");
    get("instruction").classList.toggle("long", instruction.length > 70);
    get("instruction").replaceChildren(prose("span", instruction));
    get("problem").replaceChildren(prompt(q));
    get("answers").replaceChildren(...item.order.map((choice, i) => {
      const button = element("button", "choice");
      button.type = "button";
      button.append(element("span", "letter", letters[i]), answerMath(q, q.options[choice]));
      button.onclick = () => {
        if (item.checked) return;
        item.answer = choice;
        updateAnswers();
      };
      return button;
    }));
    get("hint").open = false;
    get("rule").open = false;
    get("tip").replaceChildren(prose("p", q.hint));
    get("rule").querySelector("div").replaceChildren(formula(q.rule || skill.rule, true), notesLink(skill.id));
    get("prev").disabled = index === 0;
    get("next").textContent = index === items.length - 1 ? "Finish" : "Next →";
    get("feedback").hidden = !item.checked;
    if (item.checked) feedback();
    updateAnswers();
    get("instruction").focus({ preventScroll: true });
    const rect = document.querySelector(".question-panel").getBoundingClientRect();
    if (rect.top < 0 || rect.top > innerHeight / 3) document.querySelector(".question-panel").scrollIntoView({ behavior: "instant" });
  }

  function feedback() {
    const item = items[current];
    const correct = item.answer === 0;
    const letter = letters[item.order.indexOf(0)];
    const panel = get("feedback");
    panel.hidden = false;
    panel.replaceChildren(element("strong", correct ? "good" : "bad",
      correct ? "Correct" : "The correct answer is " + letter + "."), solution(item));
    if (item.q.graph) panel.append(CalculusGraphs.figure(item.q));
  }

  function submit() {
    if (!active) return;
    const { score, blanks, missed } = mark(items);
    if (blanks === items.length) {
      display(0);
      return;
    }
    if (blanks && !window.confirm(`${blanks} unanswered. Submit now and count them as missed?`)) {
      display(items.findIndex(item => item.answer === null));
      return;
    }
    active = false;
    const total = items.length;
    const timing = ProgressStore.finishTabTracking(total - blanks);
    const percent = Math.round(100 * score / total);
    show("results");
    get("summary").textContent = get("mode").textContent + " · " + get("skill").textContent;
    get("score").textContent = `${score}/${total} · ${percent}%`;
    get("score").focus({ preventScroll: true });
    get("breakdown").textContent = `${score} correct · ${missed.length - blanks} incorrect · ${blanks} unanswered` +
      (timing.timerEnabled ? " · " + QuizTimer.formatDuration(timing.durationSeconds) : "");
    get("retry").hidden = !missed.length;
    get("retry").onclick = () => start(missed.map(item => item.q), true);
    get("again").textContent = grade ? "Repeat full grade" : "New random mix";
    const next = grade && grades.get(grade.id[0] + (grade.number + 1));
    get("continue").textContent = next ? `Grade ${next.number} · ${next.title} →` : "Choose a mix →";
    get("continue").href = next ? "#" + next.id : "#mixed";
    get("missed").checked = false;
    get("missed").parentElement.hidden = !missed.length;
    get("review").classList.remove("missed-only");
    get("review").replaceChildren(...items.map(reviewCard));
    const summary = get("skills");
    summary.replaceChildren();
    const scores = {};
    for (const { q, answer } of items) {
      const skill = scores[q.gradeId] ??= { score: 0, total: 0 };
      skill.total++;
      if (answer === 0) skill.score++;
    }
    if (!grade) {
      const details = element("details", "skill-breakdown");
      details.append(element("summary", "", "Score by skill"));
      for (const [id, skill] of grades) {
        if (!scores[id]) continue;
        const row = element("div", "row-head");
        const link = element("a", "study-link", label(skill) + " · " + skill.title);
        link.href = "#" + id;
        row.append(link, `${scores[id].score}/${scores[id].total}`);
        details.append(row);
      }
      summary.append(details);
    }
    document.querySelector("[data-practice-result]").hidden = true;
    // A retry contains just the missed items and doesn't replace a full grade score.
    if (retrying) return;
    if (grade) bestScore(grade.id, score);
    void ProgressStore.recordAttempt({
      clientAttemptId: ProgressStore.createAttemptId(), showRewards: true,
      quizId: "calculus-" + (grade?.track || "mixed") + "-v1", score, total,
      details: { ...timing, percent, calculusGrade: grade?.number, scores,
        questionIds: items.map(item => item.q.id), answeredCount: total - blanks }
    }).catch(error => console.warn("Could not save calculus score.", error));
  }

  function reviewCard(item, i) {
    const { q, answer } = item;
    const correct = answer === 0;
    const card = element("article", correct ? "review-card right" : "review-card");
    const status = correct ? "Correct" : answer === null ? "Unanswered" : "Incorrect";
    const head = element("div", "row-head");
    head.append(element("strong", correct ? "good" : "bad", `${i + 1}. ${status}`), notesLink(q.gradeId));
    card.append(head, element("p", "fine", label(grades.get(q.gradeId)) + " · " + grades.get(q.gradeId).title), prompt(q, "review"));
    if (answer !== null && !correct) {
      const chosen = element("p", "bad", "Your answer");
      chosen.append(answerMath(q, q.options[answer]));
      card.append(chosen);
    }
    const key = element("p", "good", "Correct answer · " + letters[item.order.indexOf(0)]);
    key.append(answerMath(q, q.options[0]));
    card.append(key, solution(item));
    if (q.graph) {
      const details = element("details");
      details.append(element("summary", "", "View graph"));
      details.addEventListener("toggle", () => details.append(CalculusGraphs.figure(q)), { once: true });
      card.append(details);
    }
    return card;
  }

  function preparePrint() {
    if (!get("catalog").hidden) return;
    const key = !get("results").hidden;
    const sheet = get("printout");
    sheet.replaceChildren(element("h1", "", get("mode").textContent + " · " + get("skill").textContent));
    sheet.append(element("p", "", key ? "Worked solutions" : "Name _____________________   Date __________    Marks _____ / " + items.length),
      element("p", "", "Show your working. Use radians unless stated otherwise. Include a constant of integration only for indefinite integrals."));
    items.forEach((item, i) => {
      const row = element("article");
      row.append(element("strong", "", i + 1 + "."), prompt(item.q, "worksheet"));
      if (key) row.append(solution(item));
      sheet.append(row);
    });
  }

  function navigate() {
    const hash = location.hash.slice(1);
    if (active) {
      if (items.some(item => item.answer !== null) && !window.confirm("Leave this quiz and discard your answers?")) {
        history.replaceState(null, "", "#" + route);
        return;
      }
      ProgressStore.finishTabTracking(0);
      active = false;
    }
    route = hash;
    grade = grades.get(hash);
    if (grade) return start(grade.questions);
    const [type, size, ...ids] = hash.split("-");
    if (type === "mix" && ids.length && ids.every(id => grades.has(id)) && available([...new Set(ids)]) >= Number(size) &&
        [...get("size").options].some(option => option.value === size)) {
      get("size").value = size;
      get("mixOptions").querySelectorAll("input").forEach(input => { input.checked = ids.includes(input.value); });
      updateMix();
      return start(mix(ids, Number(size)));
    }
    catalog(hash === "mixed" || Object.hasOwn(tracks, hash) ? hash : "derivatives");
  }

  const updateMix = setupMix();
  get("prev").onclick = () => display(current - 1);
  get("next").onclick = () => current + 1 < items.length ? display(current + 1) : submit();
  get("submit").onclick = submit;
  get("check").onclick = () => {
    items[current].checked = true;
    updateAnswers();
    feedback();
    get("next").focus({ preventScroll: true });
  };
  get("again").onclick = navigate;
  get("missed").onchange = event => get("review").classList.toggle("missed-only", event.target.checked);
  window.addEventListener("beforeprint", preparePrint);
  window.addEventListener("afterprint", () => get("printout").replaceChildren());
  get("printSheet").onclick = get("printKey").onclick = () => window.print();
  MathDisplay.ready().then(() => {
    window.addEventListener("hashchange", navigate);
    navigate();
  });
})();
