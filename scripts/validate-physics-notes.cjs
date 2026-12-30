const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");
const read = file => fs.readFileSync(path.join(root, file), "utf8");
const page = "physics/notes.html";
const html = read(page);
const window = {};
vm.runInNewContext(read("physics/formulas.js"), { window });
const groups = window.PhysicsNotes;

assert.match(read("index.html"), /<a\b(?=[^>]*data-collection="notes")[^>]*href="physics\/notes\.html"/);
for (const file of ["physics/modules.html", "physics/quizzes.html"]) {
  assert.ok(read(file).includes('href="notes.html"'), file);
}
assert.ok(read("sitemap.xml").includes("/physics/notes.html</loc>"));
assert.ok(read("js/concept-catalog.js").includes("window.PhysicsNotes"));
function checkLink(href) {
  const [file, fragment] = href.split("#");
  const target = path.resolve(root, "physics", file.split("?")[0]);
  assert.ok(fs.existsSync(target), href);
  if (fragment) assert.ok(fs.readFileSync(target, "utf8").includes('id="' + fragment + '"'), href);
}
for (const [, href] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
  if (!href.startsWith("#") && !href.includes(":")) checkLink(href);
}

const ids = new Set(["top", ...Array.from(html.matchAll(/\bid="([^"]+)"/g), m => m[1])]);
function register(id) {
  assert.match(id, /^[a-z][a-z0-9-]*$/);
  assert.ok(!ids.has(id), "Duplicate anchor " + id);
  ids.add(id);
}
const categories = Array.from(html.matchAll(/href="#([^"]+)" class="collection-link"[\s\S]*?<span>([^<]+)<\/span>/g), m => [m[1], m[2]]);
assert.deepEqual(categories, Array.from(groups, group => [group.id, group.title]));
for (const id of ["mechanics", "waves", "heat", "solids-fluids", "electricity", "magnetism", "optics"]) {
  assert.ok(groups.some(group => group.id === id), "Missing collection " + id);
}
let topics = 0, formulas = 0;
for (const group of groups) {
  register(group.id);
  assert.ok(group.topics.length, group.title);
  for (const topic of group.topics) {
    register(topic.id);
    assert.ok(topic.title && topic.intro && topic.example && topic.entries.length, topic.id);
    for (const prose of [topic.intro, topic.example]) {
      assert.doesNotMatch(prose.replace(/\\\(.+?\\\)/gs, ""), /\\[()]/, topic.id);
    }
    for (const entry of topic.entries) {
      assert.ok(entry.label.trim() && entry.tex.trim(), topic.id);
      assert.doesNotMatch(entry.tex, /\\[()]|\$|undefined|NaN/, topic.id);
      formulas++;
    }
    topics++;
  }
}

vm.runInNewContext(read("physics/notes.js"), {
  window,
  showFormulaNotes(notes, { links }) {
    assert.equal(notes, groups);
    for (const [id, actions] of Object.entries(links)) {
      assert.ok(groups.some(g => g.id === id || g.topics.some(t => t.id === id)), id);
      for (const [label, href] of actions) {
        assert.ok(label.trim(), id);
        checkLink(href);
      }
    }
  }
});
console.log(`Validated Physics Notes with ${groups.length} collections, ${topics} topics and worked examples, ${formulas} formula rows and related links.`);
