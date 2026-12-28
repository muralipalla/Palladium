// Check the final XYZ positions independently of the generator's flags.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const context = vm.createContext({
  OCL: require("../vendor/openchemlib/openchemlib-core.js"), structuredClone
});
for (const file of ["molecule.js", "model-geometry.js"]) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, "../chemistry/molecule-builder", file), "utf8"), context);
}
const M = vm.runInContext("Molecule", context);
const origin = { x: 0, y: 0 };
const sub = (u,v) => u.map((x,i) => x - v[i]);
const dot = (u,v) => u.reduce((a,x,i) => a + x*v[i], 0);
const cross = ([a,b,c],[x,y,z]) => [b*z-c*y,c*x-a*z,a*y-b*x];
const angle = (p,i,j,k) => {
  const u = sub(p[i],p[j]), v = sub(p[k],p[j]);
  const cos = dot(u,v) / (Math.hypot(...u) * Math.hypot(...v));
  return 180 / Math.PI * Math.acos(Math.max(-1,Math.min(1,cos)));
};
let count = 0;
function check(m, unassigned = false) {
  const original = JSON.stringify(m);
  const model = context.spatialModel(m);
  assert.equal(JSON.stringify(m), original, "model generation mutated the drawing");
  const { atoms, bonds } = model;
  assert.equal(model.unspecified, unassigned, M.formula(m));
  const h = M.hydrogens(m).reduce((a,b) => a+b, 0);
  assert.equal(atoms.length, m.atoms.length+h);
  assert.equal(bonds.length, m.bonds.length+h);
  assert.deepEqual(Array.from(atoms.slice(0,m.atoms.length), p => p.el), Array.from(m.atoms, p => p.el));
  assert.equal(atoms.filter(p => p.el === "H").length, h);
  const p = atoms.map(a => [a.x,a.y,a.z]);
  for (const { a,b } of bonds) {
    const length = Math.hypot(...sub(p[a],p[b]));
    assert.ok(length > .8 && length < 2.4, "bond length in " + M.formula(m));
  }
  count++;
  return { p, bonds };
}
const methane = M.empty();
M.add(methane,origin);
const tetra = check(methane).p;
for (let i = 1; i < 5; i++) for (let j = 1; j < i; j++) {
  assert.ok(Math.abs(angle(tetra,i,0,j)-109.47) < 1);
}
const lengths = [];
for (const order of [1,2,3]) {
  const m = structuredClone(methane);
  M.add(m,{ x: 76, y: 0 },"C",0,order);
  const { p, bonds } = check(m);
  lengths.push(Math.hypot(...sub(p[1],p[0])));
  for (const {a,b} of bonds) if (a >= 2 || b >= 2) {
    const i = Math.min(a,b);
    assert.ok(Math.abs(angle(p,Math.max(a,b),i,1-i) - [0,109.5,120,180][order]) < 5);
  }
}
assert.ok(lengths[0] > lengths[1] && lengths[1] > lengths[2]);
function sameSide(p, a, b, c, d) {
  const axis = sub(p[c],p[b]);
  return dot(cross(axis, sub(p[a],p[b])), cross(axis, sub(p[d],p[c]))) > 0;
}
for (const choice of ["E","Z",""]) {
  const { p } = check(M.setAlkene(M.example("butene"),1,choice), !choice);
  if (choice) assert.equal(sameSide(p,0,1,2,3),choice === "Z");
}
// Cl has priority over methyl at C2, so check the Cl atom against C4.
const chloro = check(M.example("chlorobutene")).p;
assert.ok(sameSide(chloro,4,1,2,3) && !sameSide(chloro,0,1,2,3));
const diene = check(M.setAlkene(M.example("diene"),1,"Z")).p;
assert.ok(sameSide(diene,0,1,2,3) && !sameSide(diene,2,3,4,5));
const butanol = M.example("butanol");
check(butanol,true);
for (const direction of ["toward","away"]) {
  const { p,bonds } = check(M.setStereo(butanol,M.stereoSites(butanol)[0],direction));
  const h = bonds.find(e => e.a === 1 && e.b >= 5 || e.b === 1 && e.a >= 5);
  // Priorities OH, ethyl, methyl, H. The sign of this oriented volume
  // distinguishes the two mirror images in a right-handed frame.
  const [a,b,c] = [4,2,0].map(i => sub(p[i],p[Math.max(h.a,h.b)]));
  assert.equal(dot(a,cross(b,c)) < 0, direction === "toward");
}
const mixed = M.example("mixed");
const assigned = M.setStereo(mixed,M.stereoSites(mixed)[0],"away");
for (const ez of ["E","Z"]) {
  const { p } = check(M.setAlkene(assigned,4,ez));
  assert.equal(sameSide(p,3,4,5,9),ez === "Z");
}
for (const key of ["alcohol","amine","ester","aromatic","ketone","enyne","terminal"]) check(M.example(key));
for (const group of Object.keys(M.groups)) check(M.place(M.empty(),group,origin,-1,-1));
for (const key of ["r3","r4","r5","r6","benzene"]) {
  const { p } = check(M.place(M.empty(),key,origin,-1,-1));
  if (key !== "r6" && key !== "benzene") continue;
  const normal = cross(sub(p[1],p[0]),sub(p[2],p[0]));
  const height = Math.max(...p.slice(3,6).map(point => Math.abs(dot(normal,sub(point,p[0]))) / Math.hypot(...normal)));
  assert.ok(key === "r6" ? height > .3 : height < .05, key + " ring geometry");
}
console.log(count + " coordinate checks passed for geometry, E/Z, R/S, rings, groups and sketch preservation.");
