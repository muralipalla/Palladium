export const byId = id => document.getElementById(id);
export const write = (id, value) => { byId(id).textContent = value; };

export function loadExamples(select, examples) {
  select.replaceChildren(...Object.entries(examples).map(([key, item]) =>
    new Option(item.formula + " · " + item.name, key)));
}

export function draw(parent, tag, attributes, content) {
  const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  if (content !== undefined) node.textContent = content;
  parent.append(node);
  return node;
}

export function label(parent, x, y, content, attributes = {}) {
  return draw(parent, "text", { x, y, fill: "#f8fafc", "font-size": 20, "font-weight": 650,
    "text-anchor": "middle", "dominant-baseline": "central", ...attributes }, content);
}

export function line(parent, x1, y1, x2, y2, attributes = {}) {
  return draw(parent, "line", { x1, y1, x2, y2, stroke: "#bad1e7", "stroke-width": 3, "stroke-linecap": "round", ...attributes });
}

export function clearFigure(svg, description) {
  svg.replaceChildren();
  svg.setAttribute("aria-label", description);
}
