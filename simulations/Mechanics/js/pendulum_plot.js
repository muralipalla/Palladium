const pendulumPlot = (() => {
  const { radiansPerDegree, smallAngleAt } = pendulumModel;
  const palette = getComputedStyle(document.documentElement);
  const color = (name) => palette.getPropertyValue(name).trim();
  const grid = color('--plot-grid');
  const axis = color('--plot-axis');
  const text = color('--muted');
  const swing = color('--accent');
  const reference = color('--gold');
  const metal = color('--plot-metal');
  const stringColor = color('--plot-string');
  const bobHighlight = color('--bob-highlight');
  const bobFill = color('--bob-fill');
  const bobShadow = color('--bob-shadow');

  function line(ctx, x1, y1, x2, y2, color, width = 1) {
    ctx.beginPath();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  function label(ctx, caption, x, y, align = 'center') {
    ctx.font = "11px 'Segoe UI', system-ui, sans-serif";
    ctx.fillStyle = text;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillText(caption, x, y);
  }

  function drawSwing(ctx, width, height, model, run, showReference) {
    ctx.clearRect(0, 0, width, height);
    for (let x = (width / 2) % 31; x < width; x += 31) line(ctx, x, 0, x, height, grid);
    for (let y = 13; y < height; y += 31) line(ctx, 0, y, width, y, grid);

    const x0 = width / 2;
    const y0 = 42;
    const scale = Math.min((width / 2 - 21) / (model.length * Math.sin(model.initialAngle) + model.radius),
      (height - y0 - 28) / (model.length + model.radius));
    const arm = model.length * scale;
    const radius = model.radius * scale;
    const string = model.stringLength * scale;
    const bobCenter = (angle) => ({ x: x0 + arm * Math.sin(angle), y: y0 + arm * Math.cos(angle) });
    const stringTo = (angle, color) => line(ctx, x0, y0, x0 + string * Math.sin(angle), y0 + string * Math.cos(angle), color, 1.7);

    ctx.save();
    ctx.setLineDash([4, 5]);
    line(ctx, x0, y0 + 6, x0, y0 + arm + radius + 13, axis);
    ctx.beginPath();
    ctx.arc(x0, y0, arm, Math.PI / 2 - model.initialAngle, Math.PI / 2 + model.initialAngle);
    ctx.strokeStyle = axis;
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = metal;
    ctx.fillRect(x0 - 34, y0 - 11, 68, 4);
    line(ctx, x0, y0 - 8, x0, y0, metal, 3);

    if (showReference) {
      const angle = smallAngleAt(model, run.time);
      const bob = bobCenter(angle);
      ctx.save();
      ctx.setLineDash([4, 3]);
      stringTo(angle, reference);
      ctx.beginPath();
      ctx.arc(bob.x, bob.y, radius, 0, 2 * Math.PI);
      ctx.strokeStyle = reference;
      ctx.stroke();
      ctx.restore();
    }

    stringTo(run.angle, stringColor);
    const bob = bobCenter(run.angle);
    const shading = ctx.createRadialGradient(bob.x - radius * .32, bob.y - radius * .37, 0, bob.x, bob.y, radius);
    shading.addColorStop(0, bobHighlight);
    shading.addColorStop(.35, bobFill);
    shading.addColorStop(1, bobShadow);
    ctx.beginPath();
    ctx.arc(bob.x, bob.y, radius, 0, 2 * Math.PI);
    ctx.fillStyle = shading;
    ctx.fill();
    ctx.strokeStyle = swing;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x0, y0, 4, 0, 2 * Math.PI);
    ctx.fillStyle = stringColor;
    ctx.fill();
  }

  function drawTrace(ctx, width, height, model, run, history, span, showReference) {
    const left = 44;
    const right = width - 17;
    const top = 12;
    const bottom = height - 35;
    const start = Math.max(0, run.time - span);
    const maxAngle = Math.ceil(model.releaseAngle / 10) * 10;
    const x = (time) => left + (time - start) / span * (right - left);
    const y = (angleInDegrees) => bottom - (angleInDegrees / maxAngle + 1) * (bottom - top) / 2;
    ctx.clearRect(0, 0, width, height);
    const interval = span / 4;
    for (let tick = Math.ceil(start / interval) * interval; tick <= start + span; tick += interval) {
      line(ctx, x(tick), top, x(tick), bottom, grid);
      label(ctx, Number(tick.toFixed(1)), x(tick), bottom + 12);
    }
    for (const tick of [-maxAngle, 0, maxAngle]) {
      line(ctx, left, y(tick), right, y(tick), tick === 0 ? axis : grid);
      label(ctx, `${tick}°`, left - 6, y(tick), 'right');
    }
    label(ctx, 'Simulated time (s)', (left + right) / 2, height - 8);
    label(ctx, 'θ', 11, (top + bottom) / 2);

    ctx.save();
    ctx.beginPath();
    ctx.rect(left, top, right - left, bottom - top);
    ctx.clip();
    if (showReference) {
      ctx.beginPath();
      ctx.moveTo(x(start), y(smallAngleAt(model, start) / radiansPerDegree));
      for (let index = 1; index <= 240; index++) {
        const time = start + index / 240 * span;
        if (time >= run.time) break;
        ctx.lineTo(x(time), y(smallAngleAt(model, time) / radiansPerDegree));
      }
      ctx.lineTo(x(run.time), y(smallAngleAt(model, run.time) / radiansPerDegree));
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = reference;
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.beginPath();
    ctx.moveTo(x(history[0].time), y(history[0].angle / radiansPerDegree));
    for (let index = 1; index < history.length; index++) {
      const point = history[index];
      ctx.lineTo(x(point.time), y(point.angle / radiansPerDegree));
    }
    ctx.lineTo(x(run.time), y(run.angle / radiansPerDegree));
    ctx.strokeStyle = swing;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x(run.time), y(run.angle / radiansPerDegree), 3.3, 0, 2 * Math.PI);
    ctx.fillStyle = swing;
    ctx.fill();
    ctx.restore();
  }

  return { drawSwing, drawTrace };
})();
