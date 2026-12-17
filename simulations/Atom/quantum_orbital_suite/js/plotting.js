import { radialProbability } from './orbital-math.js';

function setupCanvas(canvas) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const cssWidth = canvas.clientWidth;
  const cssHeight = canvas.clientHeight;
  canvas.width = Math.round(cssWidth * dpr);
  canvas.height = Math.round(cssHeight * dpr);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, width: cssWidth, height: cssHeight };
}

function drawAxes(ctx, width, height, padding, xlabel, ylabel) {
  ctx.strokeStyle = 'rgba(232, 238, 248, 0.45)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(padding.left, padding.top);
  ctx.lineTo(padding.left, height - padding.bottom);
  ctx.lineTo(width - padding.right, height - padding.bottom);
  ctx.stroke();

  ctx.fillStyle = '#dbeaff';
  ctx.font = '12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(xlabel, (width + padding.left - padding.right) / 2, height - 8);

  ctx.save();
  ctx.translate(13, height / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText(ylabel, 0, 0);
  ctx.restore();
}

export function drawRadialPlot(canvas, n, l, rMax) {
  const { ctx, width, height } = setupCanvas(canvas);
  ctx.clearRect(0, 0, width, height);
  const padding = { left: 42, right: 16, top: 18, bottom: 34 };
  const samples = 450;
  const values = [];
  let maxY = 0;

  for (let i = 0; i <= samples; i += 1) {
    const r = (i / samples) * rMax;
    const y = radialProbability(n, l, r);
    values.push({ r, y });
    maxY = Math.max(maxY, y);
  }
  maxY = Math.max(maxY, 1e-30);

  drawAxes(ctx, width, height, padding, 'r / a₀', 'r² |R|²');

  ctx.strokeStyle = 'rgba(145, 199, 255, 0.25)';
  ctx.lineWidth = 1;
  for (let k = 0; k <= 4; k += 1) {
    const y = padding.top + k * ((height - padding.top - padding.bottom) / 4);
    ctx.beginPath();
    ctx.moveTo(padding.left, y);
    ctx.lineTo(width - padding.right, y);
    ctx.stroke();
  }

  ctx.strokeStyle = '#58caff';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  values.forEach((point, index) => {
    const x = padding.left + (point.r / rMax) * (width - padding.left - padding.right);
    const y = height - padding.bottom - (point.y / maxY) * (height - padding.top - padding.bottom);
    if (index === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.stroke();

  ctx.fillStyle = '#dbeaff';
  ctx.font = '12px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(rMax.toFixed(1), width - padding.right, height - padding.bottom + 17);
  ctx.textAlign = 'left';
  ctx.fillText('0', padding.left, height - padding.bottom + 17);
}
