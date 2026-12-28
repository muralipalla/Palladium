// Draw the schematics from each question's SI data. Run with --check to compare
// the committed SVGs against the same geometry without writing any files.
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const root = path.resolve(__dirname, "..");
const folder = path.join(root, "assets/graphs/kinematics");
const check = process.argv.includes("--check");
const gold = "#ffd180", cyan = "#85d9ff", green = "#71edbf", pale = "#dceaff", blue = "#7d9cc6";
const rad = Math.PI / 180;
const num = x => Number(x.toFixed(4));
const pair = p => p.map(num).join(" ");
const xml = s => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;");
const label = (x, y, s, color = pale, size = 21) =>
  `<text x="${num(x)}" y="${num(y)}" fill="${color}" font-size="${size}">${xml(s)}</text>`;
const pathD = (d, color, width = 2, dashed = false, extra = "") =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}"${dashed ? ' stroke-dasharray="6 6"' : ""} ${extra}/>`;
const line = (a, b, ...style) => pathD("M" + pair(a) + " L" + pair(b), ...style);
const dot = ([x,y], color, r = 6) =>
  `<circle cx="${num(x)}" cy="${num(y)}" r="${r}" fill="${color}" stroke="#071a34" stroke-width="2"/>`;
function head([x, y], angle) {
  return `<path d="M12 0 L-8 -8 L-5 0 L-8 8 Z" fill="${green}" transform="translate(${num(x)} ${num(y)}) rotate(${num(angle / rad)})"/>`;
}

function projectile({ vx, vy, height, marks, labels, netHeight }) {
  const g = 10;
  const duration = (vy + Math.sqrt(vy * vy + 2 * g * height)) / g;
  const range = vx * duration;
  const peak = height + vy * vy / (2 * g);
  assert.ok(range > 0 && peak > 0);
  const scale = Math.min(452 / range, 144 / peak);
  const left = (560 - scale * range) / 2;
  const ground = 213;
  const position = t => [left + vx * t * scale, ground - (height + vy * t - g * t * t / 2) * scale];
  const start = position(0), end = position(duration);
  // The quadratic Bézier control point follows from the initial velocity.
  const control = [left + scale * range / 2, start[1] - vy * duration * scale / 2];
  const parts = [
    label(280, 31, labels[0], gold, 22),
    line([20,ground], [540,ground], blue, 2),
    label(280, 256, labels[1], pale, 21)
  ];
  if (height) {
    parts.push(`<path d="M${num(left - 36)} ${num(start[1])} H${num(left)} V${ground} h-36 Z" fill="#224872"/>`);
    parts.push(line([left - 36, start[1]], start, pale, 3));
  }
  parts.push(pathD(`M${pair(start)} Q${pair(control)} ${pair(end)}`, cyan, 3.5, false, 'class="flight"'));
  const nearMark = marks.some(time => Math.abs(time / duration - 0.24) < 0.09);
  const tArrow = duration * (nearMark ? 0.13 : 0.24);
  parts.push(head(position(tArrow), Math.atan2(g * tArrow - vy, vx)));
  parts.push(dot(start, gold, 7), dot(end, pale, 6));
  for (const time of marks) {
    assert.ok(time > 0 && time < duration);
    const p = position(time);
    if (netHeight !== undefined) {
      const top = ground - scale * netHeight;
      assert.ok(p[1] < top);
      parts.push(line([p[0], ground], [p[0], top], gold, 5),
        line([p[0] - 6, top], [p[0] + 6, top], gold, 3));
    } else {
      parts.push(line(p, [p[0], ground], blue, 2, true));
    }
    parts.push(dot(p, green, 7));
  }
  if (marks.length === 2) parts.push(line(position(marks[0]), position(marks[1]), green, 1.6, true));
  return parts;
}

function circular({ startDegrees, sweepDegrees, sense, labels, innerFraction }) {
  const radius = 88, centre = [139, 138];
  const pos = (degrees, fraction = 1) => [
    centre[0] + radius * fraction * Math.cos(degrees * rad),
    centre[1] - radius * fraction * Math.sin(degrees * rad)
  ];
  const direction = Math.sign(sweepDegrees) || sense;
  assert.ok(Math.abs(direction) === 1);
  const partial = Math.abs(sweepDegrees) > 0 && Math.abs(sweepDegrees) < 360;
  const start = pos(startDegrees);
  const end = pos(startDegrees + sweepDegrees);
  const parts = [
    `<circle cx="139" cy="138" r="${radius}" fill="#102d4b" stroke="${partial ? blue : cyan}" stroke-width="3"/>`,
    line(centre, start, blue, 2, true), dot(centre, pale, 4)
  ];
  if (partial) {
    parts.push(line(centre, end, blue, 2, true));
    parts.push(pathD(`M${pair(start)} A88 88 0 ${Math.abs(sweepDegrees) > 180 ? 1 : 0} ${direction < 0 ? 1 : 0} ${pair(end)}`, green, 5));
    parts.push(dot(end, green, 7), label(...pos(startDegrees + sweepDegrees, 1.23).map((v,i) => i ? v+7 : v), "B", green));
  }
  const mid = startDegrees + (partial ? sweepDegrees / 2 : 65 * direction);
  parts.push(head(pos(mid), -mid * rad - direction * Math.PI / 2));
  if (innerFraction) {
    parts.push(line(centre, start, pale, 2), dot(pos(startDegrees, innerFraction), gold),
      label(pos(startDegrees, innerFraction)[0], centre[1] - 12, "A", gold));
  }
  const at = pos(startDegrees, 1.23);
  // Keep the centre label clear of both the starting and ending radii.
  const below = startDegrees === 270 || (partial && startDegrees + sweepDegrees === 270);
  parts.push(label(centre[0] + (partial && sweepDegrees === -180 ? -16 : 0), centre[1] + (below ? -10 : 21), "O", pale, 17));
  parts.push(dot(start, gold, 7), label(at[0], at[1] + 7, innerFraction ? "B" : partial ? "A" : "P", gold));
  parts.push(line([260, 50], [260, 226], "#355476", 2));
  parts.push(label(407, 112, labels[0], gold, 21), label(407, 153, labels[1], pale, labels[1].length > 22 ? 18 : 20));
  parts.push(label(407, 198, direction > 0 ? "Anticlockwise" : "Clockwise", green, 18));
  return parts;
}

if (!check) fs.mkdirSync(folder, {recursive:true});
const images = new Set();
for (const type of ["projectile", "circular"]) {
  const questions = JSON.parse(fs.readFileSync(path.join(root, "assets/data/question_banks/physics_" + type + "_motion.json"), "utf8"));
  for (const { figure } of questions) {
    const file = path.resolve(root, "quizzes", figure.image);
    assert.equal(path.dirname(file), folder);
    assert.ok(!images.has(file));
    images.add(file);
    const parts = type === "projectile" ? projectile(figure) : circular(figure);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="560" height="280" viewBox="0 0 560 280" role="img" aria-labelledby="title desc">
<title id="title">${type === "projectile" ? "Projectile motion" : "Circular motion"} · schematic</title>
<desc id="desc">${xml(figure.alt)}</desc>
<defs><pattern id="grid" patternUnits="userSpaceOnUse" width="24" height="24"><path d="M24 0 H0 V24" fill="none" stroke="#173454" stroke-width="1"/></pattern></defs>
<rect width="560" height="280" rx="12" fill="#081b33"/>
<rect width="560" height="280" rx="12" fill="url(#grid)"/>
<g font-family="Arial, sans-serif" font-weight="bold" text-anchor="middle" stroke-linecap="round">
${parts.join("\n")}
</g>
</svg>\n`;
    if (check) assert.equal(fs.readFileSync(file, "utf8").replaceAll("\r\n", "\n"), svg, file);
    else fs.writeFileSync(file, svg);
  }
}
console.log(`${check ? "Verified" : "Generated"} ${images.size} Kinematics figures.`);
