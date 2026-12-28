// Solve from the stated givens, independently of the stored keys and explanations.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const read = file => fs.readFileSync(path.resolve(__dirname, "..", file), "utf8");
const { PI, hypot, sin, cos, sqrt } = Math;
const g = 10;
const deg = PI / 180;
const y = (v, t) => v * t - g * t * t / 2;
const fallTime = (h, v = 0) => (v + sqrt(v * v + 2 * g * h)) / g;
const projectile = [
  [hypot(24, 18), "m/s"], [20 * cos(60 * deg), "m/s"], [20 * sin(30 * deg) / g, "s"],
  [y(20, 20/g), "m"], [fallTime(0, 15), "s"], [8 * fallTime(20), "m"],
  [20 - g * 3, "m/s"], [hypot(7, 24 - g * 2.4), "m/s"], ["10 m/s² down"],
  [fallTime(45), "s"], [hypot(12, 19 - g), "m/s"], [y(20, 10/10), "m"],
  [6 * fallTime(40, 10), "m"], [hypot(15, g * fallTime(20)), "m/s"],
  [fallTime(-15, 20), "s"], // Later root, with negative vertical velocity.
  [hypot(60/3, g * 3/2), "m/s"], [y(15, 16/8) - 8, "m"], [90 - 30, "°"],
  [sqrt(40 * g), "m/s"], [hypot(15 * (3-1), y(20,3) - y(20,1)) / (3-1), "m/s"]
];
assert.ok(20 - g * fallTime(-15, 20) < 0);
assert.equal(y(20,1), y(20,3));
assert.equal(projectile[18][0] ** 2 * sin(2 * 45 * deg) / g, 40); // Minimum attained.
const circular = [
  [2*PI*3/6, "m/s"], [60/120, "s"], [2*PI/4, "rad/s"], [8*PI/2, "m"],
  [2*5, "m"], [2*3, "m/s"], [6**2/4, "m/s²"],
  ["Upwards"], // The positive tangent at (r,0).
  ["Downwards"], // The inward normal at (0,r).
  [15/5, "Hz"], [hypot(6,6)/3, "m/s"], [(8-(-8))/4, "m/s²"],
  [10**2/5, "m"], [(2*PI*2)**2 * 0.5, "m/s²"], [6/2, ""],
  [hypot(4**2/4,3), "m/s²"], [3*2, "m/s²"], [1*2 + 0.5*2*2**2, "rad"],
  [sqrt(4*9), "m/s"], [1/(1/6 - 1/9), "s"]
];
assert.equal(circular[18][0] ** 2 / 9, 4); // Equality is allowed.
assert.equal(circular[19][0] / 6 - circular[19][0] / 9, 1); // One lap gained.

function value(option, unit) {
  const suffix = unit === "°" || unit === "" ? unit : " " + unit;
  assert.ok(option.endsWith(suffix), "Unexpected unit in " + option);
  const expression = option.slice(0, option.length - suffix.length).replace("−", "-");
  const match = /^([+-]?)(\d+(?:\.\d+)?)?(π²|π|√2)?(?:\/(\d+))?$/.exec(expression);
  assert.ok(match && (match[2] || match[3]), "Invalid option " + option);
  const [, sign, n, symbol, divisor] = match;
  const factor = { "π":PI, "π²":PI**2, "√2":sqrt(2) };
  return (sign === "-" ? -1 : 1) * (n || 1) * (symbol ? factor[symbol] : 1) / (divisor || 1);
}
const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 0.001, actual + " vs " + expected);
function checkFlight(f, svg) {
  const [x0,y0,cx,cy,x1,y1] = svg.match(/d="M([\d. -]+) Q([\d. -]+)" [^>]*class="flight"/).slice(1).join(" ").split(" ").map(Number);
  const duration = fallTime(f.height, f.vy);
  const scale = (x1 - x0) / (duration * f.vx);
  assert.ok(scale > 0);
  close(y1, 213);
  const position = t => [x0 + f.vx*t*scale, y1 - (f.height + y(f.vy,t))*scale];
  for (const u of [0, 0.25, 0.5, 0.75, 1]) {
    const [x, h] = position(u * duration);
    const curve = (a, b, c) => (1-u)**2 * a + 2*(1-u)*u*b + u*u*c;
    close(curve(x0,cx,x1),x);
    close(curve(y0,cy,y1),h);
  }
  const dots = [...svg.matchAll(/<circle cx="([\d.]+)" cy="([\d.]+)" r="7" fill="#71edbf"/g)];
  assert.equal(dots.length, f.marks.length);
  f.marks.forEach((t,i) => {
    const [x,h] = position(t);
    close(+dots[i][1], x);
    close(+dots[i][2], h);
  });
  if (f.netHeight) {
    const net = svg.match(/M([\d.]+) 213 L([\d.]+) ([\d.]+)" [^>]*stroke-width="5"/);
    close((net[1]-x0)/scale, 16);
    close(+net[1], +net[2]);
    close((213-net[3])/scale, 8);
  }
}
function checkCircle(f, svg) {
  const [x, h, angle] = svg.match(/translate\(([\d.]+) ([\d.]+)\) rotate\(([-\d.]+)\)/).slice(1).map(Number);
  const dx = x - 139, dy = 138 - h;
  close(hypot(dx,dy), 88);
  close(dx*cos(angle*deg) - dy*sin(angle*deg), 0); // Tangent arrow.
  const direction = Math.sign(f.sweepDegrees) || f.sense;
  close(-dx*sin(angle*deg) - dy*cos(angle*deg), direction*88);
  const arc = svg.match(/M([\d.]+) ([\d.]+) A88 88 0 0 ([01]) ([\d.]+) ([\d.]+)/);
  const partial = Math.abs(f.sweepDegrees) > 0 && Math.abs(f.sweepDegrees) < 360;
  assert.equal(Boolean(arc), partial);
  if (partial) {
    const [x0,y0,cw,x1,y1] = arc.slice(1).map(Number);
    close(hypot(x1-x0, y1-y0), 2*88*sin(Math.abs(f.sweepDegrees)*deg/2));
    assert.equal(cw, direction < 0 ? 1 : 0);
  }
}
for (const [type, solutions] of Object.entries({ projectile, circular })) {
  const bank = JSON.parse(read("assets/data/question_banks/physics_" + type + "_motion.json"));
  assert.equal(bank.length, 20);
  assert.equal(new Set(bank.map(q => q.promptLatex)).size, 20);
  bank.forEach((q, i) => {
    const [result, unit] = solutions[i];
    const f = q.figure;
    assert.equal(q.difficultyLevel, i < 10 ? 1 : 2);
    assert.ok(q.hintsLatex[0] && q.explanationLatex && f.alt);
    assert.equal(f.image, "../assets/graphs/kinematics/" + type + "-" + String(i+1).padStart(2,"0") + ".svg");
    assert.equal(q.optionsLatex.length, 4);
    const choices = q.optionsLatex.map(o => unit === undefined ? o : value(o,unit));
    assert.equal(new Set(choices).size, 4);
    const matches = q.optionsLatex.filter((o,j) => unit === undefined ? o === result : Math.abs(choices[j] - result) < 1e-8);
    assert.deepEqual(matches, [q.answerLatex], q.id);
    const svg = read("quizzes/" + f.image);
    if (type === "projectile") checkFlight(f,svg);
    else checkCircle(f,svg);
  });
  if (type === "circular") {
    assert.deepEqual(bank.slice(7,9).map(q => [q.figure.startDegrees,q.figure.sense]), [[0,1],[90,-1]]);
    close(bank[14].figure.innerFraction, 2/6);
  }
  console.log("PASS: " + type + " — 20 independent solutions, 80 options and 20 schematic figures.");
}
