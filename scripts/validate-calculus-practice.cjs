// Run with node scripts/validate-calculus-practice.cjs from any directory.
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
const vm = require("node:vm");
const root = path.resolve(__dirname, "..");
const read = file => fs.readFileSync(path.join(root, file), "utf8");
const window = {};
for (const file of [
  "assets/data/question_banks/maths_derivatives.js",
  "assets/data/question_banks/maths_integration.js",
  "js/calculus-sets.js",
  "mathematics/formulas.js"
]) vm.runInNewContext(read(file), { window }, { filename: file });

const { grades, tracks, prepare, mix, mark } = window.CalculusSets;
assert.equal(grades.size, 24);
const bank = new Set();
for (const [track, group] of Object.entries(tracks)) {
  assert.equal(group.grades.length, 12);
  const prompts = new Set();
  for (const [i, grade] of group.grades.entries()) {
    assert.equal(grade.id, track[0] + (i + 1));
    assert.ok(grade.title && grade.goal && grade.rule);
    assert.equal(grade.questions.length, 24, grade.id);
    for (const q of grade.questions) {
      assert.ok(q.tex && q.hint && q.steps.length >= 2, q.id);
      assert.equal(q.gradeId, grade.id);
      assert.equal(q.options.length, 4);
      assert.equal(new Set(q.options).size, 4, q.id);
      assert.ok(!prompts.has(q.tex), "Repeated question " + q.id);
      assert.doesNotMatch(JSON.stringify(q), /undefined|NaN|Infinity|\[object Object\]/, q.id);
      if (track === "integration") {
        assert.ok(q.options.every(tex => tex.endsWith("+C")), q.id);
        assert.ok(q.steps.at(-1).includes(q.options[0]), q.id);
      }
      prompts.add(q.tex);
      bank.add(q.id);
    }
  }
}
assert.equal(bank.size, 576);

const sets = [["d1"], ["d3", "d7"], ["i12", "i9", "i7"], ["d5", "i2", "i8", "d12", "i10"], [...grades.keys()]];
for (const ids of sets) {
  const seen = new Set();
  for (const n of [10, 12, 20, 24]) {
    for (let repeat = 0; repeat < 12; repeat++) {
      const questions = mix(ids, n);
      assert.equal(questions.length, n);
      assert.equal(new Set(questions.map(q => q.id)).size, n);
      assert.ok(questions.every(q => ids.includes(q.gradeId) && bank.has(q.id)));
      const counts = ids.map(id => questions.filter(q => q.gradeId === id).length);
      assert.ok(Math.max(...counts) - Math.min(...counts) <= 1);
      seen.add(questions[0].id);
      const items = prepare(questions);
      assert.equal(mark(items).blanks, n);
      for (const item of items) {
        assert.equal([...item.order].sort().join(""), "0123");
        item.answer = 0;
      }
      assert.equal(mark(items).score, n);
      items[0].answer = null;
      items[1].answer = 3;
      const result = mark(items);
      assert.equal(result.score, n - 2);
      assert.equal(result.blanks, 1);
      assert.equal(result.missed.length, 2);
      assert.equal(prepare(result.missed.map(item => item.q))[0].answer, null);
    }
  }
  assert.ok(seen.size > 1, "Mixed set must vary");
}

const notes = window.MathematicsNotes;
assert.equal(notes.map(g => g.id).join(","), "trigonometry,algebra,calculus");
const topics = notes.flatMap(g => g.topics);
assert.equal(new Set(topics.map(t => t.id)).size, topics.length);
for (const t of topics) {
  assert.ok(t.title && t.intro && t.example && t.entries.length, t.id);
  assert.ok(t.entries.every(e => e.label && e.tex), t.id);
}
const linkedGrades = topics.flatMap(t => t.grades || []);
assert.deepEqual([...linkedGrades].sort(), [...grades.keys()].sort(), "Each grade needs a corresponding topic");
for (const file of ["mathematics/notes.html", "quizzes/calculus_practice.html"]) {
  const html = read(file);
  assert.ok(read("sitemap.xml").includes(file));
  for (const [, ref] of html.matchAll(/(?:src|href)="([^"#?]+)/g)) {
    if (/^https?:/.test(ref)) continue;
    assert.ok(fs.existsSync(path.resolve(root, path.dirname(file), ref)), file + " missing " + ref);
  }
}
console.log(`PASS: ${bank.size} questions across ${grades.size} grades, balanced random sets, retry scoring, ${topics.length} topics and ${topics.flatMap(t => t.entries).length} formula entries.`);
