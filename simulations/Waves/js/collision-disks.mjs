const svgNamespace = 'http://www.w3.org/2000/svg';
let nextCollisionView = 0;

const diskColors = [
  { label: 'A', highlight: '#e9faff', core: '#55eeff', middle: '#22b7df', shade: '#0b5b84', stroke: '#9deeff' },
  { label: 'B', highlight: '#fff2d3', core: '#ffac74', middle: '#ef754a', shade: '#a43129', stroke: '#ffd0ac' },
];

function setAttributes(element, attributes) {
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
  return element;
}

function makeElement(name, attributes = {}) {
  return setAttributes(document.createElementNS(svgNamespace, name), attributes);
}

function diskGradient(id, colors, diffuse) {
  const gradient = makeElement('radialGradient', diffuse ? { id } : { id, cx: '35%', cy: '30%', r: '70%' });
  const stops = diffuse
    ? [[0, colors.highlight, 0.98], [0.16, colors.core, 0.9], [0.32, colors.core, 0.61],
      [0.48, colors.core, 0.32], [0.64, colors.core, 0.13], [0.8, colors.core, 0.043], [1, colors.core, 0]]
    : [[0, colors.highlight, 1], [0.32, colors.core, 1], [0.68, colors.middle, 1], [1, colors.shade, 1]];
  gradient.append(...stops.map(([offset, color, opacity]) => makeElement('stop', {
    offset, 'stop-color': color, 'stop-opacity': opacity,
  })));
  return gradient;
}

export function createCollisionDisks(svg, { domain, radius, diffuse = false }) {
  const viewId = `collision-disks-${++nextCollisionView}`;
  const title = makeElement('title', { id: `${viewId}-title` });
  title.textContent = diffuse ? 'Two diffuse particle disks' : 'Two rigid spheres';
  const description = makeElement('desc', { id: `${viewId}-description` });
  description.textContent = diffuse
    ? 'The diffuse disks follow the Gaussian centers. They narrow along the line of motion during compression and regain their original shape as they separate. Particle A is cyan and particle B is orange.'
    : 'The cyan sphere A and orange sphere B share the centers and widths of the top hats. They touch and rebound along a line.';
  setAttributes(svg, {
    role: 'img', 'aria-labelledby': title.id, 'aria-describedby': description.id,
  });

  const defs = makeElement('defs');
  const track = makeElement('line', { stroke: '#59748f', 'stroke-opacity': 0.75, 'stroke-dasharray': '3 4' });
  const disks = [];
  const labels = [];
  for (const colors of diskColors) {
    const gradientId = `${viewId}-${colors.label}`;
    defs.append(diskGradient(gradientId, colors, diffuse));
    disks.push(makeElement(diffuse ? 'ellipse' : 'circle', {
      fill: `url(#${gradientId})`,
      stroke: diffuse ? 'none' : colors.stroke,
      'stroke-width': 2,
    }));
    const label = makeElement('text', {
      fill: '#061728', 'font-size': 14, 'font-weight': 750, 'text-anchor': 'middle', 'dominant-baseline': 'central',
    });
    label.textContent = colors.label;
    labels.push(label);
  }
  const shapes = makeElement('g', { 'aria-hidden': 'true' });
  shapes.append(track, ...disks, ...labels);
  svg.replaceChildren(title, description, defs, shapes);

  const [start, end] = domain;
  let centers = [start, end];
  let width = svg.clientWidth || 720;
  let leftEdge;
  let scale;
  let displayRadius;
  let stretch = 1;

  function placeDisks() {
    for (const [index, center] of centers.entries()) {
      const x = leftEdge + (center - start) * scale;
      disks[index].setAttribute('cx', x);
      if (diffuse) disks[index].setAttribute('rx', displayRadius * stretch);
      labels[index].setAttribute('x', x);
    }
  }

  function layout() {
    // Use the same horizontal plotting margins as the chart above the disks.
    leftEdge = width < 480 ? 47 : 54;
    const rightEdge = width - 21;
    scale = (rightEdge - leftEdge) / (end - start);
    const radiusInPixels = radius * scale;
    displayRadius = diffuse ? Math.min(3.2 * radiusInPixels, 62) : radiusInPixels;
    const height = Math.max(68, Math.ceil(2 * displayRadius + 16));
    const centerY = height / 2;
    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    setAttributes(track, { x1: leftEdge, x2: rightEdge, y1: centerY, y2: centerY });
    for (const [index, disk] of disks.entries()) {
      setAttributes(disk, diffuse
        ? { cy: centerY, ry: displayRadius }
        : { cy: centerY, r: Math.max(0, displayRadius - 1) });
      setAttributes(labels[index], { y: centerY, 'font-size': Math.min(14, displayRadius * 1.1) });
    }
    placeDisks();
  }

  function update(leftCenter, rightCenter, longitudinalStretch = 1) {
    centers = [leftCenter, rightCenter];
    stretch = longitudinalStretch;
    placeDisks();
  }

  layout();
  if (typeof ResizeObserver === 'function') {
    new ResizeObserver(([entry]) => {
      const measuredWidth = Math.round(entry.contentRect.width);
      if (measuredWidth > 0 && measuredWidth !== width) {
        width = measuredWidth;
        layout();
      }
    }).observe(svg);
  }

  return { update };
}
