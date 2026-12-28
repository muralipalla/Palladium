// Shared by quizzes that take a complete molecular formula as input.
(() => {
  "use strict";

  const elements = ["C", "H", "Br", "Cl", "N", "O"];
  const digits = "₀₁₂₃₄₅₆₇₈₉";
  function molecular(counts) {
    return elements.filter(symbol => counts[symbol]).map(symbol => {
      const n = counts[symbol];
      return symbol + (n === 1 ? "" : String(n).replace(/\d/g, d => digits[d]));
    }).join("");
  }

  // Compare totals, allowing different element orders and ordinary digits.
  // Require each symbol once so a condensed formula cannot pass as a molecular one.
  window.readMolecularFormula = function (input, report = () => {}) {
    function invalid(message) {
      report(message);
      return "";
    }
    const text = input.replace(/\s/g, "").replace(/[₀-₉]/g, d => digits.indexOf(d));
    if (!text) return invalid("Enter your molecular formula before showing the choices.");
    const parts = text.match(/(?:Br|Cl|C|H|N|O)(?:[1-9]\d?)?/g);
    if (!parts || parts.join("") !== text) {
      return invalid("Check the symbols and counts. Use C, H, O, N, Cl or Br with a count from 1 to 99. Omit the number for a single atom.");
    }
    const counts = {};
    for (const part of parts) {
      const symbol = part.match(/^[A-Za-z]+/)[0];
      if (counts[symbol]) return invalid(symbol + " appears more than once. Add its counts and write one total for each element.");
      counts[symbol] = Number(part.slice(symbol.length)) || 1;
    }
    if (!counts.C || !counts.H) return invalid("Every drawing in this quiz contains both C and H. Include both in your formula.");
    return molecular(counts);
  };
  window.formatMolecularFormula = molecular;
})();
