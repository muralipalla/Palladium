// Optional setup screen for question banks that group questions by concept.
window.createConceptPicker = function (form, topic, shuffle, start) {
  "use strict";
  const list = form.querySelector(".concept-list");
  const template = form.querySelector("template");
  const submit = form.querySelector('[type="submit"]');
  const output = form.querySelector("output");

  const groups = Object.entries(topic.concepts).map(([id, concept]) => {
    const questions = topic.questions.filter(q => q.concept === id);
    const row = template.content.firstElementChild.cloneNode(true);
    const input = row.querySelector("input");
    const only = row.querySelector(".only");
    const [minus, plus] = row.querySelectorAll("[data-step]");
    row.querySelector("h3").textContent = concept.title;
    row.querySelector("p").textContent = concept.description;
    row.querySelector("img").src = questions.find(q => q.id === concept.preview).figure.src;
    input.name = id;
    input.max = questions.length;
    input.setAttribute("aria-label", "Questions from " + concept.title);
    minus.setAttribute("aria-label", "Fewer questions from " + concept.title);
    plus.setAttribute("aria-label", "More questions from " + concept.title);
    only.setAttribute("aria-label", "Only this concept — " + concept.title);
    only.addEventListener("click", () => setCounts(group => group.id === id ? questions.length : 0));
    for (const button of [minus, plus]) {
      button.addEventListener("click", () => {
        input.value = Number(input.value) + Number(button.dataset.step);
        update();
      });
    }
    input.addEventListener("input", update);
    input.addEventListener("change", () => {
      if (!input.value) input.value = 0;
      update();
    });
    list.append(row);
    return { id, row, questions, input, minus, plus, concept };
  });

  function update() {
    let total = 0;
    for (const { row, questions, input, minus, plus } of groups) {
      const value = Math.max(0, Math.min(questions.length, Math.floor(Number(input.value))));
      if (input.value !== "" && input.valueAsNumber !== value) input.value = value;
      minus.disabled = value === 0;
      plus.disabled = value === questions.length;
      row.classList.toggle("selected", value > 0);
      total += value;
    }
    output.textContent = total === 0 ? "Choose at least one question" :
      total + (total === 1 ? " question selected" : " questions selected");
    submit.disabled = total === 0;
  }

  function setCounts(countFor) {
    groups.forEach(group => { group.input.value = countFor(group); });
    update();
  }

  for (const button of form.querySelectorAll("[data-preset]")) {
    button.addEventListener("click", () => {
      const mode = button.dataset.preset;
      setCounts(group => mode === "mixed" ? group.concept.initial : mode === "all" ? group.questions.length : 0);
    });
  }
  form.addEventListener("submit", event => {
    event.preventDefault();
    if (!submit.disabled) start();
  });
  setCounts(group => group.concept.initial);
  form.hidden = false;

  return {
    sample() {
      const selected = groups.flatMap(({ input, questions }) =>
        shuffle(questions).slice(0, Number(input.value)));
      return shuffle(selected);
    }
  };
};
