(() => {
  "use strict";

  const byId = id => document.getElementById(id);
  const number = value => String(Number(value.toFixed(5))).replace("-", "−");
  const offsetPoint = (anchor, h) => Math.round((anchor + h) * 100) / 100;
  const offsets = [2, 1, 0.5, 0.1, 0.01];
  const journeySeconds = 8;
  const roadMetres = 64;
  const motionLaws = {
    accelerating: { value: t => t * t, rate: t => 2 * t },
    steady: { value: t => 8 * t, rate: () => 8 },
    braking: { value: t => t * (16 - t), rate: t => 16 - 2 * t },
    returning: { value: t => 2 * t * (8 - t), rate: t => 16 - 4 * t, reversal: 4 }
  };
  const curves = {
    square: { value: x => x * x, rate: x => 2 * x, ticks: [0, 3, 6, 9] },
    sine: { value: Math.sin, rate: Math.cos, ticks: [-1, -0.5, 0, 0.5, 1] },
    corner: { value: Math.abs, rate: x => x === 0 ? null : Math.sign(x), ticks: [0, 1, 2, 3] }
  };

  function secantSlope(model, a, h) {
    return (model.value(offsetPoint(a, h)) - model.value(a)) / h;
  }

  function distanceTravelled(model, start, end) {
    const first = model.value(start);
    const last = model.value(end);
    if (start < model.reversal && model.reversal < end) {
      const farthest = model.value(model.reversal);
      return Math.abs(farthest - first) + Math.abs(last - farthest);
    }
    return Math.abs(last - first);
  }

  function measureJourney(model, t, h) {
    const other = offsetPoint(t, h);
    const start = Math.min(t, other);
    const end = Math.max(t, other);
    const distance = distanceTravelled(model, start, end);
    return { start, end, distance, velocity: secantSlope(model, t, h), speed: distance / Math.abs(h) };
  }

  function populateOffsets(select, widths, forward, backward, unit) {
    for (const sign of [1, -1]) {
      const side = sign === 1 ? forward : backward;
      const group = document.createElement("optgroup");
      group.label = side;
      for (const width of widths) {
        const signed = sign === 1 ? "+" + width : number(-width);
        group.append(new Option(`${signed}${unit} · ${side}`, sign * width));
      }
      select.append(group);
    }
  }

  function createSlopePlot(id, title, xLabel, yLabel, xTicks, defaultYTicks) {
    const svg = byId("slope-plot-template").content.firstElementChild.cloneNode(true);
    const get = selector => svg.querySelector(selector);
    const desc = get("desc");
    get("title").id = id + "-title";
    get("title").textContent = title;
    desc.id = id + "-desc";
    svg.setAttribute("aria-labelledby", id + "-title");
    svg.setAttribute("aria-describedby", desc.id);
    get("clipPath").id = id + "-clip";
    get(".slope-lines").setAttribute("clip-path", `url(#${id}-clip)`);
    get(".slope-x-label").textContent = xLabel;
    get(".slope-y-label").textContent = yLabel;
    byId(id).append(svg);

    const firstX = xTicks[0];
    const lastX = xTicks.at(-1);
    const px = x => 44 + 352 * (x - firstX) / (lastX - firstX);
    let model;
    let yTicks;
    const py = y => 184 - 160 * (y - yTicks[0]) / (yTicks.at(-1) - yTicks[0]);
    const point = (x, y) => `${px(x)} ${py(y)}`;
    const clockDot = get(".slope-clock-dot");
    const clockGuide = get(".slope-clock-guide");

    function tick(x, y, value, anchor) {
      const node = document.createElementNS(svg.namespaceURI, "text");
      node.setAttribute("x", x);
      node.setAttribute("y", y);
      node.setAttribute("text-anchor", anchor);
      node.textContent = number(value);
      return node;
    }

    function drawCurve(nextModel) {
      model = nextModel;
      yTicks = model.ticks || defaultYTicks;
      const verticals = xTicks.map(x => `M${px(x)} 24V184`);
      const horizontals = yTicks.map(y => `M44 ${py(y)}H396`);
      get(".slope-grid").setAttribute("d", [...verticals, ...horizontals].join(" "));
      get(".slope-axes").setAttribute("d", `M${px(0)} 24V184 M44 ${py(0)}H396`);
      get(".slope-ticks").replaceChildren(
        ...xTicks.map(x => tick(px(x), 205, x, "middle")),
        ...yTicks.map(y => tick(38, py(y) + 4, y, "end"))
      );
      const points = Array.from({ length: 241 }, (_, i) => {
        const x = firstX + (lastX - firstX) * i / 240;
        return point(x, model.value(x));
      });
      get(".slope-curve").setAttribute("d", "M" + points.join(" L"));
    }

    function label(node, text, x, y, side) {
      if (x < 68) side = 1;
      if (x > 368) side = -1;
      node.setAttribute("x", x + 8 * side);
      node.setAttribute("y", y < 41 ? y + 16 : y - 8);
      node.setAttribute("text-anchor", side === 1 ? "start" : "end");
      node.textContent = text;
    }

    function draw(nextModel, a, h, tangent) {
      if (model !== nextModel) drawCurve(nextModel);
      const b = offsetPoint(a, h);
      const p = model.value(a);
      const q = model.value(b);
      const slope = secantSlope(model, a, h);
      const line = m => `M${point(firstX, p + m * (firstX - a))} L${point(lastX, p + m * (lastX - a))}`;
      get(".slope-secant").setAttribute("d", line(slope));
      get(".slope-tangent").setAttribute("d", tangent === null ? "" : line(tangent));
      get(".slope-triangle").setAttribute("d", `M${point(a, p)} H${px(b)} V${py(q)}`);
      get(".slope-point-p").setAttribute("cx", px(a));
      get(".slope-point-p").setAttribute("cy", py(p));
      get(".slope-point-q").setAttribute("transform", `translate(${point(b, q)})`);
      const near = Math.hypot(px(b) - px(a), py(q) - py(p)) < 25;
      label(get(".slope-label-p"), near ? "P, Q" : "P", px(a), py(p), -Math.sign(h));
      label(get(".slope-label-q"), near ? "" : "Q", px(b), py(q), Math.sign(h));
      desc.textContent = `P (${number(a)}, ${number(p)}), Q (${number(b)}, ${number(q)}). Secant slope ${number(slope)}.`
        + (tangent === null ? "" : ` Tangent slope ${number(tangent)}.`);
    }

    function moveClock(t) {
      const y = model.value(t);
      clockGuide.setAttribute("d", `M${point(t, 0)}V${py(y)}`);
      clockDot.removeAttribute("hidden");
      clockDot.setAttribute("cx", px(t));
      clockDot.setAttribute("cy", py(y));
    }

    return { draw, moveClock };
  }

  const lawSelect = byId("motion-law");
  const timeInput = byId("motion-time");
  const timeOffset = byId("motion-offset");
  const pauseButton = byId("drive-pause");
  const driveStatus = byId("drive-status");
  const motionPlot = createSlopePlot("motion-plot", "Displacement against time", "Time (s)", "Displacement (m)", [0, 2, 4, 6, 8], [0, 16, 32, 48, 64]);
  populateOffsets(timeOffset, offsets, "later", "earlier", " s");
  let clockTime = 0;
  let playback = null;
  let frame = 0;

  function setClock(t) {
    clockTime = t;
    const model = motionLaws[lawSelect.value];
    const displacement = model.value(t);
    const velocity = model.rate(t);
    const speed = Math.abs(velocity);
    const car = byId("drive-car");
    car.style.left = `${100 * displacement / roadMetres}%`;
    car.classList.toggle("facing-left", velocity < 0);
    byId("drive-direction").textContent = velocity === 0 ? "Stopped" : velocity < 0 ? "← Left" : "Right →";
    byId("drive-speed").textContent = speed.toFixed(2) + " m/s";
    byId("drive-kph").textContent = (speed * 3.6).toFixed(1) + " km/h";
    byId("drive-distance").textContent = distanceTravelled(model, 0, t).toFixed(2) + " m";
    // The dial spans a half-turn from 0 to the largest model speed, 16 m/s.
    byId("drive-needle").setAttribute("transform", `rotate(${180 * speed / 16} 74 70)`);
    byId("drive-dial-fill").setAttribute("stroke-dashoffset", 16 - speed);
    byId("drive-time").textContent = t.toFixed(2) + " s";
    byId("drive-displacement").textContent = displacement.toFixed(2) + " m";
    motionPlot.moveClock(t);
  }

  function stopDrive() {
    cancelAnimationFrame(frame);
    playback = null;
    pauseButton.disabled = true;
    pauseButton.textContent = "Pause";
  }

  function advance(now) {
    const elapsed = Math.max(0, now - playback.started) / 1000;
    const t = Math.min(playback.end, playback.from + elapsed * playback.rate);
    setClock(t);
    if (t >= playback.end) {
      stopDrive();
      driveStatus.textContent = `Finished at ${number(t)} seconds. Displacement ${byId("drive-displacement").textContent}. Total distance ${byId("drive-distance").textContent}.`;
    } else {
      frame = requestAnimationFrame(advance);
    }
  }

  function play(from, to, screenSeconds) {
    stopDrive();
    playback = { from, end: to, rate: (to - from) / screenSeconds, started: performance.now(), paused: false };
    setClock(from);
    pauseButton.disabled = false;
    driveStatus.textContent = `Playing from ${number(from)} to ${number(to)} seconds.`;
    frame = requestAnimationFrame(advance);
  }

  function pauseDrive() {
    if (!playback || playback.paused) return;
    cancelAnimationFrame(frame);
    playback.paused = true;
    pauseButton.textContent = "Resume";
    driveStatus.textContent = `Paused at ${byId("drive-time").textContent}.`;
  }

  function timeOffsetAt(t) {
    const options = Array.from(timeOffset.options);
    const requested = Number(timeOffset.value);
    for (const opt of options) {
      const end = offsetPoint(t, Number(opt.value));
      opt.disabled = end < 0 || end > journeySeconds;
    }
    if (timeOffset.selectedOptions[0].disabled) {
      const sameSide = options.find(opt => !opt.disabled && Math.sign(Number(opt.value)) === Math.sign(requested));
      timeOffset.value = sameSide ? sameSide.value : String(-requested);
    }
    return Number(timeOffset.value);
  }

  function renderMotion() {
    stopDrive();
    const model = motionLaws[lawSelect.value];
    const t = timeInput.valueAsNumber;
    const h = timeOffsetAt(t);
    const other = offsetPoint(t, h);
    const result = measureJourney(model, t, h);
    motionPlot.draw(model, t, h, null);
    setClock(t);
    byId("motion-time-value").value = `${number(t)} s`;
    timeInput.setAttribute("aria-valuetext", `${number(t)} seconds`);
    const reading = x => `${number(x)} s · ${number(model.value(x))} m`;
    byId("motion-p").textContent = reading(t);
    byId("motion-q").textContent = reading(other);
    byId("motion-velocity").textContent = `${number(result.velocity)} m/s`;
    byId("motion-mean-speed").textContent = `${number(result.speed)} m/s`;
    byId("motion-measure").textContent = `Between ${number(result.start)} s and ${number(result.end)} s the car travels ${number(result.distance)} m in ${number(Math.abs(h))} s.`;
    byId("motion-table-caption").textContent = `Intervals ${h > 0 ? "starting" : "ending"} at ${number(t)} s`;
    const rows = [];
    for (const width of offsets) {
      const offset = Math.sign(h) * width;
      const end = offsetPoint(t, offset);
      if (end < 0 || end > journeySeconds) continue;
      const sample = measureJourney(model, t, offset);
      const row = document.createElement("tr");
      if (offset === h) row.setAttribute("aria-current", "true");
      const header = document.createElement("th");
      header.scope = "row";
      header.textContent = number(width);
      row.append(header);
      row.insertCell().textContent = number(sample.velocity);
      row.insertCell().textContent = number(sample.speed);
      rows.push(row);
    }
    byId("motion-rows").replaceChildren(...rows);
    const velocity = model.rate(t);
    byId("motion-limit").textContent = `At ${number(t)} s the instantaneous velocity is ${number(velocity)} m/s and the speed is ${number(Math.abs(velocity))} m/s.`;
    for (const law of document.querySelectorAll("[data-motion-rate]")) law.hidden = law.dataset.motionRate !== lawSelect.value;
    driveStatus.textContent = byId("motion-measure").textContent;
  }

  byId("drive-play").addEventListener("click", () => play(0, journeySeconds, journeySeconds));
  byId("drive-interval").addEventListener("click", () => {
    const t = timeInput.valueAsNumber;
    const other = offsetPoint(t, Number(timeOffset.value));
    play(Math.min(t, other), Math.max(t, other), 2);
  });
  pauseButton.addEventListener("click", () => {
    if (playback.paused) {
      playback.from = clockTime;
      playback.started = performance.now();
      playback.paused = false;
      pauseButton.textContent = "Pause";
      driveStatus.textContent = `Continuing from ${number(clockTime)} seconds.`;
      frame = requestAnimationFrame(advance);
    } else {
      pauseDrive();
    }
  });
  byId("instant-speed").addEventListener("toggle", event => { if (!event.currentTarget.open) pauseDrive(); });
  document.addEventListener("visibilitychange", () => { if (document.hidden) pauseDrive(); });
  lawSelect.addEventListener("change", renderMotion);
  timeInput.addEventListener("input", renderMotion);
  timeOffset.addEventListener("change", renderMotion);

  const curveSelect = byId("slope-function");
  const anchorInput = byId("slope-anchor");
  const xOffset = byId("slope-offset");
  const showTangent = byId("show-tangent");
  const derivativePlot = createSlopePlot("derivative-plot", "Secant and tangent on a function graph", "x", "f(x)", [-3, -2, -1, 0, 1, 2, 3]);
  populateOffsets(xOffset, offsets.slice(1), "right", "left", "");

  function renderDerivative() {
    const model = curves[curveSelect.value];
    const a = anchorInput.valueAsNumber;
    const h = Number(xOffset.value);
    const b = offsetPoint(a, h);
    const rate = model.rate(a);
    showTangent.disabled = rate === null;
    if (rate === null) showTangent.checked = false;
    const tangent = showTangent.checked ? rate : null;
    derivativePlot.draw(model, a, h, tangent);
    byId("tangent-key").hidden = tangent === null;
    byId("slope-anchor-value").value = number(a);
    const reading = x => `(${number(x)}, ${number(model.value(x))})`;
    byId("slope-p").textContent = reading(a);
    byId("slope-q").textContent = reading(b);
    byId("slope-secant-value").textContent = number(secantSlope(model, a, h));
    const answer = byId("slope-tangent-value");
    answer.hidden = rate !== null && tangent === null;
    if (rate === null) {
      answer.textContent = "The left slope is −1 and the right slope is +1. The derivative at the corner is undefined.";
    } else {
      const sign = Math.abs(rate - Number(rate.toFixed(5))) < 1e-12 ? "=" : "≈";
      answer.textContent = `Tangent slope at P ${sign} ${number(rate)}`;
    }
  }

  curveSelect.addEventListener("change", renderDerivative);
  anchorInput.addEventListener("input", renderDerivative);
  xOffset.addEventListener("change", renderDerivative);
  showTangent.addEventListener("change", renderDerivative);
  renderMotion();
  renderDerivative();
  byId("speed-lab").hidden = false;
  byId("derivative-lab").hidden = false;
})();
