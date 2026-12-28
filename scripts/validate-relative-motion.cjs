// Independent checks of the relative velocities and of the published arrow geometry.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const read = file => fs.readFileSync(path.resolve(__dirname,"..",file), "utf8");
const bank = JSON.parse(read("assets/data/question_banks/physics_relative_motion.json"));
const { hypot, sin, cos, PI, sqrt } = Math;
const minus = ([x,y],[u,v]) => [x-u,y-v];
const dot = ([x,y],[u,v]) => x*u+y*v;
const length = v => hypot(...v);
const close = (x,y) => assert.ok(Math.abs(x-y)<0.001, x+" vs "+y);
const deg = PI/180;
assert.equal(bank.length,20);
assert.equal(new Set(bank.map(q=>q.promptLatex)).size,20);
assert.deepEqual(["river","rain","vectors","positions"].map(k=>bank.filter(q=>q.figure.kind===k).length),[7,6,5,2]);
const checked = new Set();

function check(n, test) {
  const q = bank[n-1];
  assert.ok(!checked.has(n));
  checked.add(n);
  assert.equal(q.optionsLatex.length,4);
  assert.equal(new Set(q.optionsLatex).size,4);
  assert.deepEqual(q.optionsLatex.filter(test),[q.answerLatex],q.id);
}
function scalar(n, expected, unit) {
  check(n, choice => {
    if (choice === "They never meet") return !Number.isFinite(expected);
    const [, number, suffix] = choice.match(/^(\d+(?:\.\d+)?) *(m\/s|m|s|°)$/);
    assert.equal(suffix,unit);
    return Math.abs(+number-expected) < 1e-8;
  });
}
function components(n, expected) {
  check(n, choice => {
    const v = choice.replaceAll("−","-").match(/^\((-?\d+), (-?\d+)\) m\/s$/).slice(1).map(Number);
    return length(minus(v,expected)) === 0;
  });
}

// Boats. In the bank frame the current changes only the east component.
scalar(1,hypot(3,4),"m/s");
scalar(2,120/6,"s");
scalar(3,90*(2/3),"m");
const bearings = {"Due north":0,"30° west of north":-30,"30° east of north":30,"Due east":90};
check(4, choice => {
  const north = 5*cos(bearings[choice]*deg);
  assert.ok(Number.isFinite(north));
  return north === 5; // Upper bound for any heading, achieved for due north.
});
check(11, choice => {
  assert.match(choice,/^\d+°$/);
  const angle = parseInt(choice,10)*deg;
  return Math.abs(3-6*sin(angle)) < 1e-8 && 6*cos(angle)>1e-8;
});
scalar(12,100/(5*cos(Math.asin(3/5))),"s");
// Even allowing a variable heading, every instant of northward progress
// at speed <= 4 requires a westward component < 4. Drift cannot be undone.
const maxSpeed = 4, current = 4;
assert.equal(current-maxSpeed,0);
const crossWhenDriftFree = sqrt(maxSpeed**2-current**2);
check(13, choice => choice.startsWith(crossWhenDriftFree > 0 ? "Yes," : "No,"));

// Rain. Work in (east, up) coordinates. A shaft aimed at the source of
// the drops is antiparallel to the apparent velocity.
const apparent = (east,down,observer) => minus([east,-down],[observer,0]);
scalar(5,length(apparent(0,12,5)),"m/s");
const fromEast = apparent(0,8,2)[0] < 0;
check(6, s => s.startsWith(fromEast ? "East," : "West,"));
const paths = {"8 m/s vertically down":[0,-8],"10 m/s vertically down":[0,-10],
  "8 m/s horizontally east":[8,0],"6 m/s horizontally west":[-6,0]};
check(7, s => length(minus(paths[s],apparent(6,8,6)))===0);
const rain = apparent(0,5,5);
check(14, s => {
  const angle = parseInt(s,10) * (s.endsWith("west") ? -deg : deg);
  return Math.abs(dot(rain,[sin(angle),cos(angle)]) + length(rain)) < 1e-8;
});
check(15, s => {
  const [,v,dir] = s.match(/^(\d+) m\/s (east|west)$/);
  return apparent(dir==="east" ? +v : -v,12,-3)[0] === 5;
});
const [vx,vy] = apparent(7,12,2);
check(16, s => {
  const [,dir,num,den] = s.match(/^(East|West), tan θ = (\d+)\/(\d+)$/);
  return (dir==="West" ? -num : +num)*vy === vx*den;
});

// 2D velocities and the separation vector in the observer's frame.
components(8,minus([0,4],[3,0]));
scalar(9,length(minus([-8,0],[0,-15])),"m/s");
assert.equal(length(minus([3,4],[3,4])),0);
scalar(10,50,"m");
scalar(17,length(minus([4*8,1*8],[1*8,5*8])),"m");
const meet = 80/4;
assert.equal(60-3*meet,0);
scalar(18,meet,"s");
const r = [100,0], v = minus([0,8],[6,0]);
const t = Math.max(0, -dot(r,v)/dot(v,v)); // Project onto the forward ray.
const closest = [r[0]+t*v[0],r[1]+t*v[1]];
assert.equal(dot(closest,v),0);
scalar(19,length(closest),"m");
components(20,minus([4,-5],[6,-2])); // C relative to B minus A relative to B
assert.equal(checked.size,20);

// Read the SVG transforms and recover physical vectors (positive y is up).
function arrows(svg, name) {
  const re = /data-vector="(\w+)" transform="translate\(([\d.]+) ([\d.]+)\) rotate\(([-\d.]+)\)">[^]*?fill="#\w+" transform="translate\(([\d.]+) 0\)/g;
  return [...svg.matchAll(re)].filter(m=>m[1]===name).map(([,id,x,y,a,d])=>({
    origin:[+x,-y], v:[d*cos(a*deg),-d*sin(a*deg)]
  }));
}
function verify(arrow, expected, scale = length(arrow.v)/length(expected)) {
  assert.ok(scale > 0);
  close(arrow.v[0],scale*expected[0]);
  close(arrow.v[1],scale*expected[1]);
  return scale;
}
for (const [i,q] of bank.entries()) {
  const f = q.figure;
  const n = String(i+1).padStart(2,"0");
  assert.equal(q.id,"PH-M2-C3-L"+(i<10?1:2)+"-Q"+n);
  assert.equal(q.difficultyLevel,i<10?1:2);
  assert.ok(q.hintsLatex[0] && q.explanationLatex && f.alt);
  assert.equal(f.image,"../assets/graphs/kinematics/relative-"+n+".svg");
  const svg = read("quizzes/"+f.image);
  assert.ok(svg.includes(f.alt));
  if (f.kind === "river") {
    const scale = verify(arrows(svg,"current")[0],[f.current,0]);
    if (f.goal === "north") verify(arrows(svg,"boat")[0],[0,f.speed],scale);
    else assert.equal(arrows(svg,"boat").length,0);
    if (f.width) assert.ok(svg.includes(">"+f.width+" m<"));
  } else if (f.kind === "rain") {
    const drops = arrows(svg,"drop");
    assert.equal(drops.length,5);
    for (const a of drops) verify(a,[f.east,-f.down]);
    const scale = f.view==="ground" ? length(drops[0].v)/hypot(f.east,f.down) : undefined;
    verify(arrows(svg,"observer")[0],[f.travel,0],scale);
    assert.equal(f.view==="observer",i+1===15);
  } else {
    const a = arrows(svg,"A")[0], b = arrows(svg,"B")[0];
    verify(b,f.b,verify(a,f.a));
    if (f.offset) verify({v:minus(b.origin,a.origin)}, f.offset);
  }
}
console.log("PASS: 20 relative motion problems, one correct answer each, 80 choices, consistent frames and 20 SVGs.");
