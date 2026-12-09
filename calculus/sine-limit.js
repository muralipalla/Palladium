(() => {
  "use strict";
  const el = id => document.getElementById("sine-" + id);
  const slider = el("angle");
  const format = new Intl.NumberFormat("en", { maximumFractionDigits: 9, useGrouping: false });
  const number = x => format.format(x).replace("-", "−");
  const ns = "http://www.w3.org/2000/svg";
  function attrs(node, values) {
    for (const [name, value] of Object.entries(values)) node.setAttribute(name, value);
  }

  function drawPlot(x) {
    const span = [0.005, 0.02, 0.1, 0.5, 1].find(s => s >= Math.min(1, 2 * Math.abs(x)));
    const drop = 1 - Math.cos(span);
    const power = 10 ** Math.floor(Math.log10(drop));
    const gap = [1, 2, 2.5, 5, 10].find(k => k * power >= drop) * power;
    const px = v => 74 + (v / span + 1) * 150;
    const py = y => 39 + (1 - y) / gap * 123;
    function curve(from, to, fn) {
      return Array.from({ length: 65 }, (_, i) => {
        const v = from + (to - from) * i / 64;
        return (i === 0 ? "M" : "L") + px(v) + " " + py(fn(v));
      }).join(" ");
    }
    const grid = el("grid");
    grid.replaceChildren();
    function gridNode(tag, attributes, label) {
      const node = document.createElementNS(ns, tag);
      attrs(node, attributes);
      if (label !== undefined) node.textContent = label;
      grid.append(node);
    }
    for (const y of [1, 1 - gap / 2, 1 - gap]) {
      gridNode("path", { d: "M74 " + py(y) + "H374" });
      gridNode("text", { x: 68, y: py(y) + 4, "text-anchor": "end" }, number(y));
    }
    for (const v of [-span, 0, span]) {
      gridNode("path", { d: "M" + px(v) + " 24V168" });
      gridNode("text", { x: px(v), y: 187, "text-anchor": "middle" }, number(v));
    }
    el("upper-line").setAttribute("d", "M74 39H374");
    el("cos-curve").setAttribute("d", curve(-span, span, Math.cos));
    // End each branch at its limiting height. The open circle excludes that point.
    const endpointHeight = v => v === 0 ? 1 : Math.sin(v) / v;
    el("ratio-curve").setAttribute("d", curve(-span, 0, endpointHeight) + " " + curve(0, span, endpointHeight));
    attrs(el("hole"), { cx: px(0), cy: py(1) });
    el("dot").toggleAttribute("hidden", x === 0);
    el("guide").toggleAttribute("hidden", x === 0);
    if (x !== 0) {
      const y = py(Math.sin(x) / x);
      attrs(el("dot"), { cx: px(x), cy: y });
      el("guide").setAttribute("d", "M" + px(x) + " 168V" + y);
    }
  }

  function drawSector(t) {
    const ox = 30, oy = 208, radius = 115, ax = ox + radius;
    const bx = ox + radius * Math.cos(t), by = oy - radius * Math.sin(t);
    const ty = oy - radius * Math.tan(t);
    const rx = r => ox + r * Math.cos(t), ry = r => oy - r * Math.sin(t);
    const base = `M${ox} ${oy} H${ax}`;
    const arc = `A${radius} ${radius} 0 0 0 ${bx} ${by}`;
    el("outer").setAttribute("d", base + ` V${ty} Z`);
    el("sector").setAttribute("d", base + " " + arc + " Z");
    el("inner").setAttribute("d", base + ` L${bx} ${by} Z`);
    el("arc").setAttribute("d", `M${ax} ${oy} ${arc}`);
    el("ray").setAttribute("d", `M${ox} ${oy} L${ax} ${ty} V${oy}`);
    el("angle-arc").setAttribute("d", `M${ox + 24} ${oy} A24 24 0 0 0 ${rx(24)} ${ry(24)}`);
    attrs(el("b"), { cx: bx, cy: by });
    attrs(el("t"), { cx: ax, cy: ty });
    attrs(el("b-label"), { x: bx - 17, y: by - 7 });
    attrs(el("t-label"), { x: ax + 8, y: ty - 5 });
    attrs(el("angle-label"), { x: ox + 32 * Math.cos(t / 2), y: oy - 32 * Math.sin(t / 2) - 2 });
    for (const id of ["b-label", "t-label", "angle-label"]) el(id).toggleAttribute("hidden", t === 0);
    el("a-label").textContent = t === 0 ? "A = B = T" : "A";
    el("unit-desc").textContent = t === 0 ? "At zero the arc and both triangles collapse. B and T coincide with A." :
      "For angle magnitude " + number(t) + " radians, triangle OAB lies inside sector OAB, which lies inside triangle OAT.";
  }

  function render(announce) {
    const x = Number(slider.value), t = Math.abs(x);
    const quotient = x === 0 ? "Undefined" : number(Math.sin(x) / x);
    el("angle-value").value = number(x) + " rad";
    slider.setAttribute("aria-valuetext", number(x) + " radians");
    el("lower-value").textContent = number(Math.cos(x));
    el("ratio-value").textContent = quotient;
    el("at-zero").hidden = x !== 0;
    el("closer").disabled = t <= Number(slider.step);
    el("zero").disabled = el("reflect").disabled = x === 0;
    drawPlot(x);
    drawSector(t);
    const description = x === 0 ? "At zero the quotient is undefined. Its limit is 1." :
      `At x = ${number(x)} radians, the lower bound is ${number(Math.cos(x))}, the quotient is ${quotient}, and the upper bound is 1.`;
    el("plot-desc").textContent = description;
    if (announce) el("announcement").textContent = description;
  }

  function setAngle(x) {
    slider.value = String(x);
    render(true);
  }
  slider.addEventListener("input", () => render(false));
  slider.addEventListener("change", () => render(true));
  el("closer").addEventListener("click", () => {
    const ticks = Math.round(Number(slider.value) / Number(slider.step));
    setAngle(Math.sign(ticks) * Math.max(1, Math.floor(Math.abs(ticks) / 2)) * Number(slider.step));
  });
  el("reflect").addEventListener("click", () => setAngle(-Number(slider.value)));
  el("zero").addEventListener("click", () => setAngle(0));
  render(false);
  el("fallback").hidden = true;
  el("limit-explorer").hidden = false;
})();
