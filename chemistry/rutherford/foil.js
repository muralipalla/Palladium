// An illustrative detector sequence. A straight incoming and outgoing segment
// meet at the thin foil; their junction is unresolved at apparatus scale.
const events = [
  { angle: -3, offset: 0.015 }, { angle: 5, offset: -0.025 },
  { angle: 1, offset: 0.03 }, { angle: -14, offset: -0.012 },
  { angle: 3, offset: 0.02 }, { angle: -146, offset: -0.03 },
  { angle: -6, offset: 0.005 }, { angle: 0, offset: -0.015 },
];
const emissionDelay = 500;
const flightTime = 1050;
const emissionInterval = 1260;
const lastDetection = emissionDelay + (events.length - 1) * emissionInterval + flightTime;
const zoomTime = 3600;
const fullTurn = Math.PI * 2;
const clamp = x => Math.max(0, Math.min(1, x));

function ease(time, start, end) {
  const t = clamp((time - start) / (end - start));
  return t * t * (3 - 2 * t);
}

function line(ctx, x1, y1, x2, y2, color, width = 1) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function disc(ctx, x, y, radius, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, fullTurn);
  ctx.fill();
}

function label(ctx, value, x, y, color, size, align = 'center') {
  ctx.font = '600 ' + size + 'px system-ui, sans-serif';
  ctx.textAlign = align;
  ctx.lineJoin = 'round';
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#050a0f';
  ctx.strokeText(value, x, y);
  ctx.fillStyle = color;
  ctx.fillText(value, x, y);
}

function drawInstrument(ctx, w, h, cx, cy, radius) {
  const sourceLeft = .055 * w, sourceRight = .20 * w;
  const slit = sourceRight + (cx - sourceRight) * .31;
  const font = w < 420 ? 11 : 14;
  const opening = Math.PI * .928;
  for (const [extra, width, color] of [[4, 7, '#273a50'], [0, 4, '#8ba8b8'], [-3, 1.3, '#c1dbd9']]) {
    ctx.beginPath();
    ctx.arc(cx, cy, radius + extra, -opening, opening);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }
  for (let degrees = -150; degrees <= 150; degrees += 15) {
    const radians = degrees * Math.PI / 180;
    const cos = Math.cos(radians), sin = Math.sin(radians);
    const tick = degrees % 45 === 0 ? 8 : 4;
    line(ctx, cx + (radius + 7) * cos, cy + (radius + 7) * sin,
      cx + (radius + 7 + tick) * cos, cy + (radius + 7 + tick) * sin, '#6a8493');
  }
  const bodyHeight = Math.max(15, radius * .23);
  const housing = ctx.createLinearGradient(0, cy - bodyHeight / 2, 0, cy + bodyHeight / 2);
  housing.addColorStop(0, '#8196a9');
  housing.addColorStop(.42, '#465968');
  housing.addColorStop(1, '#273948');
  ctx.fillStyle = housing;
  ctx.fillRect(sourceLeft, cy - bodyHeight / 2, sourceRight - sourceLeft, bodyHeight);
  ctx.fillStyle = '#091e26';
  ctx.fillRect(sourceRight - 11, cy - bodyHeight * .19, 11, bodyHeight * .38);
  disc(ctx, sourceRight - 5, cy, 3.1, '#81ffe3');
  for (const sign of [-1, 1]) {
    line(ctx, slit, cy + sign * .064 * radius, slit, cy + sign * .25 * radius, '#acc0cc', 4);
  }
  label(ctx, 'α source', (sourceLeft + sourceRight) / 2, cy + bodyHeight / 2 + 18, '#aeede7', font);
  label(ctx, 'Slit', slit, cy - .25 * radius - 9, '#d4e0ec', font);
  label(ctx, 'Gold foil', cx, cy + .63 * radius + 12, '#ffdc8a', font);
  label(ctx, w < 420 ? 'Screen' : 'Scintillation screen', cx, cy + radius + 27, '#d3e7eb', font);
}

// One close-packed plane of Au sites. The camera follows row 0, column 0.
function drawGold(ctx, w, h, cx, cy, radius, scale, zoom) {
  const spacing = radius * .059 * scale;
  const atomRadius = spacing * .48;
  const rowHeight = spacing * Math.sqrt(3) / 2;
  const reveal = ease(zoom, .57, .86);
  const atomColor = ctx.createRadialGradient(-atomRadius * .32, -atomRadius * .36, 0, 0, 0, atomRadius);
  atomColor.addColorStop(0, '#ffedb0');
  atomColor.addColorStop(.42, '#edb647');
  atomColor.addColorStop(.86, '#b06c20');
  atomColor.addColorStop(1, '#573411');
  for (let row = -10; row <= 10; row++) {
    const y = cy + row * rowHeight;
    if (y + atomRadius < 0 || y - atomRadius > h) continue;
    for (let col = -2; col <= 2; col++) {
      const x = cx + spacing * (col + Math.abs(row % 2) / 2);
      if (x + atomRadius < 0 || x - atomRadius > w) continue;
      const selected = row === 0 && col === 0;
      ctx.save();
      ctx.translate(x, y);
      ctx.globalAlpha = selected ? 1 - reveal : 1 - ease(zoom, .64, .85);
      disc(ctx, 0, 0, atomRadius, atomColor);
      ctx.restore();
    }
  }
  if (zoom > .28 && zoom < .79) {
    ctx.save();
    ctx.globalAlpha = ease(zoom, .28, .42) * (1 - ease(zoom, .65, .79));
    ctx.strokeStyle = '#fff1c8';
    ctx.lineWidth = 1.7;
    const r = atomRadius + 5, arm = Math.min(10, r * .4);
    for (const dx of [-1, 1]) for (const dy of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx * (r - arm), cy + dy * r);
      ctx.lineTo(cx + dx * r, cy + dy * r);
      ctx.lineTo(cx + dx * r, cy + dy * (r - arm));
      ctx.stroke();
    }
    ctx.restore();
  }
  if (reveal > 0) {
    ctx.save();
    ctx.globalAlpha = reveal;
    const core = 3 + 24 * ease(zoom, .67, .97);
    const glow = ctx.createRadialGradient(cx, cy, core * .25, cx, cy, core * 2.2);
    glow.addColorStop(0, '#ffda78'); glow.addColorStop(.46, '#b0873b88'); glow.addColorStop(1, '#fbaa4100');
    disc(ctx, cx, cy, core * 2.2, glow);
    const face = ctx.createRadialGradient(cx - core * .35, cy - core * .35, 0, cx, cy, core);
    face.addColorStop(0, '#fff6c9'); face.addColorStop(.65, '#ffcf69'); face.addColorStop(1, '#b57425');
    disc(ctx, cx, cy, core, face);
    line(ctx, cx - core * .44, cy, cx + core * .44, cy, '#513713', 2.5);
    line(ctx, cx, cy - core * .44, cx, cy + core * .44, '#513713', 2.5);
    ctx.restore();
  }
}

function drawBeam(ctx, w, cx, cy, radius, elapsed, reduced) {
  const source = w * .20 - 5;
  events.forEach((event, index) => {
    const age = elapsed - emissionDelay - index * emissionInterval;
    if (age < 0 || (reduced && age < flightTime)) return;
    const impactY = radius * event.offset;
    const angle = event.angle * Math.PI / 180;
    const cos = Math.cos(angle), sin = Math.sin(angle);
    // Distance from (0, impactY) along the outgoing ray to the circular screen.
    const outgoing = Math.sqrt(radius * radius - (impactY * cos) ** 2) - impactY * sin;
    const arrived = age >= flightTime;
    const after = Math.max(0, age - flightTime);
    const ahead = clamp(age / flightTime) * (cx - source + outgoing);
    const travelled = Math.max(0, ahead - (cx - source));
    const x = source + Math.min(ahead, cx - source) + cos * travelled;
    const y = cy + impactY + sin * travelled;
    ctx.save();
    const trail = 1 - ease(after, 140, 950);
    if (trail > 0) {
      ctx.globalAlpha = .66 * trail;
      ctx.strokeStyle = '#65edda'; ctx.lineWidth = 1.7;
      ctx.beginPath(); ctx.moveTo(source, cy + impactY);
      if (travelled > 0) ctx.lineTo(cx, cy + impactY);
      ctx.lineTo(x, y); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    if (arrived) {
      const flash = 1 - ease(after, 40, 410);
      if (flash > 0) {
        ctx.globalAlpha = .4 * flash;
        disc(ctx, x, y, 5 + 8 * (1 - flash), '#aeffcb');
        ctx.globalAlpha = 1;
      }
      disc(ctx, x, y, 2.7 + 1.8 * flash, '#c4ffd3');
    } else {
      disc(ctx, x, y, 8, '#62f5de37');
      disc(ctx, x, y, 3.7, '#a3fff0');
    }
    ctx.restore();
  });
}

export function initFoilExperiment({canvas, runButton, resetButton, zoomButton, status, onNucleus}) {
  const ctx = canvas.getContext('2d');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let phase = 'ready', elapsed = 0, zoomElapsed = 0;
  let frame = 0, previousTime = null, visible = false, firstVisit = true;

  function render() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!ctx || !w || !h) return;
    const ratio = Math.min(devicePixelRatio || 1, 3);
    const pixelWidth = Math.round(w * ratio), pixelHeight = Math.round(h * ratio);
    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
    }
    ctx.setTransform(pixelWidth / w, 0, 0, pixelHeight / h, 0, 0);
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h);
    const radius = Math.min(w * .27, (h - 53) * .46);
    const x = w * .57, y = h * .49;
    const zoom = clamp(zoomElapsed / zoomTime);
    const pan = ease(zoom, 0, .42);
    const cx = x + (w * .5 - x) * pan, cy = y + (h * .5 - y) * pan;
    const latticeScale = Math.max(4, Math.min(w, h) * .108 / (radius * .059));
    const scale = Math.pow(latticeScale, ease(zoom, 0, .42)) * Math.pow(15, ease(zoom, .55, .96));
    const apparatusOpacity = 1 - ease(zoom, .02, .33);
    if (apparatusOpacity > 0) {
      ctx.save();
      ctx.globalAlpha = apparatusOpacity;
      ctx.translate(cx, cy); ctx.scale(scale, scale); ctx.translate(-x, -y);
      drawInstrument(ctx, w, h, x, y, radius);
      ctx.restore();
    }
    drawGold(ctx, w, h, cx, cy, radius, scale, zoom);
    if (zoom === 0) drawBeam(ctx, w, x, y, radius, elapsed, reducedMotion.matches);
    if (zoom > .22) {
      const nucleusView = zoom >= .70;
      ctx.globalAlpha = nucleusView ? ease(zoom, .70, .83)
        : ease(zoom, .22, .37) * (1 - ease(zoom, .59, .70));
      const caption = nucleusView ? 'Gold nucleus  ·  +79e' : 'Gold lattice  ·  Au atoms';
      const size = w < 420 ? 13 : 16;
      ctx.font = '600 ' + size + 'px system-ui, sans-serif';
      ctx.fillStyle = '#080e16ee';
      ctx.fillRect(8, 25 - size - 4, ctx.measureText(caption).width + 14, size + 10);
      label(ctx, caption, 15, 25, '#ffe3a5', size, 'left');
      ctx.globalAlpha = 1;
    }
  }

  function controls() {
    canvas.dataset.phase = phase;
    const zoomed = phase === 'nucleus' || phase === 'zooming';
    runButton.disabled = zoomed;
    zoomButton.disabled = phase === 'zooming';
    runButton.textContent = reducedMotion.matches && phase !== 'complete' ? 'Show next detection'
      : ({playing: 'Pause experiment', paused: 'Resume experiment', complete: 'Replay experiment'})[phase] || 'Run foil experiment';
    zoomButton.textContent = phase === 'nucleus' ? 'Explore this nucleus' : 'Zoom into one nucleus';
  }

  function stopClock() {
    cancelAnimationFrame(frame);
    frame = 0;
    previousTime = null;
  }

  function tick(now) {
    frame = 0;
    const delta = previousTime === null ? 0 : Math.max(0, now - previousTime);
    previousTime = now;
    if (phase === 'playing') {
      elapsed += delta;
      if (elapsed >= lastDetection + 600) {
        phase = 'complete';
        status.textContent = 'Eight particles reached the screen. One scattered back toward the source.';
        controls();
      }
    } else if (phase === 'zooming') {
      zoomElapsed = Math.min(zoomTime, zoomElapsed + delta);
      if (zoomElapsed === zoomTime) {
        phase = 'nucleus';
        status.textContent = 'The selected lattice site contains a gold nucleus with charge +79e.';
        controls();
        render();
        onNucleus();
        return;
      }
    }
    render();
    schedule();
  }

  function schedule() {
    if (!frame && visible && !document.hidden && (phase === 'playing' || phase === 'zooming')) {
      frame = requestAnimationFrame(tick);
    }
  }

  function rewind() {
    stopClock();
    elapsed = 0; zoomElapsed = 0; phase = 'ready';
    status.textContent = 'The source, slit, gold foil, and detector screen are ready.';
    controls(); render();
  }

  function reset() {
    firstVisit = false;
    rewind();
  }

  function showCanvas() {
    const bounds = canvas.getBoundingClientRect();
    const visibleHeight = Math.min(innerHeight, bounds.bottom) - Math.max(0, bounds.top);
    if (visibleHeight < Math.min(innerHeight, bounds.height) * .65) {
      canvas.scrollIntoView({block: 'center', behavior: reducedMotion.matches ? 'instant' : 'smooth'});
    }
  }

  runButton.addEventListener('click', () => {
    firstVisit = false;
    if (phase === 'complete') rewind();
    if (reducedMotion.matches) {
      showCanvas();
      const detected = Math.max(0, Math.floor((elapsed - emissionDelay - flightTime) / emissionInterval) + 1);
      elapsed = emissionDelay + detected * emissionInterval + flightTime;
      phase = detected === events.length - 1 ? 'complete' : 'paused';
      status.textContent = 'Detection ' + (detected + 1) + ' of ' + events.length + '. ' +
        (Math.abs(events[detected].angle) > 90 ? 'The particle scattered back toward the source.' : 'The particle reached the forward screen.');
    } else if (phase === 'playing') {
      phase = 'paused'; stopClock();
      status.textContent = 'Experiment paused.';
    } else {
      showCanvas();
      phase = 'playing'; previousTime = null;
      status.textContent = 'Watch where the particles strike the screen.';
      schedule();
    }
    controls(); render();
  });
  resetButton.addEventListener('click', reset);
  zoomButton.addEventListener('click', () => {
    firstVisit = false;
    if (phase === 'nucleus') { onNucleus(); return; }
    if (!reducedMotion.matches) showCanvas();
    stopClock();
    zoomElapsed = reducedMotion.matches ? zoomTime : 0;
    phase = reducedMotion.matches ? 'nucleus' : 'zooming';
    status.textContent = reducedMotion.matches ? 'One gold nucleus, charge +79e.' : 'Following one site from the gold foil to its nucleus.';
    controls(); render();
    if (phase === 'nucleus') onNucleus();
    else schedule();
  });

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible && firstVisit && !reducedMotion.matches) {
      firstVisit = false; phase = 'playing'; controls();
      status.textContent = 'Watch where the particles strike the screen.';
    }
    if (visible) schedule();
    else stopClock();
  }, {threshold: 0}).observe(canvas);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopClock(); else schedule();
  });
  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches) {
      firstVisit = false;
      if (phase === 'zooming') {
        stopClock(); zoomElapsed = zoomTime; phase = 'nucleus';
        controls(); render(); onNucleus(); return;
      }
      if (phase === 'playing') {
        stopClock();
        phase = elapsed >= lastDetection ? 'complete' : 'paused';
        status.textContent = 'Animation paused. Advance detections one at a time.';
      }
    }
    controls(); render();
  });
  new ResizeObserver(render).observe(canvas);
  rewind();
  return {reset};
}
