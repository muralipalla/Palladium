(() => {
  "use strict";

  const byId = (id) => document.getElementById(id);
  const outside = 0;
  const aOnly = 1;
  const bOnly = 2;
  const both = aOnly | bOnly;
  const initialMembership = new Map([aOnly, aOnly, both, both, bOnly, bOnly, outside, outside]
    .map((region, index) => [String(index + 1), region]));
  const regionNames = ["outside A and B", "in A only", "in B only", "in both A and B"];
  const operations = {
    union: { symbol: "A ∪ B", regions: [aOnly, both, bOnly], rule: "Union includes elements in A, in B, or in both." },
    intersection: { symbol: "A ∩ B", regions: [both], rule: "Intersection includes elements that belong to both A and B." },
    "a-minus-b": { symbol: "A − B", regions: [aOnly], rule: "This difference includes elements of A that are outside B." },
    "b-minus-a": { symbol: "B − A", regions: [bOnly], rule: "This difference includes elements of B that are outside A." },
    "complement-a": { symbol: "Aᶜ", regions: [outside, bOnly], rule: "The complement of A includes every element of U that is outside A." },
    "complement-b": { symbol: "Bᶜ", regions: [outside, aOnly], rule: "The complement of B includes every element of U that is outside B." },
    "complement-union": {
      symbol: "(A ∪ B)ᶜ = Aᶜ ∩ Bᶜ", regions: [outside],
      rule: "Both expressions include the elements that are outside A and outside B."
    },
    "complement-intersection": {
      symbol: "(A ∩ B)ᶜ = Aᶜ ∪ Bᶜ", regions: [outside, aOnly, bOnly],
      rule: "Both expressions include the elements that are outside at least one of the sets."
    }
  };

  const diagramWidth = 480;
  const diagramHeight = 330;
  // Keep the eight diagram positions per region and summarize any extra elements in the final position.
  const regionCapacity = 8;
  const regionColumns = [[], [102, 146], [334, 378], [218, 262]];
  const diagramCanvas = byId("venn-canvas");
  const diagram = diagramCanvas.getContext("2d");
  const box = new Path2D();
  box.rect(12, 8, 456, 312);

  function circlePath(x) {
    const circle = new Path2D();
    circle.arc(x, 186, 129, 0, 2 * Math.PI);
    return circle;
  }

  const circleA = circlePath(185);
  const circleB = circlePath(295);
  const outsideA = new Path2D(box);
  const outsideB = new Path2D(box);
  outsideA.addPath(circleA);
  outsideB.addPath(circleB);

  function drawVenn(regions) {
    if (!diagram) return;

    diagram.setTransform(diagramCanvas.width / diagramWidth, 0, 0, diagramCanvas.height / diagramHeight, 0, 0);
    diagram.clearRect(0, 0, diagramWidth, diagramHeight);
    diagram.fillStyle = "#51c8aa32";
    diagram.fill(circleA);
    diagram.fillStyle = "#f3a08432";
    diagram.fill(circleB);

    for (const region of regions) {
      diagram.save();
      diagram.clip(region & aOnly ? circleA : outsideA, "evenodd");
      diagram.clip(region & bOnly ? circleB : outsideB, "evenodd");
      diagram.fillStyle = "#ffd883";
      diagram.fill(box);
      diagram.restore();
    }

    diagram.lineWidth = 1.6;
    diagram.strokeStyle = "#5b776d";
    diagram.stroke(box);
    diagram.lineWidth = 2.1;
    diagram.strokeStyle = "#0b6c61";
    diagram.stroke(circleA);
    diagram.strokeStyle = "#a9412f";
    diagram.setLineDash([6, 4]);
    diagram.stroke(circleB);
    diagram.setLineDash([]);
  }

  const vennBoard = byId("venn-board");
  const selectedNumber = byId("selected-number");
  const toggleA = byId("toggle-a");
  const toggleB = byId("toggle-b");
  const overflowNote = byId("venn-overflow-note");
  const vennResult = byId("venn-result");
  const operationDescription = byId("operation-description");
  const universeRoster = byId("universe-roster");
  const universeOptions = byId("universe-options");
  const rosterA = byId("roster-a");
  const rosterB = byId("roster-b");
  const subsetResult = byId("subset-result");
  const inclusionCount = byId("inclusion-count");
  const editStatus = byId("set-edit-status");
  const editors = [...document.querySelectorAll("[data-set]")].map(form => ({
    form,
    name: form.dataset.set.toUpperCase(),
    mask: form.dataset.set === "a" ? aOnly : bOnly,
    input: form.elements.element,
    options: form.elements.member,
    remove: form.querySelector(".remove-member"),
    clear: form.querySelector(".clear-set")
  }));
  const operationRadios = [...document.querySelectorAll('input[name="operation"]')];
  let membership = new Map(initialMembership);
  let selectedElement = membership.keys().next().value;
  let operation = operations[operationRadios.find(radio => radio.checked).value];

  const tokens = new Map();
  const overflowBadges = regionNames.map(() => {
    const badge = document.createElement("span");
    badge.className = "venn-overflow";
    badge.setAttribute("role", "img");
    badge.hidden = true;
    vennBoard.append(badge);
    return badge;
  });

  function getToken(element) {
    if (tokens.has(element)) return tokens.get(element);

    const button = document.createElement("button");
    button.type = "button";
    button.className = "venn-token";
    const label = document.createElement("span");
    label.textContent = element;
    button.append(label);
    button.addEventListener("click", () => {
      selectedElement = element;
      renderSelection();
    });
    tokens.set(element, button);
    vennBoard.append(button);
    return button;
  }

  function placeToken(token, region, slot) {
    const x = region === outside ? 98 + 44 * slot : regionColumns[region][slot % 2];
    const y = region === outside ? 32 : 119 + 44 * Math.floor(slot / 2);
    token.style.left = `${100 * x / diagramWidth}%`;
    token.style.top = `${100 * y / diagramHeight}%`;
  }

  function renderSelection() {
    const region = membership.get(selectedElement);
    selectedNumber.textContent = region === undefined ? "Choose an element" : `Edit ${selectedElement}`;
    toggleA.disabled = toggleB.disabled = region === undefined;
    toggleA.setAttribute("aria-pressed", Boolean(region & aOnly));
    toggleB.setAttribute("aria-pressed", Boolean(region & bOnly));
    tokens.forEach((token, element) => token.setAttribute("aria-pressed", element === selectedElement));
  }

  function roster(values) {
    const labels = values.map(value => /[,{}"\\]/.test(value) ? JSON.stringify(value) : value);
    return labels.length ? `{${labels.join(", ")}}` : "∅";
  }

  function makeOptions(values) {
    const fragment = document.createDocumentFragment();
    for (const value of values) fragment.append(new Option(value, value));
    return fragment;
  }

  function renderEditors(elements, sets) {
    universeOptions.replaceChildren(makeOptions(elements));
    for (const [index, editor] of editors.entries()) {
      const values = sets[index];
      const previous = editor.options.value;
      const empty = values.length === 0;
      editor.options.replaceChildren(makeOptions(values));
      if (empty) editor.options.add(new Option("Set is empty", ""));
      if (values.includes(previous)) editor.options.value = previous;
      editor.options.disabled = editor.remove.disabled = editor.clear.disabled = empty;
    }
  }

  function renderVenn() {
    const regionCounts = [0, 0, 0, 0];
    for (const region of membership.values()) regionCounts[region] += 1;
    const slotsUsed = [0, 0, 0, 0];
    const visibleElements = new Set();
    const setA = [];
    const setB = [];
    const result = [];

    for (const [element, region] of membership) {
      const slot = slotsUsed[region]++;
      const visibleSlots = regionCounts[region] > regionCapacity ? regionCapacity - 1 : regionCapacity;
      const inResult = operation.regions.includes(region);

      if (slot < visibleSlots) {
        const token = getToken(element);
        const description = `${element}, ${regionNames[region]}`;
        placeToken(token, region, slot);
        token.classList.toggle("is-in-result", inResult);
        token.setAttribute("aria-label", description);
        token.title = description;
        visibleElements.add(element);
      }

      if (region & aOnly) setA.push(element);
      if (region & bOnly) setB.push(element);
      if (inResult) result.push(element);
    }
    for (const [element, token] of tokens) {
      if (visibleElements.has(element)) continue;
      token.remove();
      tokens.delete(element);
    }
    overflowBadges.forEach((badge, region) => {
      badge.hidden = regionCounts[region] <= regionCapacity;
      if (badge.hidden) return;
      const extra = regionCounts[region] - (regionCapacity - 1);
      const description = `${extra} more elements ${regionNames[region]}`;
      badge.textContent = extra <= 99 ? `+${extra}` : "…";
      badge.classList.toggle("is-in-result", operation.regions.includes(region));
      badge.setAttribute("aria-label", description);
      badge.title = description;
      placeToken(badge, region, regionCapacity - 1);
    });
    overflowNote.hidden = overflowBadges.every(badge => badge.hidden);

    universeRoster.textContent = `U = ${roster([...membership.keys()])}`;
    vennResult.textContent = `${operation.symbol} = ${roster(result)}`;
    operationDescription.textContent = operation.rule;
    rosterA.textContent = roster(setA);
    rosterB.textContent = roster(setB);
    subsetResult.textContent = regionCounts[aOnly] ? "No. A ⊈ B." : "Yes. A ⊆ B.";
    const unionCount = membership.size - regionCounts[outside];
    const example = `|A ∪ B| = ${setA.length} + ${setB.length} − ${regionCounts[both]} = ${unionCount}`;
    if (inclusionCount.value !== example) inclusionCount.value = example;
    renderEditors(membership.keys(), [setA, setB]);
    drawVenn(operation.regions);
    renderSelection();
  }

  toggleA.addEventListener("click", () => {
    membership.set(selectedElement, membership.get(selectedElement) ^ aOnly);
    renderVenn();
  });
  toggleB.addEventListener("click", () => {
    membership.set(selectedElement, membership.get(selectedElement) ^ bOnly);
    renderVenn();
  });
  byId("reset-sets").addEventListener("click", () => {
    membership = new Map(initialMembership);
    selectedElement = membership.keys().next().value;
    editors.forEach(editor => editor.form.reset());
    editStatus.textContent = "The example sets and universe were restored.";
    renderVenn();
  });
  byId("start-empty").addEventListener("click", () => {
    membership.clear();
    selectedElement = undefined;
    editors.forEach(editor => editor.form.reset());
    editStatus.textContent = "Sets A and B and the universe are empty.";
    renderVenn();
    editors[0].input.focus();
  });

  for (const editor of editors) {
    editor.form.addEventListener("submit", event => {
      event.preventDefault();
      const element = editor.input.value.trim();
      if (!element) {
        editStatus.textContent = "Enter an element to add.";
        editor.input.focus();
        return;
      }
      const region = membership.get(element) ?? outside;
      if (region & editor.mask) {
        editStatus.textContent = `“${element}” is already in set ${editor.name}.`;
        editor.input.focus();
        return;
      }
      membership.set(element, region | editor.mask);
      selectedElement = element;
      editor.input.value = "";
      editStatus.textContent = `Added “${element}” to set ${editor.name}.`;
      renderVenn();
      editor.input.focus();
    });
    editor.remove.addEventListener("click", () => {
      const element = editor.options.value;
      membership.set(element, membership.get(element) & ~editor.mask);
      selectedElement = element;
      editStatus.textContent = `Removed “${element}” from set ${editor.name}. It is still in U.`;
      renderVenn();
      if (editor.remove.disabled) editor.input.focus();
    });
    editor.clear.addEventListener("click", () => {
      for (const [element, region] of membership) membership.set(element, region & ~editor.mask);
      editStatus.textContent = `Set ${editor.name} is empty. Its elements are still in U.`;
      renderVenn();
      editor.input.focus();
    });
  }
  for (const radio of operationRadios) {
    radio.addEventListener("change", () => {
      operation = operations[radio.value];
      renderVenn();
    });
  }
  for (const shortcut of document.querySelectorAll("[data-venn-operation]")) {
    const radio = operationRadios.find(option => option.value === shortcut.dataset.vennOperation);
    shortcut.addEventListener("click", () => {
      radio.click();
      vennBoard.scrollIntoView({ block: "start" });
      radio.focus({ preventScroll: true });
    });
    shortcut.hidden = false;
  }

  const minimum = -4;
  const maximum = 4;
  const leftValue = byId("left-value");
  const rightValue = byId("right-value");
  const leftIncluded = byId("left-included");
  const rightIncluded = byId("right-included");
  const ticks = byId("number-ticks");
  const segment = byId("interval-segment");
  const leftDot = byId("left-dot");
  const rightDot = byId("right-dot");
  const intervalResult = byId("interval-result");
  const intervalDescription = byId("interval-description");
  const position = (value) => 100 * (value - minimum) / (maximum - minimum);
  const formatNumber = (value) => String(value).replace("-", "−");

  for (let value = minimum; value <= maximum; value += 1) {
    leftValue.add(new Option(formatNumber(value), value));
    rightValue.add(new Option(formatNumber(value), value));
    const tick = document.createElement("span");
    tick.className = "number-tick";
    tick.textContent = formatNumber(value);
    tick.style.left = `${position(value)}%`;
    ticks.append(tick);
  }
  leftValue.value = -2;
  rightValue.value = 3;

  function renderInterval() {
    const left = Number(leftValue.value);
    const right = Number(rightValue.value);
    const includeLeft = leftIncluded.checked;
    const includeRight = rightIncluded.checked;
    const sameEndpoint = left === right;
    const hasPoint = includeLeft && includeRight;

    for (const option of leftValue.options) option.disabled = Number(option.value) > right;
    for (const option of rightValue.options) option.disabled = Number(option.value) < left;

    leftDot.style.left = `${position(left)}%`;
    rightDot.style.left = `${position(right)}%`;
    leftDot.classList.toggle("is-included", includeLeft);
    rightDot.classList.toggle("is-included", includeRight);
    segment.style.left = `${position(left)}%`;
    segment.style.width = `${position(right) - position(left)}%`;
    segment.hidden = sameEndpoint;
    leftDot.hidden = sameEndpoint && !hasPoint;
    rightDot.hidden = sameEndpoint;

    const leftLabel = formatNumber(left);
    const rightLabel = formatNumber(right);
    const interval = `${includeLeft ? "[" : "("}${leftLabel}, ${rightLabel}${includeRight ? "]" : ")"}`;
    intervalResult.textContent = interval;
    if (sameEndpoint) {
      intervalDescription.textContent = hasPoint ? `Only x = ${leftLabel}.` : "∅, the empty set.";
    } else {
      intervalDescription.textContent = `${leftLabel} ${includeLeft ? "≤" : "<"} x ${includeRight ? "≤" : "<"} ${rightLabel}, for real x.`;
    }
  }

  for (const control of [leftValue, rightValue, leftIncluded, rightIncluded]) {
    control.addEventListener("change", renderInterval);
  }

  renderVenn();
  renderInterval();
  byId("venn-lab").hidden = false;
  byId("build-sets").hidden = false;
  byId("build-sets-link").hidden = false;
  byId("inclusion-example").hidden = false;
  byId("interval-lab").hidden = false;
})();
