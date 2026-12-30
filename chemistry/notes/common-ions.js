(() => {
  "use strict";

  const toolbar = document.querySelector(".toolbar");
  const lookup = document.querySelector("#lookup");
  const charge = document.querySelector("#charge");
  const hide = document.querySelector("#hide");
  const reset = document.querySelector("#reset");
  const status = document.querySelector("#status");
  const saltLink = document.querySelector("#salt-link");
  const tiers = document.querySelector(".tiers");
  const choice = new URLSearchParams(location.search).get("tier");
  const tier = choice === "core" || choice === "other" ? choice : "all";
  tiers.querySelector('[data-tier="' + tier + '"]').setAttribute("aria-current", "page");
  tiers.hidden = false;

  // Read comparison ions before the study set removes non-core rows.
  const anionTables = tier === "core" && window.buildAnionTables
    ? window.buildAnionTables(document.querySelectorAll(".ion-group.anions tr:not(.family) th[scope=row]"))
    : null;

  // Keep one copy of each formula, example and charge across all three study sets.
  if (tier !== "all") {
    const core = tier === "core";
    const heading = document.querySelector("h1");
    heading.innerHTML = core ? "Must-Know Tier <em>High-Frequency Core</em>" : "Other ions <em>and their charges</em>";
    heading.nextElementSibling.textContent = core
      ? "Learn these 48 ions by heart. Aim to recall each name, formula and charge as soon as you see it in a redox, stoichiometry or equilibrium problem."
      : "These 95 ions complete the reference beyond the Must-Know Tier. Use the examples to connect them to salts, organic reactions and coordination compounds.";
    document.title = (core ? "Must-Know Tier (High-Frequency Core)" : "Other ions") + " | Chemistry Notes | Palladium";
    document.querySelectorAll(core ? ".ion-group tbody tr:not(.family, [data-core])" : ".ion-group tr[data-core]").forEach(row => row.remove());
    if (core) {
      document.body.classList.add("core");
      lookup.placeholder = "Ion or compound, e.g. H2SO4";
      lookup.setAttribute("aria-label", "Find an ion by name, formula or example compound formula");
      document.querySelectorAll("[data-core-label]").forEach(cell => { cell.textContent = cell.dataset.coreLabel; });
      // Start with the simple ions before moving on to polyatomic ions.
      document.querySelector("article").prepend(...document.querySelectorAll(".ion-group[id^='monatomic-']"));
      document.querySelector('.contents a[href="#anion-charges"]').after(...document.querySelectorAll(".contents a[href^='#monatomic-']"));
    }
  }
  const groups = [...document.querySelectorAll(".ion-group")];
  const aliases = {
    "Hydronium": "oxonium", "Nitrosonium": "nitrosyl", "Acetylium": "acylium",
    "Hydrogen carbonate": "bicarbonate", "Hydrogen sulphate": "bisulphate",
    "Hydrogen sulphite": "bisulphite", "Hydrogensulphide": "hydrosulphide bisulphide",
    "Phosphate": "orthophosphate", "Pyrophosphate": "diphosphate",
    "Peroxodisulphate": "persulphate", "Hypochlorite": "OCl", "Cyanate": "NCO",
    "Formate": "methanoate", "Acetate": "ethanoate C2H3O2", "Oxalate": "ethanedioate",
    "Hexacyanidoferrate(II)": "ferrocyanide", "Hexacyanidoferrate(III)": "ferricyanide",
    "Iron(II)": "ferrous", "Iron(III)": "ferric", "Copper(I)": "cuprous", "Copper(II)": "cupric",
    "Mercury(I)": "mercurous", "Mercury(II)": "mercuric", "Tin(II)": "stannous", "Tin(IV)": "stannic",
    "Lead(II)": "plumbous", "Lead(IV)": "plumbic", "Aluminium": "aluminum", "Caesium": "cesium"
  };

  // Keep subscripts separate from charge magnitudes for pasted ions such as N₃⁻ and N³⁻.
  const normal = value => value.normalize("NFKC").toLowerCase().replaceAll("sulph", "sulf")
    .replaceAll("−", "-").replace(/[\s^]/g, "");

  const fromCompound = new Map(Array.from(anionTables?.compounds || [], ([formula, name]) => [normal(formula), name]));
  // An exact family name should distinguish chlorate from perchlorate, for example.
  const familyTerms = new Map();
  for (const [name, terms] of Object.entries({
    "Hypochlorite": ["NaClO"], "Chlorite": ["NaClO2"], "Chlorate": ["NaClO3"], "Perchlorate": ["NaClO4"],
    "Permanganate": ["KMnO4", "manganate(VII)"], "Manganate": ["K2MnO4", "manganate(VI)", "MnO4²⁻"],
    "Hypomanganate": ["K3MnO4", "manganate(V)", "MnO4³⁻"],
    "Chromate": ["K2CrO4"], "Dichromate": ["K2Cr2O7"],
    "Chromite (formal unit)": ["chromite", "NaCrO2", "CrO2"],
    "Perchromate": ["tetraperoxochromate(V)", "K3[Cr(O2)4]", "[Cr(O2)4]", "CrO8"]
  })) {
    for (const term of [name, ...terms]) familyTerms.set(normal(term), name);
  }
  const historicalTerms = new Set(["manganite", "hypomanganite", "hypochromite"]);
  const ions = [];
  for (const group of groups) {
    const link = document.querySelector('.contents a[href="#' + group.id + '"]');
    const count = document.createElement("small");
    link.append(count);
    const rows = [...group.querySelectorAll("tbody tr:not(.family)")];

    for (const row of rows) {
      const [name, formula, answer] = row.cells;
      const value = answer.textContent;
      const symbol = formula.firstChild.textContent;
      const suffix = formula.querySelector("sup").textContent;
      const words = [name.textContent, symbol, ...(aliases[name.textContent] || "").split(" ")].map(normal);
      const label = document.createElement("span");
      label.textContent = value;
      const reveal = document.createElement("button");
      reveal.type = "button";
      function showAnswer(shown) {
        row.classList.toggle("revealed", shown);
        reveal.textContent = shown ? value : "?";
        reveal.setAttribute("aria-label", shown ? name.textContent + " " + value + ". Hide charge" : "Reveal charge of " + name.textContent);
      }
      showAnswer(false);
      reveal.addEventListener("click", () => showAnswer(!row.classList.contains("revealed")));
      answer.replaceChildren(label, reveal);
      ions.push({ row, value, words, symbol, suffix, showAnswer, name: name.textContent });
    }
  }

  const updateTable = tier === "core" && window.PeriodicEnergyData && window.buildIonTable
    ? window.buildIonTable(window.PeriodicEnergyData.elements, ions.filter(ion => ion.row.closest('[id^="monatomic-"]')))
    : null;
  const availableCharges = new Set(ions.map(ion => ion.value));
  for (const option of charge.options) {
    if (option.value && !availableCharges.has(option.value)) option.disabled = true;
  }

  function filter(scrollToResults = true) {
    const raw = lookup.value.trim();
    const query = normal(raw);
    const typed = raw.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]+$/, "");
    const active = Boolean(query || charge.value);
    const viaCompound = fromCompound.get(query) || familyTerms.get(query);
    let matches = 0;
    for (const ion of ions) {
      let found = viaCompound ? ion.name === viaCompound : ion.words.some(word => word.includes(query));
      if (/[+-]$/.test(query)) {
        found = query === normal(ion.symbol + ion.suffix)
          && (typed === raw || normal(typed) === normal(ion.symbol));
      }
      ion.row.hidden = !found || Boolean(charge.value && charge.value !== ion.value);
      if (!ion.row.hidden) matches++;
    }
    for (const group of groups) {
      let total = 0;
      for (const body of group.querySelectorAll("tbody")) {
        const size = body.querySelectorAll("tr:not(.family):not([hidden])").length;
        body.hidden = !size;
        total += size;
      }
      group.hidden = !total;
      const link = document.querySelector('.contents a[href="#' + group.id + '"]');
      link.querySelector("small").textContent = total;
      link.hidden = !total;
    }
    document.body.classList.toggle("filtering", active);
    saltLink.hidden = Boolean(charge.value) || !(familyTerms.has(query) || historicalTerms.has(query));
    anionTables?.filter(raw, charge.value);
    updateTable?.(Boolean(query));
    status.textContent = !active ? "" : matches ? matches + " of " + ions.length + " ions"
      : !saltLink.hidden ? "See the comparison notes." : "No matching ions.";
    reset.hidden = !active;
    // A sticky toolbar stays in view even if filtering removes every row above the viewport.
    if (scrollToResults) {
      const top = tiers.getBoundingClientRect().bottom;
      if (top < 0 || top > window.innerHeight / 3) window.scrollBy({ top, behavior: "instant" });
    }
  }

  hide.addEventListener("click", () => {
    // Keep the same ion in view when removing the example column changes row heights.
    const edge = toolbar.getBoundingClientRect().bottom;
    const anchor = ions.find(({ row }) => row.getBoundingClientRect().bottom > edge)?.row;
    const previous = anchor?.getBoundingClientRect().top;
    const testing = document.body.classList.toggle("testing");
    hide.querySelector("span").textContent = testing ? "Show charges" : "Hide charges";
    document.querySelector("#hint").hidden = !testing;
    anionTables?.resetAnswers();
    updateTable?.(Boolean(lookup.value.trim()));
    for (const { row, showAnswer } of ions) {
      if (row.classList.contains("revealed")) showAnswer(false);
    }
    if (anchor && previous < edge + 90) {
      window.scrollBy({ top: anchor.getBoundingClientRect().top - previous, behavior: "instant" });
    }
  });
  lookup.addEventListener("input", () => filter());
  saltLink.addEventListener("click", () => {
    if (tier !== "core") return;
    lookup.value = "";
    filter(false);
  });
  charge.addEventListener("change", () => filter());
  reset.addEventListener("click", () => {
    lookup.value = "";
    charge.value = "";
    filter();
    lookup.focus();
  });
  document.querySelector("#print").addEventListener("click", () => window.print());
  toolbar.hidden = false;
  filter(false);
})();
