const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const read = file => fs.readFileSync(path.join(__dirname, "..", file), "utf8");
const page = read("quizzes/newtons-laws.html");
const [topic] = JSON.parse(page.match(/<script id="quiz-bank" type="application\/json">([\s\S]*?)<\/script>/)[1]);
const { questions } = topic;
assert.equal(topic.questionCount, 20);
assert.equal(questions.length, 20);
assert.equal(topic.marksPerQuestion, 1);
assert.ok(topic.showExplanations && topic.orderByLevel);
assert.ok(page.includes('data-quiz-topic="' + topic.id + '"'));
assert.ok(page.includes('data-question-figure'));
for (const file of ["physics/quizzes.html", "physics/skills-data.js", "sitemap.xml"]) {
  assert.ok(read(file).includes("quizzes/newtons-laws.html"), file);
}
for (const file of ["js/account.js", "js/scores.js", "js/admin-results.js"]) {
  assert.ok(read(file).includes('"' + topic.quizId + '"'), file);
}
for (const field of [q => q.id, q => q.prompt, q => q.figure.src]) {
  assert.equal(new Set(questions.map(field)).size, 20);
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
      const [, number, actualUnit, direction] = value.match(/^(\d+(?:\.\d+)?)\s(N|m\/s²?)(?: (right|left|up|down))?$/u) || [];
      assert.equal(actualUnit, unit, name + " unit in " + option);
      return Number(number) * (["left", "down"].includes(direction) ? -1 : 1);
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
assert.equal(checked.size, questions.length);
console.log("PASS: 20 unique questions and figures, four options each, one valid answer per question, hints, solutions and site links.");
