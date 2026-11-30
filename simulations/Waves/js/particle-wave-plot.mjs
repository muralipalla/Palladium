const svgNamespace = 'http://www.w3.org/2000/svg';
const tickFormat = new Intl.NumberFormat('en', { maximumFractionDigits: 2, useGrouping: false });
let nextPlotId = 0;

export const plotColors = Object.freeze({
  cyan: '#6ce4f5',
  coral: '#ffac83',
  lavender: '#c6adff',
  white: '#f2f6ff',
});

function setAttributes(element, attributes) {
  for (const [name, value] of Object.entries(attributes)) {
    element.setAttribute(name, value);
  }
  return element;
}

function svgElement(name, attributes = {}) {
  return setAttributes(document.createElementNS(svgNamespace, name), attributes);
}

function plotLine(x1, y1, x2, y2, stroke, width = 1) {
  return svgElement('line', { x1, y1, x2, y2, stroke, 'stroke-width': width });
}

function plotText(x, y, value, { anchor = 'start', tick = false } = {}) {
  const label = svgElement('text', {
    x,
    y,
    fill: tick ? '#c6d8ea' : '#eef6ff',
    'font-size': tick ? 13 : 14,
    'text-anchor': anchor,
  });
  label.textContent = value;
  return label;
}

function defaultTicks([start, end]) {
  return [start, start + (end - start) / 3, start + (end - start) * 2 / 3, end];
}

function syncShapeCount(group, count, elementName) {
  while (group.childElementCount < count) {
    group.append(svgElement(elementName));
  }
  while (group.childElementCount > count) {
    group.lastElementChild.remove();
  }
}

function tracePath(points, toX, toY) {
  return points.map(([x, y], index) => {
    const command = index === 0 ? 'M' : 'L';
    return `${command}${toX(x).toFixed(2)} ${toY(y).toFixed(2)}`;
  }).join('');
}

export function createPlot(svg, initialOptions) {
  const id = `particle-wave-plot-${++nextPlotId}`;
  const title = svgElement('title', { id: `${id}-title` });
  const description = svgElement('desc', { id: `${id}-desc` });
  const clip = svgElement('clipPath', { id: `${id}-clip` });
  const clipArea = svgElement('rect');
  const definitions = svgElement('defs');
  clip.append(clipArea);
  definitions.append(clip);

  const axes = svgElement('g', { 'aria-hidden': 'true' });
  const data = svgElement('g', { 'aria-hidden': 'true', 'clip-path': `url(#${id}-clip)` });
  const bandShapes = svgElement('g');
  const guideShapes = svgElement('g');
  const fillShapes = svgElement('g');
  const lineShapes = svgElement('g');
  const markerShapes = svgElement('g');
  data.append(bandShapes, guideShapes, fillShapes, lineShapes, markerShapes);
  svg.replaceChildren(title, description, definitions, axes, data);
  setAttributes(svg, {
    role: 'img',
    'aria-labelledby': title.id,
    'aria-describedby': description.id,
  });

  let options = initialOptions;
  let frame = {};
  let width = svg.clientWidth || 720;
  let bounds;
  let toX;
  let toY;

  function renderAxes() {
    const height = options.height ?? (width < 480 ? 260 : 310);
    const left = width < 480 ? 47 : 54;
    const right = width - 21;
    const top = 34;
    const bottom = height - 52;
    bounds = { left, right, top, bottom };
    const [xMin, xMax] = options.xDomain;
    const [yMin, yMax] = options.yDomain;
    toX = x => left + (x - xMin) / (xMax - xMin) * (right - left);
    toY = y => bottom - (y - yMin) / (yMax - yMin) * (bottom - top);

    setAttributes(svg, { viewBox: `0 0 ${width} ${height}` });
    setAttributes(clipArea, { x: left, y: top, width: right - left, height: bottom - top });
    title.textContent = options.title || `${options.yLabel} versus ${options.xLabel}`;
    description.textContent = options.description || '';

    const grid = '#3a5169';
    const labels = [];
    const lines = [];
    const isNarrow = width < 430;
    const xTicks = (options.xTicks ?? defaultTicks(options.xDomain)).filter(x => x >= xMin && x <= xMax);
    const yTicks = (options.yTicks ?? defaultTicks(options.yDomain)).filter(y => y >= yMin && y <= yMax);
    for (const [index, value] of xTicks.entries()) {
      const x = toX(value);
      lines.push(plotLine(x, top, x, bottom, grid));
      if (!isNarrow || xTicks.length <= 5 || index % 2 === 0) {
        labels.push(plotText(x, bottom + 21, tickFormat.format(value).replace('-', '−'), { anchor: 'middle', tick: true }));
      }
    }
    for (const value of yTicks) {
      const y = toY(value);
      lines.push(plotLine(left, y, right, y, grid));
      labels.push(plotText(left - 9, y + 4.5, tickFormat.format(value).replace('-', '−'), { anchor: 'end', tick: true }));
    }
    if (yMin <= 0 && yMax >= 0) {
      lines.push(plotLine(left, toY(0), right, toY(0), '#8098b3', 1.3));
    }

    labels.push(plotText(left, 19, options.yLabel));
    labels.push(plotText((left + right) / 2, height - 5, options.xLabel, { anchor: 'middle' }));
    axes.replaceChildren(...lines, ...labels);
  }

  function renderFrame() {
    const { traces = [], markers = [], guides = [], bands = [] } = frame;
    const { top, bottom } = bounds;
    syncShapeCount(bandShapes, bands.length, 'rect');
    for (const [index, band] of bands.entries()) {
      const from = toX(band.from);
      const to = toX(band.to);
      setAttributes(bandShapes.children[index], {
        x: Math.min(from, to),
        y: top,
        width: Math.abs(to - from),
        height: bottom - top,
        fill: band.color ?? plotColors.cyan,
        'fill-opacity': band.opacity ?? 0.08,
      });
    }

    syncShapeCount(guideShapes, guides.length, 'line');
    for (const [index, guide] of guides.entries()) {
      const x = toX(guide.x);
      setAttributes(guideShapes.children[index], {
        x1: x,
        x2: x,
        y1: top,
        y2: bottom,
        stroke: guide.color ?? '#b8c8dc',
        'stroke-width': 1.4,
        'stroke-dasharray': guide.dash ?? '4 5',
      });
    }

    const filledCount = traces.filter(trace => trace.fill).length;
    syncShapeCount(fillShapes, filledCount, 'path');
    syncShapeCount(lineShapes, traces.length, 'path');
    let nextFill = 0;
    for (const [index, trace] of traces.entries()) {
      const color = trace.color ?? plotColors.cyan;
      const d = tracePath(trace.points, toX, toY);
      setAttributes(lineShapes.children[index], {
        d,
        fill: 'none',
        stroke: color,
        'stroke-width': trace.width ?? 2.5,
        'stroke-dasharray': trace.dash ?? 'none',
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
        opacity: trace.opacity ?? 1,
      });
      if (trace.fill) {
        const baseline = toY(trace.baseline ?? 0).toFixed(2);
        const start = trace.points[0]?.[0];
        const end = trace.points.at(-1)?.[0];
        const area = d && `${d}L${toX(end).toFixed(2)} ${baseline}L${toX(start).toFixed(2)} ${baseline}Z`;
        setAttributes(fillShapes.children[nextFill], {
          d: area,
          fill: trace.fill === true ? color : trace.fill,
          'fill-opacity': trace.fillOpacity ?? 0.16,
        });
        nextFill += 1;
      }
    }

    syncShapeCount(markerShapes, markers.length, 'circle');
    for (const [index, marker] of markers.entries()) {
      setAttributes(markerShapes.children[index], {
        cx: toX(marker.x),
        cy: toY(marker.y),
        r: marker.radius ?? 3.5,
        fill: marker.color ?? plotColors.white,
        stroke: marker.stroke ?? 'none',
        'stroke-width': marker.strokeWidth ?? 1,
      });
    }
  }

  function update(frameData) {
    frame = frameData;
    renderFrame();
  }

  function configure(newOptions) {
    options = { ...options, ...newOptions };
    renderAxes();
    renderFrame();
  }

  renderAxes();
  if (typeof ResizeObserver === 'function') {
    const observer = new ResizeObserver(([entry]) => {
      const measuredWidth = Math.round(entry.contentRect.width);
      if (measuredWidth > 0 && measuredWidth !== width) {
        width = measuredWidth;
        renderAxes();
        renderFrame();
      }
    });
    observer.observe(svg);
  }

  return { update, configure };
}
