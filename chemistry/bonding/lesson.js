import { byId } from "./diagram.js";
import { initLewis, initExceptions } from "./lewis.js";
import { initGeometry } from "./geometry.js";
import { initVB, initMO } from "./orbitals.js";

initLewis();
initExceptions();
const showEtheneShape = initGeometry();
const activateVB = initVB();
initMO();

const navigation = byId("lesson-nav");
const chapters = [...navigation.querySelectorAll("a")].map(link => ({
  link, title: link.textContent, section: byId(link.hash.slice(1))
}));
const previous = byId("prev-lesson"), next = byId("next-lesson");
let current = 0;

function updateLinks() {
  const here = chapters[current].section.id;
  const toBonds = here === "vsepr" && byId("shape-example").value === "ethene";
  const toShape = here === "valence-bond" && byId("vb-example").value === "ethene";
  for (const { link, section } of chapters) {
    const compareEthene = (toBonds && section.id === "valence-bond") || (toShape && section.id === "vsepr");
    link.setAttribute("href", "#" + section.id + (compareEthene ? "/ethene" : ""));
  }
  const before = chapters[current - 1], after = chapters[current + 1];
  previous.href = before ? before.link.hash : "../chemical-bonding/";
  previous.textContent = "← " + (before ? before.title : "From Atoms to Ionic Solids");
  next.href = after ? after.link.hash : "../../simulations/Atom/molecular_orbitals.html";
  next.textContent = (after ? after.title : "Molecular Orbital Simulator") + " →";
}

function showChapter(focus) {
  const [id, molecule] = location.hash.slice(1).split("/");
  const requested = chapters.findIndex(chapter => chapter.section.id === id);
  if (location.hash && requested < 0 && focus) return;
  current = Math.max(0, requested);
  chapters.forEach(({ link, section }, index) => {
    section.hidden = index !== current;
    if (index === current) link.setAttribute("aria-current", "step");
    else link.removeAttribute("aria-current");
  });
  if (id === "vsepr" && molecule === "ethene") showEtheneShape();
  if (id === "valence-bond") activateVB(molecule === "ethene");
  updateLinks();
  if (focus) chapters[current].section.querySelector("h2").focus({ preventScroll: true });
  if ((focus || requested >= 0) && (navigation.getBoundingClientRect().top < 0 || molecule === "ethene")) {
    navigation.scrollIntoView({ behavior: "instant", block: "start" });
  }
}
showChapter(false);
window.addEventListener("hashchange", () => showChapter(true));
for (const id of ["shape-example", "vb-example"]) byId(id).addEventListener("change", () => {
  if (location.hash.endsWith("/ethene") && byId(id).value !== "ethene") {
    history.replaceState(history.state, "", "#" + chapters[current].section.id);
  }
  updateLinks();
});
