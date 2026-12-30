const root = new URL("../", import.meta.url);
const sectionPages = new Map([
  ["simulations/Waves/particle_wave.html", ".lesson-section[id]"],
  ["simulations/Quantum/quantum_of_light.html", "section.panel[id], .model-graph[id]"],
  ["chemistry/bonding/", "section.workbench[id]"],
  ["chemistry/chemical-bonding/", "section.bond-section[id]"],
  ["chemistry/rutherford/", "section[id]"],
  ["calculus/functions.html", ".module-section[id]"]
]);

// Terms used by students that do not always appear in a catalogue heading.
const aliases = {
  "chemistry/notes/common-ions.html": "ion ionic charges formula chart monoatomic class 12 JEE salt analysis ammonium nitrate sulphate sulfate phosphate carbonate permanganate",
  "simulations/Mechanics/measurement_lab.html": "measurement lab vernier calipers micrometer pitch circular scale least count precision zero correction",
  "chemistry/molecule-builder/index.html": "organic nomenclature draw bond line skeleton canvas IUPAC alkane alkene alkyne double triple bond benzene cycloalkane",
  "simulations/Atom/bohr_model.html": "Balmer Rydberg H-alpha absorption emission spectrum energy levels photon spectral lines red line",
  "simulations/Waves/particle_wave.html#double-slit": "double slit Young interference fringes electron wave particle duality path detector diffraction",
  "simulations/Waves/particle_wave.html#uncertainty": "Heisenberg uncertainty principle position momentum bandwidth",
  "simulations/Quantum/quantum_of_light.html#section-1": "blackbody radiation Planck law Wien displacement wavelength peak temperature",
  "simulations/Quantum/quantum_of_light.html#section-3-5": "ultraviolet catastrophe Rayleigh Jeans",
  "chemistry/chemical-bonding/#ionization-energy": "first second third successive ionization threshold magnesium Mg inner shell",
  "chemistry/chemical-bonding/#fajans-rules": "polarizing power polarizability polarization cation anion dipole Fajan",
  "chemistry/chemical-bonding/#born-haber-cycle": "Born Haber lattice enthalpy NaCl MgO ionic solid",
  "chemistry/bonding/#vsepr": "molecular geometry lone pairs ethene bond angle valence shell electron pair repulsion",
  "chemistry/bonding/#valence-bond": "orbital overlap hybridization ethene sp3 sigma pi bonds",
  "quizzes/advanced_vocabulary_trainer.html": "English words meaning synonyms antonyms context",
  "calculus/limits.html#circle": "pi inscribed polygon perimeter circumference"
};

async function readPage(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error("Page unavailable: " + url);
  // A detached template leaves lesson scripts, images and embedded simulations inert.
  const template = document.createElement("template");
  template.innerHTML = await response.text();
  return template.content;
}

function words(element) {
  return element?.textContent.replace(/\s+/g, " ").trim() || "";
}

function linkedEntry(link, page, subject, kind) {
  const href = new URL(link.getAttribute("href"), page).href;
  const title = words(link.querySelector(".skill-title strong") || link.querySelector("span"));
  const description = words(link.querySelector("small, .skill-count"));
  const context = words(link.closest(".collection-group")?.querySelector("h2"));
  return { href, title, description, subject, kind, context };
}

async function readCollection(page, subject, kind) {
  const doc = await readPage(page);
  return Array.from(doc.querySelectorAll(".collection-link"), link => linkedEntry(link, page, subject, kind));
}

// Index individual formulas by topic as well as the category cards on the page.
function formulaTopics(notes, subject, keywords) {
  return notes.flatMap(group => group.topics.map(topic => ({
    href: new URL(subject.toLowerCase() + "/notes.html#" + topic.id, root).href,
    title: topic.title, subject, kind: "Notes", context: group.title,
    description: topic.entries.map(entry => entry.label).join(" · "),
    keywords: ["formulas formulae", keywords, topic.keywords].filter(Boolean).join(" ")
  })));
}

async function readPhysicsNotes() {
  await import("../physics/formulas.js?v=1");
  return formulaTopics(window.PhysicsNotes, "Physics");
}

async function readMathStudy() {
  await Promise.all([
    import("../mathematics/formulas.js?v=3"),
    import("./calculus-tracks.js?v=2"),
    import("../assets/data/question_banks/maths_standard_integrals.js"),
    import("../assets/data/question_banks/maths_multistep_integrals.js"),
    import("../assets/data/question_banks/maths_derivative_applications.js"),
    import("../assets/data/question_banks/maths_definite_integrals.js"),
    import("../assets/data/question_banks/maths_derivatives.js"),
    import("../assets/data/question_banks/maths_integration.js")
  ]);
  const subject = "Mathematics";
  const entries = formulaTopics(window.MathematicsNotes, subject, "identities");
  for (const track of Object.values(window.CalculusTracks)) {
    for (const grade of track.grades) {
      entries.push({
        href: new URL("quizzes/calculus_practice.html#" + grade.id, root).href,
        title: grade.title, subject, kind: "Quiz", context: track.title + " · Grade " + grade.id.slice(1),
        description: grade.goal, keywords: "calculus practice exercises " + track.keywords
      });
    }
  }
  return entries;
}

async function readSections(page, selector, parent) {
  const doc = await readPage(page);
  return Array.from(doc.querySelectorAll(selector)).flatMap(section => {
    const header = section.querySelector("h2, h3");
    if (!header) return [];
    const title = words(header);
    const first = header.nextElementSibling;
    const description = first?.matches("p") ? words(first) : "";
    const href = new URL("#" + section.id, page).href;
    return [{ href, title, description, subject: parent.subject, kind: "Interactive module", context: parent.title }];
  });
}

async function readQuizGroup(parent) {
  const doc = await readPage(parent.href);
  return Array.from(doc.querySelectorAll("a.skill-card"), link => ({
    ...linkedEntry(link, parent.href, parent.subject, "Quiz"), context: parent.title
  }));
}

async function readCurriculum(page, subject) {
  if (subject === "Chemistry") {
    const doc = await readPage(page);
    const groups = JSON.parse(doc.querySelector("#study-data").textContent);
    return groups.flatMap(group => group.chapters.flatMap(chapter => chapter.topics.map(topic => {
      const dest = new URL(page);
      dest.searchParams.set("collection", group.title);
      dest.searchParams.set("q", topic.topic);
      return { href: dest.href, title: topic.topic, description: chapter.title, subject,
        kind: "CBSE Curriculum", context: "Class " + chapter.grade + " · " + chapter.edition,
        keywords: topic.subtopics.map(item => item.label).join(" ") };
    })));
  }
  // Both skills planners render the same data and use each skill ID as its bookmark.
  const { skillGroups } = await import(new URL("skills-data.js", page).href);
  return skillGroups.flatMap(group => group.skills.map(skill => ({
    href: new URL("#" + skill.id, page).href, title: skill.title, description: skill.goal,
    subject, kind: "CBSE Curriculum", context: "Class " + skill.grade + " · " + group.title
  })));
}

async function readPYQs(subject) {
  const response = await fetch(new URL("cbse-pyqs/data/manifest.json", root));
  if (!response.ok) throw new Error("CBSE question catalogue could not load");
  const manifest = await response.json();
  const chosen = subject === "English" ? ["english-core", "english-elective"]
    : subject === "Mathematics" ? ["mathematics", "applied-mathematics"] : [subject.toLowerCase().replaceAll(" ", "-")];
  return manifest.subjects.filter(item => chosen.includes(item.id)).flatMap(item => item.chapters.map(chapter => {
    const archive = ["applied-mathematics", "english-elective"].includes(item.id);
    const href = new URL(archive ? "cbse-pyqs/paper-archive.html" : "cbse-pyqs/", root);
    href.searchParams.set("subject", item.id);
    href.searchParams.set("chapter", chapter.id);
    return { href: href.href, title: chapter.title + " — CBSE PYQs", subject,
      kind: "CBSE PYQs", context: "Class XII · 2022–2026 · " + item.name,
      description: "English previous year questions with paper code, year, question number and source snapshots.",
      keywords: chapter.keywords.join(" ") };
  }));
}

export async function loadCatalog() {
  const homeURL = new URL("index.html", root);
  const home = await readPage(homeURL);
  const entries = [];
  let incomplete = false;
  async function collect(tasks) {
    for (const result of await Promise.allSettled(tasks)) {
      if (result.status === "fulfilled") entries.push(...result.value);
      else incomplete = true;
    }
  }

  const collections = [readMathStudy(), readPhysicsNotes()];
  const examURL = new URL("exam-preparation/", root);
  const examPage = await readPage(examURL);
  for (const link of examPage.querySelectorAll("[data-exam-subject]")) {
    const subject = link.dataset.examSubject;
    const entry = linkedEntry(link, examURL, subject, "CBSE Curriculum");
    entries.push(entry);
    collections.push(readCurriculum(entry.href, subject));
  }
  for (const subject of ["Physics", "Chemistry", "Mathematics", "English", "Informatics Practices"]) {
    collections.push(readPYQs(subject));
  }
  for (const card of home.querySelectorAll(".subject-card[id]")) {
    const subject = words(card.querySelector("h2"));
    for (const link of card.querySelectorAll("a.app-link")) {
      const role = link.dataset.collection;
      const kind = role === "curriculum" ? "CBSE Curriculum" : role ? "Collection" : "Quiz";
      const entry = linkedEntry(link, homeURL, subject, kind);
      entries.push(entry);
      if (role === "modules" || role === "quizzes") {
        collections.push(readCollection(entry.href, subject, role === "modules" ? "Interactive module" : "Quiz"));
      } else if (role === "concepts" || role === "notes") {
        collections.push(readCollection(entry.href, subject, role === "notes" ? "Notes" : "Concept notes"));
      } else if (role === "curriculum") {
        collections.push(readCurriculum(entry.href, subject));
      } else if (role === "pyqs") {
        collections.push(readPYQs(subject));
      }
    }
  }
  await collect(collections);
  const sections = new Map();
  for (const entry of entries) {
    const page = entry.href.split("#")[0];
    if (sections.has(page)) continue;
    const selector = sectionPages.get(page.slice(root.href.length));
    if (selector) sections.set(page, readSections(page, selector, entry));
    else if (entry.kind === "Quiz" && /_skill_builder\.html$/.test(page)) {
      sections.set(page, readQuizGroup(entry));
    }
  }
  await collect(sections.values());

  const unique = new Map();
  for (const entry of entries) {
    if (!entry.title || !entry.href.startsWith(root.href) || unique.has(entry.href)) continue;
    const route = entry.href.slice(root.href.length);
    entry.keywords = [entry.keywords, aliases[route], new URL(entry.href).hash.slice(1)].filter(Boolean).join(" ");
    unique.set(entry.href, entry);
  }
  return { entries: Array.from(unique.values()), incomplete };
}
