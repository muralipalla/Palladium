import { drawBornHaberScene, particleActionProgress } from './born-haber-scene.js';

const formationEnthalpy = -411;
const stepsBeforeLattice = [
  {
    title: "Starting materials",
    label: "Start",
    equation: "Na(s) + ½Cl₂(g)",
    change: 0,
    detail: "The particles represent samples of solid sodium and chlorine gas in their standard states. Each enthalpy is quoted per mole of NaCl formed. Distances and motion are schematic.",
    caption: "A sodium metal lattice and several molecules of chlorine gas in their standard states.",
  },
  {
    title: "Atomize sodium",
    label: "Atomize Na",
    equation: "Na(s) → Na(g)",
    change: 108,
    detail: "Energy is absorbed as an atom separates from solid sodium, becoming an isolated gas-phase atom.",
    caption: "One surface atom leaves the sodium lattice and becomes Na(g).",
  },
  {
    title: "Atomize chlorine",
    label: "Split Cl₂",
    equation: "½Cl₂(g) → Cl(g)",
    change: 121,
    detail: "Breaking one mole of Cl–Cl bonds makes two moles of chlorine atoms. Count half that bond dissociation enthalpy to supply one mole of Cl atoms.",
    caption: "One Cl₂ molecule splits into two atoms. Follow one Cl atom through the rest of the cycle.",
  },
  {
    title: "Ionize sodium",
    label: "Make Na⁺",
    equation: "Na(g) → Na⁺(g) + e⁻",
    change: 496,
    detail: "Sodium’s first ionization energy removes its outer 3s electron. The gas-phase cation Na⁺ has the electron configuration [Ne].",
    caption: "The isolated sodium atom loses its 3s electron, forming Na⁺(g).",
  },
  {
    title: "Add an electron to chlorine",
    label: "Make Cl⁻",
    equation: "Cl(g) + e⁻ → Cl⁻(g)",
    change: -349,
    detail: "Chlorine gains the electron and forms Cl⁻ with the configuration [Ar]. Making both separated ions from gaseous atoms still costs 496 − 349 = 147 kJ mol⁻¹.",
    caption: "One of the chlorine atoms captures the electron, forming Cl⁻(g).",
  },
];

const ionsEnthalpy = stepsBeforeLattice.reduce((sum, step) => sum + step.change, 0);
const latticeEnthalpy = formationEnthalpy - ionsEnthalpy;
const steps = [...stepsBeforeLattice, {
  title: "Assemble the ionic lattice",
  label: "Form NaCl",
  equation: "Na⁺(g) + Cl⁻(g) → NaCl(s)",
  change: latticeEnthalpy,
  detail: "Many Na⁺ and Cl⁻ ions assemble into a three-dimensional crystal in a 1:1 ratio. The drawing shows one layer. In the bulk, each ion has six nearest neighbors of the opposite charge.",
  caption: "The two ions take neighboring sites in a layer of the NaCl crystal.",
}];

const units = "kJ mol⁻¹";
const energyFlow = {
  in: { arrow: "↑", label: "Energy absorbed" },
  out: { arrow: "↓", label: "Energy released" },
  reference: { arrow: "", label: "Reference state" },
};
const lastStep = steps.length - 1;
const cumulative = steps.reduce((totals, step) => {
  totals.push((totals.at(-1) ?? 0) + step.change);
  return totals;
}, []);

const motionDuration = [0, 3000, 4200, 3000, 3000, 3600]; // schematic milliseconds per step

function signed(value) {
  if (value < 0) return `−${Math.abs(value)}`;
  if (value > 0) return `+${value}`;
  return "0";
}

function plotPosition(value) {
  return `${(800 - value) * 100 / 1300}%`;
}

function plotMarkup() {
  const guides = [800, 400, 0, -400].map(value =>
    `<div class="ionic-guide ${value === 0 ? "ionic-reference" : ""}" style="--level:${plotPosition(value)};">
      <span>${signed(value)}</span>
    </div>`
  ).join("");
  const columns = cumulative.map((value, index) => {
    const nextValue = cumulative[index + 1] ?? value;
    const connectorTop = plotPosition(Math.max(value, nextValue));
    const connectorHeight = `${Math.abs(nextValue - value) * 100 / 1300}%`;
    return `<div class="ionic-column" style="--level:${plotPosition(value)};--connector-top:${connectorTop};--connector-height:${connectorHeight};">
      <span class="ionic-level">${signed(value)}</span>
      <span class="ionic-plot-connector" data-direction="${nextValue < value ? "out" : "in"}"></span>
      <span class="ionic-plot-index">${index || "Start"}</span>
    </div>`;
  }).join("");
  return `<figure class="ionic-energy bond-stage">
    <figcaption class="ionic-graph-caption">
      <strong>Cumulative enthalpy</strong>
      <span>${units}</span>
    </figcaption>
    <div class="ionic-plot" aria-hidden="true">
      ${guides}${columns}
      <span class="ionic-active-arrow" hidden>
        <span class="ionic-arrow-line"><span class="ionic-arrow-label"></span></span>
      </span>
    </div>
    <p class="ionic-plot-key">Values between the two levels are illustrative.</p>
  </figure>`;
}

function stepperMarkup() {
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

function summaryMarkup() {
  const fromGases = cumulative[lastStep] - cumulative[2];
  const formation = cumulative[lastStep];
  return `<div class="ionic-totals">
    <div class="bond-note ionic-total">
      <p><strong>From the gaseous atoms</strong> <span>${signed(fromGases)} ${units}</span></p>
      <p>Na(g) + Cl(g) → NaCl(s)</p>
      <p>496 − 349 − 787 = ${signed(fromGases)}</p>
    </div>
    <div class="bond-note ionic-total">
      <p><strong>From the elements in their standard states</strong> <span>${signed(formation)} ${units}</span></p>
      <p>Na(s) + ½Cl₂(g) → NaCl(s)</p>
      <p>108 + 121 + 496 − 349 − 787 = ${signed(formation)}</p>
    </div>
  </div>
  <p class="ionic-explanation">Hess’s law gives the lattice formation enthalpy by subtraction. ${signed(formationEnthalpy)} − ${ionsEnthalpy} = ${signed(latticeEnthalpy)} ${units}. The reverse step separates NaCl(s) into gaseous ions and requires ${signed(-latticeEnthalpy)} ${units}.</p>
  <p class="ionic-sources">Rounded cycle data from <a href="https://nrich.maths.org/problems/what-salt">NRICH</a>. The <a href="https://webbook.nist.gov/cgi/cbook.cgi?ID=C7647145&amp;Mask=2&amp;Units=SI">NIST Chemistry WebBook</a> gives −411.12 ${units} for standard formation of NaCl(s).</p>`;
}

function prepareScene(canvas, drawGraph) {
  const context = canvas.getContext("2d");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let target = 0;
  let stage = 0;
  let frame = 0;
  let width = 0;
  let height = 0;

  function paint() {
    if (context && width && height) drawBornHaberScene(context, width, height, stage);
    drawGraph(target, particleActionProgress(target, stage));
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

  return function playStep(index) {
    target = index;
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
    function advance(now) {
      const progress = Math.min(1, (now - start) / motionDuration[index]);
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
  root.innerHTML = `
    <ol class="ionic-stepper" aria-label="Born–Haber cycle steps">${stepperMarkup()}</ol>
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
      ${plotMarkup()}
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
    ${summaryMarkup()}`;

  const stepButtons = [...root.querySelectorAll("[data-ionic-step]")];
  const columns = [...root.querySelectorAll(".ionic-column")];
  const connectors = [...root.querySelectorAll(".ionic-plot-connector")];
  const graphArrow = root.querySelector(".ionic-active-arrow");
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
    const delta = Math.sign(steps[index].change) * Math.round(Math.abs(steps[index].change) * fraction);
    const label = `ΔH ${signed(delta)}`;
    if (graphLabel.textContent !== label) graphLabel.textContent = label;
  }

  const previous = root.querySelector('[data-ionic-action="previous"]');
  const replay = root.querySelector('[data-ionic-action="replay"]');
  const next = root.querySelector('[data-ionic-action="next"]');
  const playStep = prepareScene(root.querySelector(".ionic-scene"), drawGraph);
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
    const step = steps[index];
    stepButtons.forEach((button, buttonIndex) => {
      if (buttonIndex === index) button.setAttribute("aria-current", "step");
      else button.removeAttribute("aria-current");
    });
    graphArrow.hidden = index === 0;
    if (index) {
      connectors[index - 1].append(graphArrow);
    }
    previous.setAttribute("aria-disabled", index === 0);
    replay.setAttribute("aria-disabled", index === 0);
    next.setAttribute("aria-disabled", index === lastStep);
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
    total.textContent = `${signed(cumulative[index])} ${units}`;
    playStep(index);
  }

  stepButtons.forEach((button, index) => button.addEventListener("click", () => showStep(index)));
  previous.addEventListener("click", () => {
    if (currentStep > 0) showStep(currentStep - 1);
  });
  replay.addEventListener("click", () => {
    if (currentStep > 0) playStep(currentStep);
  });
  next.addEventListener("click", () => {
    if (currentStep < lastStep) showStep(currentStep + 1);
  });
  showStep(0);
}
