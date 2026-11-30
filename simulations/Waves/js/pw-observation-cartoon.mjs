const WIDTH = 720;
const HEIGHT = 345;
const SKIN = '#e8a879';
const HAIR = '#302034';
const SHIRT = '#72efe0';
const TROUSERS = '#aab7ff';

const POSES = {
  dribble: { hands: [[-29, 24], [33, 36]], feet: [[-22, 65], [24, 64]] },
  toy: { hands: [[-17, 42], [21, 47]], feet: [[-24, 53], [25, 53]] },
  leap: { hands: [[-27, 0], [27, 4]], feet: [[-27, 63], [29, 49]] },
  study: { hands: [[16, 41], [31, 38]], feet: [[-22, 64], [19, 66]] },
};

const PLAY_ROUTE = [
  { time: 0, x: 112, y: 226, pose: 'dribble' },
  { time: 1.45, x: 112, y: 226, pose: 'dribble' },
  { time: 3.2, x: 271, y: 220, pose: 'run' },
  { time: 4.25, x: 406, y: 221, pose: 'run', jump: true },
  { time: 6.1, x: 582, y: 247, pose: 'toy' },
  { time: 7.6, x: 582, y: 247, pose: 'toy' },
  { time: 10.8, x: 208, y: 226, pose: 'run' },
  { time: 12, x: 112, y: 226, pose: 'dribble' },
];
const PLAY_DURATION = PLAY_ROUTE.at(-1).time;

function box(ctx, x, y, w, h, radius, fill, outline) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fillStyle = fill;
  ctx.fill();
  if (outline) {
    ctx.lineWidth = 2;
    ctx.strokeStyle = outline;
    ctx.stroke();
  }
}

function oval(ctx, x, y, rx, ry, fill) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, 2 * Math.PI);
  ctx.fillStyle = fill;
  ctx.fill();
}

function line(ctx, width, color, ...points) {
  ctx.beginPath();
  ctx.lineWidth = width;
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.moveTo(...points[0]);
  for (const point of points.slice(1)) ctx.lineTo(...point);
  ctx.stroke();
}

function drawEyes(ctx, x, y, time, color) {
  const blink = Math.max(0, 1 - Math.abs(time % 3.8 - 3.4) / .13);
  const height = 9 - 8 * blink;
  for (const dx of [-12, 12]) {
    const center = x + dx;
    oval(ctx, center, y, 10, height, '#fff3d7');
    if (height > 2.5) {
      oval(ctx, center + 3, y + height * .18, 4.2, height * .68, color);
      oval(ctx, center + 3.8, y + height * .23, 2.4, height * .47, '#15182c');
      oval(ctx, center + 2, y - height * .12, 1.25, Math.min(height * .23, 1.5), '#fff');
    }
  }
}

function drawWindow(ctx, looking, time) {
  box(ctx, 42, 31, 178, 130, 12, '#506d85');
  box(ctx, 50, 39, 162, 114, 6, '#132750');
  oval(ctx, 85, 68, 14, 14, '#fbe9a6');
  oval(ctx, 92, 64, 13, 13, '#132750');
  for (const [x, y] of [[110, 55], [169, 69], [184, 53], [64, 92], [150, 53]]) {
    oval(ctx, x, y, 1.7, 1.7, '#a9dffb');
  }
  line(ctx, 3, '#294267', [51, 130], [85, 112], [113, 132], [157, 108], [211, 135]);
  if (looking) {
    drawEyes(ctx, 93, 103, time, '#639cd1');
    drawEyes(ctx, 167, 108, time + 1.04, '#b07b69');
  }
  line(ctx, 4, '#57748d', [130, 41], [130, 151]);
  box(ctx, 36, 151, 189, 13, 4, '#86a8bd');
}

function drawRoom(ctx, looking, time) {
  const wall = ctx.createLinearGradient(0, 0, 0, 258);
  wall.addColorStop(0, '#203653');
  wall.addColorStop(1, '#122338');
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.fillStyle = '#14253a';
  ctx.fillRect(0, 248, WIDTH, 97);
  line(ctx, 4, '#4a6479', [0, 246], [WIDTH, 246]);
  for (const x of [-25, 87, 200, 310, 421, 533, 647, 760]) {
    line(ctx, 1.5, '#2a4057', [x, 250], [360 + (x - 360) * 1.35, 345]);
  }
  oval(ctx, 306, 288, 183, 36, '#3e4c76');
  oval(ctx, 306, 286, 170, 29, '#56618f');
  oval(ctx, 306, 284, 154, 24, '#455780');

  drawWindow(ctx, looking, time);
  box(ctx, 294, 47, 67, 79, 6, '#15283f', '#7c95b3');
  oval(ctx, 326, 84, 13, 13, '#c5b1f6');
  line(ctx, 3, '#f6d799', [307, 91], [322, 91], [345, 75]);
  oval(ctx, 345, 105, 2, 2, '#84e0e7');

  box(ctx, 40, 208, 129, 40, 6, '#875874', '#be8894');
  box(ctx, 48, 216, 113, 22, 4, '#523f66');
  for (const [x, color] of [[56, '#aeb8ff'], [69, '#f7b779'], [83, '#77dcda'], [100, '#e5a4df']]) {
    box(ctx, x, 196, 10, 26, 2, color);
  }
  line(ctx, 5, '#87ae8b', [672, 203], [672, 175], [660, 166]);
  line(ctx, 4, '#a2cc99', [672, 191], [689, 178]);
  oval(ctx, 659, 167, 10, 5, '#aad39d');
  oval(ctx, 688, 178, 10, 5, '#93c27e');
  box(ctx, 659, 202, 29, 40, 5, '#c98f89');

  oval(ctx, 549, 278, 113, 18, '#101b2d');
  box(ctx, 478, 231, 12, 50, 4, '#63809d');
  box(ctx, 627, 231, 12, 50, 4, '#63809d');
  box(ctx, 485, 198, 40, 46, 8, '#635988');
  box(ctx, 488, 244, 8, 30, 3, '#776f9e');
  box(ctx, 517, 244, 8, 30, 3, '#776f9e');
}

function drawDesk(ctx) {
  box(ctx, 463, 225, 190, 15, 4, '#d4a692');
  line(ctx, 2, '#f0c2ac', [470, 228], [647, 228]);
  box(ctx, 543, 219, 42, 9, 2, '#e8eefe');
  line(ctx, 1.5, '#9aaed1', [552, 222], [575, 222]);
  line(ctx, 5, '#e9959e', [627, 224], [628, 191], [606, 178]);
  box(ctx, 591, 174, 32, 12, 5, '#ffab9d');
  oval(ctx, 606, 185, 10, 3, '#ffe5b0');
  oval(ctx, 628, 225, 15, 4, '#e9959e');
}

function drawChild(ctx, x, y, { hands, feet }) {
  ctx.save();
  ctx.translate(x, y);
  const [leftFoot, rightFoot] = feet;
  line(ctx, 10, TROUSERS, [-6, 38], leftFoot);
  line(ctx, 10, TROUSERS, [6, 38], rightFoot);
  for (const [fx, fy] of feet) oval(ctx, fx + 3, fy, 9, 4.5, '#eeeefb');
  for (const [index, hand] of hands.entries()) {
    line(ctx, 7, SKIN, [index === 0 ? -11 : 11, 24], hand);
  }
  box(ctx, -14, 15, 28, 28, 8, SHIRT);
  oval(ctx, 0, -2, 20, 20, HAIR);
  oval(ctx, -11, -13, 9, 8, HAIR);
  oval(ctx, 12, -13, 9, 8, HAIR);
  oval(ctx, -16, 3, 4, 5, SKIN);
  oval(ctx, 16, 3, 4, 5, SKIN);
  oval(ctx, 0, 3, 16, 16, SKIN);
  oval(ctx, -8, -9, 10, 6, HAIR);
  oval(ctx, -5, 2, 2, 2.5, HAIR);
  oval(ctx, 6, 2, 2, 2.5, HAIR);
  line(ctx, 1.5, '#964d63', [-3, 9], [1, 11], [5, 9]);
  ctx.restore();
}

function drawWriting(ctx, x, time) {
  const tip = x + Math.sin(time * 8) * 5;
  line(ctx, 4.5, SKIN, [526, 216], [tip - 2, 219]);
  line(ctx, 2.8, '#ffdf80', [tip + 4, 211], [tip - 2, 223]);
  oval(ctx, tip - 2, 223, 1.3, 1.3, HAIR);
}

function mix(a, b, fraction) {
  return a + (b - a) * fraction;
}

function mixPoses(from, to, fraction) {
  const points = (start, end) => start.map(([x, y], i) =>
    [mix(x, end[i][0], fraction), mix(y, end[i][1], fraction)]);
  return { hands: points(from.hands, to.hands), feet: points(from.feet, to.feet) };
}

function getPlayMoment(time) {
  const phase = time % PLAY_DURATION;
  const next = PLAY_ROUTE.findIndex(step => phase < step.time);
  const from = PLAY_ROUTE[next - 1];
  const to = PLAY_ROUTE[next];
  const progress = (phase - from.time) / (to.time - from.time);
  const ease = progress * progress * (3 - 2 * progress);
  const stride = 22 * Math.sin(phase * 17);
  const run = {
    hands: [[-17 - .55 * stride, 33], [17 + .55 * stride, 31]],
    feet: [[stride - 9, 63 - Math.max(0, stride * .32)],
      [9 - stride, 63 - Math.max(0, -stride * .32)]],
  };
  const stance = mixPoses(POSES[from.pose] ?? run, POSES[to.pose] ?? run, ease);
  const jump = to.jump ? Math.sin(Math.PI * progress) ** 2 : 0;
  return {
    phase,
    x: mix(from.x, to.x, ease),
    y: mix(from.y, to.y, ease) - 44 * jump,
    pose: mixPoses(stance, POSES.leap, jump),
  };
}

function drawPlayThings(ctx, phase) {
  const bounce = phase >= 0 && phase < 1.55 ? Math.sin(phase * Math.PI / 1.55 * 2) ** 2 : 0;
  const ballY = 285 - 32 * bounce;
  oval(ctx, 149, ballY, 10, 10, '#ffb77d');
  line(ctx, 1.3, '#a35c5a', [140, ballY], [158, ballY]);
  const playingWithCar = Math.max(0, 1 - Math.abs(phase - 6.85) / .75);
  const carX = 599 + 11 * Math.sin(phase * 11) * playingWithCar;
  box(ctx, carX - 16, 290, 32, 10, 4, '#e9b0ff');
  box(ctx, carX - 8, 284, 16, 10, 3, '#e9b0ff');
  oval(ctx, carX - 9, 300, 4, 4, '#0f1825');
  oval(ctx, carX + 9, 300, 4, 4, '#0f1825');
}

function drawScene(ctx, looking, time) {
  drawRoom(ctx, looking, time);
  if (looking) {
    drawChild(ctx, 523, 181, POSES.study);
    drawDesk(ctx);
    drawPlayThings(ctx, -1);
    drawWriting(ctx, 557, time);
    return;
  }
  const { phase, x, y, pose } = getPlayMoment(time);
  drawDesk(ctx);
  drawChild(ctx, x, y, pose);
  drawPlayThings(ctx, phase);
}

export function mountObservationCartoon(root) {
  if (!root) return;
  root.innerHTML = `
    <div class="observation-cartoon">
      <div class="observation-cartoon-bar">
        <h3>When the parents look</h3>
        <div class="observation-cartoon-controls" role="group" aria-label="What the parents are doing">
          <button type="button" data-look="away" aria-pressed="true">Look away</button>
          <button type="button" data-look="in" aria-pressed="false">Look through the window</button>
        </div>
      </div>
      <figure>
        <canvas width="${WIDTH}" height="${HEIGHT}" role="img" aria-label="A cartoon of a child's room with a window and a study desk.">
          Look away to watch the child run and play. Look through the window to see two pairs of eyes and the child writing.
        </canvas>
        <figcaption>
          <span class="observation-cartoon-caption" role="status"></span>
          Real slit detectors physically interact with electrons and record which slit they pass through. The cartoon is a joke about the contrast between the two pictures.
        </figcaption>
      </figure>
    </div>`;
  const canvas = root.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const controls = root.querySelectorAll('button[data-look]');
  const caption = root.querySelector('.observation-cartoon-caption');
  const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
  let looking = false;
  let visible = !('IntersectionObserver' in window);
  let frame = 0;
  let previousFrame = null;
  const sceneTime = { looking: .24, away: .24 };

  if (ctx) {
    const scale = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(WIDTH * scale);
    canvas.height = Math.round(HEIGHT * scale);
    ctx.setTransform(canvas.width / WIDTH, 0, 0, canvas.height / HEIGHT, 0, 0);
  }

  function animate(now) {
    const scene = looking ? 'looking' : 'away';
    if (previousFrame !== null) sceneTime[scene] += Math.min((now - previousFrame) / 1000, .05);
    previousFrame = now;
    drawScene(ctx, looking, sceneTime[scene]);
    frame = requestAnimationFrame(animate);
  }

  function updateAnimation() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    previousFrame = null;
    if (!ctx) return;
    drawScene(ctx, looking, sceneTime[looking ? 'looking' : 'away']);
    if (visible && !document.hidden && !motionPreference.matches) {
      frame = requestAnimationFrame(animate);
    }
  }

  function updateView() {
    controls.forEach(button => {
      button.setAttribute('aria-pressed', String((button.dataset.look === 'in') === looking));
    });
    const state = looking
      ? 'Two pairs of eyes peek in. The child writes at the desk.'
      : 'The parents look away. The child runs and plays around the room.';
    caption.textContent = state;
    canvas.setAttribute('aria-label', state);
    updateAnimation();
  }

  controls.forEach(button => button.addEventListener('click', () => {
    looking = button.dataset.look === 'in';
    updateView();
  }));
  motionPreference.addEventListener('change', updateAnimation);
  document.addEventListener('visibilitychange', updateAnimation);
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      updateAnimation();
    });
    observer.observe(canvas);
  }
  updateView();
}
