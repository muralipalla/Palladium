(() => {
  "use strict";

  const DATA_URL = document.body.dataset.quizBank || "../assets/data/question_banks/maths_vectors_matrices.json";
  const optionLetters = ["A", "B", "C", "D"];

  const elements = {
    quizScreen: document.getElementById("quizScreen"),
    resultScreen: document.getElementById("resultScreen"),
    againBtn: document.getElementById("againBtn"),
    prevBtn: document.getElementById("prevBtn"),
    nextBtn: document.getElementById("nextBtn"),
    submitBtn: document.getElementById("submitBtn"),
    progress: document.getElementById("progress"),
    timer: document.getElementById("timer"),
    progressBar: document.getElementById("progressBar"),
    question: document.getElementById("question"),
    options: document.getElementById("options"),
    quizStatus: document.getElementById("quizStatus"),
    finalScore: document.getElementById("finalScore"),
    finalPercent: document.getElementById("finalPercent"),
    finalTime: document.getElementById("finalTime"),
    resultTitle: document.getElementById("resultTitle"),
    reviewList: document.getElementById("reviewList"),
    loadStatus: document.getElementById("loadStatus"),
    loadError: document.getElementById("loadError")
  };
  const questionFigure = document.querySelector("[data-question-figure]");
  const conceptPicker = document.querySelector("[data-concept-picker]");
  const conceptLabel = document.querySelector("[data-current-concept]");
  let picker = null;
  const questionHint = document.querySelector("[data-question-hint]");
  const hintText = questionHint?.querySelector("p");
  const syllabusControls = document.querySelector("[data-syllabus-controls]");
  const syllabusCheckbox = syllabusControls?.querySelector("input");
  const quizDownload = syllabusControls?.querySelector("button");
  const resultDownload = document.querySelector("[data-syllabus-result]")?.querySelector("button");
  const flaggedQuestionIds = new Set();

  let topic = null;
  let quiz = [];
  let current = 0;
  let answers = [];
  let totalMarks = 0;
  let elapsedSeconds = null;
  let cloudAttemptId = null;

  async function renderSimpleMath(element, source) {
    if (!window.MathJax?.startup?.promise) return;
    const pattern = /(?<![\p{L}\d!])((?:\([^()]+\)\s*\/\s*\([^()]+\)|\((?:[^()]|\([^()]*\))+\)\s*\/\s*\((?:[^()]|\([^()]*\))+\)|\([^()]+\)\s*\/\s*[A-Za-z0-9]+!?|[A-Za-z0-9]+\s*\/\s*\([^()]+\)|\d+!\s*\/\s*\([^()]+\)|\d+!\s*\/\s*\d+!|\d+\s*(?:cosec|sin|cos|tan|cot|sec)\s*(?:[²³⁴⁵⁶]\s*)?(?:[A-Zθ]|\d+[A-Z])\s*\/\s*\((?:[^()]|\([^()]*\))*\)|(?:cosec|sin|cos|tan|cot|sec)\s*(?:[²³⁴⁵⁶]\s*)?(?:[A-Zθ]|\d+[A-Z])\s*\/\s*(?:cosec|sin|cos|tan|cot|sec)\s*(?:[²³⁴⁵⁶]\s*)?(?:[A-Zθ]|\d+[A-Z])|[−-]?\d+\s*\/\s*(?:cosec|sin|cos|tan|cot|sec)\s*(?:[²³⁴⁵⁶]\s*)?(?:[A-Zθ]|\d+[A-Z])|ℝ\s*[−-]\s*\{[^{}]+\}|(?:\d+)?(?:cosec|sin|cos|tan|cot|sec|ln|log)\s*(?:[²³⁴⁵⁶]\s*)?(?:\([^()]*\)|(?:\d+)?[A-Zθ]|\d+°)|[A-Za-z][²³⁴⁵⁶]|[−-]?(?:\d*√\d+|\d+)\/(?:\d*√\d+|\d+)|[−-]?[A-Za-z0-9]+[²³⁴⁵⁶]?\s*\/\s*[A-Za-z0-9]+[²³⁴⁵⁶]?|(?:√|∛)\((?:[^()]|\([^()]*\))*\)|\d*√\d+))(?![\p{L}\d!²³⁴⁵⁶])/gu;
    const supplementalPatterns = [
      /\((?:[^()]|\([^()]*\))+\)[²³⁴⁵⁶]?\s*\/\s*\((?:[^()]|\([^()]*\))+\)[²³⁴⁵⁶]?/gu,
      /(?:\d+\s*)?(?:cosec|sin|cos|tan|cot|sec)\s*(?:[²³⁴⁵⁶]\s*)?(?:[A-Zθ]|\d+[A-Z])\s*\/\s*\((?:[^()]|\([^()]*\))*\)/gu,
      /\d+\s*\/\s*(?:√|∛)\((?:[^()]|\([^()]*\))*\)/gu,
      /\((?:√|∛)\((?:[^()]|\([^()]*\))*\)\)\s*\/\s*\d+/gu,
      /\((?:[^()]|\([^()]*\))+\)\s*\/\s*(?:\d*√\d+|√\((?:[^()]|\([^()]*\))*\))/gu,
      /\[(?:[^\[\]]|\([^()]*\))+\]\s*\/\s*\[(?:[^\[\]]|\([^()]*\))+\]/gu,
      /\[(?:[^\[\]]|\([^()]*\))+\]\s*\/\s*\((?:[^()]|\([^()]*\))*\)/gu,
      /\((?:[^()]|\([^()]*\))+\)\s*\/\s*(?:cosec|sin|cos|tan|cot|sec)\s*(?:[²³⁴⁵⁶]\s*)?(?:[A-Zθ]|\d+[A-Z])|(?:cosec|sin|cos|tan|cot|sec)\s*\([^()]*\)\s*\/\s*\((?:[^()]|\([^()]*\))*\)|(?:cosec|sin|cos|tan|cot|sec)\s*\([^()]*\)\s*\/\s*(?:cosec|sin|cos|tan|cot|sec)\s*\([^()]*\)/gu,
      /[A-Za-z0-9]+!\s*\/\s*\([^()]+\)!?|[A-Za-z0-9]+\s*\/\s*\d+!/gu,
      /\|[^|]+\|\s*\/\s*\((?:[^()]|\([^()]*\))*\)|\((?:[^()]|\([^()]*\))+\)\s*\/\s*\|[^|]+\||[A-Za-z0-9]+\s*\/\s*\|[^|]+\|/gu
    ];
    const candidates = [
      ...source.matchAll(pattern),
      ...supplementalPatterns.flatMap(pattern => [...source.matchAll(pattern)])
    ].sort((a, b) => a.index - b.index || b[0].length - a[0].length);
    const matches = [];
    for (const match of candidates) {
      const previous = matches.at(-1);
      if (!previous || match.index >= previous.index + previous[0].length) matches.push(match);
    }
    if (!matches.length) return;
    const powers = { "²": "2", "³": "3", "⁴": "4", "⁵": "5", "⁶": "6" };
    function toTex(value) {
      const text = value.trim();
      const setDifference = text.match(/^ℝ\s*[−-]\s*\{([^{}]+)\}$/u);
      if (setDifference) return `\\mathbb{R}-\\{${setDifference[1].replaceAll("−", "-")}\\}`;

      if (text.startsWith("(") && text.endsWith(")")) {
        let depth = 0;
        let wrapsWholeExpression = true;
        for (let index = 0; index < text.length; index += 1) {
          if (text[index] === "(") depth += 1;
          if (text[index] === ")") depth -= 1;
          if (depth === 0 && index < text.length - 1) {
            wrapsWholeExpression = false;
            break;
          }
        }
        if (wrapsWholeExpression) return toTex(text.slice(1, -1));
      }

      const absoluteNumeratorFraction = text.match(/^\|(.+)\|\s*\/\s*\((.+)\)$/u);
      if (absoluteNumeratorFraction) return `\\frac{\\left|${toTex(absoluteNumeratorFraction[1])}\\right|}{${toTex(absoluteNumeratorFraction[2])}}`;

      const absoluteProduct = text.match(/^\|([^|]+)\|\|([^|]+)\|$/u);
      if (absoluteProduct) return `\\left|${toTex(absoluteProduct[1])}\\right|\\,\\left|${toTex(absoluteProduct[2])}\\right|`;
      const absoluteValue = text.match(/^\|(.+)\|$/u);
      if (absoluteValue) return `\\left|${toTex(absoluteValue[1])}\\right|`;

      const bracketFraction = text.match(/^\[((?:[^\[\]]|\([^()]*\))+?)\]\s*\/\s*\[((?:[^\[\]]|\([^()]*\))+?)\]$/u)
        || text.match(/^\[((?:[^\[\]]|\([^()]*\))+?)\]\s*\/\s*\(((?:[^()]|\([^()]*\))*?)\)$/u);
      if (bracketFraction) return `\\frac{${toTex(bracketFraction[1])}}{${toTex(bracketFraction[2])}}`;

      const fraction = text.match(/^\((.+)\)\s*\/\s*\((.+)\)$/u)
        || text.match(/^\((.+)\)\s*\/\s*(\|.+\|)$/u)
        || text.match(/^([A-Za-z0-9]+)\s*\/\s*(\|.+\|)$/u)
        || text.match(/^\((.+)\)\s*\/\s*((?:cosec|sin|cos|tan|cot|sec)\s*(?:[²³⁴⁵⁶]\s*)?\([^()]*\))$/u)
        || text.match(/^\((.+)\)\s*\/\s*((?:cosec|sin|cos|tan|cot|sec)\s*(?:[²³⁴⁵⁶]\s*)?(?:[A-Zθ]|\d+[A-Z]))$/u)
        || text.match(/^\((.+)\)\s*\/\s*([A-Za-z0-9]+!?)$/u)
        || text.match(/^([A-Za-z0-9]+)\s*\/\s*\((.+)\)$/u);
      if (fraction) return `\\frac{${toTex(fraction[1])}}{${toTex(fraction[2])}}`;

      const factorialRatio = text.match(/^([A-Za-z0-9]+!)\s*\/\s*\((.+)\)!?$/u)
        || text.match(/^([A-Za-z0-9]+)\s*\/\s*(\d+!)$/u);
      if (factorialRatio) {
        const denominator = text.endsWith(")!") ? `\\left(${toTex(factorialRatio[2])}\\right)!` : toTex(factorialRatio[2]);
        return `\\frac{${toTex(factorialRatio[1])}}{${denominator}}`;
      }

      const trigonometricExpressionFraction = text.match(/^((?:cosec|sin|cos|tan|cot|sec)\s*\([^()]*\))\s*\/\s*((?:cosec|sin|cos|tan|cot|sec)\s*\([^()]*\))$/u);
      if (trigonometricExpressionFraction) return `\\frac{${toTex(trigonometricExpressionFraction[1])}}{${toTex(trigonometricExpressionFraction[2])}}`;

      const trigonometricProductDenominator = text.match(/^((?:cosec|sin|cos|tan|cot|sec)\s*\([^()]*\))\s*\/\s*\((.+)\)$/u);
      if (trigonometricProductDenominator) return `\\frac{${toTex(trigonometricProductDenominator[1])}}{${toTex(trigonometricProductDenominator[2])}}`;

      const poweredFraction = text.match(/^\((.+)\)([²³⁴⁵⁶])\s*\/\s*\((.+)\)([²³⁴⁵⁶])$/u);
      if (poweredFraction) {
        const numeratorPower = powers[poweredFraction[2]];
        const denominatorPower = powers[poweredFraction[4]];
        return `\\frac{\\left(${toTex(poweredFraction[1])}\\right)^{${numeratorPower}}}{\\left(${toTex(poweredFraction[3])}\\right)^{${denominatorPower}}}`;
      }

      const groupedRadicalFraction = text.match(/^\(((?:√|∛)\((?:[^()]|\([^()]*\))*\))\)\s*\/\s*(\d+)$/u);
      if (groupedRadicalFraction) return `\\frac{${toTex(groupedRadicalFraction[1])}}{${groupedRadicalFraction[2]}}`;

      const rootDenominatorFraction = text.match(/^([−-]?\d+)\s*\/\s*((?:\d*√\d+)|(?:√|∛)\((.+)\))$/u);
      if (rootDenominatorFraction) return `\\frac{${rootDenominatorFraction[1]}}{${toTex(rootDenominatorFraction[2])}}`;

      const expressionOverRoot = text.match(/^(\((?:[^()]|\([^()]*\))+\)|[A-Za-z0-9]+)\s*\/\s*((?:\d*√\d+)|(?:√|∛)\((.+)\))$/u);
      if (expressionOverRoot) return `\\frac{${toTex(expressionOverRoot[1])}}{${toTex(expressionOverRoot[2])}}`;

      const trigonometricProductFraction = text.match(/^((?:\d+\s*)?(?:cosec|sin|cos|tan|cot|sec)\s*(?:[A-Zθ]|\d+[A-Z]))\s*\/\s*\((.+)\)$/u);
      if (trigonometricProductFraction) return `\\frac{${toTex(trigonometricProductFraction[1])}}{${toTex(trigonometricProductFraction[2])}}`;

      const trigonometricFraction = text.match(/^((?:cosec|sin|cos|tan|cot|sec)\s*(?:[²³⁴⁵⁶]\s*)?(?:[A-Zθ]|\d+[A-Z]))\s*\/\s*((?:cosec|sin|cos|tan|cot|sec)\s*(?:[²³⁴⁵⁶]\s*)?(?:[A-Zθ]|\d+[A-Z]))$/u);
      if (trigonometricFraction) return `\\frac{${toTex(trigonometricFraction[1])}}{${toTex(trigonometricFraction[2])}}`;

      const numericTrigonometricFraction = text.match(/^([−-]?\d+)\s*\/\s*((?:cosec|sin|cos|tan|cot|sec)\s*(?:[²³⁴⁵⁶]\s*)?(?:[A-Zθ]|\d+[A-Z]))$/u);
      if (numericTrigonometricFraction) return `\\frac{${numericTrigonometricFraction[1]}}{${toTex(numericTrigonometricFraction[2])}}`;

      if (text === "m/s") return "\\mathrm{m}/\\mathrm{s}";
      const algebraicFraction = text.match(/^([−-]?[A-Za-z0-9]+[²³⁴⁵⁶]?)\s*\/\s*([A-Za-z0-9]+[²³⁴⁵⁶]?)$/u);
      if (algebraicFraction) return `\\frac{${toTex(algebraicFraction[1])}}{${toTex(algebraicFraction[2])}}`;

      const factorialFraction = text.match(/^(\d+!)\s*\/\s*\((.+)\)$/u)
        || text.match(/^(\d+!)\s*\/\s*(\d+!)$/u);
      if (factorialFraction) return `\\frac{${factorialFraction[1]}}{${toTex(factorialFraction[2])}}`;

      const radicalFraction = text.match(/^([−-]?\d*√\d+)\s*\/\s*(\d+)$/u)
        || text.match(/^([−-]?\d+)\s*\/\s*(\d*√\d+)$/u);
      if (radicalFraction) return `\\frac{${toTex(radicalFraction[1])}}{${toTex(radicalFraction[2])}}`;

      const root = text.match(/^(√|∛)\((.+)\)$/u);
      if (root) return `${root[1] === "∛" ? "\\sqrt[3]" : "\\sqrt"}{${toTex(root[2])}}`;

      return text
        .replace(/([−-]?\d+)\s*\/\s*(\d+)/g, "\\frac{$1}{$2}")
        .replace(/([A-Za-z0-9]+[²³⁴⁵⁶]?)\s*\/\s*([A-Za-z0-9]+[²³⁴⁵⁶]?)/g, "\\frac{$1}{$2}")
        .replace(/(\d*)√(\d+)/g, "$1\\sqrt{$2}")
        .replace(/\b(cosec|sin|cos|tan|cot|sec|ln|log)\b/gu, name => name === "cosec" ? "\\operatorname{cosec}" : `\\${name}`)
        .replaceAll("×", "\\times ")
        .replaceAll("·", "\\cdot ")
        .replaceAll("−", "-")
        .replaceAll("θ", "\\theta")
        .replaceAll("π", "\\pi")
        .replaceAll("∞", "\\infty")
        .replaceAll("ℝ", "\\mathbb{R}")
        .replaceAll("≠", "\\ne")
        .replaceAll("≤", "\\le")
        .replaceAll("≥", "\\ge")
        .replace(/([A-Za-z0-9)\]])([²³⁴⁵⁶])/gu, (_, base, power) => `${base}^{${powers[power]}}`);
    }
    try {
      await window.MathJax.startup.promise;
      const parts = [];
      let offset = 0;
      for (const match of matches) {
        parts.push(document.createTextNode(source.slice(offset, match.index)));
        const tex = toTex(match[0]);
        parts.push(await window.MathJax.tex2svgPromise(tex, { display: false }));
        offset = match.index + match[0].length;
      }
      parts.push(document.createTextNode(source.slice(offset)));
      if (!element.isConnected || element.textContent !== source) return;
      element.replaceChildren(...parts);
    } catch (error) {
      console.warn("Mathematical notation could not be typeset.", error);
    }
  }

  async function renderPromptMath(item) {
    if (!item.mathPrompt || !window.MathJax?.startup?.promise) return;
    try {
      await window.MathJax.startup.promise;
      const math = await window.MathJax.tex2svgPromise(item.mathPrompt.tex, { display: false });
      if (quiz[current] !== item || elements.quizScreen.hidden) return;
      elements.question.setAttribute("aria-label", item.prompt);
      const before = document.createElement("span");
      const after = document.createElement("span");
      before.textContent = item.mathPrompt.before;
      after.textContent = item.mathPrompt.after;
      elements.question.replaceChildren(
        before,
        math,
        after
      );
      void renderSimpleMath(before, item.mathPrompt.before);
      void renderSimpleMath(after, item.mathPrompt.after);
    } catch (error) {
      console.warn("Question notation could not be typeset.", error);
    }
  }

  async function renderReviewPrompt(element, item, index) {
    if (!item.mathPrompt || !window.MathJax?.startup?.promise) return;
    const source = String(index + 1) + ". " + item.prompt;
    try {
      await window.MathJax.startup.promise;
      const math = await window.MathJax.tex2svgPromise(item.mathPrompt.tex, { display: false });
      if (!element.isConnected || element.textContent !== source) return;
      element.setAttribute("aria-label", source);
      const before = document.createElement("span");
      const after = document.createElement("span");
      before.textContent = String(index + 1) + ". " + item.mathPrompt.before;
      after.textContent = item.mathPrompt.after;
      element.replaceChildren(before, math, after);
      void renderSimpleMath(before, before.textContent);
      void renderSimpleMath(after, item.mathPrompt.after);
    } catch (error) {
      console.warn("Review notation could not be typeset.", error);
    }
  }

  async function renderOptionMath(element, source, tex) {
    if (!tex || !window.MathJax?.startup?.promise) return;
    try {
      await window.MathJax.startup.promise;
      const math = await window.MathJax.tex2svgPromise(tex, { display: false });
      if (!element.isConnected || element.textContent !== source) return;
      element.replaceChildren(math);
    } catch (error) {
      console.warn("Answer notation could not be typeset.", error);
    }
  }

  async function renderReviewAnswer(element, label, answer, tex) {
    if (!tex || !window.MathJax?.startup?.promise) return;
    const source = label + answer;
    try {
      await window.MathJax.startup.promise;
      const math = await window.MathJax.tex2svgPromise(tex, { display: false });
      if (!element.isConnected || element.textContent !== source) return;
      element.setAttribute("aria-label", source);
      element.replaceChildren(document.createTextNode(label), math);
    } catch (error) {
      console.warn("Review answer notation could not be typeset.", error);
    }
  }

  function shuffle(items) {
    const copy = [...items];
    for (let index = copy.length - 1; index > 0; index -= 1) {
      const randomIndex = Math.floor(Math.random() * (index + 1));
      [copy[index], copy[randomIndex]] = [copy[randomIndex], copy[index]];
    }
    return copy;
  }

  function formatTime(totalSeconds) {
    return window.QuizTimer?.formatDuration(totalSeconds) || "Not timed";
  }

  function questionMarks(item) {
    return topic.marksByLevel?.[item.level] ?? topic.marksPerQuestion ?? 1;
  }

  function startTimer() {
    elapsedSeconds = null;
  }

  function stopTimer() {
    elapsedSeconds = window.QuizTimer?.finish().durationSeconds ?? null;
    elements.timer.textContent = formatTime(elapsedSeconds);
  }

  function createFigure({ src, alt }) {
    const image = document.createElement("img");
    image.className = "quiz-figure";
    image.src = src;
    image.alt = alt;
    return image;
  }

  function createOptionButton(option, index, selectedAnswer, item) {
    const button = document.createElement("button");
    const letter = document.createElement("span");
    const text = document.createElement("span");

    button.type = "button";
    button.className = "option" + (selectedAnswer === option ? " is-selected" : "");
    button.setAttribute("aria-pressed", selectedAnswer === option ? "true" : "false");
    button.setAttribute("aria-label", "Option " + optionLetters[index] + ": " + option);

    letter.className = "option-letter";
    letter.setAttribute("aria-hidden", "true");
    letter.textContent = optionLetters[index];

    text.textContent = option;
    button.append(letter, text);
    // Look up the drawing by answer text so it follows the shuffled choice.
    const figure = item.optionFigures?.[option];
    if (figure) {
      button.append(createFigure(figure));
      button.setAttribute("aria-description", figure.alt);
    }
    if (item.mathOptions?.[option]) void renderOptionMath(text, option, item.mathOptions[option]);
    else void renderSimpleMath(text, option);
    button.addEventListener("click", () => selectAnswer(option));
    return button;
  }

  function updateStatus() {
    const answered = answers.filter(Boolean).length;
    elements.progress.textContent =
      "Question " + String(current + 1) + " of " + String(quiz.length);
    elements.progressBar.style.width = String(((current + 1) / quiz.length) * 100) + "%";
    elements.submitBtn.disabled = answered !== quiz.length;
    elements.quizStatus.textContent =
      "Answered " + String(answered) + " of " + String(quiz.length) + ".";
  }

  function updateSyllabusControls() {
    if (!syllabusCheckbox) return;
    syllabusCheckbox.checked = flaggedQuestionIds.has(quiz[current].id);
    quizDownload.hidden = flaggedQuestionIds.size === 0;
    resultDownload.hidden = quizDownload.hidden;
  }

  function flaggedQuestions() {
    return quiz.filter(item => flaggedQuestionIds.has(item.id)).map(({ id, prompt }) => ({ id, prompt }));
  }

  function downloadSyllabusFlags() {
    const questions = flaggedQuestions();
    if (!questions.length) return;

    const lines = questions.map(({ id, prompt }) => `${id}\n${prompt}`);
    const report = [topic.title, "Questions flagged as out of syllabus", ...lines].join("\n\n");
    const url = URL.createObjectURL(new Blob([report], { type: "text/plain;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `${topic.id}-out-of-syllabus.txt`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function renderQuestion({ resetHint = true } = {}) {
    const item = quiz[current];
    const selectedAnswer = answers[current];

    elements.question.textContent = item.prompt;
    if (conceptLabel) conceptLabel.textContent = topic.concepts[item.concept].title;
    if (questionFigure) {
      questionFigure.replaceChildren();
      if (item.figure) questionFigure.append(createFigure(item.figure));
    }
    if (window.MathJax) elements.question.removeAttribute("aria-label");
    if (item.mathPrompt) void renderPromptMath(item);
    else void renderSimpleMath(elements.question, item.prompt);
    const levelLabel = document.querySelector("[data-question-level]");
    if (levelLabel) {
      const marks = questionMarks(item);
      levelLabel.textContent = "Level " + String(item.level) + " · " + String(marks) + (marks === 1 ? " mark" : " marks");
    }
    elements.options.replaceChildren(
      ...item.options.map((option, index) => createOptionButton(option, index, selectedAnswer, item))
    );
    if (hintText) {
      questionHint.hidden = !item.hint;
      if (resetHint) questionHint.open = false;
      hintText.textContent = item.hint || "";
      void renderSimpleMath(hintText, item.hint || "");
    }

    elements.prevBtn.disabled = current === 0;
    elements.nextBtn.hidden = current === quiz.length - 1;
    elements.submitBtn.hidden = current !== quiz.length - 1;
    updateStatus();
    updateSyllabusControls();
  }

  function selectAnswer(option) {
    answers[current] = option;
    renderQuestion({ resetHint: false });
    elements.options.querySelector(".option.is-selected")?.focus({ preventScroll: true });
  }

  function startQuiz() {
    if (!topic) return;

    const selected = picker ? picker.sample() : shuffle(topic.questions).slice(0, topic.questionCount);
    if (!selected.length) return;
    if (conceptPicker) conceptPicker.hidden = true;
    quiz = selected.map(question => ({ ...question, ...window.MathQuizNotation?.[question.id], options: shuffle(question.options) }));
    if (topic.orderByLevel) quiz.sort((a, b) => a.level - b.level);
    totalMarks = quiz.reduce((total, item) => total + questionMarks(item), 0);
    current = 0;
    answers = Array(quiz.length).fill(null);
    flaggedQuestionIds.clear();
    cloudAttemptId = window.ProgressStore?.createAttemptId?.() || null;
    window.ProgressStore?.startTabTracking(quiz.length);

    elements.resultScreen.hidden = true;
    elements.quizScreen.hidden = false;
    startTimer();
    renderQuestion();
    elements.question.focus();
  }

  function nextQuestion() {
    if (current >= quiz.length - 1) return;
    current += 1;
    renderQuestion();
    elements.question.focus();
  }

  function previousQuestion() {
    if (current <= 0) return;
    current -= 1;
    renderQuestion();
    elements.question.focus();
  }

  function createReviewItem(item, answer, index) {
    const isCorrect = answer === item.answer;
    const container = document.createElement("article");
    const heading = document.createElement("strong");
    const userLine = document.createElement("span");
    const correctLine = document.createElement("span");

    container.className = "review-item " + (isCorrect ? "is-correct" : "is-wrong");
    heading.textContent = String(index + 1) + ". " + item.prompt;
    userLine.textContent = "Your answer: " + (answer || "Not answered");
    correctLine.textContent = "Correct answer: " + item.answer;
    container.append(heading, userLine, correctLine);
    if (item.figure) heading.after(createFigure(item.figure));
    if (!isCorrect && item.optionFigures?.[answer]) userLine.after(createFigure(item.optionFigures[answer]));
    if (item.optionFigures?.[item.answer]) correctLine.after(createFigure(item.optionFigures[item.answer]));
    if (item.mathPrompt) void renderReviewPrompt(heading, item, index);
    else void renderSimpleMath(heading, heading.textContent);
    if (item.mathOptions?.[answer]) void renderReviewAnswer(userLine, "Your answer: ", answer, item.mathOptions[answer]);
    else void renderSimpleMath(userLine, userLine.textContent);
    if (item.mathOptions?.[item.answer]) void renderReviewAnswer(correctLine, "Correct answer: ", item.answer, item.mathOptions[item.answer]);
    else void renderSimpleMath(correctLine, correctLine.textContent);
    if (flaggedQuestionIds.has(item.id)) {
      const flag = document.createElement("span");
      flag.textContent = "Flagged as out of syllabus";
      flag.setAttribute("data-syllabus-flag", "");
      container.append(flag);
    }
    if (topic.marksByLevel) {
      const marksLine = document.createElement("span");
      const marks = questionMarks(item);
      marksLine.textContent = "Level " + String(item.level) + " · " + String(marks) + (marks === 1 ? " mark" : " marks") + " · Earned " + String(isCorrect ? marks : 0) + "/" + String(marks);
      container.append(marksLine);
    }
    if (topic.showExplanations && item.explanation) {
      const explanation = document.createElement("p");
      explanation.className = "review-explanation";
      explanation.textContent = item.explanation;
      container.append(explanation);
      void renderSimpleMath(explanation, item.explanation);
    }
    return container;
  }

  function submitQuiz() {
    if (answers.some(answer => !answer)) {
      elements.quizStatus.textContent = "Answer every question before submitting.";
      return;
    }

    stopTimer();
    const correctQuestions = quiz.filter((item, index) => answers[index] === item.answer);
    const score = correctQuestions.reduce((total, item) => total + questionMarks(item), 0);
    const percent = Math.round((score / totalMarks) * 100);

    elements.finalScore.textContent = String(score) + "/" + String(totalMarks);
    elements.finalPercent.textContent = String(percent) + "%";
    elements.finalTime.textContent = formatTime(elapsedSeconds);
    elements.reviewList.replaceChildren(
      ...quiz.map((item, index) => createReviewItem(item, answers[index], index))
    );
    elements.quizScreen.hidden = true;
    elements.resultScreen.hidden = false;
    elements.resultTitle.focus();

    if (window.ProgressStore && cloudAttemptId) {
      const outOfSyllabusQuestions = flaggedQuestions();
      void window.ProgressStore.recordAttempt({
        clientAttemptId: cloudAttemptId,
        showRewards: true,
        quizId: topic.quizId,
        score,
        total: totalMarks,
        durationSeconds: elapsedSeconds,
        details: {
          percent,
          topicId: topic.id,
          questionIds: quiz.map(item => item.id),
          ...(outOfSyllabusQuestions.length ? { outOfSyllabusQuestions } : {}),
          challengeProblemIds: correctQuestions
            .filter(item => item.level === 3 || item.difficulty === "hard")
            .map(item => `maths:${topic.id}:${item.id}`),
          ...(topic.marksByLevel ? {
            questionCount: quiz.length,
            correctCount: correctQuestions.length,
            marksByLevel: { ...topic.marksByLevel },
            questionMarks: quiz.map(questionMarks)
          } : {}),
          ...window.ProgressStore.finishTabTracking(quiz.length)
        }
      }).catch(error => {
        console.warn("Cloud progress could not be saved.", error);
      });
    }
  }

  async function loadTopic() {
    try {
      const embeddedBank = document.querySelector("script#quiz-bank[type='application/json']");
      let topics;
      if (embeddedBank) {
        topics = JSON.parse(embeddedBank.textContent);
      } else {
        const response = await fetch(DATA_URL, { cache: "no-store" });
        if (!response.ok) throw new Error("Question bank request failed.");
        topics = await response.json();
      }
      topic = topics.find(item => item.id === document.body.dataset.quizTopic);
      if (!topic || topic.questions.length < topic.questionCount) {
        throw new Error("This quiz is not configured correctly.");
      }

      elements.loadStatus.hidden = true;
      if (conceptPicker) {
        picker = window.createConceptPicker(conceptPicker, topic, shuffle, startQuiz);
        for (const button of document.querySelectorAll("[data-choose-concepts]")) {
          button.addEventListener("click", () => {
            if (!elements.quizScreen.hidden) {
              if (answers.some(Boolean) && !window.confirm("End this attempt and discard your answers?")) return;
              stopTimer();
              window.ProgressStore?.finishTabTracking(0);
              elements.quizScreen.hidden = true;
            }
            elements.resultScreen.hidden = true;
            conceptPicker.hidden = false;
            conceptPicker.querySelector("h2").focus();
          });
        }
      } else {
        startQuiz();
      }
    } catch (error) {
      console.error(error);
      elements.loadStatus.hidden = true;
      elements.loadError.hidden = false;
      elements.loadError.textContent = "The quiz could not be loaded. Refresh the page and try again.";
    }
  }

  elements.againBtn.addEventListener("click", startQuiz);
  window.addEventListener("quiz-math-ready", () => {
    if (!quiz[current]) return;
    if (!elements.quizScreen.hidden) renderQuestion({ resetHint: false });
    else elements.reviewList.querySelectorAll(".review-item").forEach((container, index) => {
      const heading = container.querySelector("strong");
      if (quiz[index].mathPrompt) void renderReviewPrompt(heading, quiz[index], index);
      else void renderSimpleMath(heading, heading.textContent);
      const lines = container.querySelectorAll("span");
      const item = quiz[index];
      if (item.mathOptions?.[answers[index]]) void renderReviewAnswer(lines[0], "Your answer: ", answers[index], item.mathOptions[answers[index]]);
      else void renderSimpleMath(lines[0], lines[0].textContent);
      if (item.mathOptions?.[item.answer]) void renderReviewAnswer(lines[1], "Correct answer: ", item.answer, item.mathOptions[item.answer]);
      else void renderSimpleMath(lines[1], lines[1].textContent);
      container.querySelectorAll("span:nth-of-type(n+3), p").forEach(element => void renderSimpleMath(element, element.textContent));
    });
  });
  elements.prevBtn.addEventListener("click", previousQuestion);
  elements.nextBtn.addEventListener("click", nextQuestion);
  elements.submitBtn.addEventListener("click", submitQuiz);
  syllabusCheckbox?.addEventListener("change", () => {
    const id = quiz[current].id;
    if (syllabusCheckbox.checked) flaggedQuestionIds.add(id);
    else flaggedQuestionIds.delete(id);
    updateSyllabusControls();
  });
  quizDownload?.addEventListener("click", downloadSyllabusFlags);
  resultDownload?.addEventListener("click", downloadSyllabusFlags);

  void loadTopic();
})();
