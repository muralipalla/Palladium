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

// The arrow tip is exactly at (x2, y2). All relative-motion velocities
// within one drawing use a common scale unless the frames differ.
function vector([x,y], [x2,y2], color, name) {
  const angle = Math.atan2(y2-y, x2-x);
  const length = Math.hypot(x2-x, y2-y);
  const tip = Math.min(1, length / 24);
  return `<g data-vector="${name}" transform="translate(${pair([x,y])}) rotate(${num(angle/rad)})">
<path d="M0 0 H${num(length-9*tip)}" stroke="${color}" stroke-width="4"/>
<path d="M0 0 L-15 -7 L-12 0 L-15 7 Z" fill="${color}" transform="translate(${num(length)} 0) scale(${num(tip)} 1)"/>
</g>`;
}
const divider = () => line([316,26], [316,254], "#355476");
function river({speed, current, width, goal}) {
  const direct = goal === "north", target = goal === "opposite" || goal === "limit";
  const parts = [
    '<rect x="14" y="44" width="288" height="180" rx="3" fill="#113c5b"/>',
    line([14,44],[302,44],green,3), line([14,224],[302,224],green,3),
    label(158,30,"North bank",pale,18), label(158,260,"South bank",pale,18),
    vector([202,92],[202+18*current,92],cyan,"current"),
    label(236,76,"Flow",cyan,16), divider(),
    label(438,44,goal === "limit" ? "Max. boat speed" : "Boat in water",gold,18),
    label(438,74,speed+" m/s"+(direct ? " north" : ""),gold,22),
    label(438,129,"Current",cyan,18), label(438,159,current+" m/s east",cyan,22),
    label(438,212,width ? "River width" : target ? "Destination" : direct ? "Find" : "Landing point",pale,18),
    label(438,242,width ? width+" m" : target ? "Directly opposite" : direct ? "Ground speed" : "Any point",pale,20)
  ];
  if (width) {
    parts.push(line([32,49],[32,219],pale,2), line([25,49],[39,49],pale), line([25,219],[39,219],pale));
  }
  if (target) {
    parts.push(line([129,82],[129,118],blue,2,true), line([129,153],[129,224],blue,2,true), dot([129,44],green,7),
      label(129,73,"Target",green,17));
  }
  if (direct) {
    parts.push(vector([129,204],[129,204-18*speed],gold,"boat"),
      '<path d="M129 187 Q145 198 140 222 H118 Q113 198 129 187Z" fill="#ffd180"/>',
      '<rect x="122" y="201" width="14" height="14" rx="3" fill="#113c5b"/>');
  } else {
    parts.push(pathD("M68 224 A61 61 0 0 1 190 224",gold,2,true),
      dot([129,224],gold,7),label(129,140,"Heading?",gold,18));
  }
  return parts;
}

function rain({east, down, travel, observer, view, umbrella}) {
  const observed = view === "observer";
  const who = observer[0].toUpperCase()+observer.slice(1);
  const parts = [
    divider(), label(157,30,observed ? "As seen by walker" : "Ground view",pale,19),
    label(438,40,observed ? "Rain seen by walker" : "Rain over ground",cyan,18),
    label(438,70,east ? east+" m/s east" : "Vertical",cyan),
    label(438,99,down+" m/s down",cyan),
    label(438,155,who+" on ground",gold,18),
    label(438,185,Math.abs(travel)+" m/s "+(travel>0?"east":"west"),gold),
    line([27,230],[292,230],blue,3)
  ];
  // Parallel streaks have the slope of the given rain velocity. Keep
  // the observer arrow out of this panel when the rain is in their frame.
  const k = 72 / down;
  for (const x of [33,85,137,189,241]) {
    parts.push(vector([x,44],[x+k*east,116],cyan,"drop"));
  }
  if (observed) {
    parts.push(vector([493,216],[383,216],gold,"observer"));
  } else {
    parts.push(vector([150,253],[150+k*travel,253],gold,"observer"));
  }
  if (observer === "cyclist") {
    for (const x of [109,201]) parts.push(`<circle cx="${x}" cy="205" r="24" fill="none" stroke="${pale}" stroke-width="3"/>`);
    parts.push(pathD("M109 205 L132 174 L155 205 L109 205 M155 205 L184 175 H132 M201 205 L180 162 H193",gold,4),
      pathD("M132 174 L158 147 L181 163 M132 174 L166 177 L155 205",pale,6),dot([163,133],gold,10));
  } else {
    parts.push(`<g transform="translate(152 0) scale(${Math.sign(travel)} 1)">`,
      dot([2,155],gold,11),pathD("M0 169 L-3 197 L-27 227 M-3 197 L18 207 L23 227 M-17 190 L0 174 L17 186 L28 175",gold,6),"</g>");
  }
  if (umbrella) {
    // A neutral icon with a question mark, separate from the walker.
    parts.push(pathD("M365 233 Q395 201 425 233 Q415 227 405 233 Q395 227 385 233 Q375 227 365 233Z",green,2.5),
      pathD("M395 233 V253 Q395 264 385 255",green,3),label(470,245,"Tilt?",green,22));
  } else if (!observed) {
    parts.push(label(438,245,"Apparent rain?",green,20));
  }
  return parts;
}

function relativeVectors({a,b,offset,chain,note}) {
  const parts = [divider()];
  const fmt = v => "("+v.join(", ").replaceAll("-", "−")+") m/s";
  const same = a[0]===b[0] && a[1]===b[1];
  const scale = offset ? (offset[1] ? 24 : 15) : 82/Math.max(...a.map(Math.abs),...b.map(Math.abs));
  const p = offset ? [53,204] : same ? [55,199] : [152,150];
  const q = offset ? [245,204 - 192*offset[1]/offset[0]] : same ? [170,199] : p;
  parts.push(label(155,28, offset ? "Starting positions" : "Velocity vectors",pale,19));
  if (offset) {
    parts.push(line(p,[245,p[1]],blue,2,true),label(149,235,offset[0]+" m east",pale,18));
    if (offset[1]) parts.push(line(q,[245,p[1]],blue,2,true),
      label(155,127,offset[1]+" m north",pale,17),line([218,121],[238,121],blue));
  } else if (!same) {
    parts.push(line([25,150],[284,150],blue,1.5,true),line([152,64],[152,234],blue,1.5,true));
  }
  for (const [name,origin,v,color] of [["A",p,a,gold],["B",q,b,cyan]]) {
    const end = [origin[0]+scale*v[0],origin[1]-scale*v[1]];
    parts.push(vector(origin,end,color,name),dot(origin,pale,4));
    if (offset && v[1]>0) parts.push(label(origin[0]+23,origin[1]+6,name,color,18));
    else if (offset || same) parts.push(label(origin[0],origin[1]-16,name,color,18));
    else {
      const length = Math.hypot(...v);
      parts.push(label(end[0]+19*v[0]/length,end[1]+6-17*v[1]/length,chain ? name==="A"?"A/B":"B/C" : name,color,18));
    }
    const top = name === "A" ? 55 : 141;
    parts.push(label(438,top,chain ? name==="A"?"A relative to B":"B relative to C":"Velocity of "+name,color,18),
      label(438,top+30,fmt(v),color,22));
  }
  if (note) parts.push(label(155,254,note,pale,18));
  parts.push(label(438,233,"(East, North)",pale,19));
  return parts;
}
function relative(f) {
  if (f.kind === "river") return river(f);
  if (f.kind === "rain") return rain(f);
  assert.ok(f.kind === "vectors" || f.kind === "positions");
  return relativeVectors(f);
}

if (!check) fs.mkdirSync(folder, {recursive:true});
const images = new Set();
for (const [type, draw] of Object.entries({projectile, circular, relative})) {
  const questions = JSON.parse(fs.readFileSync(path.join(root, "assets/data/question_banks/physics_" + type + "_motion.json"), "utf8"));
  for (const { figure } of questions) {
    const file = path.resolve(root, "quizzes", figure.image);
    assert.equal(path.dirname(file), folder);
    assert.ok(!images.has(file));
    images.add(file);
    const parts = draw(figure);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="560" height="280" viewBox="0 0 560 280" role="img" aria-labelledby="title desc">
<title id="title">${type[0].toUpperCase()+type.slice(1)} motion · schematic</title>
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
