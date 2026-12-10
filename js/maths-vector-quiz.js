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
    const pattern = /(?<![\p{L}\d!])([−-]?(?:\d*√\d+|\d+)\/(?:\d*√\d+|\d+)|\d*√\d+)(?![\p{L}\d!²³⁴⁵⁶])/gu;
    const matches = [...source.matchAll(pattern)];
    if (!matches.length) return;
    const toTex = value => value.replace(/(\d*)√(\d+)/g, "$1\\sqrt{$2}").replaceAll("−", "-");
    try {
      await window.MathJax.startup.promise;
      const parts = [];
      let offset = 0;
      for (const match of matches) {
        parts.push(document.createTextNode(source.slice(offset, match.index)));
        const terms = match[0].split("/");
        const tex = terms.length === 2 ? `\\frac{${toTex(terms[0])}}{${toTex(terms[1])}}` : toTex(terms[0]);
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
      elements.question.replaceChildren(
        document.createTextNode(item.mathPrompt.before),
        math,
        document.createTextNode(item.mathPrompt.after)
      );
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
      element.replaceChildren(document.createTextNode(String(index + 1) + ". " + item.mathPrompt.before), math, document.createTextNode(item.mathPrompt.after));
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

    quiz = shuffle(topic.questions)
      .slice(0, topic.questionCount)
      .map(question => ({ ...question, ...window.MathQuizNotation?.[question.id], options: shuffle(question.options) }));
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
      const response = await fetch(DATA_URL, { cache: "no-store" });
      if (!response.ok) throw new Error("Question bank request failed.");

      const topics = await response.json();
      topic = topics.find(item => item.id === document.body.dataset.quizTopic);
      if (!topic || topic.questions.length < topic.questionCount) {
        throw new Error("This quiz is not configured correctly.");
      }

      elements.loadStatus.hidden = true;
      startQuiz();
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
