const WIDTH = 720;
const HEIGHT = 345;
const SKIN = '#e8a879';
const HAIR = '#302034';
const SHIRT = '#72efe0';
const TROUSERS = '#aab7ff';

const POSES = {
  dribble: { hands: [[-29, 24], [33, 36]], feet: [[-22, 65], [24, 64]] },
  read: { hands: [[-19, 44], [19, 44]], feet: [[-27, 53], [25, 53]] },
  leap: { hands: [[-27, 0], [27, 4]], feet: [[-27, 63], [29, 49]] },
  study: { hands: [[16, 41], [31, 38]], feet: [[-22, 64], [19, 66]] },
};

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

function drawParent(ctx, x, shirt, skin, hair) {
  box(ctx, x - 23, 117, 46, 34, 14, shirt);
  oval(ctx, x, 97, 19, 22, hair);
  oval(ctx, x, 104, 16, 17, skin);
  oval(ctx, x - 6, 103, 2, 2.5, HAIR);
  oval(ctx, x + 6, 103, 2, 2.5, HAIR);
  line(ctx, 1.6, '#844d63', [x - 3, 111], [x, 112], [x + 3, 111]);
  line(ctx, 3, shirt, [x - 8, 121], [x + 8, 121]);
}

function drawWindow(ctx, looking) {
  box(ctx, 42, 31, 178, 130, 12, '#506d85');
  box(ctx, 50, 39, 162, 114, 6, '#132750');
  oval(ctx, 85, 68, 14, 14, '#fbe9a6');
  oval(ctx, 92, 64, 13, 13, '#132750');
  for (const [x, y] of [[110, 55], [169, 69], [184, 53], [64, 92], [150, 53]]) {
    oval(ctx, x, y, 1.7, 1.7, '#a9dffb');
  }
  line(ctx, 3, '#294267', [51, 130], [85, 112], [113, 132], [157, 108], [211, 135]);
  if (looking) {
    drawParent(ctx, 94, '#6eb8db', '#eab38d', '#38364d');
    drawParent(ctx, 165, '#ba96ec', '#bd8068', '#2d2439');
  }
  line(ctx, 4, '#57748d', [130, 41], [130, 151]);
  box(ctx, 36, 151, 189, 13, 4, '#86a8bd');
}

function drawRoom(ctx, looking) {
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

  drawWindow(ctx, looking);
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

function drawChild(ctx, x, y, pose, opacity) {
  const { hands, feet } = POSES[pose];
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = opacity;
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

function drawWriting(ctx, x, time, opacity) {
  const tip = x + Math.sin(time * 8) * 5;
  ctx.save();
  ctx.globalAlpha = opacity;
  line(ctx, 4.5, SKIN, [526, 216], [tip - 2, 219]);
  line(ctx, 2.8, '#ffdf80', [tip + 4, 211], [tip - 2, 223]);
  oval(ctx, tip - 2, 223, 1.3, 1.3, HAIR);
  ctx.restore();
}

function drawScene(ctx, looking, time) {
  drawRoom(ctx, looking);
  if (!looking) {
    const bounce = Math.abs(Math.sin(time * 3));
    drawChild(ctx, 112, 226, 'dribble', .78);
    oval(ctx, 149, 279 - 32 * bounce, 10, 10, '#ffb77d');
    line(ctx, 1.3, '#a35c5a', [140, 279 - 32 * bounce], [158, 279 - 32 * bounce]);
    drawChild(ctx, 257, 229 + Math.sin(time * 2) * 1.5, 'read', .73);
    box(ctx, 240, 271, 34, 10, 2, '#f9d595');
    line(ctx, 1.5, '#b08269', [257, 273], [257, 280]);
    drawChild(ctx, 378, 211 - 16 * bounce, 'leap', .81);
    line(ctx, 2, '#bad1fa', [409, 195], [417, 188]);
    line(ctx, 2, '#bad1fa', [415, 198], [424, 196]);
  }
  drawChild(ctx, 523, 181, 'study', looking ? 1 : .67);
  drawDesk(ctx);
  drawWriting(ctx, 557, time, looking ? 1 : .67);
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
          Look away to see the child in several places. Look through the window to see the child at the study desk.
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
  let startedAt = 0;

  if (ctx) {
    const scale = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(WIDTH * scale);
    canvas.height = Math.round(HEIGHT * scale);
    ctx.setTransform(canvas.width / WIDTH, 0, 0, canvas.height / HEIGHT, 0, 0);
  }

  function animate(now) {
    if (!startedAt) startedAt = now;
    drawScene(ctx, looking, (now - startedAt) / 1000);
    frame = requestAnimationFrame(animate);
  }

  function updateAnimation() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    startedAt = 0;
    if (!ctx) return;
    drawScene(ctx, looking, .24);
    if (visible && !document.hidden && !motionPreference.matches) {
      frame = requestAnimationFrame(animate);
    }
  }

  function updateView() {
    controls.forEach(button => {
      button.setAttribute('aria-pressed', String((button.dataset.look === 'in') === looking));
    });
    const state = looking
      ? 'The parents peek in. One child is writing at the desk.'
      : 'The parents look away. The same child appears in four places around the room.';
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
