// Run with Node after editing a diagram. Pass --check to detect stale SVGs.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const dir = path.join(__dirname, "../quizzes");
const html = fs.readFileSync(path.join(dir, "newtons-laws.html"), "utf8");
const [topic] = JSON.parse(html.match(/<script id="quiz-bank" type="application\/json">([\s\S]*?)<\/script>/)[1]);
const check = process.argv.includes("--check");
const gold = "#ffcf70";
const mint = "#66f1be";
const light = "#d4e6ff";
const ink = "#09223b";
const xml = s => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;");

function text(x, y, s, color = light, size = 20, anchor = "middle") {
  return `<text x="${x}" y="${y}" font-size="${size}" fill="${color}" text-anchor="${anchor}">${xml(s)}</text>`;
}

function line(d, color = light, width = 2, dash = "") {
  return `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}"${dash ? ` stroke-dasharray="${dash}"` : ""}/>`;
}

// The endpoints define the arrow direction. The tip stops exactly at the given endpoint.
function arrow(x, y, dx, dy, motion = false) {
  assert.ok((dx === 0) !== (dy === 0), "Arrows must lie along one axis");
  const length = Math.abs(dx || dy);
  const color = motion ? mint : gold;
  const angle = dy ? 90 * Math.sign(dy) : dx < 0 ? 180 : 0;
  return `<g transform="translate(${x} ${y}) rotate(${angle})">` +
    line(`M0 0 H${length - 13}`, color, 5, motion ? "10 5" : "") +
    `<path d="M${length} 0 l-17 -10 v20 Z" fill="${color}"/></g>`;
}

function horizontal(x, y, dx, label, motion = false) {
  return arrow(x, y, dx, 0, motion) + text(x + dx / 2, y - 15, label, motion ? mint : gold);
}

function block(x, y, w, h, name, mass) {
  const fill = { A: "#8ad9ff", B: "#c5b4ff", C: "#84e4cf" }[name] || "#8ad9ff";
  const cx = x + w / 2, cy = y + h / 2;
  let content = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5" fill="${fill}" stroke="${ink}" stroke-width="2"/>` +
    line(`M${x + 5} ${y + 5} h${w - 10}`, "#ffffff77", 3) +
    line(`M${x + 3} ${y + h - 5} h${w - 6}`, "#09223b33", 6);
  if (name && mass) {
    content += text(cx, cy - 3, name, ink, 22) + text(cx, cy + 19, mass + " kg", ink, 19);
  } else if (mass || name) {
    content += text(cx, cy + 7, mass ? mass + " kg" : name, ink, 21);
  }
  return content;
}

function rope(d) {
  return line(d, "#bed0e7", 6) + line(d, "#536d90", 3, "4 4");
}

function floor(x, y, width) {
  const ticks = Array.from({ length: Math.floor(width / 12) }, (_, i) => `M${x + 11 + i * 12} ${y + 2} l-9 9`).join(" ");
  return line(ticks, "#4e7199", 2) + line(`M${x} ${y} h${width}`, "#9dbbe0", 3);
}

const track = floor(16, 144, 388);
const cart = (x, name, mass, width = 86) => block(x, 72, width, 72, name, mass);
const note = (x, label) => text(x, 36, label) + line(`M${x} 44 V67`, "#9dbbe0");
const contact = cart(124, "A", 2) + cart(210, "B", 3);
const towing = (a, b) => cart(53, "A", a, 78) + rope("M131 108 H239") + cart(239, "B", b, 78);
const ceiling = line("M95 15 H213", "#9dbbe0", 6) + rope("M154 18 V83");

// Positive pushes enter at the left edge. The opposite push enters at the right.
function push(masses, right, left = 0, caption = "") {
  const width = masses.length === 3 ? 74 : 86;
  const start = 210 - width * masses.length / 2;
  const label = value => typeof value === "number" ? value + " N" : value;
  return track + masses.map((m, i) => cart(start + i * width, "ABC"[i], m, width)).join("")
    + (right ? horizontal(18, 108, start - 18, label(right)) : "")
    + (left ? horizontal(402, 108, 18 - start, label(left)) : "")
    + (caption ? text(210, 40, caption, light, 18) : masses.length === 2 ? note(start + width, "Contact A–B") : "");
}

function stack(top, bottom, acceleration, caption) {
  return line("M65 169 V13 H245 V169", "#7493bc", 4) + floor(58, 169, 194)
    + block(117, 33, 76, 68, "A", top) + block(98, 101, 114, 68, "B", bottom)
    + (acceleration ? arrow(320, acceleration > 0 ? 150 : 60, 0, -90 * Math.sign(acceleration), true)
      + text(320, 43, "a = " + Math.abs(acceleration) + " m/s²", mint)
      : text(332, 95, caption, light, 18));
}

function platform(m, a, braking = false) {
  return block(166, 73, 88, 62, "", m) + floor(49, 135, 322)
    + line("M49 150 H371", "#7493bc", 7)
    + '<g fill="#92a9c3"><circle cx="98" cy="164" r="11"/><circle cx="322" cy="164" r="11"/></g>'
    + horizontal(a > 0 ? 149 : 271, 50, 122 * Math.sign(a), "a = " + Math.abs(a) + " m/s²", true)
    + (braking ? horizontal(274, 103, 91, "v", true) : "");
}

// Use a coordinate frame along the incline. A block's lower edge lies at local y = 0.
function ramp(angle, length, content, label) {
  const radians = angle * Math.PI / 180;
  const end = 50 + length * Math.cos(radians);
  const height = length * Math.sin(radians);
  return line(`M50 235 H${end} v-${height}`, "#6283ac", 2)
    + `<g transform="translate(50 235) rotate(${-angle})">` + floor(0, 0, length) + content + "</g>"
    + text(188, 221, label, light, 19);
}

function slope(m, angle, pull, caption = "") {
  const degrees = angle === 30 ? 30 : Math.asin(angle) * 180 / Math.PI;
  const pair = Array.isArray(m);
  const bodies = pair ? block(91, -60, 75, 60, "A", m[0]) + block(166, -60, 75, 60, "B", m[1])
    : block(109, -60, 82, 60, "", m);
  const force = typeof pull === "number" ? pull + " N" : pull;
  const applied = pull ? horizontal(pair ? 9 : 191, -30, 82, force) : "";
  return ramp(degrees, 309, bodies + applied, angle === 30 ? "30°" : "sin θ = " + angle)
    + (caption ? text(210, 25, caption, light, 18) : "");
}

function wheel(x, y, r) {
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="#264369" stroke="#93b7de" stroke-width="3"/>`
    + `<circle cx="${x}" cy="${y}" r="6" fill="#cbe4ff"/>`;
}

function atwood(a, b, caption = "Released from rest") {
  return line("M180 10 H240 M210 10 V70", "#93b7de", 5)
    + wheel(210, 70, 48) + rope("M162 127 V70 A48 48 0 0 1 258 70 V127")
    + block(122, 127, 80, 64, "A", a) + block(218, 127, 80, 64, "B", b)
    + text(210, 220, caption, light, 19);
}

function edge(a, b, caption) {
  return floor(22, 113, 232) + line("M254 195 V113 L286 107", "#92a9c3", 4)
    + wheel(286, 107, 26) + rope("M159 81 H286 A26 26 0 0 1 312 107 V149")
    + block(79, 49, 80, 64, "A", a) + block(272, 149, 80, 64, "B", b)
    + text(210, 26, caption, light, 19);
}

function rampPulley(a, b) {
  // Radius equals the distance from the ramp to the rope at A's centre.
  const cx = 50 + 260 * Math.cos(Math.PI / 6);
  const cy = 235 - 260 / 2;
  const body = block(87, -60, 78, 60, "A", a) + rope("M165 -30 H260");
  return ramp(30, 214, body, "30°") + line(`M${50 + 214 * Math.cos(Math.PI / 6)} 128 L${cx} ${cy}`, "#92a9c3", 5) + wheel(cx, cy, 30)
    + rope(`M${cx - 15} ${cy - 30 * Math.cos(Math.PI / 6)} A30 30 0 0 1 ${cx + 30} ${cy} V151`)
    + block(cx - 38, 151, 76, 64, "B", b);
}

// Friction problems show given forces and motion. Leave the unknown friction
// off the sketch. A short zigzag identifies the rough contact.
function rough(x, y, length) {
  let d = `M${x} ${y}`;
  const teeth = Math.round(length / 10);
  const step = Number((length / (2 * teeth)).toFixed(4));
  for (let n = 0; n < teeth; n++) d += ` l${step} -3 l${step} 3`;
  return line(d, ink, 5) + line(d, "#ffbf80", 2.5);
}

function mu(x, y, kind, value, anchor = "middle") {
  const sub = `<tspan dy="4" font-size="15">${kind}</tspan><tspan dy="-4"> = ${value}</tspan>`;
  return text(x, y, "μ", light, 20, anchor).replace("μ", "μ" + sub);
}

function levelFloor(mass, { s, k, push, pull, left, speed, state, press }) {
  const floorContact = track + block(160, 72, 100, 72, "", mass) + rough(160, 144, 100);
  const applied = (push ? horizontal(32, 108, 128, push + " N") : "")
    + (pull ? horizontal(260, 108, 128, pull) : "")
    + (press ? arrow(210, 12, 0, 60) + text(150, 48, press + " N", gold) : "");
  const motion = state ? text(210, 40, state) : press ? horizontal(275, 47, 116, "Steady v", true)
    : horizontal(left ? 271 : 149, 46, left ? -122 : 122, speed ? speed + " m/s" : "v", true);
  return floorContact + applied + motion
    + (s ? mu(k ? 137 : 210, 180, "s", s) : "")
    + (k ? mu(s ? 283 : 210, 180, "k", k) : "")
    + (press ? mu(210, 180, "k", "?") : "");
}

function roughSlope(mass, sine, { s, k, pull, velocity, stopped }) {
  const theta = Math.asin(sine), degrees = theta * 180 / Math.PI;
  const cosine = Math.sqrt(1 - sine*sine);
  const length = Math.min(360, 192/sine);
  const x = sine === 0.8 ? 70 : 108;
  const radius = sine < 0.4 ? 122 : 79;
  const angle = line(`M30 217 h${length*cosine} v-${length*sine}`, "#6283ac")
    + line(`M88 217 A58 58 0 0 0 ${30+58*cosine} ${217-58*sine}`, light)
    + text(30+radius*Math.cos(theta/2), 224-radius*Math.sin(theta/2), "θ", light, 19);
  const onSlope = floor(0, 0, length) + block(x, -60, 86, 60, "", mass) + rough(x, 0, 86)
    + (pull ? horizontal(x+86, -30, 82, pull) : "")
    + (velocity ? horizontal(velocity > 0 ? x+92 : x-6, -30, velocity*78, "v", true) : "");
  return angle + `<g transform="translate(30 217) rotate(${-degrees})">` + onSlope + "</g>"
    + text(210, 253, `sin θ = ${sine}     ·     cos θ = ${Number(cosine.toFixed(2))}`, light, 19)
    + (s ? mu(19, 30, "s", s, "start") : "")
    + (k ? mu(s ? 344 : 69, 30, "k", k) : "")
    + (stopped ? text(307, 123, "v = 0", mint) : "");
}

function roughStack(top, bottom, { s, k, push, onTop, motion, plank, floorK }) {
  const x = plank ? 82 : 161;
  const blocks = block(plank ? 34 : 112, 120, plank ? 352 : 188, 64, "B", bottom)
    + block(x, 56, 90, 64, "A", top) + rough(x, 120, 90);
  const contact = line(`M${x+90} 120 L286 85 H298`, "#9dbbe0", 2)
    + (s ? mu(354, k ? 74 : 91, "s", s) : "")
    + (k ? mu(354, s ? 103 : 91, "k", k) : "")
    + (!s && !k ? text(354, 91, "No slip", light, 18) : "");
  const base = floor(15, 184, 390) + (floorK ? rough(112, 184, 188)
    + text(150, 220, "Floor", light, 19) + mu(248, 220, "k", floorK) : text(210, 220, "Smooth floor", light, 18));
  return blocks + contact + base
    + (push ? horizontal(23, onTop ? 88 : 152, onTop ? x-23 : 89, push) : "")
    + (motion ? horizontal(x-14, 42, 118, motion, true) : "")
    + (plank ? text(306, 159, "At rest", ink, 18) : "");
}

const frictionDiagrams = {
  "friction-idle": levelFloor(6, { s:"0.40", state:"At rest · no push or pull" }),
  "friction-balance": levelFloor(5, { s:"0.40", push:9, state:"Initially at rest" }),
  "friction-threshold": levelFloor(8, { s:"0.35", pull:"F", state:"Increasing pull" }),
  "friction-sliding": levelFloor(6, { s:"0.45", k:"0.25", left:true }),
  "friction-breakaway": levelFloor(4, { s:"0.40", k:"0.25", push:20, state:"From rest" }),
  "friction-stopping": levelFloor(4, { k:"0.30", speed:6 }),
  "friction-press": levelFloor(5, { press:30, pull:"24 N" }),
  "friction-ramp-rest": roughSlope(5, 0.28, { s:"0.50" }),
  "friction-ramp-slide": roughSlope(5, 0.6, { k:"0.25", velocity:-1 }),
  "friction-ramp-ascent": roughSlope(2, 0.6, { k:"0.25", velocity:1 }),
  "friction-ramp-range": roughSlope(5, 0.6, { s:"0.25", pull:"F" }),
  "friction-ramp-direction": roughSlope(4, 0.6, { s:"0.40", pull:"32 N" }),
  "friction-ramp-reversal": roughSlope(3, 0.8, { s:"0.75", k:"0.50", stopped:true }),
  "friction-stack-ride": roughStack(2, 4, { push:"12 N" }),
  "friction-stack-reaction": roughStack(3, 6, { k:"0.20", motion:"v of A relative to B" }),
  "friction-stack-lower": roughStack(2, 6, { s:"0.30", push:"F" }),
  "friction-stack-upper": roughStack(2, 6, { s:"0.30", push:"F", onTop:true }),
  "friction-stack-slip": roughStack(2, 4, { s:"0.30", k:"0.20", push:"28 N" }),
  "friction-stack-match": roughStack(2, 4, { k:"0.20", motion:"6 m/s", plank:true }),
  "friction-stack-floor": roughStack(3, 5, { s:"?", floorK:"0.30", push:"8 N", motion:"v of A and B" })
};

const diagrams = {
  ...frictionDiagrams,
  "joint-acceleration": push([2, 4], 18),
  "drive-force": push([3, 5], "F", 0, "a = 2 m/s² right"),
  "rear-net": push([4, 2], 30),
  "contact-known": push([2, 6], "F", 0, "A on B = 18 N"),
  "front-mass": push([3, "?"], 24, 0, "A on B = 15 N"),
  "squeezed": push([2, 5], 12, 12),
  "larger-left-push": push([2, 3], 5, 20),
  "far-contact": push([3, 2, 5], 40),
  "middle-net": push([1, 3, 2], 0, 24),
  "three-reaction": push([2, 4, 3], 36),
  "rough-contact": push([3, 2], 25, 0, "Friction left · A 2 N, B 3 N"),
  "steady-contact": push([2, 4], "F", 0, "Sliding right at constant speed"),
  "contact-limit": push([4, 2], "F", 0, "Contact ≤ 10 N"),
  "push-removed": push([3, 4], 0, 0, "Push removed · moving right"),
  "contact-time": push([2, 3], 15, 0, "From rest · 4 s"),
  "lift-stack": stack(2, 5, 3),
  "lift-floor": stack(3, 5, -2),
  "lift-inverse": stack(4, 6, 0, "Contact = 32 N"),
  "platform-friction": platform(3, 2),
  "braking-platform": platform(5, -3, true),
  "slope-release": slope(4, 30, 0, "Released from rest"),
  "slope-hold": slope(6, 30, "T", "At rest"),
  "slope-pull": slope(5, 0.6, 45),
  "slope-friction": slope(4, 0.6, 0, "Sliding down · friction 8 N"),
  "slope-stop": slope(2, 30, 0, "Initial speed uphill · 8 m/s"),
  "slope-steady": slope(3, 30, "F", "Moving uphill · friction 4 N"),
  "slope-rest": slope(5, 30, 10, "At rest · rough incline"),
  "slope-cable": slope(4, 30, "T", "Tension ≤ 32 N"),
  "slope-contact": slope([2, 3], 30, 35, "A pushes B uphill"),
  "slope-distance": slope(3, 0.6, 0, "From rest · 2 s"),
  "pulley-direction": atwood(2, 3),
  "pulley-tension": atwood(3, 5, "T = ?"),
  "pulley-balanced": atwood(4, 4, "A moves down at 2 m/s"),
  "pulley-mass": atwood(2, "?", "A accelerates up at 2 m/s²"),
  "pulley-support": atwood(2, 6, "Support force on pulley?"),
  "pulley-table": edge(3, 2, "Smooth table"),
  "pulley-rough": edge(4, 2, "Friction on A · 8 N"),
  "pulley-threshold": edge(5, "?", "Static friction ≤ 15 N"),
  "pulley-incline": rampPulley(4, 3),
  "pulley-steady": edge(6, 3, "B descends at constant speed"),
  coasting: track + cart(115, "", null, 94) + horizontal(162, 47, 137, "v = 4 m/s", true)
    + text(210, 177, "Smooth track", light, 18),
  "steady-pull": track + cart(167, "", null) + horizontal(167, 106, -137, "18 N")
    + horizontal(279, 46, -138, "Steady speed", true) + text(210, 177, "Rough floor", light, 18),
  "opposing-forces": track + cart(167, "", 4) + horizontal(167, 108, -142, "21 N")
    + horizontal(253, 108, 80, "9 N") + horizontal(167, 46, 92, "v", true),
  reversal: floor(12, 144, 186) + floor(222, 144, 186) + line("M210 12 V175", "#45658b", 2, "5 5")
    + cart(62, "", 3) + cart(272, "", 3) + horizontal(108, 48, -76, "2 m/s", true)
    + horizontal(251, 48, 132, "6 m/s", true) + text(105, 178, "t = 0 s") + text(315, 178, "t = 4 s"),
  "contact-pair": track + cart(124, "A", 2) + cart(210, "B", 5) + horizontal(28, 108, 96, "Push")
    + line("M210 72 V49", "#9dbbe0") + horizontal(210, 49, 110, "A on B · 14 N"),
  "weight-pair": ceiling + block(107, 83, 94, 57, "", null)
    + arrow(154, 111, 0, 83) + text(178, 175, "Weight", gold, 20, "start")
    + text(227, 65, "At rest", mint, 20, "start"),
  "highest-point": line("M157 104 V185", "#86a8cc", 3, "6 7") + block(110, 41, 94, 63, "", 2)
    + text(226, 64, "v = 0", mint, 22, "start") + text(226, 93, "Highest point", light, 20, "start"),
  lowering: ceiling + block(107, 83, 94, 64, "", 3) + arrow(237, 55, 0, 105, true)
    + text(253, 102, "v = 2 m/s", mint, 20, "start") + text(253, 128, "Constant", light, 18, "start"),
  "push-right": track + contact + horizontal(23, 108, 101, "20 N") + note(210, "Contact"),
  "push-left": track + contact + horizontal(397, 108, -101, "20 N") + note(210, "Contact"),
  "three-in-contact": track + cart(115, "A", 2) + cart(201, "B", 3) + cart(287, "C", 1)
    + horizontal(21, 108, 94, "24 N") + note(201, "Contact A–B"),
  "two-pushes": track + cart(124, "A", 3) + cart(210, "B", 2)
    + horizontal(18, 108, 106, "26 N") + horizontal(359, 108, -63, "6 N") + note(210, "Contact"),
  "one-rope": track + towing(3, 5) + text(185, 91, "T = ?")
    + horizontal(317, 108, 86, "32 N"),
  "two-ropes": track + cart(97, "A", 2, 64) + cart(216, "B", 4, 64) + cart(335, "C", 3, 64)
    + rope("M161 108 H216 M280 108 H335") + text(188, 91, "AB") + text(308, 91, "BC")
    + horizontal(97, 108, -80, "27 N"),
  "opposed-pulls": track + cart(84, "A", 3, 76) + cart(241, "B", 2, 76) + rope("M160 108 H241")
    + text(200, 91, "T = ?") + horizontal(84, 108, -54, "5 N") + horizontal(317, 108, 85, "20 N"),
  "rope-cut": track + cart(53, "A", 2, 78) + cart(239, "B", 3, 78)
    + rope("M131 108 H168 M202 108 H239") + line("M173 117 l12 -18 M186 117 l12 -18", "#ff9a93", 3)
    + text(185, 91, "Cut", "#ffada7") + horizontal(317, 108, 86, "12 N")
    + horizontal(71, 47, 92, "5 m/s", true) + horizontal(257, 47, 92, "5 m/s", true),
  "rope-limit": track + towing(4, 6) + text(185, 91, "T ≤ 16 N") + horizontal(317, 108, 86, "F = ?"),
  lift: line("M99 177 V24 H277 V177", "#7493bc", 4) + floor(91, 177, 194)
    + block(141, 105, 94, 72, "", 4) + text(188, 63, "Lift")
    + arrow(63, 153, 0, -93, true) + text(63, 44, "v", mint, 22)
    + arrow(345, 60, 0, 93, true) + text(345, 44, "a = 2 m/s²", mint),
  "vertical-pair": arrow(188, 61, 0, -51) + text(212, 43, "65 N", gold, 21, "start")
    + block(143, 61, 90, 64, "A", 2) + rope("M188 125 V179") + text(215, 159, "T = ?", light, 20, "start")
    + block(143, 179, 90, 64, "B", 3),
  "free-fall": block(111, 32, 86, 68, "A", 2) + block(99, 100, 110, 68, "B", 6)
    + arrow(248, 52, 0, 104, true) + text(270, 100, "v", mint, 22, "start")
    + text(270, 128, "Free fall", light, 19, "start")
};

const heights = { "weight-pair": 206, "highest-point": 200, lowering: 200, lift: 204, "vertical-pair": 256, "free-fall": 200 };
if (!check) fs.mkdirSync(path.join(dir, "newton"), { recursive: true });
assert.equal(Object.keys(diagrams).length, topic.questions.length);
for (const { id, figure } of topic.questions) {
  const key = id.slice(3);
  assert.ok(diagrams[key], id);
  assert.equal(figure.src, `newton/${key}.svg`);
  const height = heights[key] || (key.startsWith("friction-ramp-") ? 266 :
    key.startsWith("friction-stack-") ? 234 :
    key.startsWith("slope-") || key === "pulley-incline" ? 258 :
    key.startsWith("pulley-") ? 236 : 190);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="420" height="${height}" viewBox="0 0 420 ${height}" role="img" aria-labelledby="title desc">
<title id="title">One-dimensional motion · schematic</title>
<desc id="desc">${xml(figure.alt)}</desc>
<defs><pattern id="grid" patternUnits="userSpaceOnUse" width="24" height="24"><path d="M24 0 H0 V24" fill="none" stroke="#173454" stroke-width="1"/></pattern></defs>
<rect width="100%" height="100%" fill="#081b33"/>
<rect width="100%" height="100%" fill="url(#grid)"/>
<g font-family="Arial, sans-serif" font-weight="bold">
${diagrams[key].replaceAll("><", ">\n<")}
</g>
</svg>\n`;
  const file = path.join(dir, figure.src);
  if (check) assert.equal(fs.readFileSync(file, "utf8").replaceAll("\r\n", "\n"), svg, figure.src);
  else fs.writeFileSync(file, svg);
}
console.log(`${check ? "Checked" : "Generated"} ${topic.questions.length} Newton’s laws figures.`);
