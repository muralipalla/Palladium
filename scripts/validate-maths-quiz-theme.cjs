const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const failures = [];

function read(relativePath) {
  const filePath = path.join(root, relativePath);
  if (!fs.existsSync(filePath)) {
    failures.push(`Missing file: ${relativePath}`);
    return "";
  }
  return fs.readFileSync(filePath, "utf8").replace(/\r\n/g, "\n");
}

function expect(condition, message) {
  if (!condition) failures.push(message);
}

const vectorPages = [
  "vectors_skill_builder.html",
  "vector_addition_quiz_v1.html",
  "vector_subtraction_quiz_v1.html",
  "dot_product_quiz_v1.html",
  "determinants_2x2_quiz_v1.html",
  "cross_product_quiz_v1.html",
  "vector_resolution_quiz_v1.html",
  "vector_magnitude_quiz_v1.html"
];
const foundationPages = [
  "trig_angles_quiz_v1.html",
  "multiplication_practice_v1.html"
];

for (const file of vectorPages) {
  const html = read(path.join("quizzes", file));
  expect(
    html.includes('<meta name="theme-color" content="#06162f">') && html.includes('href="../css/midnight.css"'),
    `${file} must load the shared midnight palette and declare its browser color.`
  );
  expect(
    /href="\.\.\/styles\/maths_vector_quiz\.css\?v=[^"]+"/.test(html),
    `${file} must load the shared vector-quiz theme.`
  );
}

for (const file of foundationPages) {
  const html = read(path.join("quizzes", file));
  expect(
    html.includes('<meta name="theme-color" content="#06162f" />') && html.includes('href="../css/midnight.css"'),
    `${file} must load the shared midnight palette and declare its browser color.`
  );
  const themeLinkPosition = html.indexOf('href="../styles/maths_foundation_light.css');
  expect(themeLinkPosition > html.lastIndexOf("</style>"), `${file} foundation styles must follow its inline layout styles.`);
  expect(themeLinkPosition < html.indexOf("</head>"), `${file} theme must load inside the document head.`);
}

const vectorTheme = read(path.join("styles", "maths_vector_quiz.css"));
for (const snippet of [
  "color-scheme: dark",
  "--page: var(--pd-navy)",
  "--panel: var(--pd-panel)",
  "--text: var(--pd-text)",
  "--control-border: var(--pd-control-border)",
  "--surface-soft: var(--pd-well)",
  "background: var(--pd-background)",
  "outline: 3px solid var(--accent)",
  ".option.is-selected",
  ".review-item.is-correct",
  ".review-item.is-wrong",
  "prefers-reduced-motion"
]) {
  expect(vectorTheme.includes(snippet), `Shared vector theme is missing: ${snippet}`);
}
const foundationTheme = read(path.join("styles", "maths_foundation_light.css"));
for (const snippet of [
  "color-scheme: dark",
  "body {",
  "background: var(--pd-background)",
  ".quiz-card",
  ".practice-card",
  ".option.selected",
  ".mode-pill.active",
  ".table-chip.active",
  ".table-chip {\n  width: auto",
  "button:focus-visible",
  "prefers-reduced-motion"
]) {
  expect(foundationTheme.includes(snippet), `Foundation theme is missing: ${snippet}`);
}
expect(
  (foundationTheme.match(/border(?:-color)?:[^;]*var\(--pd-control-border\)/g) ?? []).length >= 4,
  "Foundation quiz inputs and choices need persistent high-contrast boundaries."
);

const trig = read(path.join("quizzes", "trig_angles_quiz_v1.html"));
for (const snippet of [
  '<button type="button" class="mode-pill active"',
  '<button type="button" class="mode-pill"',
  'button.setAttribute("aria-pressed", String(isSelected))',
  'const button = document.createElement("button")',
  'id="feedback" class="feedback" role="status" aria-live="polite"',
  'id="question" tabindex="-1"',
  'id="trigResultTitle" class="start-title" tabindex="-1"',
  'document.getElementById("trigResultTitle").focus()',
  'id="trigReviewTitle" tabindex="-1"',
  'document.getElementById("trigReviewTitle").focus()'
]) {
  expect(trig.includes(snippet), `Trigonometry accessibility contract is missing: ${snippet}`);
}

const multiplication = read(path.join("quizzes", "multiplication_practice_v1.html"));
for (const snippet of [
  'const chip = document.createElement("button")',
  'chip.setAttribute("aria-pressed", String(isSelected))',
  'aria-labelledby="question answerInputLabel"',
  'id="feedback" class="feedback" role="status" aria-live="polite"',
  'id="multiplicationResultTitle" class="start-title" tabindex="-1"',
  'aria-controls="wrongList" aria-expanded="false"',
  'reviewBtn.setAttribute("aria-expanded", String(shouldOpen))'
]) {
  expect(multiplication.includes(snippet), `Multiplication accessibility contract is missing: ${snippet}`);
}
expect(
  multiplication.includes('showQuestion({ announceQuestion: true })') &&
    multiplication.includes('Next question: ${q.q}') &&
    multiplication.includes("submitButton.disabled = true") &&
    multiplication.includes("submitButton.disabled = false"),
  "Multiplication must announce the next question after correct-answer feedback."
);
expect(foundationTheme.includes("input::placeholder {\n  color: var(--pd-muted)"), "Input placeholders must use the readable secondary text color.");

const index = read("index.html");
const mathsSection = index.match(/<article\b[^>]*\bid="mathematics"[^>]*>[\s\S]*?<\/article>/)?.[0] || "";
for (const route of ["mathematics/modules.html", "quizzes/maths_skill_builders.html"]) {
  expect(mathsSection.includes(`href="${route}"`), `Mathematics must link to ${route}.`);
}
expect(index.includes('href="exam-preparation/#curriculum"'), "Home must link to the curriculum collection.");
expect(read("exam-preparation/index.html").includes('href="../mathematics/skills.html"'), "The curriculum must link to Mathematics skills.");

const modules = read("mathematics/modules.html");
expect(modules.includes('href="../calculus/index.html"'), "Mathematics Interactive Modules must link to the Calculus chapter.");

const calculusPractice = ["derivatives", "applications", "integration", "definite-integrals", "standard-integrals", "multi-concept", "mixed"].map(mode => "calculus_practice.html#" + mode);
for (const [category, children] of [
  ["trigonometry_skill_builder.html", ["trig_angles_quiz_v1.html", "pythagorean_identities_quiz.html", "sum_difference_identities_quiz.html", "double_triple_identities_quiz.html"]],
  ["basic_arithmetic_skill_builder.html", ["multiplication_practice_v1.html"]],
  ["algebraic_inequalities_skill_builder.html", ["algebraic_inequalities_quiz.html"]],
  ["exponents_skill_builder.html", ["exponents_quiz.html"]],
  ["logarithms_skill_builder.html", ["logarithms_quiz.html"]],
  ["calculus_skill_builder.html", ["calculus_domain_range_quiz.html", "calculus_inverse_functions_quiz.html", "calculus_functional_equations_quiz.html", "calculus_evaluation_of_limits.html", ...calculusPractice]]
]) {
  const html = read(path.join("quizzes", category));
  const childRoutes = [...html.matchAll(/class="skill-card" href="([^"]+)"/g)].map(match => match[1]);
  expect(JSON.stringify(childRoutes) === JSON.stringify(children), `${category} must list its quizzes exactly once.`);
  expect(html.includes('href="maths_skill_builders.html"'), `${category} must return to Skill Builders.`);
  expect(/href="\.\.\/styles\/maths_vector_quiz\.css\?v=[^"]+"/.test(html), `${category} must use the shared maths theme.`);
  for (const child of children) {
    const [file, mode] = child.split("#");
    const page = read(path.join("quizzes", file));
    expect(page.includes(`class="back-link" href="${category}"`), `${child} must return to its own category.`);
    if (mode) expect(page.includes(`href="#${mode}"`), `${child} must have a matching mode.`);
  }
}

const skillBuilders = read(path.join("quizzes", "maths_skill_builders.html"));
expect(skillBuilders.includes("<h1>Mathematics Quizzes</h1>"), "The quiz collection is missing its title.");
const expectedTopics = [
  "basic_arithmetic_skill_builder.html", "exponents_skill_builder.html", "logarithms_skill_builder.html",
  "algebraic_inequalities_skill_builder.html", "permutations_combinations_level_1.html", "geometric_progressions_quiz.html",
  "trigonometry_skill_builder.html", "vectors_skill_builder.html", ...calculusPractice, "calculus_skill_builder.html"
];
const topicRoutes = [...skillBuilders.matchAll(/<a\b[^>]*\bhref="([^"]+)"/g)]
  .map(match => match[1])
  .filter(route => expectedTopics.includes(route));
expect(
  JSON.stringify(topicRoutes) === JSON.stringify(expectedTopics),
  "Mathematics Quizzes must list each topic once in study order."
);
const permutationsQuiz = read(path.join("quizzes", "permutations_combinations_level_1.html"));
expect(permutationsQuiz.includes('class="back-link" href="maths_skill_builders.html"'), "The Level 1 quiz must return to Skill Builders.");

const exponentsQuiz = read(path.join("quizzes", "exponents_quiz.html"));
const exponentsBank = JSON.parse(read(path.join("assets", "data", "question_banks", "maths_exponents.json")));
const exponentsTopic = exponentsBank.find(topic => topic.id === "exponents");
expect(exponentsTopic?.quizId === "exponents-v1", "The Exponents quiz must have a stable score identifier.");
expect(exponentsTopic?.questionCount === 30 && exponentsTopic?.marksPerQuestion === 1, "The Exponents quiz must be graded as 30 questions worth 30 marks.");
expect(exponentsTopic?.questions.length === 30, "The Exponents bank must contain 30 questions.");
expect(exponentsQuiz.includes('data-quiz-topic="exponents"') && exponentsQuiz.includes('data-quiz-bank="../assets/data/question_banks/maths_exponents.json"') && exponentsQuiz.includes('Question 1 of 30') && exponentsQuiz.includes('0/30'), "The Exponents quiz page must load and display 30 questions and marks.");
expect(exponentsQuiz.includes('href="exponents_skill_builder.html"'), "The Exponents quiz must link back to its category.");
expect(read(path.join("js", "account.js")).includes('"exponents-v1"'), "Exponents attempts must have an account label.");
expect(read(path.join("js", "scores.js")).includes('"exponents-v1"'), "Exponents attempts must have a score label.");
if (exponentsTopic?.questions) {
  const ids = new Set();
  for (const question of exponentsTopic.questions) {
    expect(!ids.has(question.id), `Duplicate Exponents question ID: ${question.id}`);
    ids.add(question.id);
    expect(question.options.length === 4 && new Set(question.options).size === 4, `${question.id} must have four distinct options.`);
    expect(question.options.includes(question.answer), `${question.id} answer must be one of its options.`);
    expect(Boolean(question.hint && question.explanation && question.mathPrompt?.tex), `${question.id} needs a hint, explanation, and typeset prompt.`);
  }
}

const logarithmsQuiz = read(path.join("quizzes", "logarithms_quiz.html"));
const logarithmsBank = JSON.parse(read(path.join("assets", "data", "question_banks", "maths_logarithms.json")));
const logarithmsTopic = logarithmsBank.find(topic => topic.id === "logarithms-properties");
expect(logarithmsTopic?.quizId === "logarithms-properties-v1", "The Logarithms quiz must have a stable score identifier.");
expect(logarithmsTopic?.questionCount === 30 && logarithmsTopic?.marksPerQuestion === 1, "The Logarithms quiz must be graded as 30 questions worth 30 marks.");
expect(logarithmsTopic?.questions.length === 30, "The Logarithms bank must contain 30 questions.");
expect(logarithmsQuiz.includes('data-quiz-topic="logarithms-properties"') && logarithmsQuiz.includes('data-quiz-bank="../assets/data/question_banks/maths_logarithms.json"') && logarithmsQuiz.includes('Question 1 of 30') && logarithmsQuiz.includes('0/30'), "The Logarithms quiz page must load and display 30 questions and marks.");
expect(logarithmsQuiz.includes('href="logarithms_skill_builder.html"'), "The Logarithms quiz must link back to its category.");
expect(read(path.join("js", "account.js")).includes('"logarithms-properties-v1"'), "Logarithms attempts must have an account label.");
expect(read(path.join("js", "scores.js")).includes('"logarithms-properties-v1"'), "Logarithms attempts must have a score label.");
if (logarithmsTopic?.questions) {
  const ids = new Set();
  for (const question of logarithmsTopic.questions) {
    expect(!ids.has(question.id), `Duplicate Logarithms question ID: ${question.id}`);
    ids.add(question.id);
    expect(question.options.length === 4 && new Set(question.options).size === 4, `${question.id} must have four distinct options.`);
    expect(question.options.includes(question.answer), `${question.id} answer must be one of its options.`);
    expect(Boolean(question.hint && question.explanation && question.mathPrompt?.tex), `${question.id} needs a hint, explanation, and typeset prompt.`);
    for (const option of Object.keys(question.mathOptions || {})) expect(question.options.includes(option), `${question.id} has a TeX mapping for an unknown option.`);
  }
}

if (failures.length) {
  for (const failure of failures) console.error(`- ${failure}`);
  process.exitCode = 1;
} else {
  console.log("Maths theme and navigation passed: expected skill builders, correct quiz parents, and the shared midnight palette.");
}
