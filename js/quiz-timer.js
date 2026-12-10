(() => {
  "use strict";

  let startedAt = null;
  let stoppedAt = null;
  let finishedTiming = null;
  let interval = null;
  let checkbox = null;
  let output = null;
  let target = null;
  let controls, visibilityButton, pauseButton;
  let stopwatchHidden = false;
  let pausedAt = null;
  let pausedMilliseconds = 0;
  let secondsPerQuestion = 120;
  let timeTargetSeconds = null;

  function formatDuration(seconds) {
    if (!Number.isInteger(seconds) || seconds < 0) return "Not timed";
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const remainder = seconds % 60;
    return (hours ? `${hours}:` : "") + String(hours ? minutes : Math.floor(seconds / 60)).padStart(2, "0") + ":" + String(remainder).padStart(2, "0");
  }

  function elapsed(recording) {
    if (startedAt === null) return 0;
    const end = stoppedAt ?? Date.now();
    const milliseconds = recording ? end - startedAt : (pausedAt ?? end) - startedAt - pausedMilliseconds;
    return Math.max(0, Math.floor(milliseconds / 1000));
  }

  function render() {
    if (!checkbox || !output) return;
    const enabled = finishedTiming ? finishedTiming.timerEnabled : checkbox.checked;
    controls.hidden = enabled || startedAt === null;
    pauseButton.hidden = stoppedAt !== null;
    pauseButton.textContent = pausedAt === null ? "Pause timer" : "Resume timer";
    visibilityButton.textContent = stopwatchHidden ? "Show timer" : "Hide timer";
    output.hidden = startedAt === null || (!enabled && stopwatchHidden);
    visibilityButton.setAttribute("aria-expanded", String(!output.hidden));
    const label = enabled
      ? (stoppedAt === null ? "Elapsed time" : "Time taken")
      : (pausedAt !== null && stoppedAt === null ? "Stopwatch paused" : "Stopwatch");
    output.textContent = `${label}: ${formatDuration(elapsed(enabled))}`;
  }

  function resumeStopwatch() {
    if (pausedAt === null) return;
    pausedMilliseconds += Math.max(0, Date.now() - pausedAt);
    pausedAt = null;
  }

  function showTarget() {
    if (!target) return;
    const rate = secondsPerQuestion === 120 ? "2 minutes per question" : `${secondsPerQuestion} seconds per question`;
    target.textContent = timeTargetSeconds === null
      ? `Reward target · ${rate}`
      : `Quiz target · ${formatDuration(timeTargetSeconds)} · ${rate}`;
  }

  function start(questionCount) {
    startedAt = Date.now();
    stoppedAt = null;
    finishedTiming = null;
    pausedAt = null;
    pausedMilliseconds = 0;
    timeTargetSeconds = target && Number.isInteger(questionCount) && questionCount > 0 ? questionCount * secondsPerQuestion : null;
    clearInterval(interval);
    interval = window.setInterval(render, 1000);
    showTarget();
    render();
  }

  function finish() {
    if (finishedTiming) return { ...finishedTiming };
    stoppedAt = Date.now();
    clearInterval(interval);
    interval = null;
    const enabled = Boolean(checkbox?.checked && startedAt !== null);
    finishedTiming = { timerEnabled: enabled, durationSeconds: enabled ? elapsed(true) : null };
    if (enabled && timeTargetSeconds !== null) finishedTiming.timeTargetSeconds = timeTargetSeconds;
    render();
    return { ...finishedTiming };
  }

  function mount() {
    const host = document.querySelector("[data-quiz-timer]");
    if (!host) return;
    const isPuzzle = host.dataset.quizTimerMode === "puzzle";
    host.classList.add("quiz-timing-option");
    const label = document.createElement("label");
    checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.id = "quizTimerEnabled";
    checkbox.setAttribute("aria-describedby", isPuzzle ? "quizTimingDescription" : "quizTimingDescription quizTimeTarget");
    const labelText = document.createElement("span");
    labelText.textContent = "Record time taken (optional)";
    label.append(checkbox, labelText);
    const description = document.createElement("p");
    description.id = "quizTimingDescription";
    description.textContent = host.dataset.quizTimerDescription || "Recording measures the full time from quiz start to submission, including time away from this tab.";
    output = document.createElement("output");
    output.id = "quizElapsedTime";
    output.hidden = true;
    output.setAttribute("aria-live", "off");
    host.append(label, description, output);
    if (!isPuzzle) {
      const rate = Number(host.dataset.quizTargetSecondsPerQuestion);
      if (Number.isInteger(rate) && rate > 0) secondsPerQuestion = rate;
      target = document.createElement("p");
      target.id = "quizTimeTarget";
      host.append(target);
      showTarget();
    }
    controls = document.createElement("div");
    controls.className = "stopwatch-controls";
    visibilityButton = document.createElement("button");
    visibilityButton.type = "button";
    visibilityButton.setAttribute("aria-controls", output.id);
    visibilityButton.addEventListener("click", () => {
      stopwatchHidden = !stopwatchHidden;
      render();
    });
    pauseButton = document.createElement("button");
    pauseButton.type = "button";
    pauseButton.addEventListener("click", () => {
      if (pausedAt === null) pausedAt = Date.now();
      else resumeStopwatch();
      render();
    });
    controls.append(visibilityButton, pauseButton);
    controls.addEventListener("keydown", event => {
      if (event.key === "Enter" || event.key === " ") event.stopPropagation();
    });
    host.append(controls);
    checkbox.addEventListener("change", () => {
      if (checkbox.checked && !finishedTiming) resumeStopwatch();
      render();
    });
    render();
    if (isPuzzle) {
      start();
      document.getElementById("solution")?.addEventListener("toggle", event => {
        if (event.currentTarget.open) finish();
      });
    }
  }

  window.QuizTimer = Object.freeze({ start, finish, formatDuration, isEnabled: () => Boolean(checkbox?.checked) });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount, { once: true });
  else mount();
  window.addEventListener("pagehide", () => {
    clearInterval(interval);
    interval = null;
  });
  window.addEventListener("pageshow", event => {
    if (event.persisted && startedAt !== null && !finishedTiming && interval === null) {
      render();
      interval = window.setInterval(render, 1000);
    }
  });
})();
