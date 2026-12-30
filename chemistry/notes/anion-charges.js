// Each column starts with a neutral formula containing one anion.
// The separator marks the boundary between the positive part and the anion.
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
    ["starting-compounds", "Six familiar compounds", [
      ["H₂|SO₄", "Sulphuric acid", "Na|HSO₄", "Na₂|SO₃"],
      ["H₃|PO₄", "Phosphoric acid", "Na₂|HPO₄", "Na|H₂PO₄"],
      ["H₂|CO₃", "Carbonic acid", "Na|HCO₃"],
      ["K|CN", "Potassium cyanide", "K|SCN", "K|OCN"],
      ["K|MnO₄", "Potassium permanganate", "K₂|MnO₄"],
      ["CH₃COO|Na", "Sodium acetate", "HCOO|Na", "C₆H₅COO|Na"]
    ]],
    ["polyatomic-compounds", "More polyatomic anions", [
      ["H|NO₃", "Nitric acid", "Na|NO₂"],
      ["H₂|C₂O₄", "Oxalic acid", "Na|HC₂O₄"],
      ["Na|OH", "Sodium hydroxide", "Na₂|O", "Na₂|O₂"],
      ["K₂|Cr₂O₇", "Potassium dichromate", "K₂|CrO₄"],
      ["Na|ClO", "Sodium hypochlorite", "Na|ClO₂"],
      ["Na|ClO₃", "Sodium chlorate", "Na|ClO₄"]
    ]],
    ["monatomic-compounds", "Monatomic anions from salts", [
      ["Na|H"], ["Na|F"], ["Na|Cl"], ["Na|Br"], ["Na|I"],
      ["Na₂|O"], ["Na₂|S"], ["Li₃|N"], ["Na₃|P"]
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
    compound.append(element("span", reversed ? "" : "positive", first),
      element("span", reversed ? "positive" : "", last));
    if (ion.core) compounds.set(first + last, ion.name);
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
    wrapper.append(formula, reveal, element("small", "", name + (core ? "" : "\u00a0✦")));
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
        cell.style.setProperty("--pair-row", Math.floor(i / 2) * rows.length + line + 1);
        cell.style.setProperty("--triple-row", Math.floor(i / 3) * rows.length + line + 1);
        row.append(cell);
        return cell;
      });
      cells[0].scope = "col";
      cells[0].append(main.compound);
      if (name) cells[0].append(element("small", "", name));
      const multiplier = main.count > 1 ? main.count + " × " : "";
      cells[1].textContent = multiplier + main.cation + "⁺ = +" + main.count;
      cells[2].append(answer(main));
      for (const variant of variants) {
        const other = split(variant);
        const comparison = element("div", "comparison");
        comparison.append(other.compound, answer(other));
        cells[3].append(comparison);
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
