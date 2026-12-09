(() => {
  "use strict";

  const byId = id => document.getElementById(id);
  const rabbitHops = byId("rabbit-hops");
  const rabbitNext = byId("rabbit-next");
  const rabbitTrack = byId("rabbit-track");
  const rabbitMarker = byId("rabbit-marker");
  const rabbitPastArcs = byId("rabbit-past-arcs");
  const rabbitLatestArc = byId("rabbit-latest-arc");
  const rabbitScaleStart = byId("rabbit-scale-start");
  const rabbitScaleMid = byId("rabbit-scale-mid");
  const rabbitAnnouncement = byId("rabbit-announcement");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let rabbitFlight;
  const seriesDerivation = byId("rabbit-derivation");
  const seriesNext = byId("series-next");
  const seriesStatus = byId("series-status");
  const seriesSteps = [
    "Write the partial sum",
    "Align half the partial sum",
    "Subtract the rows and cancel matching terms",
    "Solve for the partial sum"
  ];
  let seriesStep = 0;
  const toleranceForm = byId("tolerance-form");
  const toleranceInput = byId("rabbit-tolerance");
  const toleranceAnswer = byId("tolerance-answer");
  const toleranceCheck = byId("tolerance-check");
  const polygonDoublings = byId("polygon-sides");
  const polygonRadius = byId("polygon-radius");
  const polygonDouble = byId("polygon-double");
  const polygonAnnouncement = byId("polygon-announcement");
  const polygonCanvas = byId("polygon-canvas");
  const context = polygonCanvas.getContext("2d");
  const formatMetres = value => `${value.toFixed(6)} m`;
  const integrationFunction = byId("integration-function");
  const integrationBins = byId("integration-bins");
  const integrationDouble = byId("integration-double");
  const integrationFunctions = {
    square: { value: x => x * x, area: 1 / 3, exact: "third" },
    line: { value: x => 1 - x, area: 1 / 2, exact: "half" },
    valley: { value: x => (2 * x - 1) ** 2, minimumAt: 0.5, area: 1 / 3, exact: "third" },
    sine: { value: x => x === 1 ? 0 : Math.sin(Math.PI * x), area: 2 / Math.PI, exact: "sine" },
    constant: { value: () => 0.5, area: 1 / 2, exact: "half" }
  };
  let mathReady = false;

  function mathPart(tex, plainText) {
    const span = document.createElement("span");
    if (mathReady) {
      span.append(window.MathJax.tex2svg(tex, { display: false }));
    } else {
      span.dataset.pendingTex = tex;
      span.textContent = plainText;
    }
    return span;
  }

  window.addEventListener("load", () => {
    window.MathJax?.startup?.promise?.then(() => {
      mathReady = true;
      for (const span of document.querySelectorAll("[data-pending-tex]")) {
        span.replaceWith(mathPart(span.dataset.pendingTex, span.textContent));
      }
    });
  });

  function rabbitGap(hops) {
    return 2 ** (1 - hops);
  }

  function rabbitPosition(hops, scaleWidth) {
    return 100 * (1 - rabbitGap(hops) / scaleWidth);
  }

  function renderRabbitArcs(hops, firstVisibleHop, scaleWidth, animateHop) {
    const arcs = Array.from({ length: hops - firstVisibleHop }, (_, i) => {
      const hop = firstVisibleHop + i;
      const start = rabbitPosition(hop, scaleWidth);
      const end = rabbitPosition(hop + 1, scaleWidth);
      const rise = end - start;
      // The quadratic arc starts and ends at ground level and peaks halfway through the hop.
      const path = `M ${start} 0 Q ${(start + end) / 2} ${-2 * rise} ${end} 0`;
      return { start, end, rise, path };
    });
    const latest = arcs.pop();
    rabbitPastArcs.setAttribute("d", arcs.map(arc => arc.path).join(" "));
    rabbitLatestArc.setAttribute("d", latest?.path ?? "");

    rabbitFlight?.cancel();
    if (!animateHop || reducedMotion.matches || !latest) return;

    const { start, end, rise } = latest;
    const frames = Array.from({ length: 25 }, (_, i) => {
      const t = i / 24;
      return {
        left: `${start + (end - start) * t}%`,
        top: `calc(var(--rabbit-ground) - ${4 * rise * t * (1 - t)}px)`
      };
    });
    rabbitFlight = rabbitMarker.animate(frames, { duration: 460 });
  }

  function exactMetres(distance, power) {
    return `${distance.toFixed(Math.max(0, -power))} m`;
  }

  function renderRabbit(announce = false, animateHop = false) {
    const n = rabbitHops.valueAsNumber;
    const gap = rabbitGap(n);
    const travelled = exactMetres(2 - gap, 1 - n);
    const remaining = exactMetres(gap, 1 - n);
    // Reframe every three hops after the initial view, with earlier arcs visible for comparison.
    const firstVisibleHop = Math.max(0, 3 * Math.floor((n - 1) / 3) - 1);
    const scaleWidth = rabbitGap(firstVisibleHop);
    const tickPlaces = Math.max(0, 1 + Math.ceil(-Math.log10(scaleWidth / 2)));
    for (const [tick, position] of [[rabbitScaleStart, 2 - scaleWidth], [rabbitScaleMid, 2 - scaleWidth / 2]]) {
      const shown = Number(position.toFixed(tickPlaces));
      tick.textContent = `${shown === position ? "" : "≈ "}${shown} m`;
      tick.title = `${position} m`;
    }
    rabbitTrack.style.setProperty("--progress", `${rabbitPosition(n, scaleWidth)}%`);
    renderRabbitArcs(n, firstVisibleHop, scaleWidth, animateHop);
    byId("rabbit-hops-value").value = n;
    // Each hop covers the same distance that is left immediately afterward.
    byId("rabbit-last-hop").textContent = n ? remaining : "—";
    byId("rabbit-distance").textContent = travelled;
    byId("rabbit-gap").textContent = remaining;
    rabbitNext.disabled = n >= Number(rabbitHops.max);
    if (announce) rabbitAnnouncement.textContent = `${n} hops. Distance travelled ${travelled}. Distance left ${remaining}.`;
  }

  function renderSeriesStep() {
    const stepNumber = seriesStep + 1;
    seriesDerivation.dataset.step = stepNumber;
    seriesStatus.textContent = `Step ${stepNumber} of ${seriesSteps.length} · ${seriesSteps[seriesStep]}`;
    seriesNext.textContent = stepNumber === seriesSteps.length ? "Replay steps" : "Next step";
  }

  function minimumHops(value) {
    const match = /^\+?(?:(\d+)(?:\.(\d*))?|\.(\d+))(?:e([+-]?\d+))?$/i.exec(value.trim().replaceAll("−", "-"));
    if (!match) throw new Error("Enter a positive decimal or use scientific notation such as 1e−6.");

    const fraction = match[2] ?? match[3] ?? "";
    const digits = ((match[1] ?? "") + fraction).replace(/^0+/, "");
    if (!digits) throw new Error("A zero gap takes infinitely many hops. Enter a positive tolerance.");

    const significant = digits.replace(/0+$/, "");
    const scale = BigInt(fraction.length - (digits.length - significant.length)) - BigInt(match[4] ?? "0");
    // Values of at least 10 already exceed the initial gap, even with a large positive exponent.
    if (BigInt(significant.length) - scale > 1n) return 0;
    if (scale > 1_000_000n) throw new Error("Use a tolerance with at most 1,000,000 decimal places for an exact calculation.");

    const numerator = BigInt(significant);
    const denominator = 10n ** scale;
    if (numerator > 2n * denominator) return 0;

    // For n ≥ 1, 2^(n−1) must exceed the integer part of 1/ε.
    const quotient = denominator / numerator;
    return 1 + (quotient === 0n ? 0 : quotient.toString(2).length);
  }

  function describeGap(hops) {
    const power = 1 - hops;
    if (hops <= 20) return exactMetres(rabbitGap(hops), power);
    return mathPart(`\\frac{1}{2^{${hops - 1}}}\\,\\mathrm{m}`, `1/2^(${hops - 1}) m`);
  }

  function showTolerance() {
    try {
      const hops = minimumHops(toleranceInput.value);
      toleranceInput.removeAttribute("aria-invalid");
      toleranceAnswer.textContent = `${hops.toLocaleString()} ${hops === 1 ? "hop" : "hops"} needed`;
      if (hops) {
        toleranceCheck.replaceChildren("The resulting gap is ", describeGap(hops), ", less than ε. One hop earlier, the gap is ", describeGap(hops - 1), ", at least ε.");
      } else {
        toleranceCheck.textContent = "The starting gap of 2 m is already less than ε.";
      }
    } catch (error) {
      toleranceInput.setAttribute("aria-invalid", "true");
      toleranceAnswer.textContent = "Check the tolerance";
      toleranceCheck.textContent = error.message;
    }
  }

  function polygonSide(sides, radius) {
    if (sides === 4) return radius * Math.SQRT2;
    if (sides % 2 === 0) {
      const previous = polygonSide(sides / 2, radius);
      const apothem = Math.sqrt(radius ** 2 - (previous / 2) ** 2);
      // Rationalize r - h to avoid subtracting nearly equal lengths for small chords.
      return previous * Math.sqrt(radius / (2 * (radius + apothem)));
    }
    return 2 * radius * Math.sin(Math.PI / sides);
  }

  function drawPolygon(sides) {
    if (!context) return;
    const center = polygonCanvas.width / 2;
    const radius = center - 24;
    const vertices = Array.from({ length: sides }, (_, index) => {
      // A is the upper-left square vertex at every stage. Doubling inserts the odd-indexed vertices.
      const angle = 2 * Math.PI * index / sides - 3 * Math.PI / 4;
      return [center + radius * Math.cos(angle), center + radius * Math.sin(angle)];
    });
    const color = getComputedStyle(polygonCanvas);
    const polygonColor = color.getPropertyValue("--polygon-line").trim();
    const circleColor = color.getPropertyValue("--circle-line").trim();
    context.clearRect(0, 0, polygonCanvas.width, polygonCanvas.height);

    context.beginPath();
    context.moveTo(...vertices[0]);
    for (const point of vertices.slice(1)) context.lineTo(...point);
    context.closePath();
    context.fillStyle = color.getPropertyValue("--polygon-fill").trim();
    context.fill();
    context.strokeStyle = polygonColor;
    context.lineWidth = 2.6;
    context.stroke();

    if (sides > 4) {
      context.beginPath();
      context.moveTo(...vertices[0]);
      for (let i = 2; i < sides; i += 2) context.lineTo(...vertices[i]);
      context.closePath();
      context.strokeStyle = color.getPropertyValue("--previous-polygon").trim();
      context.lineWidth = 2;
      context.setLineDash([5, 5]);
      context.stroke();
      context.setLineDash([]);
    }

    context.beginPath();
    context.arc(center, center, radius, 0, 2 * Math.PI);
    context.strokeStyle = circleColor;
    context.lineWidth = 1.8;
    context.setLineDash([6, 5]);
    context.stroke();
    context.setLineDash([]);

    if (sides <= 24) {
      context.fillStyle = polygonColor;
      for (const [x, y] of vertices) {
        context.beginPath();
        context.arc(x, y, 3, 0, 2 * Math.PI);
        context.fill();
      }
    }
  }

  function renderPolygon(announce = false) {
    const doublingStep = polygonDoublings.valueAsNumber;
    const n = 4 * 2 ** doublingStep;
    const r = polygonRadius.valueAsNumber;
    const side = polygonSide(n, r);
    const perimeter = n * side;
    const circumference = 2 * Math.PI * r;
    const gap = formatMetres(circumference - perimeter);
    byId("polygon-sides-value").value = n;
    byId("polygon-previous-key").hidden = n === 4;
    byId("polygon-previous-name").textContent = `Previous (${n / 2} sides)`;
    polygonDoublings.setAttribute("aria-valuetext", `${n} sides`);
    byId("polygon-radius-value").value = r;
    byId("polygon-side").textContent = formatMetres(side);
    byId("polygon-perimeter").textContent = formatMetres(perimeter);
    byId("circle-perimeter").textContent = formatMetres(circumference);
    byId("polygon-gap").textContent = gap;
    polygonDouble.disabled = doublingStep >= Number(polygonDoublings.max);
    drawPolygon(n);
    if (announce) polygonAnnouncement.textContent = `${n} sides, radius ${r} metres. Polygon perimeter ${formatMetres(perimeter)}. Perimeter gap ${gap}.`;
  }

  function lowerHeights(model, count) {
    return Array.from({ length: count }, (_, i) => {
      const left = i / count;
      const right = (i + 1) / count;
      if (model.minimumAt > left && model.minimumAt < right) return model.value(model.minimumAt);
      return Math.min(model.value(left), model.value(right));
    });
  }

  function drawIntegration(model, heights) {
    const count = heights.length;
    // Include every bin boundary and the midpoint so the curve meets the rectangles at their true heights.
    const steps = 2 * count * Math.ceil(96 / count);
    const points = Array.from({ length: steps + 1 }, (_, i) => `${i / steps} ${model.value(i / steps)}`);
    const curve = "M" + points.join(" L");
    byId("integration-curve").setAttribute("d", curve);
    byId("integration-region").setAttribute("d", curve + " L1 0 H0 Z");

    const ticks = ["M0 0v-.022"];
    const rectangles = heights.map((height, i) => {
      const rect = document.createElementNS("http://www.w3.org/2000/svg", "rect");
      rect.setAttribute("x", i / count);
      rect.setAttribute("y", 0);
      rect.setAttribute("width", 1 / count);
      rect.setAttribute("height", height);
      ticks.push(`M${(i + 1) / count} 0v-.022`);
      if (height === 0) ticks.push(`M${i / count} 0H${(i + 1) / count}`);
      return rect;
    });
    byId("integration-rectangles").replaceChildren(...rectangles);
    byId("integration-bin-edges").setAttribute("d", ticks.join(" "));
  }

  const decimal = value => String(Number(value.toFixed(6)));
  const isRounded = value => Math.abs(Number(decimal(value)) - value) > 4 * Number.EPSILON;

  function showIntegrationSum(heights, lowerArea) {
    const count = heights.length;
    const terms = count <= 5 ? heights : [heights[0], heights[1], null, heights[count - 1]];
    const roundedHeights = terms.some(value => value !== null && isRounded(value));
    const firstSign = roundedHeights ? "≈" : "=";
    const lastSign = roundedHeights || isRounded(lowerArea) ? "≈" : "=";
    const widthTex = count === 1 ? "1" : `\\dfrac{1}{${count}}`;
    const widthText = count === 1 ? "1" : `1/${count}`;
    const texSign = sign => sign === "=" ? "=" : "\\approx";
    const textTerms = terms.map(value => value === null ? "…" : decimal(value));
    const parts = textTerms.map((term, i) => {
      const start = i === 0 ? `L_{${count}}${texSign(firstSign)}${widthTex}\\,(` : "{}+";
      const textStart = i === 0 ? `L(${count}) ${firstSign} ${widthText} × (` : "+ ";
      const end = i === terms.length - 1 ? ")" : "";
      return mathPart(start + (term === "…" ? "\\cdots" : term) + end, textStart + term + end);
    });
    parts.push(mathPart(`{}${texSign(lastSign)}${decimal(lowerArea)}`, `${lastSign} ${decimal(lowerArea)}`));
    const sum = byId("integration-sum");
    sum.setAttribute("aria-label", `Lower sum for ${count} bins ${firstSign} ${widthText} times (${textTerms.join(" + ")}) ${lastSign} ${decimal(lowerArea)}`);
    sum.replaceChildren(...parts);
  }

  function renderIntegration(announce = false) {
    const model = integrationFunctions[integrationFunction.value];
    const count = integrationBins.valueAsNumber;
    const heights = lowerHeights(model, count);
    const lowerArea = heights.reduce((sum, height) => sum + height, 0) / count;
    const gap = model.area - lowerArea;
    byId("integration-count").value = count;
    integrationDouble.disabled = 2 * count > Number(integrationBins.max);
    drawIntegration(model, heights);
    byId("integration-lower").textContent = decimal(lowerArea);
    byId("integration-gap").textContent = decimal(gap);
    for (const expression of document.querySelectorAll("[data-integral]")) {
      expression.hidden = expression.dataset.integral !== model.exact;
    }
    byId("integration-exact-decimal").textContent = `${isRounded(model.area) ? "≈" : "="} ${decimal(model.area)}`;
    showIntegrationSum(heights, lowerArea);
    const description = `${integrationFunction.selectedOptions[0].textContent} on [0, 1]. ${count} equal-width ${count === 1 ? "bin" : "bins"}. Rectangle area ${decimal(lowerArea)}. Uncovered area ${decimal(gap)} square units.`;
    byId("integration-graph-desc").textContent = description;
    if (announce) byId("integration-announcement").textContent = description;
  }

  function revealLinkedLesson() {
    const target = byId(window.location.hash.slice(1));
    const lesson = target?.closest("details.lesson-card");
    if (!lesson) return;
    lesson.open = true;
    const panel = target.closest(".polygon-panel");
    if (panel) showPolygonStage(panels.indexOf(panel));
    target.scrollIntoView();
  }

  rabbitHops.addEventListener("input", () => renderRabbit());
  rabbitHops.addEventListener("change", () => renderRabbit(true));
  rabbitNext.addEventListener("click", () => {
    rabbitHops.stepUp();
    renderRabbit(true, true);
  });
  byId("rabbit-reset").addEventListener("click", () => {
    rabbitHops.value = rabbitHops.defaultValue;
    renderRabbit(true);
  });
  reducedMotion.addEventListener("change", () => rabbitFlight?.cancel());
  seriesNext.addEventListener("click", () => {
    seriesStep = (seriesStep + 1) % seriesSteps.length;
    renderSeriesStep();
  });
  toleranceForm.addEventListener("submit", event => {
    event.preventDefault();
    showTolerance();
  });
  const panels = [...byId("polygon-panels").children];
  let polygonStage = 0;
  function showPolygonStage(index) {
    polygonStage = index;
    panels.forEach((panel, i) => { panel.hidden = i !== index; });
    byId("polygon-prev").disabled = index === 0;
    byId("polygon-next").disabled = index === panels.length - 1;
    byId("polygon-stage-status").textContent = `Step ${index + 1} of ${panels.length}`;
  }
  byId("polygon-prev").addEventListener("click", () => showPolygonStage(polygonStage - 1));
  byId("polygon-next").addEventListener("click", () => showPolygonStage(polygonStage + 1));
  showPolygonStage(0);
  byId("polygon-nav").hidden = false;

  for (const input of [polygonDoublings, polygonRadius]) {
    input.addEventListener("input", () => renderPolygon());
    input.addEventListener("change", () => renderPolygon(true));
  }
  polygonDouble.addEventListener("click", () => {
    polygonDoublings.stepUp();
    renderPolygon(true);
  });
  byId("polygon-reset").addEventListener("click", () => {
    polygonDoublings.value = polygonDoublings.defaultValue;
    polygonRadius.value = polygonRadius.defaultValue;
    renderPolygon(true);
  });
  window.matchMedia("(forced-colors: active)").addEventListener("change", () => renderPolygon());
  integrationFunction.addEventListener("change", () => renderIntegration(true));
  integrationBins.addEventListener("input", () => renderIntegration());
  integrationBins.addEventListener("change", () => renderIntegration(true));
  integrationDouble.addEventListener("click", () => {
    integrationBins.value = integrationBins.valueAsNumber * 2;
    renderIntegration(true);
  });
  window.addEventListener("hashchange", revealLinkedLesson);

  byId("rabbit-lab").hidden = false;
  byId("series-controls").hidden = false;
  toleranceForm.hidden = false;
  byId("polygon-lab").hidden = false;
  byId("integration-lab").hidden = false;
  renderRabbit();
  renderSeriesStep();
  showTolerance();
  renderPolygon();
  renderIntegration();
  revealLinkedLesson();
})();
