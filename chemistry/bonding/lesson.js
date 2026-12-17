import { byId } from "./diagram.js";
import { initLewis, initExceptions } from "./lewis.js";
import { initGeometry } from "./geometry.js";
import { initVB, initMO } from "./orbitals.js";

initLewis();
initExceptions();
initGeometry();
const activateVB = initVB();
initMO();

const navigation = byId("lesson-nav");
const chapters = [...navigation.querySelectorAll("a")].map(link => ({
  link, title: link.textContent, section: byId(link.hash.slice(1))
}));
const previous = byId("prev-lesson"), next = byId("next-lesson");

function showChapter(focus) {
  const requested = chapters.findIndex(chapter => chapter.link.hash === location.hash);
  if (location.hash && requested < 0 && focus) return;
  const current = Math.max(0, requested);
  chapters.forEach(({ link, section }, index) => {
    section.hidden = index !== current;
    if (index === current) link.setAttribute("aria-current", "step");
    else link.removeAttribute("aria-current");
  });
  if (chapters[current].section.id === "valence-bond") activateVB();
  const before = chapters[current - 1], after = chapters[current + 1];
  previous.href = before ? before.link.hash : "../chemical-bonding/";
  previous.textContent = "← " + (before ? before.title : "From Atoms to Ionic Solids");
  next.href = after ? after.link.hash : "../../simulations/Atom/molecular_orbitals.html";
  next.textContent = (after ? after.title : "Molecular Orbital Simulator") + " →";
  if (focus) chapters[current].section.querySelector("h2").focus({ preventScroll: true });
  if ((focus || requested >= 0) && navigation.getBoundingClientRect().top < 0) {
    navigation.scrollIntoView({ behavior: "instant", block: "start" });
  }
}
showChapter(false);
window.addEventListener("hashchange", () => showChapter(true));
