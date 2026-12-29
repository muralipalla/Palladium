"use strict";

const MeasurementGraphics = (() => {
  // The two views share the same readings. Dimensions in the overview are in
  // SVG units, while the close-up uses the actual panel width in CSS pixels.
  const spacing = r => r.vernier ? 7.15 : 10;
  const ink = "#081727";
  const blue = "#0949ab";
  const red = "#bc2d0b";
  const path = (d, fill, stroke = "none", width = 1) =>
    `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}" stroke-linejoin="round"/>`;
  const line = (d, stroke = ink, width = 1.6) => path(d, "none", stroke, width);
  const rect = (x, y, w, h, fill, rx = 0, stroke = "none") =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" stroke="${stroke}"/>`;
  const text = (x, y, value, size, color = ink, anchor = "middle") =>
    `<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="${size}" fill="${color}" font-weight="700">${value}</text>`;

  function gradient(name, stops, x = 0, y = 1) {
    return `<linearGradient id="${name}" x2="${x}" y2="${y}">` +
      stops.map(([position, color]) => `<stop offset="${position}%" stop-color="${color}"/>`).join("") +
      `</linearGradient>`;
  }

  const materials = `<defs>
    ${gradient("steel", [[0, "#8095ad"], [12, "#d1e0ee"], [32, "#fff"], [53, "#d6e2ec"], [86, "#73889f"], [100, "#adbfce"]])}
    ${gradient("jaw", [[0, "#fafcff"], [27, "#c1d1db"], [45, "#f6fbff"], [82, "#9caec2"], [100, "#5e738c"]], .9, .36)}
    ${gradient("paint", [[0, "#8ffff5"], [9, "#2acec3"], [46, "#099890"], [85, "#076164"], [100, "#043a4d"]], .26, 1)}
    ${gradient("grip", [[0, "#053846"], [22, "#209c9c"], [35, "#42e6cf"], [65, "#08777b"], [92, "#064657"], [100, "#26747d"]])}
    ${gradient("gold", [[0, "#b96a16"], [12, "#ffcc56"], [32, "#ffe999"], [62, "#f7ab3c"], [86, "#e78b19"], [100, "#ffce67"]], 1, .2)}
    <pattern id="knurl" width="7" height="7" patternUnits="userSpaceOnUse">
      <path d="M0 0L7 7M7 0L0 7" stroke="#082334" opacity=".55" stroke-width="1.35"/>
      <path d="M1 0L7 6M6 0L0 6" stroke="#dafbff" opacity=".55" stroke-width=".8"/>
    </pattern>
    <pattern id="ridges" width="5" height="5" patternUnits="userSpaceOnUse">
      <path d="M1 0V5" stroke="#233745" stroke-width="2"/><path d="M3 0V5" stroke="white"/>
    </pattern>
    <g id="bolt">
      <circle r="7" fill="#213948" stroke="#e8f3fb"/>
      <circle r="5.6" fill="url(#steel)"/><path d="M-3 3L3-3" stroke="#11263c" stroke-width="2.6"/>
    </g>
  </defs>`;
  const steel = "url(#steel)";
  const paint = "url(#paint)";
  const jaw = "url(#jaw)";
  const grip = "url(#grip)";

  function block(x, y, w, h) {
    if (!w) return "";
    if (w < 10) return rect(x, y, w, h, "#ffca52");
    return rect(x, y, w, h, "url(#gold)", 3, "#693b0d") +
      rect(x + 1.5, y + 1.5, w - 3, h - 3, "none", 2, "#fff199") +
      path(`M${x + 2} ${y + h - 2}l3 -5h${w - 10}l3 5Z`, "#ad5a10") +
      line(`M${x + 4} ${y + 5}h${w - 8}`, "#fff1a3", 3);
  }

  function leader(x, y, points, tx, ty, label, size) {
    return `<g class="annotation">` +
      line(`M${x} ${y}${points}`, "#9cd5e4", 1.9) +
      `<circle cx="${x}" cy="${y}" r="4.5" fill="#6bf5e6" stroke="#0a3545" stroke-width="2"/>` +
      text(tx, ty, label, size, "#f1f8ff") + `</g>`;
  }

  function callipers(r, labels, show, active, font) {
    const unit = spacing(r);
    const moving = 128 + unit * r.gap / 1000;
    const span = (r.divisions - 1) * unit;
    const body = Math.max(152, span + 76);
    const zero = 36 + unit * r.error / 1000;
    const match = r.base / 1000 + r.index;
    let main = "";
    let fine = "";
    for (let i = 0; i <= 100; i++) {
      const x = 164 + i * unit;
      const height = i % 10 === 0 ? 25 : i % 5 === 0 ? 20 : 13;
      const picked = show && i === match;
      main += line(`M${x} 160v-${height}`, picked ? red : ink, picked ? 3.5 : 1.6);
      if (i % 10 === 0) main += text(x, 132, i, 15);
    }
    for (let i = 0; i <= r.divisions; i++) {
      const x = zero + span * i / r.divisions;
      const picked = show && i === r.index;
      fine += line(`M${x} 160v${i % 5 === 0 ? 19 : 12}`, picked ? red : ink, picked ? 3.5 : 1.6);
      if (i % 5 === 0) fine += text(x, 194, i, 14);
    }

    let svg = `
      <!-- Fixed jaws and beam -->
      ${path("M65 110L80 84 88 22 98 26 124 78 128 109Z", jaw, ink, 2)}
      ${path("M87 24L93 26 87 86 73 99 80 83Z", "#f4fcff")}
      ${rect(62, 101, 848, 85, steel, 3, ink)}
      ${rect(71, 108, 834, 8, "#657f95", 2)}
      ${line("M69 116H904", "#fcffff", 2)}
      ${rect(124, 117, 779, 46, "#f2f7fa")}
      ${line("M130 171H905", "#475b71", 2)}
      ${text(143, 132, "mm", 12)}
      ${main}
      ${path("M62 101H128V317H116L91 291 62 203Z", jaw, ink, 2)}
      ${path("M64 104H75V201L99 285 117 314 92 290 64 203Z", "#71859b")}
      ${line("M126 211V314", "#fbfdff", 4)}
      <use href="#bolt" x="91" y="134"/><use href="#bolt" x="91" y="174"/>
      ${block(128, 226, moving - 128, 78)}
      <g transform="translate(${moving} 0)" ${active ? "data-grip" : ""}>
        <!-- Inside jaw, locking screw and moving outside jaw -->
        ${path("M0 104V78L30 25 40 22 47 78 68 103Z", jaw, ink, 2)}
        ${path("M40 25L46 78 63 99H49L37 79Z", "#70889e")}
        ${rect(95, 74, 23, 23, steel, 2, ink)}
        ${rect(85, 55, 43, 25, steel, 4, ink)}
        ${rect(86, 58, 41, 18, "url(#ridges)", 1)}
        ${path("M0 188H72L44 278 12 317H0Z", jaw, ink, 2)}
        ${path("M12 314L35 274 52 209H65L43 277Z", "#8599af")}
        ${line("M2 211V314", "#f4faff", 3)}
        ${path(`M0 116V100Q0 91 10 91H${body - 8}Q${body} 91 ${body} 100V116Z`, paint, ink, 2)}
        ${line(`M9 95H${body - 8}`, "#98fff7", 2)}
        ${rect(0, 116, body, 44, "transparent")}
        ${rect(0, 160, body, 59, paint, 4, ink)}
        ${rect(15, 160, body - 30, 39, "#dcfaf6", 1, "#27495a")}
        ${fine}
        <use href="#bolt" x="25" y="104"/><use href="#bolt" x="${body - 24}" y="104"/>
        <use href="#bolt" x="24" y="209"/><use href="#bolt" x="${body - 24}" y="209"/>
        ${rect(body - 91, 215, 63, 23, steel, 6, ink)}
        ${rect(body - 87, 218, 55, 18, "url(#knurl)", 3)}
      </g>`;

    if (moving > 145) {
      svg += line(`M128 320v13m0 -5H${moving}m0 -8v13`, "#ffd06a", 1.8) +
        path(`M128 328l8 -4v8ZM${moving} 328l-8 -4v8Z`, "#ffd06a");
    }
    if (labels) {
      const anchor = moving + (r.divisions === 10 ? 51 : body * .45);
      svg += leader(765, 150, "V68l20 -15", 796, 43, "Main scale", font) +
        leader(anchor, 199, "v54l43 20", anchor + 81, 299, "Vernier scale", font) +
        leader(100, 271, "L60 302v23", 78, 354, "Fixed jaw", font) +
        leader(moving + 22, 277, "l51 47h40", moving + 127, 354, "Sliding jaw", font);
    }
    return svg;
  }

  function screw(r, labels, show, active, font) {
    const unit = spacing(r);
    const spindle = 126 + unit * r.gap / 1000;
    const edge = 466 + unit * r.observed / 1000;
    let graduations = "";
    for (let i = 0; i <= r.base; i += r.pitch) {
      const x = 466 + unit * i / 1000;
      const whole = i % 1000 === 0;
      graduations += line(`M${x} 145v${whole ? -17 : 14}`, show && i === r.base ? blue : ink, 1.5);
      if (i % 5000 === 0 && x + 6 < edge) graduations += text(x, 124, i / 1000, 13);
    }
    let ticks = "";
    for (let d = -9; d <= 9; d++) {
      const division = (r.index + d + r.divisions) % r.divisions;
      const y = 145 - 6 * d;
      const picked = show && !d;
      const major = division % 5 === 0;
      ticks += line(`M1 ${y}h${major || picked ? 24 : 13}`, picked ? red : ink, picked ? 3 : 1.5);
      if (major && Math.abs(d) < 9) ticks += text(37, y + 5, division, 14);
    }

    const frame = "M40 127Q40 111 58 111H83Q99 111 99 126V183C99 307 366 309 379 185L382 118Q383 107 394 107H428V181C428 394 40 394 40 185Z";
    let svg = `
      ${path(frame, paint, ink, 3)}
      ${line("M47 139V186C47 382 420 383 420 184V122", "#50c7bc", 3)}
      ${line("M92 144V186C92 320 373 322 386 184L389 126", "#064857", 6)}
      ${line("M106 262Q144 294 215 295M286 293Q336 285 364 252", "#65ebdf", 2)}
      ${rect(157, 281, 150, 44, "#092b3e", 10, "#8bdfd7")}
      ${text(232, 309, "0 – 25 mm", 20, "#ecffff")}
      ${rect(88, 125, 38, 40, steel, 3, ink)}
      ${rect(118, 124, 8, 42, "#e3edf3", 1, ink)}
      ${block(126, 77, spindle - 126, 136)}
      ${rect(spindle, 125, 414 - spindle, 40, steel, 2, ink)}
      ${rect(spindle, 124, 8, 42, "#ebf6ff", 1, ink)}
      ${rect(392, 93, 39, 104, grip, 7, ink)}
      ${rect(398, 93, 25, 104, "url(#knurl)", 4)}
      ${rect(430, 103, edge - 429, 84, steel, 1, ink)}
      ${line(`M431 145H${edge}`)}
      ${graduations}
      <g transform="translate(${edge} 0)" ${active ? "data-grip" : ""}>
        ${rect(141, 114, 69, 62, steel, 6, ink)}
        ${rect(161, 107, 43, 76, grip, 6, ink)}
        ${rect(165, 108, 35, 74, "url(#knurl)", 4)}
        ${path("M0 96L53 79H147Q154 79 154 86V204Q154 211 147 211H53L0 194Z", steel, ink, 2)}
        ${rect(54, 79, 93, 132, grip, 3, ink)}
        ${rect(65, 80, 70, 130, "url(#knurl)")}
        ${line("M58 81V209M142 81V209", "#e7ffff", 1.6)}
        ${ticks}
      </g>`;
    if (labels) {
      const mid = (spindle + 399) / 2;
      const ratchet = edge + 183;
      svg += leader(106, 135, "V74L80 58", 79, 46, "Anvil", font) +
        leader(mid, 145, `V76L${mid - 25} 58`, mid - 32, 46, "Spindle", font) +
        leader(449, 170, "v66l48 30", 524, 295, "Sleeve scale", font) +
        leader(edge + 83, 111, "V60", edge + 83, 46, "Thimble", font) +
        leader(ratchet, 161, "v57", Math.min(890, ratchet), 250, "Ratchet", font);
    }
    return svg;
  }

  function vernierDetail(r, w, h, show) {
    const mid = h / 2;
    const n = r.divisions;
    const unit = (w - 40) / (n + 2);
    const origin = 20 + unit;
    const base = r.base / 1000;
    const match = origin + r.index * unit;
    const font = w < 450 ? 14 : 17;
    const weight = Math.min(2.2, unit * .23);
    const every = unit > 29 ? 1 : unit > 14.5 ? 2 : unit > 6.5 ? 5 : 10;
    let svg = rect(0, mid, w, mid, "#dcf6f3") + line(`M0 ${mid}H${w}`, ink, 1.4);
    if (show) {
      const band = Math.min(20, unit * .75);
      svg += rect(match - band / 2, mid - 35, band, 70, "#ffd69c", 2);
      svg += path(`M${origin} 38l-6 -9h12Z`, blue);
    }
    for (let i = -1; i <= n + 1; i++) {
      const x = origin + i * unit;
      const value = base + i;
      if (value < 0 && i !== 0) continue;
      const label = i === 0 || (value % every === 0 && Math.abs(i * unit) >= font * 1.4);
      const selected = show && i === 0;
      const length = (value % 5 === 0 || selected) ? mid - 40 : mid - 50;
      const paint = selected ? blue : ink;
      const tick = line(`M${x} ${mid}v-${length}`, paint, selected ? 3 : weight);
      svg += value < 0 ? `<g stroke-dasharray="4 2">${tick}</g>` : tick;
      if (label) svg += text(x, 22, value, font, paint);
      else if (value === 0) svg += text(x + 3, 36, value, font, ink, "start");
    }
    for (let i = 0; i <= n; i++) {
      // n Vernier intervals occupy n - 1 main divisions. At i = index
      // the fractional displacement cancels exactly, meeting the upper tick.
      const x = origin + (i + (r.index - i) / n) * unit;
      const selected = show && i === r.index;
      const major = i % 5 === 0;
      svg += line(`M${x} ${mid}v${major ? mid - 36 : mid - 49}`, ink, weight);
      const nearMatch = show && Math.abs(x - match) < font * (i < 10 && r.index < 10 ? .83 : 1.4);
      if (selected || (i % every === 0 && !nearMatch)) {
        svg += text(x, h - 11, i, font, selected ? red : ink);
      } else if (i === 0) {
        svg += text(x - 4, h - 11, 0, font, ink, "end");
      }
    }
    if (show) {
      svg += line(`M${match} 40V${h - 33}`, red, Math.min(4, unit * .45));
      svg += path(`M${match} ${h - 28}l-5 -7h10Z`, red);
    }
    return svg;
  }

  function screwDetail(r, w, h, show) {
    const mid = h / 2;
    const edge = w * .64;
    const unit = Math.min(84, edge / 4.2);
    const origin = edge - unit * r.observed / 1000;
    const font = w < 450 ? 14 : 17;
    const step = h / 7;
    const tickFont = Math.min(font - 1, Math.floor(step * .73));
    const long = Math.min(74, w * .16);
    let svg = rect(0, 0, edge, h, "#f4f8fc") +
      rect(edge, 0, w - edge, h, "#dcf6f3") +
      line(`M0 ${mid}H${edge}`, ink, 2.4) + line(`M${edge} 0V${h}`, "#516776", 2);

    for (let value = r.base; value >= Math.min(0, r.base); value -= r.pitch) {
      const x = origin + value * unit / 1000;
      if (x < 10) break;
      const whole = value % 1000 === 0;
      const selected = show && value === r.base;
      const paint = selected ? blue : ink;
      const tick = line(`M${x} ${mid}v${whole ? 37 - mid : mid - 37}`, paint, selected ? 3.5 : 2.2);
      svg += value < 0 ? `<g stroke-dasharray="5 2">${tick}</g>` : tick;
      if (whole || selected) {
        // Keep the final numeral clear of the thimble even at an exact turn.
        const atEdge = x > edge - font * (whole ? .85 : 1.35);
        svg += text(atEdge ? edge - 5 : x, whole ? 22 : h - 10, value / 1000,
          font, paint, atEdge ? "end" : "middle");
      }
      if (selected) svg += path(`M${x} ${whole ? 36 : mid - 3}l-6 -9h12Z`, blue);
    }
    for (let d = -3; d <= 3; d++) {
      const y = mid - d * step;
      const value = (r.index + d + r.divisions) % r.divisions;
      const selected = show && d === 0;
      const major = value % 5 === 0;
      if (selected) svg += rect(edge, y - step / 2, w - edge, step, "#ffd69c");
      svg += line(`M${edge} ${y}h${major || selected ? long : long * .60}`, selected ? red : ink, selected ? 4 : 2);
      svg += text(edge + long + 24, y + tickFont * .34, value, tickFont, selected ? red : ink);
    }
    return svg;
  }

  function draw(instrument, scale, reading, labels, show, active) {
    const width = scale.clientWidth;
    const height = scale.clientHeight;
    if (!width || !height) return;
    const font = Math.max(20, Math.min(32, 14500 / instrument.clientWidth));
    const overview = reading.vernier ? callipers : screw;
    const detail = reading.vernier ? vernierDetail : screwDetail;
    instrument.innerHTML = materials + overview(reading, labels, show, active, font);
    scale.setAttribute("viewBox", `0 0 ${width} ${height}`);
    scale.innerHTML = detail(reading, width, height, show);
  }

  return { draw, spacing };
})();
