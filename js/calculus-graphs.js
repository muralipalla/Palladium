// Draw from the question's functions, after the learner has answered.
window.CalculusGraphs = (() => {
  "use strict";
  const { element } = MathDisplay;
  const width = 360, height = 216;
  const blue = "#93c5fd", gold = "#ffd584", mint = "#5eead4";
  const label = value => String(Number(value.toFixed(2))).replace("-", "−");

  function svg(parent, name, attributes, text) {
    const node = document.createElementNS("http://www.w3.org/2000/svg", name);
    for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
    if (text != null) node.textContent = text;
    parent.append(node);
    return node;
  }

  function figure(q) {
    const graph = q.graph;
    const area = graph.kind === "area";
    const normal = q.gradeId === "a4";
    const absolute = q.gradeId === "f10";
    const figure = element("figure", "solution-graph");
    const caption = area
      ? absolute ? "The shaded areas above and below the x-axis both count positively."
        : "The shaded area is the integral of the vertical distance between the curves."
      : `The gold ${normal ? "normal" : "tangent"} passes through (${label(graph.x0)}, ${label(graph.curve(graph.x0))}).` +
        (normal ? " The dashed tangent is perpendicular to it." : "");
    const chart = svg(figure, "svg", {viewBox: "-44 -28 432 278", role: "img", "aria-label": caption});
    const plot = svg(chart, "svg", {width, height, overflow: "hidden", fill: "none"});
    const samples = Array.from({length: 481}, (_, i) => i / 480);
    let left, right, bottom, top;
    if (area) {
      const span = graph.right - graph.left;
      left = graph.left - span * 0.05;
      right = graph.right + span * 0.05;
      const values = samples.flatMap(t => {
        const x = graph.left + t * span;
        return [graph.first(x), graph.second(x)];
      });
      bottom = Math.min(0, ...values);
      top = Math.max(0, ...values);
      const pad = (top - bottom) / 10;
      top += pad;
      bottom -= pad;
    } else {
      // Use the same scale on both axes so right angles stay right angles.
      const y0 = graph.curve(graph.x0);
      left = graph.x0 - 5;
      right = graph.x0 + 5;
      bottom = y0 - 3;
      top = y0 + 3;
    }
    const X = x => width * (x - left) / (right - left);
    const Y = y => height * (top - y) / (top - bottom);
    function line(x1, y1, x2, y2, stroke, weight, dashed = false) {
      svg(plot, "line", {x1, y1, x2, y2, stroke, "stroke-width": weight,
        "stroke-dasharray": dashed ? "6 5" : "none"});
    }
    function text(x, y, str, anchor = "middle") {
      svg(chart, "text", {x, y, fill: "#ccdef3", "text-anchor": anchor, "font-size": 16}, str);
    }
    const ticks = (low, high) => {
      const scale = 10 ** Math.floor(Math.log10((high - low) / 5));
      const step = [1, 2, 2.5, 5, 10].map(k => k * scale).find(k => 5 * k >= high - low);
      const result = [];
      for (let i = Math.ceil(low / step); i <= Math.floor(high / step); i++) result.push(i * step);
      return result;
    };
    for (const x of ticks(left, right)) {
      line(X(x), 0, X(x), height, "#244262", 1);
      if (!area || Math.min(X(x) - X(graph.left), X(graph.right) - X(x)) > 48) {
        text(X(x), height + 22, label(x));
      }
    }
    for (const y of ticks(bottom, top)) {
      line(0, Y(y), width, Y(y), "#244262", 1);
      text(-7, Y(y) + 5, label(y), "end");
    }
    line(0, Y(0), width, Y(0), "#87a1c3", 1.4);
    line(X(0), 0, X(0), height, "#87a1c3", 1.4);
    text(width + 14, height + 22, "x");
    text(0, -10, "y");

    const point = (x, y) => X(x).toFixed(2) + "," + Y(y).toFixed(2);
    if (area) {
      const xs = samples.map(t => graph.left + t * (graph.right - graph.left));
      const trace = fn => xs.map(x => point(x, fn(x)));
      const first = trace(graph.first), second = trace(graph.second);
      svg(plot, "polygon", {points: first.concat([...second].reverse()).join(" "),
        fill: mint, "fill-rule": "evenodd", "fill-opacity": .32});
      for (const x of [graph.left, graph.right]) {
        line(X(x), 0, X(x), height, mint, 1.5, true);
        const pi = x / Math.PI;
        const endpoint = pi > 0 && Number.isInteger(pi) ? (pi === 1 ? "π" : pi + "π") : label(x);
        text(X(x), height + 22, endpoint);
      }
      svg(plot, "polyline", {points: second.join(" "), stroke: absolute ? "#b1c9e7" : gold, "stroke-width": 2.5});
      svg(plot, "polyline", {points: first.join(" "), stroke: blue, "stroke-width": 3});
    } else {
      const {curve, x0, slope} = graph;
      const y0 = curve(x0);
      let path = "", command = "M";
      for (const t of samples) {
        const x = left + t * (right - left), y = curve(x);
        // A gap in the domain or a pole must break the path.
        if (!Number.isFinite(y) || y < bottom - 3 || y > top + 3) {
          command = "M";
          continue;
        }
        path += command + point(x, y);
        command = "L";
      }
      svg(plot, "path", {d: path, stroke: blue, "stroke-width": 3});
      function through(m, colour, weight, dashed) {
        if (m === null) line(X(x0), 0, X(x0), height, colour, weight, dashed);
        else line(0, Y(y0 + m * (left - x0)), width, Y(y0 + m * (right - x0)), colour, weight, dashed);
      }
      if (normal) through(slope === null ? 0 : -1 / slope, "#ccdef3", 1.8, true);
      through(slope, gold, 2.5);
      svg(plot, "circle", {cx: X(x0), cy: Y(y0), r: 5.5, fill: gold, stroke: "#06162f", "stroke-width": 2});
    }
    figure.append(element("figcaption", "", caption));
    return figure;
  }
  return { figure };
})();
