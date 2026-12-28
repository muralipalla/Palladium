const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const read = file => fs.readFileSync(path.join(__dirname, "..", file), "utf8");
const page = read("quizzes/newtons-laws.html");
const [topic] = JSON.parse(page.match(/<script id="quiz-bank" type="application\/json">([\s\S]*?)<\/script>/)[1]);
const { questions } = topic;
assert.equal(topic.questionCount, 20);
assert.equal(questions.length, 60);
assert.deepEqual(Object.keys(topic.concepts), ["contact", "systems", "planes"]);
for (const id of ["lift-stack", "lift-floor", "lift-inverse", "platform-friction", "braking-platform"]) {
  assert.equal(questions.find(q => q.id === "nl-" + id)?.concept, "systems", id);
}
for (const kind of ["slope", "pulley"]) {
  assert.equal(questions.filter(q => q.concept === "planes" && q.id.startsWith("nl-" + kind + "-")).length, 10);
}
let initial = 0;
for (const [name, concept] of Object.entries(topic.concepts)) {
  const group = questions.filter(q => q.concept === name);
  assert.equal(group.length, 20, concept.title);
  assert.ok(group.some(q => q.id === concept.preview));
  assert.ok(concept.initial > 0 && concept.initial <= group.length);
  initial += concept.initial;
}
assert.equal(initial, topic.questionCount);
assert.equal(topic.marksPerQuestion, 1);
assert.ok(topic.showExplanations && topic.orderByLevel);
assert.ok(page.includes('data-quiz-topic="' + topic.id + '"'));
assert.ok(page.includes('data-question-figure'));
for (const file of ["physics/quizzes.html", "physics/skills-data.js", "sitemap.xml"]) {
  assert.ok(read(file).includes("quizzes/newtons-laws.html"), file);
}
for (const file of ["js/account.js", "js/scores.js", "js/admin-results.js"]) {
  assert.ok(read(file).includes('"' + topic.quizId + '"'), file);
  assert.ok(read(file).includes('"physics-daily-practice-v1": "Kinematics"'), file);
}
assert.ok(read("physics/quizzes.html").includes("<span>Kinematics</span>"));
assert.ok(read("quizzes/universal_quiz_latex.html").includes('getElementById("quizTitle").textContent = "Kinematics"'));
for (const field of [q => q.id, q => q.prompt, q => q.figure.src]) {
  assert.equal(new Set(questions.map(field)).size, questions.length);
}

// Read magnitudes from the prompts in order. Right and up are positive.
// For coupled systems, test each choice against the separate equations of motion.
const checked = new Set();
function check(name, unit, accepts) {
  const q = questions.find(q => q.id === "nl-" + name);
  assert.ok(q && q.hint && q.explanation && q.figure.alt, name);
  assert.ok([1, 2].includes(q.level));
  assert.equal(q.options.length, 4);
  assert.equal(new Set(q.options).size, 4);
  assert.ok(read("quizzes/" + q.figure.src).includes("<desc id=\"desc\">" + q.figure.alt + "</desc>"), name);
  const givens = Array.from(q.prompt.matchAll(/(\d+(?:\.\d+)?)\s(?:kg|N|m\/s²?|s)(?![a-z])/gu), m => Number(m[1]));
  const valid = q.options.filter(option => {
    if (!unit) return accepts(option);
    const values = option.split(" and ").map(value => {
      if (value === "At rest") return 0;
      if (unit === "ratio") {
        assert.match(value, /^\d+(?:\.\d+)?$/);
        return Number(value);
      }
      const [, number, actualUnit, direction] = value.match(/^(\d+(?:\.\d+)?)\s(N|N·s|kg|s|m|m\/s²?)(?: (right|left|up|down|uphill|downhill))?$/u) || [];
      assert.equal(actualUnit, unit, name + " unit in " + option);
      return Number(number) * (["left", "down", "downhill"].includes(direction) ? -1 : 1);
    });
    return accepts(givens, ...values);
  });
  assert.equal(valid.length, 1, name + " needs a unique physical answer");
  assert.equal(q.answer, valid[0], name);
  checked.add(q.id);
}

check("coasting", "m/s", ([v, t], u) => (u - v) / t === 0);
check("steady-pull", "N", ([pull], friction) => friction - pull === 0);
check("opposing-forces", "m/s²", ([m, left, right], a) => m * a === right - left);
check("reversal", "N", ([m, left, right, t], f) => f * t === m * (right - (-left)));
check("contact-pair", "N", ([a, b, force], reaction) => force + reaction === 0);
check("weight-pair", null, option => option === "The block pulling Earth up");
check("highest-point", "N", ([m, g], f) => f === -m * g);
check("lowering", "N", ([m, speed, g], tension) => tension - m * g === 0);
check("push-right", "N", ([a, b, push], c) => (push - c) / a === c / b);
check("push-left", "N", ([a, b, push], c) => -c / a === (c - push) / b);
check("three-in-contact", "N", ([a, b, c, push], contact) =>
  (push - contact) / a === contact / (b + c));
check("two-pushes", "N", ([a, b, right, left], c) => (right - c) / a === (c - left) / b);
check("one-rope", "N", ([a, b, pull], t) => t / a === (pull - t) / b);
check("two-ropes", "N", ([a, b, c, pull], ab, bc) =>
  (ab - pull) / a === (bc - ab) / b && (bc - ab) / b === -bc / c);
check("opposed-pulls", "N", ([a, b, left, right], t) => (t - left) / a === (right - t) / b);
check("rope-cut", "m/s", ([a, b, initial, pull, t], va, vb) =>
  a * (va - initial) === 0 && b * (vb - initial) === pull * t);
// T = F mA / (mA + mB) increases strictly with F. Equality is allowed.
check("rope-limit", "N", ([a, b, limit], pull) => a * pull === limit * (a + b));
check("lift", "N", ([m, deceleration, g], normal) => normal - m * g === -m * deceleration);
check("vertical-pair", "N", ([a, b, pull, g], t) => (pull - t - a * g) / a === (t - b * g) / b);
check("free-fall", "N", ([a, b, g], n) => (n - a * g) / a === (-n - b * g) / b);
check("joint-acceleration", "m/s²", ([a, b, f], x) => x * (a + b) === f);
check("drive-force", "N", ([a, b, r], x) => (x - b * r) / a === r);
check("rear-net", "N", ([f, a, b], x) => x / a === (f - x) / b);
check("contact-known", "N", ([a, b, c], x) => (x - c) / a === c / b);
check("front-mass", "kg", ([p, a, c], x) => (p - c) * x === a * c);
check("squeezed", "N", ([a, b, l, r], x) => (l - x) / a === (x - r) / b);
check("larger-left-push", "N", ([a, b, l, r], x) => (l + x) / a === (-r - x) / b);
check("far-contact", "N", ([a, b, c, f], x) => (f - x) * c === (a + b) * x);
check("middle-net", "N", ([a, b, c, p], x) => x * (a + b + c) === -p * b);
check("three-reaction", "N", ([a, b, c, p], x) => (p + x) * c === -x * (a + b));
check("rough-contact", "N", ([a, b, p, u, v], x) => (p - u - x) * b === (x - v) * a);
check("steady-contact", "N", ([a, b, u, v], x) => x - v === 0);
check("contact-limit", "N", ([a, b, limit], x) => b * x === limit * (a + b));
check("push-removed", "N", ([a, b], x) => -x / a === x / b);
check("contact-time", "N·s", ([a, b, p, t], x) => x * (a + b) === p * t * b);
check("lift-stack", "N", ([a, b, r, g], x) => x - a * g === a * r);
check("lift-floor", "N", ([a, b, r, g], x) => x - (a + b) * g === -(a + b) * r);
check("lift-inverse", "m/s²", ([a, b, n, g], x) => a * (g + x) === n);
check("platform-friction", "N", ([m, r], x) => x / m === r);
check("braking-platform", "N", ([r, m], x) => -x / m === -r);
check("slope-release", "m/s²", ([m, g], x) => x * m === m * g / 2);
check("slope-hold", "N", ([m, g], x) => 2 * x === m * g);
check("slope-pull", "m/s²", ([m, p, g], x) => m * (x + 0.6 * g) === p);
check("slope-friction", "m/s²", ([m, f, g], x) => m * x === f - 0.6 * m * g);
check("slope-stop", "s", ([m, v, g], x) => v === g * x / 2);
check("slope-steady", "N", ([m, f, g], x) => x - f === m * g / 2);
check("slope-rest", "N", ([m, p, g], x) => x + p === m * g / 2);
check("slope-cable", "m/s²", ([m, t, g], x) => m * (x + g / 2) === t);
check("slope-contact", "N", ([a, b, p, g], x) => (p - x - a * g / 2) * b === (x - b * g / 2) * a);
check("slope-distance", "m", ([m, t, g], x) => 2 * x === 0.6 * g * t * t);
check("pulley-direction", "m/s²", ([a, b, g], x) => a * (g - x) === b * (g + x));
check("pulley-tension", "N", ([a, b, g], x) => (x - a * g) * b === (b * g - x) * a);
check("pulley-balanced", "m/s", ([m, v, t], x) => (x + v) / t === 0);
check("pulley-mass", "kg", ([a, r, g], x) => (x - a) * g === (x + a) * r);
check("pulley-support", "N", ([a, b, g], x) => x * (a + b) === 4 * a * b * g);
check("pulley-table", "m/s²", ([a, b, g], x) => a * x === b * (g - x));
check("pulley-rough", "N", ([a, b, f, g], x) => (x - f) * b === (b * g - x) * a);
check("pulley-threshold", "kg", ([a, f, g], x) => x * g === f);
check("pulley-incline", "m/s²", ([a, b, g], x) => Math.round(100 * (b * g - a * g / 2) / (a + b)) === Math.round(100 * x));
check("pulley-steady", "ratio", ([a, b, g], x) => x * a * g === b * g);
assert.equal(checked.size, questions.length);
console.log("PASS: three concepts with 20 unique questions each, 60 figures, one valid choice per question, hints, solutions and site links.");
