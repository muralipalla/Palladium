(() => {
  "use strict";
  const el = name => document.getElementById("approach-" + name);
  const section = document.getElementById("limits-of-functions");
  const line = x => x + 1;
  // Each branch includes its continuous extension to its endpoint for the one-sided limit.
  const graphs = {
    square: { after: x => x * x, targets: [-1, 0, 1], start: 1 },
    hole: { cut: 1, before: line, after: line, at: null, targets: [-1, 0, 1], start: 1,
      why: "The quotient equals x + 1 on either side of 1. Both limits are 2, and the circle at height 2 is open." },
    reassigned: { cut: 1, before: line, after: line, at: 3, targets: [-1, 0, 1], start: 1,
      why: "Both branches approach 2. The separate point at height 3 gives f(1). Changing that one value preserves the limit." },
    jump: { cut: 0, before: x => x - 1, after: line, at: 1, targets: [-1, 0, 1], start: 0,
      why: "At 0 the branch x − 1 approaches −1 from the left and x + 1 approaches 1 from the right. The unequal heights rule out a two-sided limit." },
    root: { cut: 0, before: null, after: Math.sqrt, at: 0, targets: [0, 1, 2], start: 0,
      why: "The real square root has inputs only on or to the right of 0. From the right its values approach 0, which also equals f(0)." }
  };
  const sides = [{ key: "left", sign: -1 }, { key: "right", sign: 1 }];
  const lastHop = 10;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const numeric = new Intl.NumberFormat("en", { maximumFractionDigits: 10, useGrouping: false });
  const outputs = new Intl.NumberFormat("en", { maximumFractionDigits: 8, useGrouping: false });
  const number = (x, format = numeric) => format.format(x === 0 ? 0 : x).replace("-", "−");
  const svg = el("plot");
  const grid = el("grid");
  let model, target, px, py;
  let hop = 1, frame = 0, timer = 0, playing = false;

  function value(x) {
    if (x === model.cut) return model.at;
    const branch = x < model.cut ? model.before : model.after;
    return branch ? branch(x) : null;
  }

  function limit(side) {
    if (target !== model.cut) return value(target);
    const branch = side === "left" ? model.before : model.after;
    return branch ? branch(target) : null;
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
    const half = 1.5 / scale;
    const lo = target - half, hi = target + half;
    const segments = [];
    function sample(start, end, fn) {
      if (!fn || end <= start) return;
      segments.push(Array.from({ length: 97 }, (_, i) => {
        const u = i / 96;
        const x = start + (end - start) * (fn === Math.sqrt && start === 0 ? u * u : u);
        return [x, fn(x)];
      }));
    }
    if (model.cut === undefined) sample(lo, hi, model.after);
    else {
      sample(lo, Math.min(hi, model.cut), model.before);
      sample(Math.max(lo, model.cut), hi, model.after);
    }
    const marks = [];
    if (model.cut >= lo && model.cut <= hi) {
      const ends = new Set([model.before?.(model.cut), model.after(model.cut)]);
      for (const y of ends) if (y !== undefined && y !== model.at) marks.push([model.cut, y, "open"]);
      if (model.at !== null) marks.push([model.cut, model.at, "solid"]);
    }
    if (target !== model.cut) marks.push([target, value(target), "solid"]);
    const heights = [...segments.flat().map(p => p[1]), ...marks.map(p => p[1])];
    const low = Math.min(...heights), high = Math.max(...heights);
    const pad = (high - low || 1) * 0.13;
    const bottom = low - pad, top = high + pad;
    px = x => 70 + 366 * (x - lo) / (hi - lo);
    py = y => 168 - 146 * (y - bottom) / (top - bottom);
    grid.replaceChildren();
    const path = (d, css) => svgNode("path", { d, class: css }, grid);
    const tick = (x, y, text, anchor) => svgNode("text", { x, y, "text-anchor": anchor }, grid, text);
    for (const x of [target - 1 / scale, target, target + 1 / scale]) {
      path(`M${px(x)} 22V168`, "approach-grid-line");
      tick(px(x), 188, number(x), "middle");
    }
    const rough = (top - bottom) / 4;
    const power = 10 ** Math.floor(Math.log10(rough));
    const unit = [1, 2, 5, 10].find(k => k * power >= rough) * power;
    for (let i = Math.ceil(bottom / unit); i <= Math.floor(top / unit); i++) {
      const y = i * unit;
      path(`M70 ${py(y)}H436`, i === 0 ? "approach-axis" : "approach-grid-line");
      const label = y && Math.abs(y) < 0.001 ? y.toExponential(2).replace(/\.?0+(?=e)/, "").replaceAll("-", "−") : number(y);
      tick(63, py(y) + 4, label, "end");
    }
    if (lo < 0 && hi > 0 && target !== 0) path(`M${px(0)} 22V168`, "approach-axis");
    el("target-label").textContent = "a = " + number(target);
    el("curve").setAttribute("d", segments.map(points => "M" + points.map(([x, y]) => `${px(x)} ${py(y)}`).join(" L")).join(" "));
    el("special").replaceChildren();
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
    el("at").textContent = `f(${number(target)}) ${at === null ? "is undefined" : "= " + number(at, outputs)}`;
    el("limit-left").textContent = left === null ? "No left-hand inputs" : number(left, outputs);
    el("limit-right").textContent = number(right, outputs);
    el("limit-both").textContent = left === null ? "Right-hand approach only" : left === right ? number(left, outputs) : "Does not exist";
    el("reason").textContent = target === model.cut ? model.why : "The formula is continuous near this target. Both one-sided limits equal the value at the target.";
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
    el("plot-desc").textContent = "Target " + number(target) + ". " + message;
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

  function chooseGraph() {
    stop();
    model = graphs[el("graph").value];
    target = model.start;
    hop = 1;
    el("target").replaceChildren(...model.targets.map(x => new Option(number(x), x)));
    el("target").value = String(target);
    for (const rule of section.querySelectorAll("[data-approach-rule]")) rule.hidden = rule.dataset.approachRule !== el("graph").value;
    render();
  }

  el("graph").addEventListener("change", chooseGraph);
  el("target").addEventListener("change", () => { stop(); target = Number(el("target").value); hop = 1; render(); });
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
