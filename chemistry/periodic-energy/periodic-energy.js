(() => {
  "use strict";

  function followMovedLesson() {
    if (location.hash !== "#fajans-rules") return false;
    location.replace("../chemical-bonding/#fajans-rules");
    return true;
  }

  if (followMovedLesson()) return;
  window.addEventListener("hashchange", followMovedLesson);

  const { elements, sources } = window.PeriodicEnergyData;
  const byNumber = new Map(elements.map(element => [element.number, element]));
  const bySymbol = new Map(elements.map(element => [element.symbol, element]));
  const metrics = {
    ionization: { label: "First ionization energy", limit: 2500 },
    affinity: { label: "Electron affinity", limit: 360 },
    gain: { label: "First electron gain enthalpy", limit: 360 },
    electronegativity: { label: "Electronegativity", limit: 4 }
  };
  // Fractions of the displayed property range, shared by the tiles and the legend.
  const heatStops = [
    [0, "#cf79c1"], [0.18, "#ae88f4"], [0.28, "#81a6ff"], [0.4, "#53c4ef"],
    [0.55, "#57dcad"], [0.74, "#b6e978"], [1, "#fff28b"]
  ];

  function heatColor(strength) {
    const end = heatStops.findIndex(([position]) => strength <= position);
    if (end === 0) return heatStops[0][1];
    const [startPosition, startColor] = heatStops[end - 1];
    const [endPosition, endColor] = heatStops[end];
    const percent = 100 * (strength - startPosition) / (endPosition - startPosition);
    return `color-mix(in srgb, ${startColor}, ${endColor} ${percent}%)`;
  }

  const mainGroupNames = { 1: "H and alkali metals", 2: "Alkaline earth metals", 16: "Chalcogens", 17: "Halogens", 18: "Noble gases" };
  const examples = {
    periodTwo: {
      metric: "ionization", scope: "period", symbol: "O",
      title: "Why does ionization get easier at B and O?",
      text: "The electron removed from B is in 2p, which is higher in energy than Be’s 2s electron. At O, removing one of the paired 2p electrons relieves repulsion. N’s three 2p electrons occupy separate orbitals."
    },
    periodThree: {
      metric: "gain", scope: "period", symbol: "Cl",
      title: "Follow electron attachment from Na to Cl",
      text: "Attachment generally releases more energy as the attraction for an incoming electron increases. Look for the break at Mg’s filled 3s subshell and the dip in energy release at P’s half-filled 3p subshell. Ar’s filled valence shell does not bind an extra electron in a ground-state atomic anion."
    },
    alkalis: {
      metric: "ionization", scope: "group", symbol: "Na",
      title: "Why is K easier to ionize than Na or Li?",
      text: "Li, Na, and K each have one outer s electron. Down the group it occupies a higher shell, farther from the nucleus and screened by more inner electrons. Less energy is needed to remove it."
    },
    halogens: {
      metric: "gain", scope: "group", symbol: "Cl",
      title: "Why does Cl release more energy than F?",
      text: "The extra electron enters F’s compact 2p subshell, where crowding increases electron–electron repulsion. Cl’s larger 3p subshell reduces that repulsion. From Cl through Br to I, the energy released decreases."
    },
    chalcogens: {
      metric: "gain", scope: "group", symbol: "S",
      title: "Why is attachment to S more exothermic than to O?",
      text: "Sulfur’s larger 3p subshell has less electron–electron repulsion for the added electron than oxygen’s compact 2p subshell. The difference is visible in both the EA and ΔegH views."
    },
    pauling: {
      metric: "electronegativity", scope: "group", symbol: "F",
      title: "Fluorine has the strongest pull on shared electrons",
      text: "Follow F, Cl, Br, and I down group 17 to see electronegativity fall. Fluorine attracts shared electrons in a bond more strongly than chlorine. Chlorine releases more energy when a free electron attaches to its isolated gaseous atom. The two properties describe different processes."
    }
  };

  const state = { metric: "ionization", scope: "period", element: bySymbol.get("O"), example: "periodTwo" };
  const integer = new Intl.NumberFormat("en", { maximumFractionDigits: 0 });
  const decimal = new Intl.NumberFormat("en", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const paulingNumber = new Intl.NumberFormat("en", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const table = document.querySelector(".pe-table");
  const tableScroll = document.querySelector(".pe-table-scroll");
  const plot = document.querySelector(".pe-plot");
  const plotScroll = document.querySelector(".pe-plot-scroll");
  const sliceSelect = document.getElementById("pe-slice");
  const cellButtons = new Map();
  const barButtons = new Map();
  let tableFocus = state.element.number;
  let renderedScope;
  let renderedPlot;

  function setText(id, value) {
    document.getElementById(id).textContent = value;
  }

  function valueFor(element, metric) {
    if (metric === "ionization") return element.ionization;
    if (metric === "electronegativity") return element.electronegativity;
    if (element.affinity === null) return null;
    return metric === "gain" ? -element.affinity : element.affinity;
  }

  function isEstimated(element, metric) {
    return metric === "ionization" && element.ionizationEstimated;
  }

  function isUnboundAttachment(element, metric) {
    return (metric === "affinity" || metric === "gain") && element.affinityStatus === "unbound";
  }

  function formatValue(value, metric, compact = false) {
    if (value === null) return "—";
    if (metric === "electronegativity") return paulingNumber.format(value);
    const format = compact && Math.abs(value) >= 10 ? integer : decimal;
    const sign = value < 0 ? "−" : value > 0 && metric !== "ionization" ? "+" : "";
    return `${sign}${format.format(Math.abs(value))}`;
  }

  function valueLabel(element, metric) {
    const value = valueFor(element, metric);
    if (metric === "electronegativity") {
      return value === null ? "no Pauling value shown" : `${formatValue(value, metric)} on the Pauling scale`;
    }
    if (value !== null) {
      const qualification = isEstimated(element, metric) ? "estimated " : "";
      return `${qualification}${formatValue(value, metric)} kJ/mol`;
    }
    if (isUnboundAttachment(element, metric)) return "no bound ground-state anion";
    return "data unavailable";
  }

  function create(tag, className, value = "") {
    const node = document.createElement(tag);
    node.className = className;
    node.textContent = value;
    return node;
  }

  function position(element) {
    if (element.group !== null) return { row: element.period + 1, column: element.group + 1 };
    const lanthanoid = element.period === 6;
    return { row: lanthanoid ? 9 : 10, column: element.number - (lanthanoid ? 57 : 89) + 4 };
  }

  function place(node, row, column) {
    node.style.gridRow = row;
    node.style.gridColumn = column;
  }

  function appendCoordinate(label, row, column, className = "pe-coordinate") {
    const node = create("span", className, label);
    node.setAttribute("aria-hidden", "true");
    place(node, row, column);
    table.append(node);
    return node;
  }

  function buildTable() {
    for (let group = 1; group <= 18; group += 1) appendCoordinate(group, 1, group + 1).dataset.axis = "group";
    for (let period = 1; period <= 7; period += 1) appendCoordinate(period, period + 1, 1).dataset.axis = "period";
    appendCoordinate("57–71 ↓", 7, 4, "pe-series");
    appendCoordinate("89–103 ↓", 8, 4, "pe-series");
    appendCoordinate("57–71", 9, "1 / 4", "pe-series pe-series-start");
    appendCoordinate("89–103", 10, "1 / 4", "pe-series");

    for (const element of elements) {
      const button = create("button", "pe-element");
      const { row, column } = position(element);
      button.type = "button";
      button.dataset.number = element.number;
      button.classList.toggle("pe-series-start", element.group === null && element.period === 6);
      place(button, row, column);
      button.append(create("span", "pe-z", element.number), create("span", "pe-symbol", element.symbol), create("span", "pe-cell-value"));
      button.addEventListener("click", () => selectElement(element));
      cellButtons.set(element.number, button);
      table.append(button);
    }
  }

  function sliceElements() {
    return elements.filter(element => element[state.scope] === state.element[state.scope]);
  }

  function renderTable(selectedSlice) {
    if (renderedScope !== state.scope) {
      const isGroup = state.scope === "group";
      const options = Array.from({ length: isGroup ? 18 : 7 }, (_, index) => {
        const number = index + 1;
        return new Option(`${isGroup ? "Group" : "Period"} ${number}`, number);
      });
      setText("pe-slice-label", isGroup ? "Group" : "Period");
      sliceSelect.replaceChildren(...options);
      renderedScope = state.scope;
    }
    sliceSelect.value = state.element[state.scope];
    for (const label of table.querySelectorAll(".pe-coordinate")) {
      label.classList.toggle("is-current-axis", label.dataset.axis === state.scope && label.textContent === sliceSelect.value);
    }
    for (const element of elements) {
      const button = cellButtons.get(element.number);
      const value = valueFor(element, state.metric);
      const selected = element === state.element;
      const inSlice = selectedSlice.includes(element);
      const suffix = isEstimated(element, state.metric) && value !== null ? "*" : "";
      button.lastElementChild.textContent = `${formatValue(value, state.metric, true)}${suffix}`;
      button.setAttribute("aria-label", `${element.name}, atomic number ${element.number}, ${metrics[state.metric].label} ${valueLabel(element, state.metric)}`);
      button.title = `${element.name} · ${valueLabel(element, state.metric)}`;
      button.setAttribute("aria-pressed", selected);
      button.tabIndex = element.number === tableFocus ? 0 : -1;
      button.classList.toggle("is-in-slice", inSlice);
      button.classList.toggle("is-unavailable", value === null);
      if (value !== null) {
        const strength = Math.min(1, Math.abs(value) / metrics[state.metric].limit);
        button.style.setProperty("--cell-color", heatColor(strength));
      } else {
        button.style.removeProperty("--cell-color");
      }
    }
  }

  function trendText() {
    const { metric, scope, element } = state;
    if (metric === "electronegativity") {
      if (scope === "period" && element.period === 1) return "Hydrogen has a Pauling value, while helium has no value in this table. Compare period 2 to see how the attraction for shared electrons changes across a row.";
      if (scope === "period") return "Across a period, electronegativity generally increases toward the halogens. The effective nuclear charge increases across the main-group elements, so atoms generally pull more strongly on shared electrons.";
      if (element.group === 18) return "This table includes Pauling values for krypton and xenon. It leaves helium, neon, and argon blank because it supplies no Pauling value for them.";
      return "Down a main-group column, electronegativity generally decreases. The bonding electrons are farther from the nucleus and more shielded by inner electrons. Group 17 shows the pattern from F through Cl, Br, and I.";
    }
    if (scope === "period") {
      if (element.period === 1) return "Period 1 contains only H and He. Helium’s filled 1s shell makes removal harder and does not bind a third electron in a ground-state atomic anion.";
      if (metric === "ionization") return "Across a period, the first ionization energy generally rises. The effective nuclear charge increases while outer electrons fill the same main shell in the main-group elements. Subshell changes and electron pairing can cause dips.";
      const direction = metric === "gain" ? "gain enthalpy often becomes more negative" : "affinity often increases";
      return `Across a main-group period, ${direction} toward the halogens as the effective nuclear charge increases. Filled or half-filled subshells interrupt that pattern, and noble gases generally do not bind an extra electron.`;
    }
    if (metric === "ionization") return "Down a group, first ionization energy generally falls. Outer electrons are farther from the nucleus and shielded by more inner electrons. The pattern can be irregular, especially outside the main groups.";
    if (element.group === 18) return "Noble gases have closed valence shells. A blank bar here means the data identify no bound ground-state anion, or no value is available. Select a tile to see which applies.";
    const direction = metric === "gain" ? "gain enthalpy often becomes less negative" : "affinity often decreases";
    return `Down many main-group columns, ${direction} as the added electron enters a larger, more shielded shell. Electron repulsion can reverse the pattern, as in F → Cl and O → S.`;
  }

  function buildBars(selectedSlice) {
    const limit = metrics[state.metric].limit;
    const negative = state.metric === "gain";
    const bars = [];
    barButtons.clear();
    plot.classList.toggle("is-negative", negative);
    for (const element of selectedSlice) {
      const item = create("div", "pe-bar-item");
      const button = create("button", "pe-bar-button");
      const track = create("span", "pe-bar-track");
      const bar = create("span", "pe-bar");
      const value = valueFor(element, state.metric);
      const suffix = isEstimated(element, state.metric) && value !== null ? "*" : "";
      button.type = "button";
      button.dataset.number = element.number;
      button.classList.toggle("is-unavailable", value === null);
      button.style.setProperty("--bar-size", `${value === null ? 0 : 100 * Math.abs(value) / limit}%`);
      button.setAttribute("aria-label", `${element.name}, ${valueLabel(element, state.metric)}`);
      button.title = button.getAttribute("aria-label");
      button.addEventListener("click", () => selectElement(element));
      track.append(bar);
      button.append(track, create("span", "pe-bar-value", `${formatValue(value, state.metric)}${suffix}`), create("span", "pe-bar-symbol", element.symbol));
      item.append(button);
      bars.push(item);
      barButtons.set(element.number, button);
    }
    plot.replaceChildren(...bars);
  }

  function renderPlot(selectedSlice) {
    const { metric, scope, element } = state;
    const number = element[scope];
    const key = `${metric}-${scope}-${number}`;
    if (renderedPlot !== key) {
      buildBars(selectedSlice);
      renderedPlot = key;
      plotScroll.scrollLeft = 0;
    }
    const groupName = scope === "group" ? mainGroupNames[number] : "";
    const title = `${scope === "group" ? "Down group" : "Across period"} ${number}`;
    setText("pe-plot-title", groupName ? `${title} · ${groupName}` : title);
    const scale = metric === "gain" ? "0 to −360" : `0 to ${integer.format(metrics[metric].limit)}`;
    const scaleLabel = metric === "electronegativity" ? `Pauling scale · ${scale}` : `${scale} kJ/mol`;
    setText("pe-plot-scale", `${metrics[metric].label} · ${scaleLabel}`);
    setText("pe-trend", trendText());
    for (const [atomicNumber, button] of barButtons) {
      const selected = atomicNumber === element.number;
      button.setAttribute("aria-pressed", selected);
      button.tabIndex = selected ? 0 : -1;
    }
  }

  function renderAtom() {
    const { element, metric } = state;
    const symbol = element.symbol;
    const series = element.period === 6 ? "Lanthanoid series" : "Actinoid series";
    const location = element.group === null ? series : `Group ${element.group}`;
    const value = valueFor(element, metric);
    let quickValue = valueLabel(element, metric);
    if (value === null) quickValue = isUnboundAttachment(element, metric) ? "Unbound" : "No data";
    else if (metric === "electronegativity") quickValue = `χ ${formatValue(value, metric)}`;
    setText("pe-atom-symbol", symbol);
    setText("pe-atom-title", element.name);
    setText("pe-atom-location", `Atomic number ${element.number} · Period ${element.period} · ${location}`);
    setText("pe-quick-selection", `${element.name} · ${quickValue}`);
    for (const property of Object.keys(metrics)) {
      const value = valueFor(element, property);
      const suffix = isEstimated(element, property) && value !== null ? "*" : "";
      const field = document.getElementById(`pe-atom-${property}`);
      field.textContent = value === null ? "—" : `${formatValue(value, property)}${suffix}`;
      field.title = valueLabel(element, property);
      field.setAttribute("aria-label", field.title);
      field.parentElement.classList.toggle("is-current", metric === property);
    }

    let equation;
    let energy;
    let explanation;
    if (metric === "electronegativity") {
      equation = "Attraction in a bond";
      energy = valueLabel(element, metric);
      explanation = "The higher the electronegativity (χ), the stronger the pull on shared electron density. This is a relative value on the Pauling scale and has no units.";
    } else if (metric === "ionization") {
      equation = `${symbol}(g) → ${symbol}⁺(g) + e⁻`;
      energy = value === null ? "Ionization energy unavailable" : `${valueLabel(element, metric)} required`;
      explanation = "First ionization energy is the minimum energy needed to remove one electron from an isolated, ground-state gaseous atom. It is positive because the products sit higher in energy.";
    } else if (element.affinity === null) {
      equation = `${symbol}(g) + e⁻`;
      const unbound = element.affinityStatus === "unbound";
      energy = unbound ? "No bound ground-state atomic anion" : "Attachment value unavailable";
      explanation = unbound
        ? "The electron remains free in the lowest-energy state. A higher-energy attachment would require an energy input, corresponding to positive gain enthalpy and negative affinity."
        : "The available data leave the attachment energy and binding status unspecified.";
    } else {
      equation = `${symbol}(g) + e⁻ → ${symbol}⁻(g)`;
      if (metric === "affinity") {
        energy = `${valueLabel(element, metric)} released`;
        explanation = "Electron affinity (EA) counts the energy released when the free electron binds to the neutral gaseous atom. In the IUPAC convention, that energy release is positive.";
      } else {
        energy = `${valueLabel(element, metric)} change at 0 K`;
        explanation = "Electron gain enthalpy counts products minus reactants for the same attachment. The products are lower in energy. At 0 K, ΔegH = −EA in the same units.";
      }
    }
    setText("pe-reaction-equation", equation);
    setText("pe-reaction-energy", energy);
    setText("pe-atom-explanation", explanation);
  }

  function renderExamples() {
    const current = examples[state.example];
    for (const button of document.querySelectorAll("[data-example]")) {
      button.setAttribute("aria-pressed", button.dataset.example === state.example);
    }
    setText("pe-example-title", current.title);
    setText("pe-example-text", current.text);
  }

  function render() {
    document.body.dataset.metric = state.metric;
    const negative = state.metric === "gain";
    setText("pe-heat-min", negative ? "−360" : "0");
    setText("pe-heat-max", negative ? "0" : integer.format(metrics[state.metric].limit));
    const isPauling = state.metric === "electronegativity";
    setText("pe-heat-unit", isPauling ? "Pauling scale" : "kJ/mol");
    const hasEstimates = elements.some(element => isEstimated(element, state.metric) && valueFor(element, state.metric) !== null);
    setText("pe-slice-note", `Underlined tiles belong to ${state.scope} ${state.element[state.scope]}.`);
    setText("pe-unit-note", isPauling ? "Pauling values are dimensionless." : "Values in kJ/mol.");
    document.getElementById("pe-estimate-note").hidden = !hasEstimates;
    for (const button of document.querySelectorAll(".pe-metric, [data-scope]")) {
      const pressed = button.dataset.metric === state.metric || button.dataset.scope === state.scope;
      button.setAttribute("aria-pressed", pressed);
    }
    const selectedSlice = sliceElements();
    renderTable(selectedSlice);
    renderPlot(selectedSlice);
    renderAtom();
  }

  function revealHorizontally(scroller, button) {
    const bounds = scroller.getBoundingClientRect();
    const cell = button.getBoundingClientRect();
    if (cell.left < bounds.left || cell.right > bounds.right) {
      scroller.scrollLeft += cell.left + cell.width / 2 - (bounds.left + bounds.width / 2);
    }
  }

  function selectElement(element, announce = true) {
    state.element = element;
    tableFocus = element.number;
    if (state.scope === "group" && element.group === null) state.scope = "period";
    render();
    revealHorizontally(tableScroll, cellButtons.get(element.number));
    revealHorizontally(plotScroll, barButtons.get(element.number));
    if (announce) {
      const slice = `${state.scope} ${element[state.scope]}`;
      setText("pe-announcement", `${element.name}, ${slice}. ${metrics[state.metric].label}, ${valueLabel(element, state.metric)}.`);
    }
  }

  function changeSlice(number) {
    const candidates = elements.filter(element => element[state.scope] === number);
    const alternate = state.scope === "period" ? "group" : "period";
    const nearest = candidates.find(element => element[alternate] === state.element[alternate]);
    selectElement(nearest ?? candidates[0]);
  }

  function chooseExample(name) {
    const example = examples[name];
    state.example = name;
    state.scope = example.scope;
    if (example.metric !== "gain" || state.metric !== "affinity") state.metric = example.metric;
    selectElement(bySymbol.get(example.symbol));
    renderExamples();
  }

  function moveTableFocus(event) {
    const number = Number(event.target.dataset.number);
    const from = byNumber.get(number);
    const movement = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[event.key];
    if (!from || !movement) return;
    event.preventDefault();
    const { row, column } = position(from);
    const [dy, dx] = movement;
    let nearest;
    let distance = Infinity;
    for (const candidate of elements) {
      const next = position(candidate);
      const along = dx === 0 ? (next.row - row) * dy : (next.column - column) * dx;
      const across = dx === 0 ? next.column - column : next.row - row;
      if (across === 0 && along > 0 && along < distance) {
        nearest = candidate;
        distance = along;
      }
    }
    if (nearest) {
      cellButtons.get(tableFocus).tabIndex = -1;
      tableFocus = nearest.number;
      const target = cellButtons.get(tableFocus);
      target.tabIndex = 0;
      target.focus();
    }
  }

  function movePlotFocus(event) {
    const direction = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!direction || !event.target.matches(".pe-bar-button")) return;
    event.preventDefault();
    const buttons = Array.from(barButtons.values());
    const target = buttons[buttons.indexOf(event.target) + direction];
    if (target) target.focus();
  }

  function buildSources() {
    const terms = [
      { name: "IUPAC Gold Book · First ionization energy", url: "https://goldbook.iupac.org/terms/view/I03199" },
      { name: "IUPAC Gold Book · Electronegativity", url: "https://goldbook.iupac.org/terms/view/E01990" },
      { name: "NCERT Class XI Chemistry · Periodic trends, §3.7.1 (textbook copy)", url: "https://ncert24.com/assets/ots/pdf/ncert-books-class-11-chemistry-chapter-3.pdf#page=16" }
    ];
    const items = [...sources, ...terms].map(source => {
      const item = document.createElement("li");
      const link = document.createElement("a");
      link.href = source.url;
      link.textContent = source.name;
      item.append(link);
      return item;
    });
    document.getElementById("pe-data-sources").append(...items);
  }

  function initializeChallenge() {
    const form = document.getElementById("pe-challenge-form");
    const hint = document.getElementById("pe-hint");
    const toggle = document.getElementById("pe-hint-toggle");
    const feedback = document.getElementById("pe-feedback");
    toggle.addEventListener("click", () => {
      hint.hidden = !hint.hidden;
      toggle.setAttribute("aria-expanded", !hint.hidden);
      toggle.textContent = hint.hidden ? "Show hint" : "Hide hint";
    });
    const options = Array.from(form.elements.prediction, radio => bySymbol.get(radio.value));
    const ranked = options.sort((a, b) => valueFor(a, "gain") - valueFor(b, "gain"));
    const winner = ranked[0];
    form.addEventListener("submit", event => {
      event.preventDefault();
      const chosen = new FormData(form).get("prediction");
      const correct = chosen === winner.symbol;
      const order = ranked.map(element => `${element.symbol} ${formatValue(valueFor(element, "gain"), "gain")}`).join(" < ");
      feedback.hidden = false;
      feedback.dataset.correct = correct;
      feedback.textContent = `${correct ? "Correct. " : ""}${winner.name} has the most negative value. At 0 K the enthalpy is −EA, giving ${order} kJ/mol.`;
    });
    form.addEventListener("change", () => { feedback.hidden = true; });
  }

  document.querySelector(".pe-ramp").style.setProperty("--pe-heat-stops",
    heatStops.map(([position, color]) => `${color} ${position * 100}%`).join(", "));
  buildTable();
  buildSources();
  renderExamples();
  render();
  initializeChallenge();
  table.addEventListener("keydown", moveTableFocus);
  plot.addEventListener("keydown", movePlotFocus);
  sliceSelect.addEventListener("change", () => changeSlice(Number(sliceSelect.value)));
  for (const button of document.querySelectorAll(".pe-metric")) {
    button.addEventListener("click", () => {
      state.metric = button.dataset.metric;
      selectElement(state.element);
    });
  }
  for (const button of document.querySelectorAll("[data-scope]")) {
    button.addEventListener("click", () => {
      state.scope = button.dataset.scope;
      if (state.scope === "group" && state.element.group === null) {
        changeSlice(3);
      } else {
        selectElement(state.element);
      }
    });
  }
  for (const button of document.querySelectorAll("[data-example]")) {
    button.addEventListener("click", () => chooseExample(button.dataset.example));
  }
  document.querySelector(".pe-example-insight a").addEventListener("click", () => chooseExample(state.example));
  revealHorizontally(tableScroll, cellButtons.get(state.element.number));
})();
