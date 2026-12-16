import { drawBornHaberScene, particleActionProgress } from './born-haber-scene.js';
import { cycles } from './born-haber-data.js';

const units = "kJ mol⁻¹";
const energyFlow = {
  in: { arrow: "↑", label: "Energy absorbed" },
  out: { arrow: "↓", label: "Energy released" },
  reference: { arrow: "", label: "Reference state" },
};
const motionDuration = { metal: 3000, dissociation: 4200, ionization: 3000, attachment: 3000, lattice: 3600 };

function signed(value) {
  if (value < 0) return `−${Math.abs(value)}`;
  if (value > 0) return `+${value}`;
  return "0";
}

function plotMarkup({ cumulative, scale }) {
  const range = scale.max - scale.min;
  const plotPosition = value => `${(scale.max - value) * 100 / range}%`;
  const guides = scale.guides.map(value =>
    `<div class="ionic-guide ${value === 0 ? "ionic-reference" : ""}" style="--level:${plotPosition(value)};">
      <span>${signed(value)}</span>
    </div>`
  ).join("");
  const columns = cumulative.map((value, index) => {
    const nextValue = cumulative[index + 1] ?? value;
    const connectorTop = plotPosition(Math.max(value, nextValue));
    const connectorHeight = `${Math.abs(nextValue - value) * 100 / range}%`;
    return `<div class="ionic-column" data-level-index="${index}" style="--level:${plotPosition(value)};--connector-top:${connectorTop};--connector-height:${connectorHeight};">
      <span class="ionic-level">${signed(value)}</span>
      <span class="ionic-plot-connector" data-direction="${nextValue < value ? "out" : "in"}"></span>
      <span class="ionic-plot-index">${index || "Start"}</span>
    </div>`;
  }).join("");
  return guides + columns;
}

function stepperMarkup({ steps, cumulative }) {
  return steps.map((step, index) =>
    `<li>
      <button class="bond-button ionic-step" type="button" data-ionic-step="${index}"
        aria-label="${index ? `Step ${index}. ` : ""}${step.title}. ${index ? `Step change ${signed(step.change)} ${units}. ` : ""}Cumulative enthalpy ${signed(cumulative[index])} ${units}.">
        <span class="ionic-step-number" aria-hidden="true">${index || "·"}</span>
        <span>${step.label}</span>
      </button>
    </li>`
  ).join("");
}

function enthalpySum(steps) {
  return steps.map(({ change }, index) => index ? `${change < 0 ? "−" : "+"} ${Math.abs(change)}` : signed(change)).join(" ");
}

function summaryMarkup({ steps, cumulative, compound, gasAtoms, source }) {
  const formation = cumulative.at(-1);
  const fromGases = formation - cumulative[2];
  const lattice = steps.at(-1).change;
  return `<div class="ionic-totals">
    <div class="bond-note ionic-total">
      <p><strong>From the gaseous atoms</strong> <span>${signed(fromGases)} ${units}</span></p>
      <p>${gasAtoms} → ${compound}(s)</p>
      <p>${enthalpySum(steps.slice(3))} = ${signed(fromGases)}</p>
    </div>
    <div class="bond-note ionic-total">
      <p><strong>From the elements in their standard states</strong> <span>${signed(formation)} ${units}</span></p>
      <p>${steps[0].equation} → ${compound}(s)</p>
      <p>${enthalpySum(steps.slice(1))} = ${signed(formation)}</p>
    </div>
  </div>
  <p class="ionic-explanation">Hess’s law gives the lattice formation enthalpy of ${compound} by subtraction. ${signed(formation)} − ${cumulative.at(-2)} = ${signed(lattice)} ${units}. Separating the crystal into gaseous ions requires ${signed(-lattice)} ${units}.</p>
  <p class="ionic-sources">${source}</p>`;
}

function prepareScene(canvas, drawGraph) {
  const context = canvas.getContext("2d");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let target = 0;
  let cycle = cycles.NaCl;
  let stage = 0;
  let frame = 0;
  let width = 0;
  let height = 0;

  function paint() {
    if (context && width && height) drawBornHaberScene(context, width, height, stage, cycle.compound);
    drawGraph(target, particleActionProgress(target, stage, cycle.compound));
  }

  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (!context || !width || !height) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 3);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    paint();
  }

  function settle() {
    window.cancelAnimationFrame(frame);
    stage = target;
    canvas.dataset.motion = "settled";
    paint();
  }

  new ResizeObserver(resize).observe(canvas);
  reducedMotion.addEventListener("change", () => {
    if (reducedMotion.matches) settle();
  });
  window.addEventListener("pagehide", settle);
  resize();

  return function playStep(index, selectedCycle) {
    cycle = selectedCycle;
    target = index;
    canvas.dataset.compound = cycle.compound;
    canvas.dataset.step = String(index);
    if (!index || !context || reducedMotion.matches) {
      settle();
      return;
    }
    window.cancelAnimationFrame(frame);
    // Begin at the preceding physical state even when the learner jumps or replays.
    stage = index - 1;
    canvas.dataset.motion = "playing";
    paint();
    const start = performance.now();
    const duration = motionDuration[cycle.steps[index].phase];
    function advance(now) {
      const progress = Math.min(1, (now - start) / duration);
      if (progress >= 1) {
        settle();
        return;
      }
      stage = index - 1 + Math.max(0, progress);
      paint();
      frame = window.requestAnimationFrame(advance);
    }
    frame = window.requestAnimationFrame(advance);
  };
}

export function initIonicSolid(root) {
  let cycle = cycles.NaCl;
  root.innerHTML = `
    <ol class="ionic-stepper" aria-label="Born–Haber cycle steps"></ol>
    <div class="ionic-workspace">
      <figure class="ionic-visual bond-stage">
        <canvas class="ionic-scene" width="960" height="420" role="img" aria-label="Particle model of the Born–Haber cycle" aria-describedby="ionic-scene-caption"></canvas>
        <figcaption class="ionic-scene-caption" id="ionic-scene-caption">
          <span class="ionic-energy-direction" data-ionic-scene-energy>
            <span class="ionic-delta-arrow" aria-hidden="true"></span>
            <span><strong data-ionic-delta></strong><small data-ionic-process></small></span>
          </span>
          <span data-ionic-caption-text></span>
        </figcaption>
      </figure>
      <figure class="ionic-energy bond-stage">
        <figcaption class="ionic-graph-caption">
          <strong>Cumulative enthalpy</strong><span>${units}</span>
        </figcaption>
        <div class="ionic-plot" aria-hidden="true"></div>
        <p class="ionic-plot-key">Each cycle has its own vertical scale. Values between levels are illustrative.</p>
      </figure>
      <div class="bond-controls ionic-actions" aria-label="Step navigation" role="group">
        <button type="button" class="bond-button" data-ionic-action="previous">Previous step</button>
        <button type="button" class="bond-button" data-ionic-action="replay">Replay motion</button>
        <button type="button" class="bond-button bond-button-primary" data-ionic-action="next">Next step</button>
      </div>
    </div>
    <div class="ionic-step-readout" role="status" aria-live="polite" aria-atomic="true">
      <div>
        <h3 class="ionic-step-title"></h3>
        <p class="ionic-equation"></p>
        <p class="ionic-step-detail"></p>
      </div>
      <dl class="bond-metrics ionic-values">
        <div class="bond-metric">
          <dt>Step change</dt><dd data-ionic-metric="change"></dd>
        </div>
        <div class="bond-metric">
          <dt>Cumulative</dt><dd data-ionic-metric="total"></dd>
        </div>
      </dl>
    </div>
    <div class="ionic-summary"></div>
    <figure class="ionic-lattice-comparison">
      <figcaption><strong>Lattice formation from gaseous ions</strong> <span>${units}</span></figcaption>
      ${Object.values(cycles).map(({ compound, steps }) => {
        const value = steps.at(-1).change;
        const percent = 100 * value / cycles.MgO.steps.at(-1).change;
        return `<div class="ionic-lattice-row"><strong>${compound}</strong>
          <span class="ionic-lattice-track" aria-hidden="true"><i style="width:${percent}%"></i></span>
          <span>${signed(value)}</span></div>`;
      }).join("")}
      <p>Removing Mg’s second electron and adding a second electron to O⁻ together cost 2,249 ${units}. Forming the Mg²⁺/O²⁻ lattice releases 3,844 ${units}. The higher ionic charges strengthen the attraction.</p>
    </figure>`;

  const compoundButtons = root.closest("section").querySelectorAll("[data-ionic-compound]");
  const stepper = root.querySelector(".ionic-stepper");
  const plot = root.querySelector(".ionic-plot");
  const summary = root.querySelector(".ionic-summary");
  const canvas = root.querySelector(".ionic-scene");
  let stepButtons = [];
  let columns = [];
  const graphArrow = document.createElement("span");
  graphArrow.className = "ionic-active-arrow";
  graphArrow.innerHTML = '<span class="ionic-arrow-line"><span class="ionic-arrow-label"></span></span>';
  const graphLabel = graphArrow.querySelector(".ionic-arrow-label");
  let highlightedLevel = -1;

  function drawGraph(index, fraction) {
    const level = index && fraction < 1 ? index - 1 : index;
    if (level !== highlightedLevel) {
      columns.forEach((column, i) => {
        column.classList.toggle("ionic-current", i === level);
        column.classList.toggle("ionic-reached", i <= level);
      });
      highlightedLevel = level;
    }
    if (!index) return;
    graphArrow.style.setProperty("--drawn", `${fraction * 100}%`);
    // Intermediate values illustrate progress between the tabulated enthalpy levels.
    const change = cycle.steps[index].change;
    const delta = Math.sign(change) * Math.round(Math.abs(change) * fraction);
    const label = `ΔH ${signed(delta)}`;
    if (graphLabel.textContent !== label) graphLabel.textContent = label;
  }

  const previous = root.querySelector('[data-ionic-action="previous"]');
  const replay = root.querySelector('[data-ionic-action="replay"]');
  const next = root.querySelector('[data-ionic-action="next"]');
  const playStep = prepareScene(canvas, drawGraph);
  const sceneCaption = root.querySelector("[data-ionic-caption-text]");
  const sceneEnergy = root.querySelector("[data-ionic-scene-energy]");
  const deltaArrow = sceneEnergy.querySelector(".ionic-delta-arrow");
  const deltaValue = sceneEnergy.querySelector("[data-ionic-delta]");
  const processLabel = sceneEnergy.querySelector("[data-ionic-process]");
  const title = root.querySelector(".ionic-step-title");
  const equation = root.querySelector(".ionic-equation");
  const detail = root.querySelector(".ionic-step-detail");
  const change = root.querySelector('[data-ionic-metric="change"]');
  const total = root.querySelector('[data-ionic-metric="total"]');
  let currentStep = 0;

  function showStep(index) {
    currentStep = index;
    const step = cycle.steps[index];
    stepButtons.forEach((button, buttonIndex) => {
      if (buttonIndex === index) button.setAttribute("aria-current", "step");
      else button.removeAttribute("aria-current");
    });
    graphArrow.hidden = index === 0;
    if (index) {
      columns[index - 1].querySelector(".ionic-plot-connector").append(graphArrow);
    }
    previous.setAttribute("aria-disabled", index === 0);
    replay.setAttribute("aria-disabled", index === 0);
    next.setAttribute("aria-disabled", index === cycle.steps.length - 1);
    sceneCaption.textContent = step.caption;
    const direction = step.change === 0 ? "reference" : step.change > 0 ? "in" : "out";
    sceneEnergy.dataset.direction = direction;
    deltaArrow.textContent = energyFlow[direction].arrow;
    deltaValue.textContent = `ΔH = ${signed(step.change)} ${units}`;
    processLabel.textContent = energyFlow[direction].label;
    title.textContent = step.title;
    equation.textContent = step.equation;
    detail.textContent = step.detail;
    change.textContent = `${signed(step.change)} ${units}`;
    total.textContent = `${signed(cycle.cumulative[index])} ${units}`;
    playStep(index, cycle);
  }

  function selectCycle(nextCycle) {
    const phase = cycle.steps[currentStep].phase;
    cycle = nextCycle;
    for (const button of compoundButtons) {
      button.setAttribute("aria-pressed", button.dataset.ionicCompound === cycle.compound);
    }
    root.dataset.compound = cycle.compound;
    root.style.setProperty("--step-count", cycle.steps.length);
    canvas.setAttribute("aria-label", `Particle model of the Born–Haber cycle for ${cycle.compound}`);
    stepper.innerHTML = stepperMarkup(cycle);
    stepButtons = [...stepper.querySelectorAll("button")];
    plot.innerHTML = plotMarkup(cycle);
    columns = [...plot.querySelectorAll(".ionic-column")];
    plot.append(graphArrow);
    highlightedLevel = -1;
    summary.innerHTML = summaryMarkup(cycle);
    showStep(cycle.steps.findIndex(step => step.phase === phase));
  }

  for (const button of compoundButtons) {
    button.addEventListener("click", () => {
      const chosen = cycles[button.dataset.ionicCompound];
      if (chosen !== cycle) selectCycle(chosen);
    });
  }
  stepper.addEventListener("click", event => {
    const button = event.target.closest("[data-ionic-step]");
    if (button) showStep(Number(button.dataset.ionicStep));
  });
  previous.addEventListener("click", () => {
    if (currentStep > 0) showStep(currentStep - 1);
  });
  replay.addEventListener("click", () => {
    if (currentStep > 0) playStep(currentStep, cycle);
  });
  next.addEventListener("click", () => {
    if (currentStep < cycle.steps.length - 1) showStep(currentStep + 1);
  });
  selectCycle(cycle);
}
