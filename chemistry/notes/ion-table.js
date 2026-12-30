// Use the same element positions as Periodic Trends and the same charges as the notes.
window.buildIonTable = function buildIonTable(elements, ions) {
  "use strict";
  const map = document.querySelector("#periodic-table");
  const jump = document.querySelector('.contents a[href="#periodic-table"]');
  const grid = map.querySelector(".map-grid");
  const detail = map.querySelector(".map-detail");
  const scroll = map.querySelector(".map-scroll");
  const cells = [];
  let selected;
  let testing;

  function make(tag, className, text = "") {
    const node = document.createElement(tag);
    node.className = className;
    node.textContent = text;
    return node;
  }

  function place(node, row, column) {
    node.style.gridRow = row;
    node.style.gridColumn = column;
    grid.append(node);
  }

  for (let group = 1; group <= 18; group++) {
    const label = make("span", "map-axis", group);
    label.dataset.group = group;
    place(label, 1, group + 1);
  }
  for (let period = 1; period <= 7; period++) place(make("span", "map-axis", period), period + 1, 1);
  place(make("span", "map-series map-gap", "57–71"), 7, 4);
  place(make("span", "map-series map-gap", "89–103"), 8, 4);
  place(make("span", "map-series map-lanthanides", "Lanthanoids"), 9, "1 / 4");
  place(make("span", "map-series", "Actinoids"), 10, "1 / 4");

  for (const element of elements) {
    const { number, name, symbol, period, group } = element;
    const entries = ions.filter(ion => ion.symbol === symbol);
    const tile = make(entries.length ? "button" : "span", "map-element");
    tile.dataset.symbol = symbol;
    tile.title = name;
    tile.append(make("span", "map-number", number), make("span", "map-symbol", symbol));
    if (group === null) {
      tile.classList.add("map-f");
      if (period === 6) tile.classList.add("map-lanthanides");
      place(tile, period + 3, number - (period === 6 ? 57 : 89) + 4);
    } else {
      place(tile, period + 1, group + 1);
    }
    if (!entries.length) continue;
    const cell = { tile, element, entries };
    tile.type = "button";
    tile.addEventListener("click", () => select(selected === cell ? null : cell));
    for (const ion of entries) {
      ion.row.id = "ion-" + symbol + "-" + ion.value.slice(1);
      ion.row.tabIndex = -1;
    }
    cells.push(cell);
  }

  function draw(cell) {
    const { tile, element, matches } = cell;
    const { name, group, period, symbol } = element;
    const concealed = testing && cell !== selected;
    const kind = matches.length > 1 ? "multiple" : matches[0]?.value.startsWith("+") ? "positive" : "negative";
    tile.className = "map-element" + (matches.length ? " active-ion " + (concealed ? "unknown" : kind) : "");
    tile.disabled = !matches.length;
    tile.setAttribute("aria-pressed", String(selected === cell));
    const label = concealed ? "Reveal charge" : matches.map(ion => ion.value).join(" and ");
    tile.setAttribute("aria-label", [name, "group " + group, "period " + period, label].join(", "));
    tile.querySelectorAll(".map-symbol").forEach(node => node.remove());
    if (!matches.length || concealed) {
      const atom = make("span", "map-symbol", symbol);
      if (matches.length) atom.append(make("sup", "", "?"));
      tile.append(atom);
    } else {
      for (const ion of matches) {
        const formula = make("span", "map-symbol", symbol);
        formula.append(make("sup", "", ion.suffix));
        tile.append(formula);
      }
    }
    const shared = selected && !testing && matches.map(a => selected.matches.some(b => a.value === b.value));
    if (shared && shared.includes(true)) {
      tile.classList.add("same-charge");
      tile.querySelectorAll(".map-symbol").forEach((label, index) => {
        if (!shared[index]) label.classList.add("different-charge");
      });
    }
  }

  function select(cell) {
    selected = cell;
    cells.forEach(draw);
    grid.classList.toggle("comparing", Boolean(cell && !testing));
    detail.replaceChildren();
    if (!cell) {
      if (testing) {
        detail.append(make("strong", "", "Can you recall the charge?"),
          make("p", "", "Choose a highlighted element to check your answer. Select it again to cover it."));
      } else {
        detail.append(make("strong", "", "Read down a group"),
          make("p", "", "Group 1 metals form +1 ions. Group 2 metals form +2 ions."),
          make("p", "", "Count left from Group 18. The ions in Groups 17, 16 and 15 carry −1, −2 and −3 respectively."));
      }
      return;
    }
    const { name, group, period } = cell.element;
    detail.append(make("strong", "", name + " · Group " + group + " · Period " + period));
    const links = make("div", "map-links");
    for (const ion of cell.matches) {
      const link = make("a", "", ion.name + "  " + ion.symbol);
      link.append(make("sup", "", ion.suffix));
      link.href = "#" + ion.row.id;
      if (testing) link.addEventListener("click", () => ion.showAnswer(true));
      links.append(link);
    }
    detail.append(links);
    const explanation = cell.matches.length > 1
      ? "The Roman numeral gives the charge of each monatomic cation."
      : cell.matches[0].row.cells[3].textContent;
    detail.append(make("p", "", explanation));
    const reset = make("button", "map-reset", "×");
    reset.type = "button";
    reset.setAttribute("aria-label", "Clear element selection");
    reset.addEventListener("click", () => { select(null); cell.tile.focus({ preventScroll: true }); });
    detail.append(reset);
  }

  for (const button of map.querySelectorAll("[data-first]")) {
    button.addEventListener("click", () => {
      const label = grid.querySelector('[data-group="' + button.dataset.first + '"]');
      scroll.scrollLeft = label.offsetLeft - grid.querySelector(".map-axis").offsetLeft;
    });
  }

  // Match the printed lists even when the self-test is covering the charges.
  let beforePrint;
  window.addEventListener("beforeprint", () => {
    if (map.hidden) return;
    beforePrint = { testing, selected };
    testing = false;
    select(null);
  });
  window.addEventListener("afterprint", () => {
    if (!beforePrint) return;
    testing = beforePrint.testing;
    select(beforePrint.selected);
    beforePrint = null;
  });

  return function updateTable(searching) {
    testing = document.body.classList.contains("testing");
    for (const cell of cells) cell.matches = cell.entries.filter(ion => !ion.row.hidden);
    map.hidden = jump.hidden = searching || !cells.some(cell => cell.matches.length);
    if (!map.hidden) select(null);
  };
};
