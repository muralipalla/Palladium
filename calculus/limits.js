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
    return `2^(${String(power).replace("-", "−")}) m`;
  }

  function showTolerance() {
    try {
      const hops = minimumHops(toleranceInput.value);
      toleranceInput.removeAttribute("aria-invalid");
      toleranceAnswer.textContent = `${hops.toLocaleString()} ${hops === 1 ? "hop" : "hops"} needed`;
      toleranceCheck.textContent = hops
        ? `The resulting gap is ${describeGap(hops)}, less than ε. One hop earlier, the gap is ${describeGap(hops - 1)}, at least ε.`
        : "The starting gap of 2 m is already less than ε.";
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
      const angle = 2 * Math.PI * index / sides - Math.PI / 2 - Math.PI / sides;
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

  function revealLinkedLesson() {
    const target = byId(window.location.hash.slice(1));
    const lesson = target?.closest("details.lesson-card");
    if (!lesson) return;
    lesson.open = true;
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
  window.addEventListener("hashchange", revealLinkedLesson);

  byId("rabbit-lab").hidden = false;
  byId("series-controls").hidden = false;
  toleranceForm.hidden = false;
  byId("polygon-lab").hidden = false;
  renderRabbit();
  renderSeriesStep();
  showTolerance();
  renderPolygon();
  revealLinkedLesson();
})();
