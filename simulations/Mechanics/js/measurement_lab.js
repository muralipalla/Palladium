"use strict";

// Use integer micrometres. The signed offset counts divisions so the
// closed instrument also lands exactly on a graduation.
function readInstrument({ tool, pitch, divisions, width, offset }) {
  const vernier = tool === "vernier";
  const step = pitch / divisions;
  const limit = vernier ? 50000 : 25000;
  const gap = Math.max(0, Math.min(limit, Math.round(width / step) * step));
  const error = offset * step;
  const observed = gap + error;
  // Floor rather than truncate so the fine scale wraps correctly below zero.
  const base = Math.floor(observed / pitch) * pitch;
  const index = (observed - base) / step;
  const places = step % 10 ? 3 : step % 100 ? 2 : 1;
  return { vernier, step, limit, gap, pitch, divisions, error, observed, base, index, places };
}

function mountMeasurementLab() {
  const el = id => document.getElementById(id);
  const put = (id, text) => { el(id).textContent = text; };
  const mark = (button, selected) => button.setAttribute("aria-pressed", String(selected));
  const defaults = {
    vernier: { tool: "vernier", width: 24350, pitch: 1000, divisions: 20, offset: 0 },
    screw: { tool: "screw", width: 6230, pitch: 500, divisions: 50, offset: 0 }
  };
  const settings = { vernier: { ...defaults.vernier }, screw: { ...defaults.screw } };
  const instrument = el("instrument");
  const scale = el("scale");
  const viewport = el("scale-window");
  const magnify = el("magnify");
  const highlights = el("highlight");
  const labels = el("labels");
  const size = el("size");
  const gap = el("gap");
  const error = el("error");
  const answer = el("answer");
  const feedback = el("feedback");
  let state = settings.vernier;
  let checking = false;
  let practising = false;
  let drag = null;

  function reading() {
    return readInstrument(checking ? { ...state, width: 0 } : state);
  }

  function track(input, value, start = 0) {
    input.value = value;
    const percent = 100 * (input.valueAsNumber - Number(input.min)) / (input.max - input.min);
    input.style.setProperty("--from", `${Math.min(start, percent)}%`);
    input.style.setProperty("--to", `${Math.max(start, percent)}%`);
  }

  function draw(r = reading()) {
    const show = highlights.checked;
    const base = r.vernier ? "Main scale" : "Sleeve";
    const fine = r.vernier ? "Vernier" : "Thimble";
    instrument.setAttribute("aria-label", `${r.vernier ? "Vernier callipers" : "Screw gauge"} ${r.gap ? "measuring a brass block" : "closed"}.`);
    const match = r.vernier ? `Vernier ${r.index} at ${r.base / 1000 + r.index} mm` : `Thimble division ${r.index}`;
    scale.setAttribute("aria-label", show ? `${base} ${r.base / 1000} mm. ${match}.` : `${base} and ${fine} scales`);
    MeasurementGraphics.draw(instrument, scale, r, labels.checked, show, !practising && !checking);
    put("main-key", show ? `${base} ${r.base / 1000} mm` : `${base} (mm)`);
    put("fine-key", show ? match : `${fine} scale`);
    el("main-key").closest(".legend").classList.toggle("plain", !show);
  }

  // At full magnification two adjacent Vernier ticks differ in alignment
  // by at least two screen pixels, even on the 50-division scale.
  function zoom(enabled, point) {
    const r = reading();
    const width = viewport.clientWidth;
    const full = Math.max(1.8 * width, 40 + (r.divisions + 2) * Math.max(80, 2 * r.divisions));
    const focus = point ?? (highlights.checked ? (1 + r.index) / (r.divisions + 2) : 0);
    magnify.hidden = !r.vernier;
    mark(magnify, enabled);
    put("magnify", enabled ? "Fit scale" : "Zoom in");
    viewport.classList.toggle("zoomable", r.vernier);
    viewport.classList.toggle("zoomed", enabled);
    viewport.tabIndex = enabled ? 0 : -1;
    viewport.title = enabled ? "Drag or use the arrow keys to pan" : r.vernier ? "Click a mark to zoom in" : "";
    scale.style.width = enabled ? `${full}px` : "";
    viewport.scrollLeft = enabled ? 20 + (full - 40) * focus - width / 2 : 0;
  }

  magnify.addEventListener("click", () => zoom(!viewport.classList.contains("zoomed")));
  let pan;
  scale.addEventListener("pointerdown", event => {
    if (state.tool !== "vernier" || event.button !== 0 || !event.isPrimary) return;
    if (!viewport.classList.contains("zoomed")) return;
    scale.setPointerCapture(event.pointerId);
    pan = viewport.scrollLeft + event.clientX;
  });
  scale.addEventListener("pointermove", event => {
    if (scale.hasPointerCapture(event.pointerId)) viewport.scrollLeft = pan - event.clientX;
  });
  scale.addEventListener("click", event => {
    if (state.tool !== "vernier" || viewport.classList.contains("zoomed")) return;
    const bounds = scale.getBoundingClientRect();
    zoom(true, (event.clientX - bounds.left - 20) / (bounds.width - 40));
  });

  function render() {
    const r = reading();
    const mm = value => (value / 1000).toFixed(r.places);
    const signed = value => (value > 0 ? "+" : value < 0 ? "−" : "") + mm(Math.abs(value)) + " mm";
    const max = r.limit / 1000;
    put("drag-hint", checking ? "Closed for zero check"
      : practising ? "Measure the unknown block"
      : r.vernier ? "Drag the sliding jaw" : "Drag the thimble");
    el("gap-control").hidden = practising;
    for (const input of [gap, size]) {
      input.max = max;
      input.step = r.step / 1000;
      input.disabled = checking;
    }
    if (document.activeElement !== size || checking) size.value = mm(r.gap);
    track(gap, mm(r.gap));
    gap.setAttribute("aria-valuetext", `${mm(r.gap)} mm`);
    el("smaller").disabled = checking || !r.gap;
    el("larger").disabled = checking || r.gap === r.limit;
    put("maximum", `${max} mm`);
    el("pitch-row").hidden = r.vernier;
    put("division-label", r.vernier ? "Vernier divisions" : "Circular divisions");
    for (const button of el("pitch").children) mark(button, +button.dataset.pitch === r.pitch);
    for (const button of el("divisions").children) mark(button, +button.value === r.divisions);
    el("least").innerHTML = `${r.pitch / 1000} mm ÷ ${r.divisions} = <strong>${mm(r.step)} mm</strong>`;
    track(error, state.offset, 50);
    error.setAttribute("aria-valuetext", signed(r.error));
    put("error-value", signed(r.error));
    put("minimum-error", signed(-5 * r.step));
    put("maximum-error", signed(5 * r.step));
    el("check-zero").hidden = practising;
    put("check-zero", checking ? "Restore block" : "Check zero");
    mark(el("check-zero"), checking);
    put("mode", checking ? "Zero check" : practising ? "Practice" : "Reading");
    el("practise").hidden = checking;
    put("practise", practising ? "Exit practice" : "Practise");
    mark(el("practise"), practising);
    el("exercise").hidden = !practising;
    el("calculation").hidden = practising;
    put("base-name", r.vernier ? "Main scale" : "Sleeve scale");
    put("base", `${r.base / 1000} mm`);
    put("fine-name", r.vernier && !highlights.checked ? "Vernier reading"
      : `${r.vernier ? "Vernier" : "Thimble"} (${r.index} × ${mm(r.step)})`);
    put("fine", `${mm(r.index * r.step)} mm`);
    put("observed", `${mm(r.observed)} mm`);
    put("correction", signed(-r.error));
    put("corrected", `${mm(r.observed - r.error)} mm`);
    el("zero-note").hidden = !checking && r.observed >= 0;
    put("zero-note", r.observed < 0
      ? "The zero lies before the start of the scale. Count back one fixed division, then add the fine reading."
      : "With the faces touching, the observed reading equals the zero error.");
    draw(r);
  }

  function choose(tool) {
    state = settings[tool];
    checking = practising = false;
    highlights.checked = tool === "screw";
    put("highlight-label", tool === "vernier" ? "Find coincidence" : "Highlight alignment");
    zoom(false);
    for (const button of document.querySelectorAll("[data-tool]")) mark(button, button.dataset.tool === tool);
    const choices = tool === "vernier" ? [10, 20, 50] : [50, 100];
    el("divisions").replaceChildren(...choices.map(value => {
      const button = document.createElement("button");
      button.textContent = button.value = value;
      button.addEventListener("click", () => changeScale({ divisions: value }));
      return button;
    }));
    render();
  }

  function changeScale(changes) {
    Object.assign(state, changes);
    state.width = readInstrument(state).gap;
    if (changes.divisions) zoom(false);
    else if (highlights.checked && viewport.classList.contains("zoomed")) zoom(true);
    if (practising) {
      answer.value = "";
      feedback.textContent = "";
      feedback.classList.remove("correct");
    }
    render();
  }

  for (const button of document.querySelectorAll("[data-tool]")) {
    button.addEventListener("click", () => {
      if (state.tool !== button.dataset.tool) choose(button.dataset.tool);
    });
  }
  for (const button of el("pitch").children) {
    button.addEventListener("click", () => changeScale({ pitch: +button.dataset.pitch }));
  }
  el("reset").addEventListener("click", () => {
    Object.assign(state, defaults[state.tool]);
    labels.checked = true;
    choose(state.tool);
  });
  el("check-zero").addEventListener("click", () => {
    checking = !checking;
    zoom(false);
    render();
  });
  labels.addEventListener("change", () => draw());
  highlights.addEventListener("change", () => {
    if (highlights.checked && viewport.classList.contains("zoomed")) zoom(true);
    render();
  });
  el("smaller").addEventListener("click", () => changeScale({ width: state.width - reading().step }));
  el("larger").addEventListener("click", () => changeScale({ width: state.width + reading().step }));
  gap.addEventListener("input", () => changeScale({ width: gap.valueAsNumber * 1000 }));
  error.addEventListener("input", () => changeScale({ offset: error.valueAsNumber }));
  size.addEventListener("input", () => {
    if (Number.isFinite(size.valueAsNumber)) changeScale({ width: size.valueAsNumber * 1000 });
  });
  size.addEventListener("blur", () => {
    size.value = (state.width / 1000).toFixed(reading().places);
  });
  size.addEventListener("keydown", event => {
    if (event.key === "Enter") size.blur();
  });

  // Capture on the persistent SVG, since moving the jaw redraws its children.
  instrument.addEventListener("pointerdown", event => {
    if (drag || event.button !== 0 || !event.target.closest("[data-grip]")) return;
    instrument.setPointerCapture(event.pointerId);
    const pixelsPerMM = instrument.getScreenCTM().a * MeasurementGraphics.spacing(reading());
    drag = { id: event.pointerId, x: event.clientX, width: state.width, pixelsPerMM };
    instrument.classList.add("dragging");
  });
  instrument.addEventListener("pointermove", event => {
    if (event.pointerId !== drag?.id) return;
    const movement = (event.clientX - drag.x) / drag.pixelsPerMM;
    changeScale({ width: drag.width + movement * 1000 });
  });
  instrument.addEventListener("lostpointercapture", () => {
    drag = null;
    instrument.classList.remove("dragging");
  });

  function newSample() {
    practising = true;
    highlights.checked = false;
    zoom(false);
    const { limit, step } = reading();
    const count = (limit - 2000) / step;
    let width = 1000 + Math.floor(Math.random() * count) * step;
    if (width === state.width) width += step;
    changeScale({ width });
  }

  function endPractice(reveal) {
    practising = false;
    highlights.checked = reveal || state.tool === "screw";
    zoom(false);
    render();
  }

  el("practise").addEventListener("click", () => practising ? endPractice(false) : newSample());
  el("another").addEventListener("click", newSample);
  el("reveal").addEventListener("click", () => endPractice(true));
  el("exercise").addEventListener("submit", event => {
    event.preventDefault();
    const r = reading();
    const correct = Math.abs(answer.valueAsNumber * 1000 - r.gap) < 1e-6;
    feedback.classList.toggle("correct", correct);
    feedback.textContent = correct ? "Correct! Try another sample or check the working."
      : r.error && Math.abs(answer.valueAsNumber * 1000 - r.observed) < 1e-6
        ? "You found the observed reading. Subtract the signed zero error."
        : "Check the last visible fixed mark and the aligned division. Then apply the zero correction.";
  });

  el("help").addEventListener("click", () => {
    const r = reading();
    put("guide-title", r.vernier ? "Reading Vernier callipers" : "Reading a screw gauge");
    el("steps").innerHTML = (r.vernier ? [
      `<b>Least count.</b> ${r.divisions} Vernier divisions span ${r.divisions - 1} mm. The difference between one main and one Vernier division is 1 mm ÷ ${r.divisions} = ${r.step / 1000} mm.`,
      "<b>Main scale.</b> Read the last whole millimetre at or to the left of the Vernier zero.",
      "<b>Vernier scale.</b> Find the lower line that coincides with an upper line. Tap a mark to zoom in and drag to compare nearby lines. Turn on <b>Find coincidence</b> to check your choice. Multiply the matching division number by the least count. If both ends match, use zero."
    ] : [
      `<b>Least count.</b> One turn advances the spindle by the pitch. Divide ${r.pitch / 1000} mm by ${r.divisions} circular divisions to get ${r.step / 1000} mm per division.`,
      `<b>Sleeve scale.</b> Read the last mark at or to the left of the thimble edge.${r.pitch === 500 ? " Include a visible lower half-millimetre mark." : ""}`,
      "<b>Thimble scale.</b> Find the division on the horizontal reference line. Multiply its number by the least count."
    ]).map(step => `<li>${step}</li>`).join("") +
      "<li><b>Corrected reading.</b> Add the two scale readings, then subtract the signed zero error.</li>";
    el("guide").showModal();
  });
  el("dismiss").addEventListener("click", () => el("guide").close());

  choose("vernier");
  const observer = new ResizeObserver(() => draw());
  observer.observe(scale);
  observer.observe(instrument);
}

if (typeof document !== "undefined") mountMeasurementLab();
