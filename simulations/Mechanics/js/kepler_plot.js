const keplerPlot = (() => {
  const { periodYears, positionAtAnomaly, stateAtTime } = keplerModel;

  const colors = {
    grid: '#24374c',
    axis: '#556d88',
    orbit: '#7790ad',
    text: '#b5c6dc',
    gold: '#ffce79',
    planet: '#8be0e7',
    sectorA: '#65dce7',
    sectorB: '#b0a6ff',
    trial: '#9ee8ad',
    fit: '#ff9bbd',
  };

  function line(ctx, x1, y1, x2, y2, color, dash = []) {
    ctx.beginPath();
    ctx.setLineDash(dash);
    ctx.strokeStyle = color;
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  function dot(ctx, x, y, radius, color, outline = false) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, 2 * Math.PI);
    if (outline) {
      ctx.strokeStyle = color;
      ctx.stroke();
    } else {
      ctx.fillStyle = color;
      ctx.fill();
    }
  }

  function label(ctx, text, x, y, color = colors.text, align = 'center', size = 12) {
    ctx.font = `${size}px 'Segoe UI', system-ui, sans-serif`;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
  }

  function drawSector(ctx, project, orbit, sector, color, fill, dash = []) {
    const sun = project({ x: orbit.c, y: 0 });
    ctx.beginPath();
    ctx.moveTo(sun.x, sun.y);
    // Sample the curved boundary in eccentric anomaly, including both endpoints.
    for (let step = 0; step <= 64; step++) {
      const anomaly = sector.start + (sector.end - sector.start) * step / 64;
      const point = project(positionAtAnomaly(orbit, anomaly));
      ctx.lineTo(point.x, point.y);
    }
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.setLineDash(dash);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  function markSectorStart(ctx, project, orbit, sector, name, color, side) {
    const angle = sector.start;
    const point = project(positionAtAnomaly(orbit, angle));
    const radialX = Math.cos(angle);
    const radialY = -Math.sin(angle);
    dot(ctx, point.x, point.y, side === 1 ? 5 : 3, color, true);
    label(ctx, name, point.x + 19 * radialX - side * 9 * radialY,
      point.y + 19 * radialY + side * 9 * radialX, color);
  }

  function drawOrbit(ctx, width, height, orbit, planet, sectors, experiment = false) {
    const center = { x: width / 2, y: height / 2 - 8 };
    const horizontalRoom = width / 2 - (width < 420 ? 31 : 66);
    const verticalRoom = height / 2 - 58;
    const diagramRadius = Math.min(horizontalRoom, verticalRoom);
    const sizeFraction = experiment ? 0.52 + 0.48 * (orbit.a - 0.5) / 3.5 : 1;
    const scale = diagramRadius * sizeFraction / orbit.a;
    const left = center.x - orbit.a * scale;
    const right = center.x + orbit.a * scale;
    const sun = center.x + orbit.c * scale;
    const otherFocus = center.x - orbit.c * scale;
    const project = ({ x, y }) => ({ x: center.x + x * scale, y: center.y - y * scale });

    ctx.clearRect(0, 0, width, height);
    const spacing = diagramRadius / 4;
    ctx.beginPath();
    ctx.strokeStyle = colors.grid;
    for (let x = center.x % spacing; x < width; x += spacing) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
    }
    for (let y = center.y % spacing; y < height; y += spacing) {
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
    }
    ctx.stroke();
    line(ctx, left - 10, center.y, right + 10, center.y, colors.axis, [4, 5]);
    ctx.beginPath();
    ctx.ellipse(center.x, center.y, orbit.a * scale, orbit.b * scale, 0, 0, 2 * Math.PI);
    ctx.strokeStyle = colors.orbit;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.lineWidth = 1;

    const current = project(planet);
    if (sectors) {
      drawSector(ctx, project, orbit, sectors.a, colors.sectorA, '#65dce755');
      drawSector(ctx, project, orbit, sectors.b, colors.sectorB, '#b0a6ff55', [3, 2]);
      for (let index = 0; index < 12; index++) {
        const sample = project(stateAtTime(orbit, index / 12));
        dot(ctx, sample.x, sample.y, 2.1, colors.text);
      }
    } else {
      if (!experiment) line(ctx, otherFocus, center.y, current.x, current.y, colors.sectorB, [4, 4]);
      if (orbit.e > 0 && !experiment) {
        ctx.save();
        ctx.translate(center.x, center.y);
        ctx.rotate(Math.PI / 4);
        ctx.strokeStyle = colors.text;
        ctx.strokeRect(-2.5, -2.5, 5, 5);
        ctx.restore();
        dot(ctx, otherFocus, center.y, 4.5, colors.sectorB, true);
        if (orbit.c * scale > 25) label(ctx, 'Other focus', otherFocus, center.y + 20, colors.sectorB);
      }

      const dimensionY = center.y + orbit.b * scale + 29;
      line(ctx, center.x, dimensionY, right, dimensionY, colors.axis);
      line(ctx, center.x, dimensionY - 5, center.x, dimensionY + 5, colors.orbit);
      line(ctx, right, dimensionY - 5, right, dimensionY + 5, colors.orbit);
      label(ctx, `a = ${experiment ? orbit.a.toFixed(1) : '1'} AU`, (center.x + right) / 2, dimensionY + 15);
    }

    line(ctx, sun, center.y, current.x, current.y, colors.gold);
    dot(ctx, sun, center.y, 11, '#ffce792b');
    dot(ctx, sun, center.y, 5.5, colors.gold);
    const plotSunLabel = orbit.e === 0 && !sectors && !experiment ? 'Sun · both foci' : 'Sun';
    label(ctx, plotSunLabel, sun, center.y + 20, colors.gold);
    dot(ctx, current.x, current.y, 8.5, '#8be0e738');
    dot(ctx, current.x, current.y, 4.5, colors.planet);

    if (sectors) {
      markSectorStart(ctx, project, orbit, sectors.a, 'A', colors.sectorA, 1);
      markSectorStart(ctx, project, orbit, sectors.b, 'B', colors.sectorB, -1);
    } else if (experiment) {
      dot(ctx, right, center.y, 7, colors.text, true);
      label(ctx, 'Start / finish', right + 10, center.y - 16, colors.text, 'right');
    } else if (orbit.e > 0) {
      dot(ctx, left, center.y, 2.5, colors.orbit);
      dot(ctx, right, center.y, 2.5, colors.orbit);
      label(ctx, 'Aphelion', left - 10, center.y - 16, colors.text, 'left');
      label(ctx, 'Perihelion', right + 10, center.y - 16, colors.text, 'right');
    }
  }

  function drawPlanetLabels(ctx, points, selected, left, right, top) {
    const occupied = [];
    const labelSize = 12;
    ctx.font = `${labelSize}px 'Segoe UI', system-ui, sans-serif`;
    const labelOrder = selected ? [selected, ...points.filter(point => point !== selected)] : points;
    for (const point of labelOrder) {
      const halfWidth = ctx.measureText(point.name).width / 2 + 3;
      const x = Math.max(left + halfWidth, Math.min(right - halfWidth, point.x));
      const y = point.y - 14 < top ? point.y + 14 : point.y - 14;
      if (occupied.some(other => Math.abs(x - other.x) < halfWidth + other.halfWidth && Math.abs(y - other.y) < 16)) continue;
      label(ctx, point.name, x, y, colors.gold, 'center', labelSize);
      occupied.push({ x, y, halfWidth });
    }
  }

  function drawPeriod(ctx, width, height, { semiMajorAxis, mode, inner, planets, selectedPlanet, trials, fit }) {
    const log = mode === 'log';
    const left = width < 420 ? 54 : 64;
    const top = 25;
    const right = width - 25;
    const bottom = height - 56;
    const xMin = log ? -0.5 : 0;
    const yMin = log ? -1 : 0;
    const xMax = log ? (inner ? 0.75 : 1.6) : (inner ? 4 : 32);
    const yMax = log ? (inner ? 1.1 : 2.5) : (inner ? 8 : 200);
    const xTicks = log ? (inner ? [-0.5, -0.25, 0, 0.25, 0.5, 0.75] : [-0.5, 0, 0.5, 1, 1.5])
      : [0, xMax / 4, xMax / 2, 3 * xMax / 4, xMax];
    const yTicks = log ? (inner ? [-1, -0.5, 0, 0.5, 1] : [-1, -0.5, 0, 0.5, 1, 1.5, 2, 2.5])
      : [0, yMax / 4, yMax / 2, 3 * yMax / 4, yMax];
    const x = (value) => left + (right - left) * (value - xMin) / (xMax - xMin);
    const y = (value) => bottom - (bottom - top) * (value - yMin) / (yMax - yMin);
    const plotX = (a) => log ? Math.log10(a) : a;
    const plotY = (period) => log ? Math.log10(period) : period;

    ctx.clearRect(0, 0, width, height);
    for (const xTick of xTicks) {
      line(ctx, x(xTick), top, x(xTick), bottom, colors.grid);
      label(ctx, xTick.toLocaleString('en-US'), x(xTick), bottom + 15);
    }
    for (const yTick of yTicks) {
      line(ctx, left, y(yTick), right, y(yTick), colors.grid);
      label(ctx, yTick.toLocaleString('en-US'), left - 11, y(yTick), colors.text, 'right');
    }
    line(ctx, left, top, left, bottom, colors.axis);
    line(ctx, left, bottom, right, bottom, colors.axis);
    label(ctx, log ? 'log₁₀(a / AU)' : 'Semi-major axis a (AU)', (left + right) / 2, height - 16);
    ctx.save();
    ctx.translate(15, (top + bottom) / 2);
    ctx.rotate(-Math.PI / 2);
    label(ctx, log ? 'log₁₀(T / yr)' : 'Orbital period T (yr)', 0, 0);
    ctx.restore();

    const drawCurve = (predict, color, dash) => {
      ctx.save();
      ctx.beginPath();
      ctx.rect(left, top, right - left, bottom - top);
      ctx.clip();
      ctx.beginPath();
      for (let index = 0; index <= 120; index++) {
        const xValue = xMin + (xMax - xMin) * index / 120;
        const a = log ? 10 ** xValue : xValue;
        const yValue = y(plotY(predict(a)));
        if (index === 0) ctx.moveTo(x(xValue), yValue);
        else ctx.lineTo(x(xValue), yValue);
      }
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.setLineDash(dash);
      ctx.stroke();
      ctx.restore();
    };
    if (fit) {
      drawCurve(periodYears, colors.orbit, []);
      drawCurve(a => fit.coefficient * a ** fit.exponent, colors.fit, [6, 4]);
    }

    if (semiMajorAxis !== null) {
      const currentX = x(plotX(semiMajorAxis));
      const currentY = y(plotY(periodYears(semiMajorAxis)));
      dot(ctx, currentX, currentY, 9, colors.planet, true);
      dot(ctx, currentX, currentY, 4, colors.planet);
    }

    const points = planets.filter(planet => !inner || planet.a <= 4).map(planet => ({
      name: planet.name,
      x: x(plotX(planet.a)),
      y: y(plotY(planet.period)),
    })).reverse();
    for (const point of points) dot(ctx, point.x, point.y, 4, colors.gold);
    const selected = points.find(point => point.name === selectedPlanet);
    if (selected) dot(ctx, selected.x, selected.y, 7, colors.gold, true);
    drawPlanetLabels(ctx, points, selected, left, right, top);
    ctx.strokeStyle = colors.trial;
    for (const trial of trials) ctx.strokeRect(x(plotX(trial.a)) - 5, y(plotY(trial.period)) - 5, 10, 10);
  }

  return { drawOrbit, drawPeriod };
})();
