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

const diagrams = {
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
  const height = heights[key] || 190;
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
