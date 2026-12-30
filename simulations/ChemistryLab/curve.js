/* pH trace and interactive inspection. Volumes are cumulative, including refills. */
(() => {
  "use strict";
  let instance = 0;
  const fixed = value => value.toFixed(2);
  const clamp = (value, min, max) => Math.max(min, Math.min(value, max));

  function scale(width, volume) {
    const left = 35;
    const right = width - 17;
    const top = 32;
    const bottom = Math.round(clamp(width * .42, 188, 256)) + top;
    const target = volume / (width < 380 ? 5 : 7);
    const base = Math.pow(10, Math.floor(Math.log10(target)));
    const step = [1, 2, 2.5, 5, 10].find(s => s * base >= target - 1e-8) * base;
    const count = Math.ceil(volume / step - 1e-8);
    const max = step * count;
    return {
      width, height: bottom + 47, top, bottom, left, right, max, count, step,
      x: ml => left + ml / max * (right - left),
      y: ph => bottom - ph / 14 * (bottom - top)
    };
  }

  function axes(s, indicator, buffer) {
    const { left, right, top, bottom, x, y } = s;
    const labels = ['<text x="26" y="16" text-anchor="end">pH</text>'];
    let grid = "";
    for (let ph = 0; ph <= 14; ph += 2) {
      grid += `M${left} ${y(ph)}H${right}`;
      labels.push(`<text x="26" y="${y(ph) + 4}" text-anchor="end">${ph}</text>`);
    }
    for (let i = 0; i <= s.count; i++) {
      const ml = Number((i * s.step).toFixed(3));
      grid += `M${x(ml)} ${top}V${bottom}`;
      labels.push(`<text x="${x(ml)}" y="${bottom + 18}">${ml}</text>`);
    }
    return `<path class="tc-grid" d="${grid}"/>
      ${indicator ? `<rect class="tc-band" x="${left}" width="${right - left}"
        y="${y(indicator.high)}" height="${y(indicator.low) - y(indicator.high)}"/>` : ""}
      ${buffer ? `<rect class="tc-buffer" x="${x(buffer / 11)}" width="${x(10 * buffer / 11) - x(buffer / 11)}"
        y="${top}" height="${bottom - top}"/>` : ""}
      <path class="tc-axis" d="M${left} ${top}V${bottom}H${right}"/>
      <g text-anchor="middle">${labels.join("")}
        <text x="${(left + right) / 2}" y="${bottom + 39}">Titrant added (mL)</text>
      </g>`;
  }

  // Sample more densely near stoichiometric volumes. A uniform pixel grid misses
  // the sharp pH jump and can place a drop on the wrong side of the curve.
  function trace(s, phAt, volumes) {
    const samples = new Set();
    for (let px = s.left; px <= s.right; px++) {
      samples.add(s.max * (px - s.left) / (s.right - s.left));
    }
    for (const ml of volumes) {
      samples.add(ml);
      for (let d = s.max / (s.right - s.left); d > 1e-8; d /= 2) {
        samples.add(ml - d);
        samples.add(ml + d);
      }
    }
    const points = Array.from(samples).filter(v => v >= 0 && v <= s.max).sort((a, b) => a - b);
    const coords = (ml, ph) => `${fixed(s.x(ml))} ${fixed(s.y(ph))}`;
    let path = "";
    const ends = points.map((ml, i) => {
      path += (i ? "L" : "M") + coords(ml, phAt(ml));
      return path.length;
    });
    // Cropping the whole curve with a rectangular SVG clip can show the jump
    // before the flask reaches it, due to stroke thickness. End at the real pH.
    function upTo(ml, ph) {
      let lower = 0, upper = points.length;
      while (upper - lower > 1) {
        const mid = (lower + upper) >> 1;
        if (points[mid] <= ml) lower = mid;
        else upper = mid;
      }
      return path.slice(0, ends[lower]) + "L" + coords(ml, ph);
    }
    return { path, upTo };
  }

  function insight(config, reveal, volumes, phAt) {
    if (!volumes.length) return "Choose an acid and a compatible base to see a neutralisation curve.";
    if (!reveal) {
      return config.indicator === "universal"
        ? "Universal indicator shows a broad sequence of colours. It has no single narrow transition band."
        : "Watch how much titrant it takes to cross the shaded pH range. A steep change makes an endpoint easier to judge.";
    }
    if (config.unknown === "h3po4") {
      return "The first two steps are distinct. HPO₄²⁻ is such a weak acid in water that the third theoretical equivalence has no sharp pH jump.";
    }
    if (config.unknown === "acetic" || config.unknown === "ammonia") {
      const ph = phAt(volumes[0] / 2);
      const relation = config.unknown === "acetic"
        ? `pH ≈ pKₐ of CH₃COOH ≈ ${fixed(ph)}`
        : `pOH ≈ pK<sub>b</sub> of NH₃ ≈ ${fixed(14 - ph)}`;
      return `In the violet buffer region, the weak reagent and its conjugate resist pH changes. At half-equivalence, ${relation}.`;
    }
    return "Equivalence is set by the reacting amounts. The observed endpoint depends on when the indicator changes colour.";
  }

  function create(container) {
    const id = `tc-${++instance}`;
    container.classList.add("tc-plot");
    container.innerHTML = `
      <div class="tc-top">
        <span class="tc-readout"></span>
        <span class="tc-indicator"></span>
      </div>
      <div class="tc-graph" role="slider" aria-label="Inspect volume of titrant added in millilitres"
        aria-valuemin="0" aria-describedby="${id}-guide">
        <svg aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">
          <g class="tc-axes"></g>
          <path class="tc-future"/>
          <path class="tc-trace"/>
          <g class="tc-markers"></g>
          <g class="tc-current"><circle r="8"/><circle r="4.5"/></g>
          <g class="tc-probe"><path/><circle r="5"/></g>
        </svg>
      </div>
      <div class="tc-keys"></div>
      <div class="tc-note"></div>
      <div class="tc-guide" id="${id}-guide"></div>`;

    const find = selector => container.querySelector(selector);
    const chem = globalThis.TitrationChem;
    const graph = find(".tc-graph");
    const svg = find("svg");
    const probe = find(".tc-probe");
    const phAt = volume => chem.pH(state.config, volume);
    const limit = () => state.showFuture ? s.max : state.ml;
    let state, s, curve, lastKey, lastMarkers, selected = null;

    function inspect(volume) {
      selected = volume === null ? null : clamp(volume, 0, limit());
      const ml = selected ?? state.ml;
      const ph = phAt(ml);
      const text = `${fixed(ml)} mL · pH ${fixed(ph)}`;
      const readout = find(".tc-readout");
      readout.classList.toggle("tc-inspecting", selected !== null);
      readout.textContent = `${selected === null ? "Flask" : ml > state.ml ? "Predicted" : "Trace"}  ${text}`;
      graph.setAttribute("aria-valuenow", ml);
      graph.setAttribute("aria-valuetext", readout.textContent);
      probe.setAttribute("visibility", selected === null ? "hidden" : "visible");
      if (selected !== null) {
        probe.setAttribute("transform", `translate(${s.x(ml)} ${s.y(ph)})`);
        find(".tc-probe path").setAttribute("d", `M${s.left - s.x(ml)} 0H0V${s.bottom - s.y(ph)}`);
      }
    }

    function markers(volumes, buffer) {
      const { observed, reveal, showFuture, config } = state;
      const keys = showFuture ? ['<span class="tc-prediction">Prediction</span>'] : [];
      const marks = [];
      function mark(ml, kind, label, target = false) {
        const ph = phAt(ml);
        const y = s.y(ph);
        const shape = kind === "observed"
          ? '<path d="M0 -10L10 0L0 10L-10 0Z"/>'
          : kind === "half" ? '<circle r="5"/>' : '<rect x="-6" y="-6" width="12" height="12"/>';
        marks.push(`<g class="tc-${kind}" transform="translate(${s.x(ml)} ${y})">
          <path stroke-dasharray="${kind === "observed" ? "6 4" : "2 4"}" d="M0 ${s.top - y}V${s.bottom - y}"/>${shape}</g>`);
        keys.push(`<span class="tc-${kind}">${label}${target ? " (target)" : ""} ${fixed(ml)} mL · pH ${fixed(ph)}</span>`);
      }
      if (reveal) {
        if (buffer) mark(buffer / 2, "half", "Half-equivalence");
        volumes.forEach((ml, index) => {
          const label = volumes.length === 1 ? "Equivalence" : ["1st equivalence", "2nd equivalence", "3rd (theoretical)"][index];
          mark(ml, "eq", label, volumes.length > 1 && config.stage === index + 1);
        });
      }
      if (Number.isFinite(observed)) mark(observed, "observed", "Observed endpoint");
      find(".tc-markers").innerHTML = marks.join("");
      find(".tc-keys").innerHTML = keys.join("");
    }

    function draw() {
      if (!state || container.hidden) return;
      const { config, ml, observed, showFuture, reveal } = state;
      const volumes = chem.equivalences(config);
      const known = (showFuture || reveal) && volumes.length;
      // Before predictions are enabled the axis must not give the unknown away.
      const extent = known ? 1.22 * volumes[volumes.length - 1] : 50;
      s = scale(Math.max(215, graph.clientWidth), Math.max(extent, ml, observed || 0));
      const buffer = reveal && ["acetic", "ammonia"].includes(config.unknown) && volumes[0];
      const key = JSON.stringify([config, s.width, s.max, reveal, showFuture]);
      if (key !== lastKey) {
        const indicator = config.indicator === "universal" ? null : chem.indicators[config.indicator];
        const band = find(".tc-indicator");
        band.hidden = !indicator;
        if (indicator) band.textContent = `${indicator.name} · pH ${indicator.low.toFixed(1)}–${indicator.high.toFixed(1)}`;
        svg.setAttribute("viewBox", `0 0 ${s.width} ${s.height}`);
        find(".tc-axes").innerHTML = axes(s, indicator, buffer);
        curve = trace(s, phAt, volumes);
        find(".tc-future").setAttribute("d", showFuture ? curve.path : "");
        find(".tc-note").innerHTML = insight(config, reveal, volumes, phAt);
      }
      if (key !== lastKey || observed !== lastMarkers) markers(volumes, buffer);
      lastKey = key;
      lastMarkers = observed;
      const ph = phAt(ml);
      find(".tc-trace").setAttribute("d", curve.upTo(ml, ph));
      find(".tc-current").setAttribute("transform", `translate(${s.x(ml)} ${s.y(ph)})`);
      graph.setAttribute("aria-valuemax", limit());
      graph.tabIndex = limit() > 0 ? 0 : -1;
      find(".tc-guide").textContent = limit() > 0
        ? "Point, tap or use the arrow keys to inspect the curve. Esc returns to the flask."
        : "Add titrant to begin tracing the curve.";
      inspect(selected);
    }

    function point(event) {
      if (!state || !limit()) return;
      const box = svg.getBoundingClientRect();
      const x = (event.clientX - box.left) / box.width * s.width;
      const ml = (x - s.left) / (s.right - s.left) * s.max;
      inspect(Math.round(ml * 100) / 100);
    }
    graph.addEventListener("pointermove", point);
    graph.addEventListener("pointerdown", point);
    graph.addEventListener("pointerleave", e => {
      if (state && e.pointerType === "mouse") inspect(null);
    });
    graph.addEventListener("blur", () => { if (state) inspect(null); });
    graph.addEventListener("keydown", event => {
      if (!state || !limit()) return;
      const at = selected ?? state.ml;
      const d = event.shiftKey ? .1 : .01;
      const values = {
        ArrowLeft: at - d, ArrowDown: at - d, ArrowRight: at + d, ArrowUp: at + d,
        PageDown: at - 1, PageUp: at + 1, Home: 0, End: limit(), Escape: null
      };
      if (!Object.hasOwn(values, event.key)) return;
      event.preventDefault();
      const ml = values[event.key];
      inspect(ml === null ? null : Math.round(ml * 100) / 100);
    });
    const observer = new ResizeObserver(draw);
    observer.observe(graph);
    return {
      update(next) {
        container.hidden = next.visible === false;
        state = container.hidden ? null : next;
        selected = null;
        draw();
      },
      destroy() {
        observer.disconnect();
        container.replaceChildren();
        container.classList.remove("tc-plot");
      }
    };
  }

  globalThis.TitrationCurve = { create };
})();
