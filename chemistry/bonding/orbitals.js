import { byId, write, draw, label, line, loadExamples, clearFigure } from "./diagram.js";
import { vbExamples, vbAxes, vbAllComponents, moExamples, fillLevels } from "./models.js";
import { drawVBSchematic } from "./valence-diagram.js";

const positive = "#77e7f0", negative = "#ffc97a";

const hybridNotes = [
  "The four equivalent sp³ orbitals on each carbon point toward the corners of a tetrahedron, about 109.5° apart. One faces the other carbon and three point toward hydrogens in ethane.",
  "Three equivalent sp² orbitals lie in a plane, 120° apart. The remaining 2p orbital is perpendicular to that plane and can form a π bond.",
  "Two equivalent sp orbitals point in opposite directions, 180° apart. The two remaining 2p orbitals are perpendicular to each other and to the C–C axis."
];

export function initVB() {
  const select = byId("vb-example"), component = byId("vb-component"), stages = byId("vb-states");
  const svg = byId("vb-figure"), canvas = byId("vb-canvas"), axisKey = byId("vb-axis-key");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let viewer, requested3D = false, showing3D = false, focus = "all", fraction = 0, animation;
  loadExamples(select, vbExamples);
  select.value = "ethane";
  for (const button of axisKey.querySelectorAll("[data-axis]")) {
    const axis = button.dataset.axis;
    if (vbAxes[axis]) button.style.setProperty("--axis-color", vbAxes[axis].color);
  }

  function render(animateApproach = false) {
    cancelAnimationFrame(animation);
    const example = vbExamples[select.value], selection = Number(component.value);
    const together = selection === vbAllComponents, pi = selection > 0;
    const stage = stages.querySelector("input:checked").value;
    const bonded = stage === "bonded", hybridized = stage === "hybridized", carbon = example.atom === "C";
    const freeCarbon = !bonded && !hybridized && carbon;
    const stageName = bonded ? "Bonding combination" : hybridized ? "Hybridization" : "Unbonded";
    const bondCount = example.atom + ["–", "=", "≡"][example.pi] + example.atom + " · 1σ" + (example.pi ? " + " + example.pi + "π" : "");
    const componentName = component.selectedOptions[0].textContent;
    const nHybrids = 4 - example.pi;
    const componentLabel = together ? "σ + " + (example.pi === 2 ? "2π" : "π")
      : pi && example.pi === 2 ? ["", "π₁", "π₂"][selection] : pi ? "π" : "σ";
    let orbitals, readout, note, caption;

    if (freeCarbon) {
      orbitals = focus === "all" ? "Three 2p per carbon" : "2p along " + focus + " on each carbon";
      readout = "Valence shell  2s² 2p²";
      note = "Each dumbbell is one orbital with two equal lobes. The three 2p axes are at right angles. In ground-state carbon, two of these orbitals each hold one electron and the third is empty. The 2s orbital holds two more electrons.";
      caption = "Each color identifies a 2p axis. Choose an axis to trace its dumbbell on both carbons. The + and − signs indicate orbital phase.";
    } else if (hybridized) {
      orbitals = nHybrids + " " + example.sigma + (example.pi ? " + " + example.pi + " unhybridized 2p" : "") + " per carbon";
      readout = "2s + " + (nHybrids === 2 ? "2p" : (nHybrids - 1) + " × 2p") + " → " + nHybrids + " " + example.sigma;
      note = hybridNotes[example.pi];
      caption = "Each hybrid has a large lobe and a small lobe of opposite phase. The violet spheres are hydrogen 1s orbitals. Choose Form bond to see them meet the outward-facing hybrids.";
    } else if (bonded) {
      const orbital = pi ? "2p" : example.sigma;
      if (together) {
        orbitals = example.sigma + " + " + example.sigma + " → σ · " + (example.pi === 2 ? "2 × " : "") + "(2p + 2p → π)";
        readout = example.pi + 1 + " shared pairs between C atoms";
        note = "The green σ bond runs along the C–C axis. " + (example.pi === 2
          ? "Two perpendicular pairs of p orbitals form the two π bonds of the triple bond. Look along the axis to see their orientations."
          : "One pair of p orbitals forms the π bond above and below the molecular plane. Together they make the C=C double bond.");
      } else {
        orbitals = orbital + " + " + orbital + " → " + (pi ? "π" : "σ");
        readout = carbon ? "↑↓  One pair per bond component" : "↑↓  One shared pair";
        note = pi ? "The same-phase lobes add on each side of the C–C axis. The two regions of opposite phase belong to one π bond. Its nodal plane passes through both carbon atoms."
          : "The facing " + orbital + " orbitals add in phase. The new σ surface shows the shared bonding region along the " + example.atom + "–" + example.atom + " axis.";
        if (pi && example.pi === 2) note += showing3D ? " In End view, switch between π₁ and π₂ to see their perpendicular orientations." : " The inset looks along the C–C axis.";
      }
      caption = carbon ? "The " + (2 * (nHybrids - 1)) + " violet C–H σ bonds each combine one " + example.sigma + " hybrid with a hydrogen 1s orbital. The approach and balloon sizes are schematic."
        : "The final balloon outlines the shared density of the two hydrogen 1s orbitals. The approach and balloon size are schematic.";
    } else {
      orbitals = "1s on each H";
      readout = "1 electron per atom";
      note = "Each separated hydrogen atom has one electron in a spherical 1s orbital. Choose Form bond to bring the atoms together.";
      caption = "The surface around each hydrogen atom outlines its 1s orbital.";
    }

    axisKey.hidden = !freeCarbon;
    byId("vb-phase-key").hidden = freeCarbon;
    byId("vb-sigma-key").hidden = !bonded || !together;
    byId("vb-h-key").hidden = !carbon || freeCarbon;
    byId("vb-components").hidden = !bonded || !example.pi;
    byId("vb-interference").hidden = !bonded;
    for (const button of axisKey.querySelectorAll("button")) button.setAttribute("aria-pressed", String(button.dataset.axis === focus));
    write("vb-formula", bonded ? example.formula : hybridized ? example.sigma + " on each C" : example.atom + " + " + example.atom);
    write("vb-orbitals", orbitals);
    write("vb-note", note);
    write("vb-caption", (showing3D ? "" : "2D schematic. ") + caption);
    const description = [example.name, stageName, bonded ? componentName : "", orbitals, note].filter(Boolean).join(". ");
    if (showing3D) {
      canvas.setAttribute("aria-label", "3D model. " + description);
      viewer.setModel(example, stage, selection, focus);
    } else svg.setAttribute("aria-label", description);

    function position(value) {
      fraction = value;
      if (showing3D) viewer.setApproach(value);
      else drawVBSchematic(svg, example, stage, selection, focus, value);
    }
    function status(moving) {
      byId("vb-negative").hidden = !carbon || (bonded && !moving && selection === 0);
      write("vb-plus-text", bonded && together && !moving ? "π positive phase" : "Positive phase");
      write("vb-minus-text", bonded && together && !moving ? "π negative phase" : "Negative phase");
      write("vb-h-text", bonded ? moving ? "H 1s → C–H σ" : "C–H σ" : "H 1s");
      write("vb-kind", moving ? "Forming bond" : stageName + (bonded ? " · " + componentLabel : ""));
      write("vb-bonds", moving ? "Forming…" : bonded ? bondCount : "0 bonds");
      write("vb-electrons", moving ? "Combining orbitals" : readout);
    }
    const moving = bonded && animateApproach && fraction < 1 && !reducedMotion.matches;
    status(moving);
    if (!moving) {
      position(bonded ? 1 : 0);
      return;
    }
    const from = fraction, start = performance.now();
    position(from);
    function approach(now) {
      const t = Math.min(1, (now - start) / 800);
      position(from + (1 - from) * t * t * (3 - 2 * t));
      if (t < 1) animation = requestAnimationFrame(approach);
      else status(false);
    }
    animation = requestAnimationFrame(approach);
  }

  function changeExample(preferred = Number(component.value)) {
    const example = vbExamples[select.value];
    const options = [new Option("σ · end-on", 0)];
    if (example.pi) options.push(new Option(example.pi === 1 ? "π · side-on" : "π₁ · first p pair", 1));
    if (example.pi === 2) options.push(new Option("π₂ · perpendicular p pair", 2));
    if (example.pi) options.push(new Option("σ + π together", vbAllComponents));
    component.replaceChildren(...options);
    component.value = String(example.pi ? Math.min(preferred, example.pi) : 0);
    byId("vb-vsepr-link").hidden = select.value !== "ethene";
    const hybrid = byId("vb-hybridized");
    hybrid.disabled = byId("vb-hybrid-choice").hidden = example.atom === "H";
    if (hybrid.disabled && hybrid.checked) byId("vb-unbonded").checked = true;
    write("vb-hybrid-name", example.sigma + " hybrids");
    focus = "all";
    render();
  }
  axisKey.addEventListener("click", event => {
    const button = event.target.closest("button");
    if (button) { focus = button.dataset.axis; render(); }
  });
  select.addEventListener("change", () => changeExample());
  component.addEventListener("change", () => render());
  stages.addEventListener("change", () => { focus = "all"; render(true); });
  changeExample();

  function display3D(available) {
    showing3D = available;
    canvas.hidden = !available;
    svg.toggleAttribute("hidden", available);
    byId("vb-view-tools").hidden = !available;
    render();
  }
  return async function activate3D(showEtheneBonds) {
    if (showEtheneBonds) {
      const resetView = select.value !== "ethene" || !byId("vb-bonded").checked || Number(component.value) !== vbAllComponents;
      select.value = "ethene";
      byId("vb-bonded").checked = true;
      changeExample(vbAllComponents);
      if (showing3D && resetView) viewer.setView("reset");
    }
    if (requested3D) return;
    requested3D = true;
    try {
      const { createVBViewer } = await import("./valence-view.js");
      viewer = createVBViewer(canvas);
    } catch {
      display3D(false);
      return;
    }
    for (const preset of ["side", "end", "reset"]) {
      byId("vb-" + preset).addEventListener("click", () => viewer.setView(preset));
    }
    canvas.addEventListener("webglcontextlost", event => { event.preventDefault(); display3D(false); });
    canvas.addEventListener("webglcontextrestored", () => display3D(true));
    display3D(true);
  };
}

function spinArrow(svg, x, baseline, up) {
  const top = baseline - 26, bottom = baseline - 4;
  const start = up ? bottom : top, end = up ? top : bottom;
  const head = up ? 6 : -6;
  draw(svg, "path", { d: "M " + x + " " + start + " V " + end + " l -4 " + head + " M " + x + " " + end + " l 4 " + head,
    stroke: "#fff", "stroke-width": 2.8, fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round", "data-spin": up ? "up" : "down" });
}

export function initMO() {
  const select = byId("mo-example"), count = byId("mo-count"), svg = byId("mo-figure");
  loadExamples(select, moExamples);
  function render() {
    const species = moExamples[select.value], n = count.valueAsNumber;
    const { levels, bonding, antibonding, unpaired, order } = fillLevels(species, n);
    clearFigure(svg, species.formula + ". " + n + " valence electrons placed. Bond order " + order + ", " + unpaired + " unpaired electrons.");
    line(svg, 49, 278, 49, 32, { stroke: "#c5d5e3", "stroke-width": 2 });
    draw(svg, "path", { d: "M 43 40 L 49 30 L 55 40", stroke: "#c5d5e3", fill: "none", "stroke-width": 2 });
    label(svg, 27, 157, "Energy", { fill: "#c5d5e3", "font-size": 16, transform: "rotate(-90 27 157)" });
    levels.forEach((level, i) => {
      const y = levels.length === 2 ? 223 - 112 * i : 274 - 44.5 * i;
      const color = level.antibonding ? negative : positive;
      label(svg, 153, y - 8, level.label, { "text-anchor": "end", fill: color, "font-size": 23 });
      const centers = level.orbitals === 1 ? [309] : [253, 365];
      level.occupancy.forEach((occupied, slot) => {
        const x = centers[slot];
        draw(svg, "rect", { x: x - 44, y: y - 32, width: 88, height: 34, rx: 5, fill: color, "fill-opacity": .10 });
        line(svg, x - 43, y, x + 43, y, { stroke: color, "stroke-width": 3, "data-mo-level": level.label });
        if (occupied > 0) spinArrow(svg, occupied === 1 ? x : x - 9, y, true);
        if (occupied === 2) spinArrow(svg, x + 9, y, false);
      });
    });
    write("mo-formula", species.formula);
    write("mo-count-value", n + " / " + species.valence);
    count.setAttribute("aria-valuetext", n + " of " + species.valence + " valence electrons");
    write("mo-order", order);
    write("mo-unpaired", unpaired);
    let interpretation = "Continue filling to reach " + species.formula + ".";
    if (n === species.valence) {
      interpretation = unpaired ? species.formula + " is paramagnetic." : "All occupied orbitals are paired, giving a diamagnetic configuration.";
      if (select.value === "helium") interpretation += " This model gives no net covalent bond for He₂.";
      if (species.ordering === "early") interpretation += " Here the bonding π 2p levels lie below σ 2p.";
      if (species.ordering === "late") interpretation += " Here the bonding σ 2p level lies below π 2p.";
    }
    write("mo-note", "Bond order = (" + bonding + " bonding − " + antibonding + " antibonding) / 2 = " + order + ". " + interpretation);
    byId("mo-minus").disabled = byId("mo-clear").disabled = n === 0;
    byId("mo-plus").disabled = byId("mo-fill").disabled = n === species.valence;
  }
  function place(n) { count.value = n; render(); }
  function changeSpecies() {
    const species = moExamples[select.value];
    count.max = species.valence;
    write("mo-caption", "Each arrow is one electron. Fill equal-energy orbitals singly before pairing. An asterisk (*) marks an antibonding level. Spacings are schematic."
      + (species.ordering === "first" ? "" : " The filled 1s core levels cancel from the bond order and are omitted."));
    place(Number(count.max));
  }
  select.addEventListener("change", changeSpecies);
  count.addEventListener("input", render);
  byId("mo-minus").addEventListener("click", () => place(count.valueAsNumber - 1));
  byId("mo-plus").addEventListener("click", () => place(count.valueAsNumber + 1));
  byId("mo-clear").addEventListener("click", () => place(0));
  byId("mo-fill").addEventListener("click", () => place(Number(count.max)));
  changeSpecies();
}
