/* The renderer only displays the chemistry state supplied by the lab. */
(() => {
  "use strict";
  let nextId = 0;
  const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));

  function gradient(id, colors, vertical = false) {
    const stops = colors.map((s, i) => {
      const [color, opacity = 1] = s.split("/");
      return `<stop offset="${i / (colors.length - 1)}" stop-color="${color}" stop-opacity="${opacity}"/>`;
    });
    return `<linearGradient id="${id}" x2="${vertical ? 0 : 1}" y2="${vertical ? 1 : 0}">${stops.join("")}</linearGradient>`;
  }

  const flask = "M171 303 H209 V327 Q209 331 215 337 L262 390 Q273 404 254 408 C226 414 154 414 126 408 Q107 404 118 390 L165 337 Q171 331 171 327 Z";
  const materials = `<defs>
    ${gradient("steel", ["#425a73","#91acc1","#f5fbff","#c4d5dc","#688297","#394e60","#a2b7c5"])}
    ${gradient("bar", ["#91aabe","#f3ffff","#b4c8d3","#647d8f","#32485c","#71879c"], true)}
    ${gradient("plinth", ["#7899ae","#364e67","#102840","#29465f"], true)}
    ${gradient("grip", ["#72e8da","#259d9d","#0f7079","#073954"], true)}
    ${gradient("glass", ["#98c9df/.64","#e2ffff/.3","#759eb5/.10","#e6faff/.07","#76b4ec/.13","#91b7d1/.33","#efffff/.63"])}
    ${gradient("water", ["#659bb6","#7cc6e1","#acdeee","#86c9e1","#67a5c4"])}
    ${gradient("handle", ["#ffda8a","#ffac53","#ed7731","#a44020"], true)}
    ${gradient("tile", ["#9ebdd5","#f7fcff","#e0edf5"], true)}
    ${gradient("bench", ["#244a63","#132f45","#091d30"], true)}
    ${gradient("depth", ["#001629/.20","#fff/.08","#fff/0","#062743/.12","#fff/.21","#03213d/.22"])}
    <radialGradient id="halo" cx="42%" cy="44%" r="65%">
      <stop stop-color="#154669"/><stop offset="1" stop-color="#081c31"/>
    </radialGradient>
    <pattern id="grid" height="20" width="20" patternUnits="userSpaceOnUse">
      <circle cx="10" cy="10" r=".85" fill="#9ad9fb" opacity=".13"/>
    </pattern>
    <clipPath id="flaskClip"><path d="${flask}"/></clipPath>
    <g id="screw">
      <circle r="6.2" fill="#233c51"/><circle r="5" fill="url(#steel)"/>
      <path d="M-3 3L3-3" stroke="#284456" stroke-width="2.4"/>
    </g>
    <g id="drop"><path d="M0 -7 Q7 1 2 4 Q0 5.6 -2 4 Q-7 1 0 -7" fill="#7fdffa" stroke="#d8ffff"/>
      <ellipse cx="-1.3" cy="1" rx=".9" ry="1.8" fill="#fff"/>
    </g>
  </defs>`;

  const stand = `
    <rect width="520" height="435" fill="url(#halo)"/>
    <rect width="520" height="369" fill="url(#grid)"/>
    <path d="M0 370H520V435H0" fill="url(#bench)"/>
    <path d="M0 370H520" stroke="#6490a9" opacity=".4"/>
    <ellipse cx="141" cy="399" rx="136" ry="13" fill="#030f1c" opacity=".65"/>
    <path d="M21 382H174L184 390V398Q184 401 180 401H16Q12 401 12 397V389Z" fill="url(#plinth)" stroke="#061324"/>
    <path d="M33 367H163Q168 367 171 371L183 387Q185 390 179 390H18Q10 390 14 385L28 370Q30 367 33 367Z" fill="#527189" stroke="#8eb0c3"/>
    <ellipse cx="51" cy="379" rx="19" ry="5" fill="#183850"/>
    <rect x="45" y="32" width="12" height="342" rx="5" fill="url(#steel)" stroke="#354859"/>
    <path d="M37 363Q51 358 65 363V377Q53 383 37 377Z" fill="url(#steel)" stroke="#274159"/>
    <path d="M37 364Q51 368 65 364" fill="none" stroke="#e1f1ff"/>
    <rect x="26" y="97" width="23" height="7" rx="3" fill="url(#bar)"/>
    <rect x="17" y="89" width="11" height="23" rx="4" fill="url(#grip)" stroke="#1e3649"/>
    <rect x="52" y="96" width="83" height="9" fill="url(#bar)" stroke="#3e5769"/>
    <rect x="36" y="85" width="35" height="31" rx="6" fill="url(#plinth)" stroke="#829eb3"/>
    <use href="#screw" x="51" y="100"/>
    <path d="M125 100Q129 75 152 75H180M125 100Q129 125 152 125H180" fill="none" stroke="#506d80" stroke-width="10"/>
    <path d="M125 99Q129 74 152 74H175M125 99Q129 124 152 124H175" fill="none" stroke="#bfdae5" stroke-width="5"/>
    <rect x="110" y="89" width="22" height="23" rx="5" fill="url(#grip)" stroke="#172f45"/>
    <use href="#screw" x="121" y="100"/>
    <path d="M87 375H288L318 416V422Q318 426 311 426H74Q67 426 67 422V416Z" fill="#87a3bb" stroke="#233e53"/>
    <path d="M92 375H284Q288 375 291 379L317 413Q320 418 312 418H74Q64 418 69 412L86 379Q88 375 92 375Z" fill="url(#tile)" stroke="#e0f3fe"/>
    <ellipse cx="193" cy="404" rx="90" ry="11" fill="#49708d" opacity=".24"/>`;

  function burette() {
    // The overview shows whole mL graduations. The eyepiece resolves tenths.
    let graduations = "";
    for (let ml = 0; ml <= 50; ml++) {
      const y = 27 + ml * 4.1;
      const major = ml % 5 === 0;
      graduations += `<path d="M205 ${y}h${major ? -16 : -8}" stroke="#102e48" stroke-width="${major ? 1.8 : 1}"/>`;
      if (major) graduations += `<text x="220" y="${y + 4.5}" class="ta-scale">${ml}</text>`;
    }
    return `
      <text x="110" y="28" text-anchor="middle" class="ta-emphasis" data-part="titrant"></text>
      <text x="110" y="48" class="ta-secondary" text-anchor="middle">Titrant</text>
      <path d="M110 57H170" class="ta-leader"/>
      <path d="M172 11H208V237Q208 243 195 247V267L192 283H188L185 267V247Q172 243 172 237Z" fill="#6f94ab" fill-opacity=".45" stroke="#b7d6e6" stroke-width="1.6"/>
      <g data-part="filled">
        <path data-part="column" fill="url(#water)"/>
        <path data-part="meniscus" fill="none" stroke="#173852" stroke-width="1.8"/>
        <path d="M175 236Q175 242 187 246V266L189 282H191L193 266V246Q205 242 205 236Z" fill="url(#water)"/>
      </g>
      <rect x="172" y="12" width="36" height="226" fill="url(#glass)"/>
      <ellipse cx="190" cy="11" rx="19" ry="3" fill="#375566" stroke="#d9f6fc" stroke-width="2"/>
      <path d="M177 16V236M203 15V234" stroke="#f1ffff" stroke-opacity=".85" stroke-width="2"/>
      <path d="M181 15V238" stroke="#ecffff" opacity=".42" stroke-width="2.4"/>
      ${graduations}
      <text x="244" y="31.5" class="ta-scale">mL</text>
      <g data-part="pointer">
        <path fill="none" stroke="#75e7e1" stroke-dasharray="3 4" opacity=".75" data-part="guide"/>
        <path d="M209 0L216 -4V4Z" fill="#83fff1"/>
      </g>
      <g fill="url(#grip)" stroke="#0e354d">
        <rect x="155" y="68" width="23" height="14" rx="4"/>
        <rect x="155" y="118" width="23" height="14" rx="4"/>
      </g>
      <path d="M160 71H174M160 121H174" stroke="#8dfaed" stroke-width="2" stroke-linecap="round"/>
      <path d="M234 258H292" class="ta-leader"/>
      <text x="303" y="264">Stopcock</text>
      <text x="390" y="264" class="ta-flow-label" data-part="flow"></text>
      <g transform="translate(190 258)">
        <rect x="-24" y="-9" width="51" height="18" rx="4" fill="url(#bar)" stroke="#cae4ec"/>
        <path d="M-18 -8V8 M-15 -8V8M15 -8V8M18 -8V8" stroke="#3b5768" stroke-width="2"/>
        <circle class="ta-hub" r="14" stroke="#d4f5ff" fill="#27465d" stroke-width="2"/>
        <g class="ta-key" data-part="key">
          <path d="M-32 -7Q-35 -6 -35 -3V3Q-35 7 -31 7L-9 5H10L31 7Q35 7 35 3V-3Q35 -7 31 -7L9 -5H-9Z" fill="url(#handle)" stroke="#65311a"/>
          <path d="M-31 -4L-13 -3M13 -3L31 -4" stroke="#fff3b3" stroke-width="1.5" stroke-linecap="round"/>
          <circle r="10" fill="url(#handle)" stroke="#ffd277"/>
          <use href="#screw"/>
        </g>
      </g>`;
  }

  const vessel = `
    <path d="${flask}" fill="#a2cee4" fill-opacity=".22"/>
    <ellipse cx="190" cy="303" rx="21" ry="4.3" fill="#213e53" stroke="#d9eff7" stroke-width="2"/>
    <g clip-path="url(#flaskClip)">
      <g data-part="solution">
        <g data-part="swirl">
          <rect x="104" width="172" height="100" fill="currentColor"/>
          <rect x="104" width="172" height="100" fill="url(#depth)"/>
          <ellipse data-part="surface" cx="190" rx="69" ry="6" fill="currentColor"/>
          <ellipse data-part="shine" cx="190" rx="69" ry="6" fill="#fff" fill-opacity=".23" stroke="#f4ffff" stroke-opacity=".68"/>
          <g data-part="bloom" opacity="0">
            <path d="M189 -2 Q206 1 205 3 T224 11 T176 12 Q168 8 184 6 T189 -2" fill="currentColor"/>
            <ellipse cx="191" rx="8" ry="2.8" fill="currentColor"/>
            <path d="M174 0Q191 -5 206 0 M158 1Q187 10 222 1" fill="none" stroke="#fff" stroke-opacity=".65" stroke-width="1.1"/>
          </g>
        </g>
      </g>
      <path d="${flask}" fill="url(#glass)" opacity=".59"/>
      <path d="M179 310V326Q179 334 171 342L130 390Q125 397 130 401" stroke="#eefbff" opacity=".67" stroke-width="4" stroke-linecap="round" fill="none"/>
      <path d="M151 375L141 388M201 311V329Q201 334 207 341L240 378" stroke="#f0ffff" opacity=".55" stroke-width="2.4" stroke-linecap="round" fill="none"/>
      <path d="M231 358H218 M241 370H224 M251 382H238 M261 394H244" stroke="#fff" opacity=".75" stroke-width="2"/>
      <path d="M117 400Q180 415 263 400" stroke="#365772" stroke-opacity=".29" fill="none" stroke-width="2.2"/>
    </g>
    <path d="M171 303V327 Q171 331 165 337L118 390Q107 404 126 408C154 414 226 414 254 408Q273 404 262 390L215 337Q209 331 209 327V303" stroke="#e0f6fd" stroke-width="2.4" fill="none"/>
    <path d="M170 304Q190 311 210 304" stroke="#fff" stroke-width="2.5" fill="none"/>
    <path d="M246 358H274L293 339H313" class="ta-leader"/>
    <text x="323" y="343" class="ta-emphasis" data-part="unknown"></text>
    <text x="323" y="366" class="ta-secondary" data-part="indicator"></text>
    <path d="M306 408H335" class="ta-leader"/>
    <text x="346" y="413" class="ta-secondary">White tile</text>
    <g data-part="stream" opacity="0">
      <path d="M190 283V390" stroke="#8ce4f6" stroke-width="3" data-part="streamPath" opacity=".8"/>
      <path d="M190 285V319" stroke="#fff" stroke-width="1.2"/>
    </g>
    <use href="#drop" opacity="0" data-part="drop"/>
    <use href="#drop" opacity="0" data-part="extraDrop"/>`;

  const tools = `
    <g data-part="pipette" opacity="0">
      <g transform="translate(176 293) rotate(-27)">
        <path d="M-4 -144H4V-113 Q4 -108 10 -101 C19 -92 19 -63 9 -53 Q4 -49 4 -41V-13L1 0H-1L-4 -13V-41Q-4 -49 -9 -53C-19 -63 -19 -92 -10 -101Q-4 -108 -4 -113Z" stroke="#ecfbff" stroke-width="1.4" fill="#86bcce"/>
        <path d="M-1 -136V-113Q-1 -106 -8 -99C-17 -90 -15 -65 -7 -55 Q-1 -50 -1 -42V-10H1V-42 Q1 -50 7 -55C15 -65 17 -90 8 -99Q1 -106 1 -113V-136Z" fill="#caf6ff" data-part="aliquot"/>
        <rect x="-6" y="-126" width="12" height="3" fill="#dc4c48"/>
        <path d="M-6 -146V-153Q-20 -175 0 -181Q20 -175 6 -153V-146Z" fill="url(#grip)" stroke="#65eadd"/>
        <rect x="-8" y="-151" width="16" height="11" rx="2" fill="url(#bar)"/>
        <path d="M-8 -96Q-13 -87 -10 -71" stroke="white" stroke-width="3" stroke-linecap="round" fill="none"/>
      </g>
    </g>
    <g data-part="dropper" opacity="0">
      <g transform="translate(176 293) rotate(-37)">
        <path d="M-5 -52H5V-8L1 0H-1L-5 -9Z" stroke="#d9ffff" stroke-width="1.6" fill="#b1cfe5"/>
        <path d="M-3 -30H3V-10L0 -4L-3 -10Z" fill="#faab61"/>
        <path d="M-8 -53V-79Q-8 -89 0 -89T8 -79V-53Z" fill="#304c66" stroke="#adcfde"/>
        <rect x="-13" y="-64" width="26" height="18" rx="4" fill="url(#handle)" stroke="#fdd0a1"/>
        <path d="M-6 -61V-49M0 -61V-49M6 -61V-49" stroke="#9f4621" stroke-width="2"/>
      </g>
    </g>
    <path data-part="transfer" stroke="#bbf1ff" stroke-width="3" opacity="0"/>
    <use href="#drop" opacity="0" data-part="indicatorDrop"/>`;

  const pitch = zoomed => zoomed ? 96 : 54;
  function lensScale(zoomed) {
    // An optical scale, never a digital answer. The line touches the lowest
    // point of the meniscus. Scale marks move continuously past this line.
    let fine = "", major = "", labels = "";
    for (let i = 0; i <= 500; i++) {
      const y = i * pitch(zoomed) / 10;
      if (i % 10 === 0) {
        major += `M133 ${y}h-36`;
        labels += `<text class="ta-number" x="140" y="${y + 6}">${i / 10}</text>`;
      } else fine += `M133 ${y}h-${i % 5 === 0 ? 23 : 13}`;
    }
    return `<path d="${fine}" stroke="#123552" stroke-width="1.15"/>
      <path d="${major}" stroke="#123552" stroke-width="2"/>
      ${labels}`;
  }

  function lens(standalone = false) {
    const icon = standalone ? "" : `
        <circle cx="192" cy="42" r="17" fill="#143d58" stroke="#74d9ea" stroke-width="1.5"/>
        <g stroke="#b6ffff" stroke-linecap="round" stroke-width="2" fill="none">
          <circle cx="190" cy="40" r="8.5"/>
          <path d="M196 46L202 52M186 40H194"/><path class="ta-plus" d="M190 36V44"/>
        </g>`;
    const optic = `
      <svg viewBox="0 0 224 225" aria-hidden="true">
        <defs>
          <clipPath id="eyepiece"><circle cx="112" cy="112" r="76"/></clipPath>
          ${gradient("optic", ["#afcfdf","#edf7fa","#f0fafe","#d6e8f1"])}
        </defs>
        <text x="112" y="21" text-anchor="middle">Meniscus</text>
        <circle cx="112" cy="112" r="82" fill="#153652" stroke="#6d9db5" stroke-width="1.6" class="ta-ring"/>
        <g clip-path="url(#eyepiece)">
          <rect x="34" y="34" width="156" height="156" fill="url(#optic)"/>
          <rect x="58" y="33" width="79" height="159" fill="#b3d5e3" stroke="#4c758d" stroke-width="2"/>
          <rect x="62" y="33" width="71" height="159" fill="#f7fdff"/>
          <g data-part="zoomWater">
            <path d="M62 101 C67 115.67 128 115.67 133 101V200H62Z" fill="#8acfee"/>
            <path d="M62 101 C67 115.67 128 115.67 133 101" fill="none" stroke="#104767" stroke-width="2.2"/>
            <path d="M38 112H94" stroke="#b33a13" stroke-width="1.7" stroke-dasharray="4 2"/>
            <path d="M42 106L54 112L42 118Z" fill="#b33a13"/>
          </g>
          <path d="M68 33V192M127 33V192" stroke="#fff" stroke-opacity=".7" stroke-width="4"/>
          <g data-part="marks">${lensScale(standalone)}</g>
        </g>
        <circle cx="112" cy="112" r="77.5" fill="none" stroke="#071e36" stroke-width="3"/>
        ${icon}
        <text x="112" y="214" text-anchor="middle" class="ta-secondary">0.1 mL per division</text>
      </svg>`;
    if (standalone) return `<div class="ta-scene ta-reading" role="img" aria-label="Read the bottom of the meniscus. Each division is 0.1 mL.">${optic}</div>`;
    return `<button class="ta-lens" type="button" aria-label="Enlarge the meniscus scale" aria-expanded="false">${optic}</button>`;
  }

  // SVG fragment identifiers are document-wide, including inline SVGs.
  function uniqueIds(markup) {
    const id = "ta" + ++nextId + "-";
    return markup.replace(/(id="|url\(#|href="#)([a-zA-Z]+)/g, "$1" + id + "$2");
  }

  function create(container) {
    const scene = document.createElement("div");
    scene.className = "ta-scene";
    scene.innerHTML = uniqueIds(`
      <svg class="ta-art" viewBox="0 0 520 435" role="img" aria-label="Burette and conical flask on a white tile">
        ${materials}${stand}${burette()}${vessel}${tools}
      </svg>
      <button type="button" class="ta-valve" aria-label="Operate the stopcock"></button>
      ${lens()}`);
    container.replaceChildren(scene);

    const parts = Object.fromEntries(Array.from(scene.querySelectorAll("[data-part]"), node => [node.dataset.part, node]));
    const valve = scene.querySelector(".ta-valve");
    const magnifier = scene.querySelector(".ta-lens");
    const picture = scene.querySelector(".ta-art");
    const motion = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)");
    const state = {
      reading: 0, sampleMl: 25, addedMl: 0, color: "#b7d6df", label: "",
      titrant: "—", unknown: "Unknown", indicator: "", prepared: "empty", flow: "closed"
    };
    let surface = 407;
    let zoomed = false;
    const attr = (node, name, value) => node.setAttribute(name, String(value));
    function animate(node, frames, options) {
      if (motion?.matches || !node.animate) return;
      node.getAnimations().forEach(a => a.cancel());
      return node.animate(frames, options);
    }

    // Approximate the 250 mL flask as a frustum cut from a 258 mL cone.
    // At maximum fill the liquid surface is still below the neck.
    function liquidHeight(ml) {
      return 92 * (1 - Math.cbrt(1 - clamp(ml, 0, 250) / 258));
    }

    function moveScale() {
      const reading = clamp(Number(state.reading) || 0, 0, 50);
      const y = 27 + 4.1 * reading;
      const filled = Boolean(state.titrant && state.titrant !== "—");
      for (const group of [parts.filled, parts.pointer, parts.zoomWater]) {
        attr(group, "visibility", filled ? "visible" : "hidden");
      }
      const bottom = `M175 ${y - 3}q15 6 30 0`;
      attr(parts.column, "d", bottom + "V237H175Z");
      attr(parts.meniscus, "d", bottom);
      attr(parts.pointer, "transform", `translate(0 ${y})`);
      attr(parts.guide, "d", `M${y < 39 ? 269 : 244} 0H276L317 ${116 - y}`);
      attr(parts.marks, "transform", `translate(0 ${112 - reading * pitch(zoomed)})`);
    }

    function prepare(step) {
      const sample = step === "sample";
      const tool = sample ? parts.pipette : parts.dropper;
      animate(tool, [
        { transform: "translate(-35px,-53px)", opacity: 0 },
        { transform: "translate(0,0)", opacity: 1, offset: .2 },
        { transform: "translate(0,0)", opacity: 1, offset: .8 },
        { transform: "translate(-35px,-53px)", opacity: 0 }
      ], { duration: 1200, easing: "ease-in-out" });
      if (sample) {
        attr(parts.transfer, "d", `M176 293V${surface}`);
        animate(parts.transfer, [{ opacity: 0 }, { opacity: 1, offset: .16 }, { opacity: 1, offset: .92 }, { opacity: 0 }],
          { duration: 580, delay: 300 });
        animate(parts.aliquot, [{ opacity: 1 }, { opacity: 0 }], { duration: 600, delay: 300, fill: "forwards" });
        animate(parts.solution, [{ transform: "translateY(419px)" }, { transform: `translateY(${surface}px)` }],
          { duration: 580, delay: 350, fill: "backwards" });
      } else {
        fall(parts.indicatorDrop, 176, 294, 255, 2);
        animate(parts.solution, [{ color: "#c7e0e7" }, { color: state.color }],
          { duration: 460, delay: 475, fill: "backwards" });
      }
    }

    function fall(node, x, start, delay, iterations) {
      const slow = iterations === Infinity;
      animate(node, [
        { transform: `translate(${x}px,${start}px)`, opacity: .95 },
        { transform: `translate(${x}px,${start + 7}px)`, offset: slow ? .47 : .28, opacity: 1 },
        { transform: `translate(${x}px,var(--ta-surface))`, offset: .96, opacity: .94 },
        { transform: `translate(${x}px,var(--ta-surface))`, opacity: 0 }
      ], { duration: slow ? 500 : 300, delay, iterations, easing: "ease-in" });
    }

    function update(values = {}) {
      const before = state.prepared;
      const oldFlow = state.flow;
      const reset = (values.prepared === "empty" && before !== "empty") || values.addedMl < state.addedMl;
      Object.assign(state, values);
      if (reset) {
        for (const node of Object.values(parts)) node.getAnimations?.().forEach(a => a.cancel());
      }
      moveScale();
      const empty = state.prepared === "empty";
      const ready = state.prepared === "ready";
      surface = 397 - liquidHeight(Number(state.sampleMl) + Number(state.addedMl));
      scene.style.setProperty("--ta-surface", surface + "px");
      const radius = clamp(25 + (surface - 337) * 47 / 53, 19, 73);
      attr(parts.surface, "rx", radius);
      attr(parts.shine, "rx", radius);
      attr(parts.solution, "visibility", empty ? "hidden" : "visible");
      attr(parts.solution, "transform", `translate(0 ${surface})`);
      parts.solution.style.color = state.color || "#c7e0e7";
      parts.titrant.textContent = state.titrant || "—";
      parts.unknown.textContent = empty ? "Empty flask" : state.unknown;
      parts.indicator.textContent = ready ? state.indicator : empty ? "Awaiting sample" : "No indicator";
      scene.dataset.stopcock = state.flow;
      const flowText = { closed: "Closed", slow: "Slow", fast: "Fast" }[state.flow];
      parts.flow.textContent = flowText;
      attr(valve, "aria-label", "Operate stopcock, currently " + flowText.toLowerCase());
      attr(valve, "aria-pressed", state.flow !== "closed");
      attr(picture, "aria-label", `Burette with ${state.titrant || "no titrant"}. ${parts.unknown.textContent}. ${parts.indicator.textContent}. ${empty ? "" : state.label || ""}`);
      attr(parts.streamPath, "d", `M190 283V${surface}`);
      attr(parts.stream, "opacity", state.flow === "fast" ? 1 : 0);
      if (state.flow !== oldFlow) {
        // Stop a manual dose if continuous flow starts before it finishes.
        for (const node of [parts.drop, parts.extraDrop, parts.key]) {
          node.getAnimations?.().filter(a => !a.transitionProperty).forEach(a => a.cancel());
        }
        if (state.flow === "slow") fall(parts.drop, 190, 286, 0, Infinity);
      }
      if ((before === "empty" && state.prepared === "sample") || (before === "sample" && ready)) {
        // A rapid second click can start the indicator step while transferring.
        if (ready) {
          for (const part of [parts.pipette, parts.transfer, parts.solution]) {
            part.getAnimations?.().forEach(a => a.cancel());
          }
        }
        prepare(state.prepared);
      }
    }

    function pour({ ml = 0.05, transientColor, finalColor } = {}) {
      if (finalColor) parts.solution.style.color = finalColor;
      if (motion?.matches || state.prepared === "empty") return;
      if (state.flow === "closed") {
        const count = ml > .3 ? 3 : 1;
        parts.extraDrop.getAnimations?.().forEach(a => a.cancel());
        fall(parts.drop, 190, 286, 0, count);
        if (ml > .05) fall(parts.extraDrop, 190, 286, 145, count);
        animate(parts.key, [
          { transform: "rotate(0)" }, { transform: "rotate(48deg)", offset: .22 },
          { transform: "rotate(48deg)", offset: .65 }, { transform: "rotate(0)" }
        ], { duration: count * 280 });
      }
      // Continuous dosing should not restart an unfinished swirl every frame.
      if (state.flow !== "closed" && parts.swirl.getAnimations?.().length) return;
      const delay = state.flow === "closed" ? 220 : 0;
      parts.bloom.style.color = transientColor || "#e0fbff";
      animate(parts.bloom, [
        { opacity: 0, transform: "translate(133px,0) scale(.30, .45)" },
        { opacity: .9, transform: "translate(2px,0) scale(1)", offset: .25 },
        { opacity: .5, transform: "translate(-85px,1px) scale(1.4,.75)", offset: .56 },
        { opacity: 0, transform: "translate(-179px,2px) scale(2,.5)" }
      ], { duration: 910, delay });
      animate(parts.swirl, [0, 3, -2, 1.5, -.8, 0].map(deg => ({
        transform: `translateX(190px) rotate(${deg}deg) translateX(-190px)`
      })), { duration: 920, delay, easing: "ease-in-out" });
    }

    function setZoom(value) {
      if (Boolean(value) === zoomed) return;
      zoomed = Boolean(value);
      attr(magnifier, "aria-expanded", zoomed);
      attr(magnifier, "aria-label", zoomed ? "Reduce the meniscus scale" : "Enlarge the meniscus scale");
      parts.marks.innerHTML = lensScale(zoomed);
      scene.classList.toggle("ta-enlarged", zoomed);
      moveScale();
    }

    function readingLens(element) {
      const reading = clamp(Number(state.reading) || 0, 0, 50);
      element.innerHTML = uniqueIds(lens(true));
      attr(element.querySelector('[data-part="marks"]'), "transform", `translate(0 ${112 - reading * pitch(true)})`);
      attr(element.querySelector('[data-part="zoomWater"]'), "visibility", parts.zoomWater.getAttribute("visibility"));
    }
    magnifier.addEventListener("click", () => setZoom(!zoomed));
    valve.addEventListener("click", () => container.dispatchEvent(new CustomEvent("tapstopcock")));
    scene.addEventListener("keydown", e => {
      if (e.key === "Escape" && zoomed) setZoom(false);
    });
    function destroy() {
      scene.getAnimations?.({ subtree: true }).forEach(a => a.cancel());
      scene.remove();
    }

    update();
    return { update, pour, setZoom, readingLens, destroy };
  }

  globalThis.TitrationApparatus = { create };
})();
