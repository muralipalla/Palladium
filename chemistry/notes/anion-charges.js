// The separator splits off the positive part, including any H⁺ lost by an acid.
// For example, H|H₂PO₄ means H₃PO₄ loses its first proton.
window.buildAnionTables = function buildAnionTables(headings) {
  "use strict";
  const section = document.querySelector("#anion-charges");
  const jump = document.querySelector('.contents a[href="#anion-charges"]');
  const anions = new Map();
  const compounds = new Map();
  for (const heading of headings) {
    const row = heading.parentElement;
    const symbol = row.cells[1].firstChild.textContent;
    const magnitude = Number(row.cells[2].textContent.slice(1));
    anions.set(symbol + magnitude, { name: heading.textContent, core: row.hasAttribute("data-core") });
  }

  const families = [
    ["starting-compounds", "Acids", [
      ["H₂|SO₄", "Sulphuric acid", "H|HSO₄", "H₂|SO₃"],
      ["H₃|PO₄", "Phosphoric acid", "H|H₂PO₄", "H₂|HPO₄"],
      ["H₂|CO₃", "Carbonic acid", "H|HCO₃"],
      ["H|NO₃", "Nitric acid", "H|NO₂"],
      ["H₂|C₂O₄", "Oxalic acid", "H|HC₂O₄"],
      ["H|Cl", "Hydrochloric acid", "H|F", "H|Br", "H|I"]
    ]],
    ["polyatomic-compounds", "Salts by anion family", [
      ["Na|ClO", "Sodium hypochlorite", "Na|ClO₂", "Na|ClO₃", "Na|ClO₄"],
      ["K|MnO₄", "Potassium permanganate", "K₂|MnO₄", "K₃|MnO₄"],
      ["K₂|CrO₄", "Potassium chromate", "K₂|Cr₂O₇", "Na|CrO₂", "K₃|[Cr(O₂)₄]"],
      ["K|CN", "Potassium cyanide", "K|SCN", "K|OCN"],
      ["CH₃COO|Na", "Sodium acetate", "HCOO|Na", "C₆H₅COO|Na"]
    ]],
    ["monatomic-compounds", "Monatomic anions and hydroxide", [
      ["Na|H", "Sodium hydride"], ["Na|OH", "Sodium hydroxide"],
      ["Na₂|O", "Sodium oxide"], ["Na₂|S", "Sodium sulphide"],
      ["Li₃|N", "Lithium nitride"], ["Na₃|P", "Sodium phosphide"]
    ]]
  ];

  function element(tag, className, text) {
    const node = document.createElement(tag);
    node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function split(formula) {
    const [first, last] = formula.split("|");
    const reversed = last === "Na";
    const positive = reversed ? last : first;
    const symbol = reversed ? first : last;
    // H⁺, Li⁺, Na⁺ and K⁺ each contribute +1 in these examples.
    const count = positive.endsWith("₃") ? 3 : positive.endsWith("₂") ? 2 : 1;
    const cation = positive.replace(/[₂₃]/, "");
    const ion = anions.get(symbol + count);
    const compound = element("span", "neutral-formula");
    const acid = cation === "H";
    const partial = acid && symbol.startsWith("H");
    if (partial) {
      compound.append("Lose ", element("span", "positive", (count === 1 ? "" : count) + "H⁺"));
    } else {
      compound.append(element("span", reversed ? "" : "positive", first),
        element("span", reversed ? "positive" : "", last));
    }
    if (ion.core) {
      if (!partial) compounds.set(first + last, ion.name);
      // Keep sodium salt searches working after moving the halides to acids.
      if (acid) compounds.set("Na" + positive.slice(1) + symbol, ion.name);
    }
    return { compound, cation, count, symbol, ...ion };
  }

  function answer({ symbol, count, name, core }) {
    const wrapper = element("div", "anion-answer");
    const formula = element("span", "anion-formula", symbol);
    const charge = (count === 1 ? "" : count) + "−";
    formula.append(element("sup", "", charge));
    const reveal = element("button", "anion-reveal", "?");
    reveal.type = "button";
    reveal.setAttribute("aria-label", "Reveal charge of " + name);
    reveal.addEventListener("click", () => {
      const shown = wrapper.classList.toggle("checked");
      reveal.textContent = shown ? "−" + count : "?";
      reveal.setAttribute("aria-label", shown ? name + " minus " + count + ". Hide charge" : "Reveal charge of " + name);
    });
    const label = element("small", "", name);
    if (!core) {
      const mark = element("span", "extra-mark", "✦");
      mark.title = "Extra example outside the 48 Must-Know ions";
      mark.setAttribute("role", "img");
      mark.setAttribute("aria-label", mark.title);
      label.append("\u00a0", mark);
    }
    wrapper.append(formula, reveal, "\n", label);
    return wrapper;
  }

  for (const [id, title, columns] of families) {
    const table = document.createElement("table");
    table.setAttribute("aria-label", title);
    const head = table.createTHead();
    const body = table.createTBody();
    const hasVariants = columns.some(column => column.length > 2);
    const labels = ["Compound", "Positive part", "Anion"];
    if (hasVariants) labels.push("Variations");
    const rows = labels.map((label, i) => {
      const row = (i ? body : head).insertRow();
      const th = element("th", "read-down", label);
      th.scope = "row";
      row.append(th);
      return row;
    });
    columns.forEach(([source, name, ...variants], i) => {
      const main = split(source);
      const cells = rows.map((row, line) => {
        const cell = document.createElement(line ? "td" : "th");
        // Reflow whole columns in pairs or threes on small screens.
        // On phones the middle of five salt columns gets its own line.
        const pair = columns.length === 5 && i >= 3 ? 2 : Math.floor(i / 2);
        cell.style.setProperty("--pair-row", pair * rows.length + line + 1);
        cell.style.setProperty("--triple-row", Math.floor(i / 3) * rows.length + line + 1);
        row.append(cell);
        return cell;
      });
      cells[0].scope = "col";
      cells[0].append(main.compound);
      if (name) cells[0].append("\n", element("small", "", name));
      const multiplier = main.count > 1 ? main.count + " × " : "";
      cells[1].textContent = multiplier + main.cation + "⁺ = +" + main.count;
      cells[2].append(answer(main));
      for (const variant of variants) {
        const other = split(variant);
        const comparison = element("div", "comparison");
        comparison.append(other.compound, element("span", "comparison-arrow", " → "), answer(other));
        cells[3].append(comparison, "\n");
      }
    });
    document.getElementById(id).append(table);
  }

  return {
    compounds,
    filter(query, charge) {
      section.hidden = jump.hidden = Boolean(query || charge);
    },
    resetAnswers() {
      section.querySelectorAll(".checked .anion-reveal").forEach(button => button.click());
    }
  };
};
