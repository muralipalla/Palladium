(() => {
  "use strict";
  const el = name => document.getElementById("approach-" + name);
  const section = document.getElementById("limits-of-functions");
  const halfWindow = 1.5;
  const halfPi = Math.PI / 2;
  const line = x => x + 1;
  const hole = (x, height) => ({ x, left: height, right: height, at: null });
  // Store limits separately from the value at a break. null means there is no value on that side or at that input.
  function floorJumps(target) {
    const jumps = [];
    for (let x = Math.ceil(target - halfWindow); x <= target + halfWindow; x++) {
      jumps.push({ x, left: x - 1, right: x, at: x });
    }
    return jumps;
  }

  function tangentPoles(target) {
    const poles = [];
    const first = Math.ceil((target - halfWindow - halfPi) / Math.PI);
    const last = Math.floor((target + halfWindow - halfPi) / Math.PI);
    for (let k = first; k <= last; k++) {
      poles.push({ x: halfPi + k * Math.PI, left: Infinity, right: -Infinity, at: null });
    }
    return poles;
  }

  const commonTargets = [-1, 0, 1];
  const graphs = {
    square: { curve: x => x * x, targets: commonTargets, start: 1 },
    hole: { curve: line, breaks: () => [hole(1, 2)], targets: commonTargets, start: 1 },
    sinc: { curve: x => Math.sin(x) / x, breaks: () => [hole(0, 1)], targets: commonTargets, start: 0 },
    exponential: { curve: x => Math.expm1(x) / x, breaks: () => [hole(0, 1)], targets: commonTargets, start: 0 },
    cubic: { curve: (x, a) => x * x + a * x + a * a, breaks: a => [hole(a, 3 * a * a)],
      targets: [-2, -1, 0, 1, 2], start: 1 },
    reassigned: { curve: line, breaks: () => [{ x: 1, left: 2, right: 2, at: 3 }], targets: commonTargets, start: 1 },
    jump: { curve: x => x < 0 ? x - 1 : x + 1, breaks: () => [{ x: 0, left: -1, right: 1, at: 1 }], targets: commonTargets, start: 0 },
    floor: { curve: Math.floor, breaks: floorJumps, targets: [-1, 0, 0.5, 1, 2], start: 1 },
    sign: { curve: x => x / Math.abs(x), breaks: () => [{ x: 0, left: -1, right: 1, at: null }], targets: commonTargets, start: 0 },
    tangent: { curve: Math.tan, breaks: tangentPoles, targets: [-halfPi, 0, Math.PI / 4, halfPi], start: halfPi },
    root: { curve: x => x < 0 ? null : Math.sqrt(x), breaks: () => [{ x: 0, left: null, right: 0, at: 0 }], targets: [0, 1, 2], start: 0 }
  };
  const sides = [{ key: "left", sign: -1 }, { key: "right", sign: 1 }];
  const lastHop = 10;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const numeric = new Intl.NumberFormat("en", { maximumFractionDigits: 10, useGrouping: false });
  const outputs = new Intl.NumberFormat("en", { maximumFractionDigits: 8, useGrouping: false });
  const ticks = new Intl.NumberFormat("en", { maximumFractionDigits: 5, useGrouping: false });
  const number = (x, format = numeric) => format.format(x === 0 ? 0 : x).replace("-", "−");
  const angles = new Map([[-halfPi, "−π/2"], [Math.PI / 4, "π/4"], [halfPi, "π/2"]]);
  const targetLabel = x => angles.get(x) ?? number(x);
  const svg = el("plot");
  const grid = el("grid");
  let model, target, breaks, targetBreak, px, py;
  let hop = 1, frame = 0, timer = 0, playing = false;

  function value(x) {
    const point = breaks.find(point => point.x === x);
    return point ? point.at : model.curve(x, target);
  }

  function limit(side) {
    return targetBreak ? targetBreak[side] : value(target);
  }

  function chosen(key) {
    return el("side").value === "both" || el("side").value === key;
  }

  function svgNode(name, attrs, parent, label) {
    const node = document.createElementNS(svg.namespaceURI, name);
    for (const [key, val] of Object.entries(attrs)) node.setAttribute(key, val);
    if (label !== undefined) node.textContent = label;
    parent.append(node);
    return node;
  }

  function drawWindow() {
    const scale = el("zoom").checked ? 8 ** Math.floor((hop - 1) / 3) : 1;
    const half = halfWindow / scale;
    const lo = target - half, hi = target + half;
    const visibleBreaks = breaks.filter(p => p.x >= lo && p.x <= hi);
    const hasPole = visibleBreaks.some(p => p.left === Infinity);
    let extent;
    if (hasPole) {
      // Keep both ends of the animated hop on screen even with horizontal zoom off.
      const distances = [2 ** -hop, 2 ** -Math.max(1, hop - 1)];
      const heights = distances.flatMap(h => sides.map(({sign}) => Math.abs(value(target + sign * h))));
      extent = Math.max(4, ...heights.map(y => 1.2 * y));
    }
    const edges = [lo, ...visibleBreaks.map(p => p.x).filter(x => x > lo && x < hi), hi];
    const segments = [];
    for (let i = 1; i < edges.length; i++) {
      let start = edges[i - 1], end = edges[i];
      const middle = (start + end) / 2;
      if (model.curve(middle, target) === null) continue;
      const startBreak = visibleBreaks.find(p => p.x === start);
      const endBreak = visibleBreaks.find(p => p.x === end);
      if (hasPole) {
        // On each tangent branch, y = ±extent at x = kπ ± arctan(extent).
        const center = Math.round(middle / Math.PI) * Math.PI;
        const angle = Math.atan(extent);
        start = Math.max(start, center - angle);
        end = Math.min(end, center + angle);
        if (start >= end) continue;
      }
      const points = Array.from({ length: 97 }, (_, j) => {
        if (j === 0) return [start, startBreak?.x === start ? startBreak.right : model.curve(start, target)];
        if (j === 96) return [end, endBreak?.x === end ? endBreak.left : model.curve(end, target)];
        let u = j / 96;
        if (startBreak?.right === -Infinity) u = u ** 3;
        else if (endBreak?.left === Infinity) u = 1 - (1 - u) ** 3;
        else if (model === graphs.root && start === 0) u *= u;
        const x = start + (end - start) * u;
        return [x, model.curve(x, target)];
      });
      segments.push(points);
    }
    const marks = [];
    for (const point of visibleBreaks) {
      for (const y of new Set([point.left, point.right])) {
        if (Number.isFinite(y) && y !== point.at) marks.push([point.x, y, "open"]);
      }
      if (point.at !== null) marks.push([point.x, point.at, "solid"]);
    }
    if (!targetBreak) marks.push([target, value(target), "solid"]);
    const heights = [...segments.flat().map(p => p[1]), ...marks.map(p => p[1])];
    const low = Math.min(...heights), high = Math.max(...heights);
    const pad = Math.max((high - low || 1) * 0.13, Math.max(Math.abs(low), Math.abs(high)) * 0.0001);
    const bottom = hasPole ? -extent : low - pad, top = hasPole ? extent : high + pad;
    px = x => 70 + 366 * (x - lo) / (hi - lo);
    py = y => 168 - 146 * (y - bottom) / (top - bottom);
    grid.replaceChildren();
    const path = (d, css) => svgNode("path", { d, class: css }, grid);
    const tick = (x, y, text, anchor) => svgNode("text", { x, y, "text-anchor": anchor }, grid, text);
    for (const x of [target - 1 / scale, target, target + 1 / scale]) {
      path(`M${px(x)} 22V168`, "approach-grid-line");
      tick(px(x), 188, x === target ? targetLabel(x) : number(x, ticks), "middle");
    }
    const rough = (top - bottom) / 4;
    const power = 10 ** Math.floor(Math.log10(rough));
    const unit = [1, 2, 5, 10].map(k => k * power).reduce((best, step) =>
      Math.abs(step - rough) < Math.abs(best - rough) ? step : best);
    for (let i = Math.ceil(bottom / unit); i <= Math.floor(top / unit); i++) {
      const y = i * unit;
      path(`M70 ${py(y)}H436`, i === 0 ? "approach-axis" : "approach-grid-line");
      const label = y && Math.abs(y) < 0.001 ? y.toExponential(2).replace(/\.?0+(?=e)/, "").replaceAll("-", "−") : number(y);
      tick(63, py(y) + 4, label, "end");
    }
    if (lo < 0 && hi > 0 && target !== 0) path(`M${px(0)} 22V168`, "approach-axis");
    el("target-label").textContent = "a = " + targetLabel(target);
    el("curve").setAttribute("d", segments.map(points => "M" + points.map(([x, y]) => `${px(x)} ${py(y)}`).join(" L")).join(" "));
    el("special").replaceChildren();
    for (const p of visibleBreaks) {
      if (p.left === Infinity) svgNode("path", { d: `M${px(p.x)} 22V168`, class: "approach-asymptote" }, el("special"));
    }
    section.querySelector(".approach-target-line").toggleAttribute("hidden", targetBreak?.left === Infinity);
    for (const [x, y, kind] of marks) svgNode("circle", { cx: px(x), cy: py(y), r: kind === "open" ? 5.5 : 3.8, class: "approach-" + kind }, el("special"));
  }

  function samplePoints(progress = 1) {
    const end = 2 ** -hop, start = hop === 1 ? end : end * 2;
    const distance = start + (end - start) * progress;
    for (const { key, sign } of sides) {
      const marks = el(key + "-marks"), reading = el(key + "-reading");
      const x = target + sign * distance, y = value(x);
      reading.hidden = !chosen(key);
      marks.toggleAttribute("hidden", !chosen(key) || y === null);
      reading.querySelector("dd").textContent = y === null ? "No domain inputs on this side." : `x = ${number(x)} · f(x) = ${number(y, outputs)}`;
      if (!chosen(key) || y === null) continue;
      const x1 = px(target + sign * start), x2 = px(target + sign * end);
      const lift = Math.min(13, Math.abs(x2 - x1) * 0.3);
      marks.querySelector(".hop-arc").setAttribute("d", start === end ? "" : `M${x1} 213 Q${(x1 + x2) / 2} ${213 - 2 * lift} ${x2} 213`);
      marks.querySelector(".point-guide").setAttribute("d", `M${px(x)} ${py(y)}V168`);
      marks.querySelector(".curve-dot").setAttribute("transform", `translate(${px(x)} ${py(y)})`);
      marks.querySelector(".input-dot").setAttribute("cx", px(x));
      marks.querySelector(".input-dot").setAttribute("cy", 213 - 4 * lift * progress * (1 - progress));
    }
  }

  function controls() {
    const unavailable = !sides.some(({key}) => chosen(key) && limit(key) !== null);
    el("next").disabled = playing || Boolean(frame) || hop === lastHop || unavailable;
    el("play").disabled = !playing && (hop === lastHop || unavailable || Boolean(frame));
    el("play").textContent = playing ? "Pause" : "Play hops";
    el("reset").disabled = hop === 1 && !playing;
  }

  function readings() {
    el("step").textContent = `Hop ${hop} of ${lastHop} · |x − a| = ${number(2 ** -hop)}`;
    const at = value(target), left = limit("left"), right = limit("right");
    el("at").textContent = `f(${targetLabel(target)}) ${at === null ? "is undefined" : "= " + number(at, outputs)}`;
    const limitText = y => y === Infinity ? "+∞" : number(y, outputs);
    el("limit-left").textContent = left === null ? "No left-hand inputs" : limitText(left);
    el("limit-right").textContent = limitText(right);
    el("limit-both").textContent = left === null ? "Right-hand approach only" : left === right ? number(left, outputs) : "Does not exist";
    const history = el("history");
    history.replaceChildren();
    for (let n = 1; n <= hop; n++) {
      const row = history.insertRow();
      const label = document.createElement("th");
      label.scope = "row";
      label.textContent = n;
      row.append(label);
      for (const { key, sign } of sides) {
        if (!chosen(key)) continue;
        const x = target + sign * 2 ** -n, y = value(x);
        row.insertCell().textContent = y === null ? "Outside domain" : `(${number(x)}, ${number(y, outputs)})`;
      }
    }
    for (const { key } of sides) el("head-" + key).hidden = !chosen(key);
    const message = [el("step").textContent, ...sides.filter(s => chosen(s.key)).map(s => s.key + ": " + el(s.key + "-reading").querySelector("dd").textContent)].join(". ");
    el("plot-desc").textContent = "Target " + targetLabel(target) + ". " + message;
    el("status").textContent = message;
    controls();
  }

  function stop() {
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    frame = timer = 0;
    playing = false;
  }

  function render() {
    drawWindow();
    samplePoints();
    readings();
  }

  function next() {
    if (hop >= lastHop) return;
    hop++;
    drawWindow();
    const started = performance.now();
    function animate(now) {
      const progress = motion.matches ? 1 : Math.max(0, Math.min(1, (now - started) / 400));
      samplePoints(progress);
      if (progress < 1) frame = requestAnimationFrame(animate);
      else {
        frame = 0;
        if (hop === lastHop) playing = false;
        readings();
        if (playing) timer = setTimeout(next, 650);
      }
    }
    frame = requestAnimationFrame(animate);
    controls();
  }

  function chooseTarget() {
    stop();
    target = Number(el("target").value);
    breaks = model.breaks?.(target) ?? [];
    targetBreak = breaks.find(p => p.x === target);
    const reason = targetBreak ? el("graph").value : "regular";
    for (const p of el("reason").querySelectorAll("[data-approach-reason]")) p.hidden = p.dataset.approachReason !== reason;
    hop = 1;
    render();
  }

  function chooseGraph() {
    model = graphs[el("graph").value];
    el("target").replaceChildren(...model.targets.map(x => new Option(targetLabel(x), x)));
    el("target").value = String(model.start);
    for (const rule of section.querySelectorAll("[data-approach-rule]")) rule.hidden = rule.dataset.approachRule !== el("graph").value;
    chooseTarget();
  }

  el("graph").addEventListener("change", chooseGraph);
  el("target").addEventListener("change", chooseTarget);
  for (const name of ["side", "zoom"]) el(name).addEventListener("change", () => { stop(); render(); });
  el("reset").addEventListener("click", () => { stop(); hop = 1; render(); });
  el("next").addEventListener("click", next);
  el("play").addEventListener("click", () => {
    if (playing) { stop(); render(); }
    else { playing = true; next(); }
  });
  function pauseIfHidden() {
    if ((document.hidden || !section.open) && (frame || playing)) { stop(); render(); }
  }
  section.addEventListener("toggle", pauseIfHidden);
  document.addEventListener("visibilitychange", pauseIfHidden);
  chooseGraph();
  el("lab").hidden = false;
})();
