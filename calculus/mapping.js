(() => {
  "use strict";

  const lab = document.getElementById("mapping-lab");
  const inputs = [...lab.querySelectorAll("[data-mapping-input]")].map(button => ({
    button,
    value: button.dataset.mappingInput,
    targets: new Set()
  }));
  const outputs = [...lab.querySelectorAll("[data-mapping-output]")].map(button => ({
    button,
    value: button.dataset.mappingOutput,
    status: button.querySelector("small")
  }));
  const canvas = lab.querySelector("canvas");
  const context = canvas.getContext("2d");
  const selection = lab.querySelector("#mapping-selection");
  const verdict = lab.querySelector("#mapping-verdict");
  const functionResult = lab.querySelector("#mapping-function");
  const reason = lab.querySelector("#mapping-reason");
  const domain = lab.querySelector("#mapping-domain");
  const range = lab.querySelector("#mapping-range");
  const relation = lab.querySelector("#mapping-pairs");
  const example = [["1", "a"], ["2", "a"], ["3", "c"]];
  let selectedInput = inputs[0];

  const roster = values => values.length ? `{${values.join(", ")}}` : "∅";
  lab.querySelector("#mapping-codomain").textContent = roster(outputs.map(output => output.value));

  function drawArrows() {
    if (!context) return;
    const bounds = canvas.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const density = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(bounds.width * density);
    canvas.height = Math.round(bounds.height * density);
    context.setTransform(canvas.width / bounds.width, 0, 0, canvas.height / bounds.height, 0, 0);

    const palette = getComputedStyle(canvas);
    const centerY = rect => rect.top - bounds.top + rect.height / 2;
    const starts = inputs.map(input => input.button.getBoundingClientRect());
    const ends = outputs.map(output => output.button.getBoundingClientRect());
    const drawingOrder = [...inputs.filter(input => input !== selectedInput), selectedInput];

    for (const input of drawingOrder) {
      const inputIndex = inputs.indexOf(input);
      const start = starts[inputIndex];
      const active = input === selectedInput;
      context.strokeStyle = palette.getPropertyValue(active ? "--mapping-active-arrow" : "--mapping-arrow").trim();
      context.fillStyle = context.strokeStyle;
      context.lineWidth = active ? 2.8 : 1.8;
      context.lineCap = "round";

      outputs.forEach((output, outputIndex) => {
        if (!input.targets.has(output.value)) return;
        const end = ends[outputIndex];
        const x1 = start.right - bounds.left + 4;
        const y1 = centerY(start) + (outputIndex - (outputs.length - 1) / 2) * 5;
        const x2 = end.left - bounds.left - 4;
        const y2 = centerY(end) + (inputIndex - (inputs.length - 1) / 2) * 6;
        const bend = (x2 - x1) * 0.44;
        const headLength = active ? 9 : 7;
        const headWidth = active ? 4.5 : 3.5;
        context.beginPath();
        context.moveTo(x1, y1);
        context.bezierCurveTo(x1 + bend, y1, x2 - bend, y2, x2 - headLength + 1, y2);
        context.stroke();
        context.beginPath();
        context.moveTo(x2, y2);
        context.lineTo(x2 - headLength, y2 - headWidth);
        context.lineTo(x2 - headLength, y2 + headWidth);
        context.closePath();
        context.fill();
      });
    }
  }

  function render() {
    const missing = [];
    const multiple = [];
    const domainValues = [];
    const usedOutputs = new Set();
    const pairs = [];

    selection.textContent = selectedInput.value;
    for (const input of inputs) {
      input.button.setAttribute("aria-pressed", String(input === selectedInput));
      if (input.targets.size === 0) missing.push(input.value);
      else domainValues.push(input.value);
      if (input.targets.size > 1) multiple.push(input.value);

      for (const output of outputs) {
        if (!input.targets.has(output.value)) continue;
        usedOutputs.add(output.value);
        pairs.push(`(${input.value}, ${output.value})`);
      }
    }
    for (const output of outputs) {
      const connected = selectedInput.targets.has(output.value);
      output.button.setAttribute("aria-pressed", String(connected));
      output.status.textContent = connected ? "Connected" : usedOutputs.has(output.value) ? "Reached" : "Unused";
    }

    domain.textContent = roster(domainValues);
    range.textContent = roster(outputs.filter(output => usedOutputs.has(output.value)).map(output => output.value));
    relation.textContent = roster(pairs);
    const isFunction = missing.length === 0 && multiple.length === 0;
    const problems = [];
    if (missing.length) problems.push(`No output for ${missing.join(", ")}.`);
    if (multiple.length) problems.push(`More than one output for ${multiple.join(", ")}.`);
    const title = isFunction ? "Function from A to B" : "Relation from A to B only";
    const explanation = isFunction ? "Every input has exactly one output." : problems.join(" ");
    if (functionResult.textContent !== title) functionResult.textContent = title;
    if (reason.textContent !== explanation) reason.textContent = explanation;
    verdict.dataset.function = String(isFunction);
    drawArrows();
  }

  function clearArrows() {
    inputs.forEach(input => input.targets.clear());
  }

  function restoreExample() {
    clearArrows();
    for (const [value, output] of example) inputs.find(input => input.value === value).targets.add(output);
    selectedInput = inputs[0];
    render();
  }

  for (const input of inputs) {
    input.button.addEventListener("click", () => {
      selectedInput = input;
      render();
    });
  }
  for (const output of outputs) {
    output.button.addEventListener("click", () => {
      if (!selectedInput.targets.delete(output.value)) selectedInput.targets.add(output.value);
      render();
    });
  }
  lab.querySelector("#mapping-reset").addEventListener("click", restoreExample);
  lab.querySelector("#mapping-clear").addEventListener("click", () => {
    clearArrows();
    render();
  });

  lab.hidden = false;
  restoreExample();
  if (context) new ResizeObserver(drawArrows).observe(canvas);
})();
