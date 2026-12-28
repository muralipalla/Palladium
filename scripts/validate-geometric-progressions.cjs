const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const read = file => fs.readFileSync(path.join(root, file), "utf8");
const bank = "assets/data/question_banks/maths_geometric_progressions.json";
const page = read("quizzes/geometric_progressions_quiz.html");
const [topic] = JSON.parse(read(bank));
const { questions } = topic;
assert.equal(topic.id, "geometric-progressions");
assert.equal(topic.quizId, "geometric-progressions-v1");
assert.equal(topic.questionCount, 10);
assert.equal(topic.marksPerQuestion, 1);
assert.equal(topic.showExplanations, true);
assert.equal(questions.length, 50);
assert.equal(new Set(questions.map(q => q.prompt)).size, 50);
assert.ok(page.includes('data-quiz-topic="' + topic.id + '"'));
assert.ok(page.includes('data-quiz-bank="../' + bank + '"'));
assert.ok(page.includes('class="back-link" href="maths_skill_builders.html"'));
assert.ok(page.includes("../js/maths-vector-quiz.js"));
assert.ok(read("mathematics/skills-data.js").includes("../quizzes/geometric_progressions_quiz.html"));
for (const file of ["js/account.js", "js/scores.js", "js/admin-results.js"]) {
  assert.ok(read(file).includes('"' + topic.quizId + '"'), file);
}

// Check each choice against the givens before consulting the answer field.
const close = (x, y) => Math.abs(x - y) < 1e-9;
const term = (a, r, n) => a * r ** (n - 1);
const sum = (a, r, n) => Array.from({ length: n }, (_, i) => term(a, r, i + 1)).reduce((x, y) => x + y, 0);
const infinite = (a, r) => Math.abs(r) < 1 ? a / (1 - r) : NaN;
const isGP = xs => xs.slice(2).every((x, i) => x * xs[i] === xs[i + 1] ** 2);
const number = s => {
  const [p, q = 1] = s.replaceAll("−", "-").replaceAll(",", "").split("/").map(Number);
  assert.ok(Number.isFinite(p / q), s);
  return p / q;
};

function check(n, accepts) {
  const q = questions[n - 1];
  assert.equal(q.id, "gp-" + String(n).padStart(2, "0"));
  assert.ok(q.prompt && q.hint && q.explanation, q.id);
  assert.equal(q.options.length, 4);
  assert.equal(new Set(q.options).size, 4);
  const valid = q.options.filter(accepts);
  assert.equal(valid.length, 1, q.id + " must have exactly one valid choice");
  assert.equal(valid[0], q.answer, q.id);
}
function numeric(n, accepts, unit = /^(.+)$/) {
  check(n, option => {
    assert.match(option, unit);
    return accepts(number(option.match(unit)[1]));
  });
}
const equals = (n, expected, unit) => numeric(n, value => close(value, expected), unit);

check(1, s => isGP(s.split(", ").map(number)));
numeric(2, r => 81 * r === 27 && 27 * r === 9);
equals(3, 6 * (24 / -48));
equals(4, term(-5, -5 / -5, 100));
equals(5, term(2, 6 / 2, 6));
equals(6, term(5, -2, 7));
numeric(7, n => term(4, 2, n) === 512, /^(\d+)th$/);
numeric(8, x => x < 12 && x * 2 >= 12 && Number.isInteger(Math.log2(96 / x)));
const formulas = {
  "7 × 2ⁿ": n => 7 * 2 ** n, "2 × 7ⁿ⁻¹": n => 2 * 7 ** (n - 1),
  "7 × 2ⁿ⁻¹": n => 7 * 2 ** (n - 1), "7n": n => 7 * n
};
check(9, s => [7, 14, 28].every((x, i) => formulas[s](i + 1) === x));
equals(10, 3 * 4 ** 1);
numeric(11, a => term(a, 3, 4) === 54);
numeric(12, r => 12 * r ** 3 === -96);
check(13, s => {
  const roots = s.replace(" only", "").split(" and ").map(number);
  return new Set(roots).size === 2 && roots.every(r => 6 * r ** 2 === 54);
});
numeric(14, x => x > 0 && close(x * (20 / x) ** 3, 80));
equals(15, -7 * (-3) ** (8 - 5));
equals(16, term(1, -4, 3) / term(1, -4, 1));
numeric(17, r => (-2) * r === 1);
equals(18, (-2 * 3) / (-2 * 1));
numeric(19, x => x / 9 + x / 3 === 28);
const r20 = Math.cbrt(108 / 4);
equals(20, 4 * r20 + 4 * r20 ** 2);
numeric(21, x => x > 0 && isGP([12, x, 27]));
check(22, s => isGP([2, ...s.split(", ").map(number), 54]));
const r23 = 81 ** (1 / 4);
equals(23, sum(1, r23, 5) - 1 - 81);
numeric(24, x => x < 0 && isGP([9, x, 16]));
numeric(25, x => isGP([x - 2, x, x + 3]));
numeric(26, x => x ** 3 === -125);
const ratio = (192 / 3) ** (1 / 6);
numeric(27, p => [ratio, -ratio].every(r => close(3 * r ** 2 * 3 * r ** 4, p)));
numeric(28, d => d > 0 && (13 - d / 2) * (13 + d / 2) === 12 ** 2);
equals(29, sum(3, 2, 6));
equals(30, sum(4, -2, 5));
equals(31, sum(80, 0.5, 5));
equals(32, sum(7, 1, 12));
numeric(33, n => sum(5, 2, n) === 635);
numeric(34, t => t + 45 === 93);
equals(35, sum(14 / sum(1, 2, 3), 2, 6));
numeric(36, r => Number.isFinite(infinite(8, r)));
equals(37, infinite(18, 6 / 18));
equals(38, infinite(12, -6 / 12));
numeric(39, r => close(infinite(9, r), 15));
numeric(40, a => close(infinite(a, -1 / 3), 24));
equals(41, infinite(term(16, 0.5, 5), 0.5));
check(42, s => s === "They alternate between " + sum(5, -1, 1) + " and " + sum(5, -1, 2) + ".");
numeric(43, x => close(100 * x - x, 27));
equals(44, 2 ** 6);
const rupees = /^₹([\d,]+)$/;
equals(45, 2000 * (1 - 0.1) ** 2, rupees);
equals(46, 100 * 0.8 ** 3, /^([\d.]+)%$/);
equals(47, term(16 ** 2, 1 / 4, 4), /^(\d+) cm²$/);
equals(48, sum(10, 2, 7), rupees);
numeric(49, n => sum(3, 2, n - 1) < 93 && sum(3, 2, n) >= 93);
// All descents (including the drop) plus all ascents.
equals(50, infinite(12, 0.5) + infinite(6, 0.5), /^(\d+) m$/);
console.log("PASS: 50 distinct GP questions, 200 choices checked, 10 one-mark questions per round and linked quiz resources.");
