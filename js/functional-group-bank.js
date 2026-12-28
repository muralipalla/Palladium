// Open-chain, neutral compounds only. Atom indices follow the SMILES from
// left to right. A question's parent lists its carbon indices in locant order.
(() => {
  "use strict";

  const valence = { C: 4, O: 2, N: 3, Br: 1, Cl: 1 };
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

  // Decode just the acyclic SMILES subset in this bank. Every bond consumes
  // valence at both ends. Remaining valence counts the H on that atom.
  function compound(name, smiles, condensed) {
    const atoms = [], bonds = [], stack = [];
    const tokens = smiles.match(/Br|Cl|[CON()=#]/g);
    if (tokens.join("") !== smiles) throw Error("Unsupported structure for " + name);
    let current, order = 1;
    for (const token of tokens) {
      if (token === "(") stack.push(current);
      else if (token === ")") current = stack.pop();
      else if (token === "=" || token === "#") order = token === "=" ? 2 : 3;
      else {
        const index = atoms.length;
        atoms.push({ element: token, h: valence[token] });
        if (current !== undefined) {
          bonds.push({ a: current, b: index, order });
          atoms[current].h -= order;
          atoms[index].h -= order;
        }
        current = index;
        order = 1;
      }
    }
    const counts = { H: 0 };
    for (const atom of atoms) {
      if (atom.h < 0 || stack.length) throw Error("Check the structure of " + name);
      counts[atom.element] = (counts[atom.element] || 0) + 1;
      counts.H += atom.h;
    }
    return { name, smiles, condensed, atoms, bonds, counts, molecular: molecular(counts) };
  }

  const molecules = {
    1: compound("ethanol", "CCO", "CH₃CH₂OH"),
    2: compound("propan-2-ol", "CC(O)C", "CH₃CH(OH)CH₃"),
    3: compound("propanal", "CCC=O", "CH₃CH₂CHO"),
    4: compound("butan-2-one", "CC(=O)CC", "CH₃C(=O)CH₂CH₃"),
    5: compound("propanoic acid", "CCC(=O)O", "CH₃CH₂COOH"),
    6: compound("propan-1-amine", "CCCN", "CH₃CH₂CH₂NH₂"),
    7: compound("propanenitrile", "CCC#N", "CH₃CH₂C≡N"),
    8: compound("propanamide", "CCC(=O)N", "CH₃CH₂CONH₂"),
    9: compound("methoxyethane", "COCC", "CH₃OCH₂CH₃"),
    10: compound("1-chloropropane", "CCCCl", "CH₃CH₂CH₂Cl"),
    11: compound("methyl propanoate", "CCC(=O)OC", "CH₃CH₂C(=O)OCH₃"),
    12: compound("ethyl ethanoate", "CC(=O)OCC", "CH₃C(=O)OCH₂CH₃"),
    13: compound("2-methylpropan-1-ol", "CC(C)CO", "CH₃CH(CH₃)CH₂OH"),
    14: compound("butan-2-amine", "CC(N)CC", "CH₃CH(NH₂)CH₂CH₃"),
    15: compound("2-methylpropanal", "CC(C)C=O", "CH₃CH(CH₃)CHO"),
    16: compound("2-methylpropanenitrile", "CC(C)C#N", "CH₃CH(CH₃)C≡N"),
    17: compound("3-methylbutanoic acid", "CC(C)CC(=O)O", "CH₃CH(CH₃)CH₂COOH"),
    18: compound("2-methoxypropane", "CC(OC)C", "CH₃CH(OCH₃)CH₃"),
    19: compound("propane-1,2-diol", "OCC(O)C", "HOCH₂CH(OH)CH₃"),
    20: compound("2-bromobutan-1-ol", "CCC(Br)CO", "CH₃CH₂CH(Br)CH₂OH"),
    21: compound("but-3-en-2-ol", "CC(O)C=C", "CH₃CH(OH)CH=CH₂"),
    22: compound("2-methylpropanamide", "CC(C)C(=O)N", "CH₃CH(CH₃)CONH₂"),
    23: compound("3-hydroxybutanal", "CC(O)CC=O", "CH₃CH(OH)CH₂CHO"),
    24: compound("3-oxobutanoic acid", "CC(=O)CC(=O)O", "CH₃C(=O)CH₂COOH"),
    25: compound("2-aminopropanoic acid", "CC(N)C(=O)O", "CH₃CH(NH₂)COOH"),
    26: compound("4-hydroxy-3-methylpentan-2-one", "CC(=O)C(C)C(O)C", "CH₃C(=O)CH(CH₃)CH(OH)CH₃"),
    27: compound("ethyl 2-methylpropanoate", "CC(C)C(=O)OCC", "CH₃CH(CH₃)C(=O)OCH₂CH₃"),
    28: compound("2-chloro-3-methylbutanoic acid", "CC(C)C(Cl)C(=O)O", "CH₃CH(CH₃)CH(Cl)COOH"),
    29: compound("3-hydroxybutanenitrile", "CC(O)CC#N", "CH₃CH(OH)CH₂C≡N"),
    30: compound("4-amino-2-hydroxybutanoic acid", "NCCC(O)C(=O)O", "H₂NCH₂CH₂CH(OH)COOH"),

    // Other compounds used as alternatives.
    31: compound("methanol", "CO", "CH₃OH"),
    32: compound("methoxymethane", "COC", "CH₃OCH₃"),
    33: compound("propan-1-ol", "CCCO", "CH₃CH₂CH₂OH"),
    34: compound("butan-2-ol", "CC(O)CC", "CH₃CH(OH)CH₂CH₃"),
    35: compound("propan-2-one", "CC(=O)C", "CH₃C(=O)CH₃"),
    36: compound("butanal", "CCCC=O", "CH₃CH₂CH₂CHO"),
    37: compound("pentan-2-one", "CC(=O)CCC", "CH₃C(=O)CH₂CH₂CH₃"),
    38: compound("butanoic acid", "CCCC(=O)O", "CH₃CH₂CH₂COOH"),
    39: compound("methyl ethanoate", "CC(=O)OC", "CH₃C(=O)OCH₃"),
    40: compound("propan-2-amine", "CC(N)C", "CH₃CH(NH₂)CH₃"),
    41: compound("ethanamine", "CCN", "CH₃CH₂NH₂"),
    42: compound("butanenitrile", "CCCC#N", "CH₃CH₂CH₂C≡N"),
    43: compound("ethanenitrile", "CC#N", "CH₃C≡N"),
    44: compound("ethanamide", "CC(=O)N", "CH₃CONH₂"),
    45: compound("butanamide", "CCCC(=O)N", "CH₃CH₂CH₂CONH₂"),
    46: compound("ethoxyethane", "CCOCC", "CH₃CH₂OCH₂CH₃"),
    47: compound("2-chloropropane", "CC(Cl)C", "CH₃CH(Cl)CH₃"),
    48: compound("1-chlorobutane", "CCCCCl", "CH₃CH₂CH₂CH₂Cl"),
    49: compound("1-bromopropane", "CCCBr", "CH₃CH₂CH₂Br"),
    50: compound("propyl methanoate", "C(=O)OCCC", "HC(=O)OCH₂CH₂CH₃"),
    51: compound("ethyl propanoate", "CCC(=O)OCC", "CH₃CH₂C(=O)OCH₂CH₃"),
    52: compound("butan-1-ol", "CCCCO", "CH₃CH₂CH₂CH₂OH"),
    53: compound("2-methylpropan-2-ol", "CC(C)(O)C", "CH₃C(CH₃)(OH)CH₃"),
    54: compound("butan-1-amine", "CCCCN", "CH₃CH₂CH₂CH₂NH₂"),
    55: compound("2-methylpropan-1-amine", "CC(C)CN", "CH₃CH(CH₃)CH₂NH₂"),
    56: compound("2-methylpropan-2-amine", "CC(C)(N)C", "CH₃C(CH₃)(NH₂)CH₃"),
    57: compound("2-methylbutanal", "CCC(C)C=O", "CH₃CH₂CH(CH₃)CHO"),
    58: compound("2-methylbutanenitrile", "CCC(C)C#N", "CH₃CH₂CH(CH₃)C≡N"),
    59: compound("3-methylbutanenitrile", "CC(C)CC#N", "CH₃CH(CH₃)CH₂C≡N"),
    60: compound("2-methylbutanoic acid", "CCC(C)C(=O)O", "CH₃CH₂CH(CH₃)COOH"),
    61: compound("pentanoic acid", "CCCCC(=O)O", "CH₃CH₂CH₂CH₂COOH"),
    62: compound("2,2-dimethylpropanoic acid", "CC(C)(C)C(=O)O", "CH₃C(CH₃)₂COOH"),
    63: compound("1-methoxypropane", "COCCC", "CH₃OCH₂CH₂CH₃"),
    64: compound("propane-1,3-diol", "OCCCO", "HOCH₂CH₂CH₂OH"),
    65: compound("butane-2,3-diol", "CC(O)C(O)C", "CH₃CH(OH)CH(OH)CH₃"),
    66: compound("2-methoxyethan-1-ol", "COCCO", "CH₃OCH₂CH₂OH"),
    67: compound("3-bromobutan-1-ol", "CC(Br)CCO", "CH₃CH(Br)CH₂CH₂OH"),
    68: compound("1-bromobutan-2-ol", "CCC(O)CBr", "CH₃CH₂CH(OH)CH₂Br"),
    69: compound("4-bromobutan-1-ol", "BrCCCCO", "BrCH₂CH₂CH₂CH₂OH"),
    70: compound("but-2-en-1-ol", "CC=CCO", "CH₃CH=CHCH₂OH"),
    71: compound("but-3-en-1-ol", "C=CCCO", "CH₂=CHCH₂CH₂OH"),
    72: compound("pent-3-en-2-ol", "CC(O)C=CC", "CH₃CH(OH)CH=CHCH₃"),
    73: compound("2-methylbutanamide", "CCC(C)C(=O)N", "CH₃CH₂CH(CH₃)CONH₂"),
    74: compound("3-methylbutanamide", "CC(C)CC(=O)N", "CH₃CH(CH₃)CH₂CONH₂"),
    75: compound("2-hydroxybutanal", "CCC(O)C=O", "CH₃CH₂CH(OH)CHO"),
    76: compound("4-hydroxybutanal", "OCCCC=O", "HOCH₂CH₂CH₂CHO"),
    77: compound("3-hydroxybutan-2-one", "CC(=O)C(O)C", "CH₃C(=O)CH(OH)CH₃"),
    78: compound("2-oxobutanoic acid", "CCC(=O)C(=O)O", "CH₃CH₂C(=O)COOH"),
    79: compound("4-oxobutanoic acid", "O=CCCC(=O)O", "HC(=O)CH₂CH₂COOH"),
    80: compound("methyl 2-oxopropanoate", "CC(=O)C(=O)OC", "CH₃C(=O)C(=O)OCH₃"),
    81: compound("3-aminopropanoic acid", "NCCC(=O)O", "H₂NCH₂CH₂COOH"),
    82: compound("2-hydroxypropanamide", "CC(O)C(=O)N", "CH₃CH(OH)CONH₂"),
    83: compound("3-hydroxypropanamide", "OCCC(=O)N", "HOCH₂CH₂CONH₂"),
    84: compound("3-hydroxy-4-methylpentan-2-one", "CC(=O)C(O)C(C)C", "CH₃C(=O)CH(OH)CH(CH₃)CH₃"),
    85: compound("4-hydroxy-4-methylpentan-2-one", "CC(=O)CC(O)(C)C", "CH₃C(=O)CH₂C(OH)(CH₃)CH₃"),
    86: compound("5-hydroxy-3-methylpentan-2-one", "CC(=O)C(C)CCO", "CH₃C(=O)CH(CH₃)CH₂CH₂OH"),
    87: compound("ethyl butanoate", "CCCC(=O)OCC", "CH₃CH₂CH₂C(=O)OCH₂CH₃"),
    88: compound("methyl 2-methylbutanoate", "CCC(C)C(=O)OC", "CH₃CH₂CH(CH₃)C(=O)OCH₃"),
    89: compound("ethyl 2-methylbutanoate", "CCC(C)C(=O)OCC", "CH₃CH₂CH(CH₃)C(=O)OCH₂CH₃"),
    90: compound("3-chloro-2-methylbutanoic acid", "CC(Cl)C(C)C(=O)O", "CH₃CH(Cl)CH(CH₃)COOH"),
    91: compound("2-chloro-2-methylbutanoic acid", "CCC(C)(Cl)C(=O)O", "CH₃CH₂C(CH₃)(Cl)COOH"),
    92: compound("3-chloro-3-methylbutanoic acid", "CC(C)(Cl)CC(=O)O", "CH₃C(CH₃)(Cl)CH₂COOH"),
    93: compound("2-hydroxybutanenitrile", "CCC(O)C#N", "CH₃CH₂CH(OH)C≡N"),
    94: compound("4-hydroxybutanenitrile", "OCCCC#N", "HOCH₂CH₂CH₂C≡N"),
    95: compound("2-hydroxy-2-methylpropanenitrile", "CC(C)(O)C#N", "CH₃C(CH₃)(OH)C≡N"),
    96: compound("2-amino-4-hydroxybutanoic acid", "OCCC(N)C(=O)O", "HOCH₂CH₂CH(NH₂)COOH"),
    97: compound("3-amino-2-hydroxybutanoic acid", "CC(N)C(O)C(=O)O", "CH₃CH(NH₂)CH(OH)COOH"),
    98: compound("4-amino-3-hydroxybutanoic acid", "NCC(O)CC(=O)O", "H₂NCH₂CH(OH)CH₂COOH"),
    99: compound("prop-2-yn-1-amine", "C#CCN", "HC≡CCH₂NH₂"),
    100: compound("2-aminopropanal", "CC(N)C=O", "CH₃CH(NH₂)CHO")
  };

  function explainCounts({ atoms, counts }) {
    const carbonH = atoms.filter(atom => atom.element === "C").map(atom => atom.h);
    const subtotal = carbonH.reduce((sum, n) => sum + n, 0);
    const additions = [];
    const hydroxyls = atoms.filter(atom => atom.element === "O" && atom.h === 1).length;
    if (atoms.some(atom => atom.element === "N" && atom.h === 2)) additions.push("2 H from NH₂");
    if (hydroxyls) additions.push(hydroxyls === 1 ? "1 H from OH" : "1 H from each of the two OH groups");
    const others = elements.slice(2).filter(symbol => counts[symbol]).map(symbol => counts[symbol] + " " + symbol);
    const extra = additions.length ? " Add " + additions.join(" and ") + " for " + counts.H + " H in all." : "";
    return "The " + counts.C + " carbons carry " + carbonH.join(" + ") + " = " + subtotal + " H." +
      extra + " Also count " + others.join(" and ") + ".";
  }

  function question(number, parent, alternatives, teaching) {
    const molecule = molecules[number];
    return {
      id: String(number).padStart(2, "0"), ...molecule, parent, ...teaching,
      countExplanation: explainCounts(molecule),
      choices: [molecule, ...alternatives.map(index => molecules[index])]
    };
  }

  window.FunctionalGroups = [
    question(1, [1, 0], [31, 32, 33], {
      level: 1, formulaLevel: 1,
      hint: "Count the carbons joined by single bonds. Which ending describes an OH group on that chain?",
      explanation: "The two carbons give the stem eth-. An OH group gives the ending -ol. Either end of the two-carbon chain is equivalent before OH is added, so ethanol needs no position number.",
      formulaHint: "How many H atoms complete the four bonds of the carbon next to O? Remember the H on oxygen too.",
      formulaExplanation: "OH is attached to CH₂ at one end of the chain, giving CH₃CH₂OH. In CH₃OCH₃, oxygen joins the two carbons and carries no H."
    }),
    question(2, [0, 1, 3], [33, 9, 34], {
      level: 1, formulaLevel: 1,
      hint: "Trace the continuous carbon chain. Which carbon carries the OH group when you number from either end?",
      explanation: "The three-carbon chain gives propan-. The middle carbon is C2 from either end, so the alcohol is propan-2-ol.",
      formulaHint: "Does the carbon touching OH also have carbon neighbours on both sides?",
      formulaExplanation: "The middle carbon has two carbon neighbours and a bond to OH, leaving one H. Write CH(OH) between the two CH₃ groups."
    }),
    question(3, [2, 1, 0], [35, 36, 33], {
      level: 1, formulaLevel: 1,
      hint: "Look at the carbon of C=O. How many carbon neighbours does it have, and what completes its valence?",
      explanation: "The carbonyl carbon has one carbon neighbour and one H, identifying an aldehyde. Including this carbon as C1 gives a three-carbon chain and the name propanal.",
      formulaHint: "Account for the bond to the chain and count C=O twice. What completes the carbonyl carbon’s four bonds?",
      formulaExplanation: "The end carbon has a double bond to O and a single bond to the chain. One H completes its valence, giving CHO at the end of CH₃CH₂."
    }),
    question(4, [0, 1, 3, 4], [36, 37, 35], {
      level: 1, formulaLevel: 1,
      hint: "Check which atoms flank the carbonyl carbon. Number the chain from each end and compare its positions.",
      explanation: "The carbonyl carbon has a carbon neighbour on each side, identifying a ketone. In the four-carbon chain it can receive 2 or 3. The lower position gives butan-2-one.",
      formulaHint: "Start at C=O and compare the number of carbon atoms extending from each side.",
      formulaExplanation: "The carbonyl carbon joins CH₃ on one side and CH₂CH₃ on the other. Its four bonds are already accounted for, so the middle unit is C(=O) with no H."
    }),
    question(5, [2, 1, 0], [38, 39, 3], {
      level: 1, formulaLevel: 1,
      hint: "Trace the single bond from the carbonyl carbon to oxygen. Does that oxygen also bond to H or to another carbon?",
      explanation: "The carbon with a double bond to O and a single bond to OH belongs to a carboxylic acid group. Counting it as C1 gives a three-carbon parent and the name propanoic acid.",
      formulaHint: "Trace the single and double bonds to oxygen separately. Which oxygen also carries H?",
      formulaExplanation: "The carbonyl carbon also bonds to OH. This gives CH₃CH₂COOH. In the ester CH₃C(=O)OCH₃, the single-bonded oxygen leads to another carbon."
    }),
    question(6, [2, 1, 0], [40, 41, 8], {
      level: 1, formulaLevel: 1,
      hint: "Inspect the carbon attached to nitrogen. Is there a carbonyl group there? Which end gives the group the lower number?",
      explanation: "NH₂ attaches to a saturated carbon, giving an amine. Its point of attachment is C1 of a three-carbon chain, so the name is propan-1-amine.",
      formulaHint: "Count the bonds of the carbon next to nitrogen, then count the H atoms on nitrogen separately.",
      formulaExplanation: "The end carbon bonds to another carbon and to nitrogen, leaving room for two H atoms. The attached NH₂ makes the end of the chain CH₂NH₂."
    }),
    question(7, [2, 1, 0], [42, 43, 99], {
      level: 1, formulaLevel: 1,
      hint: "Follow the three parallel lines from N to their other end. Does the carbon there count toward the parent chain?",
      explanation: "The carbon of C≡N is C1 of the parent. The other two carbons complete a three-carbon chain. Adding -nitrile to propane gives propanenitrile.",
      formulaHint: "Which two atoms share the triple bond? How many bonds remain available for H on each of them?",
      formulaExplanation: "The three lines end at N. The carbon in C≡N also bonds to CH₂, so neither triple-bond atom carries H. HC≡CCH₂NH₂ has the same totals but its triple bond joins two carbons."
    }),
    question(8, [2, 1, 0], [44, 100, 6], {
      level: 1, formulaLevel: 1,
      hint: "What is bonded directly to the carbon of C=O? Use that connection to distinguish an amide from an amine.",
      explanation: "The carbonyl carbon is directly bonded to NH₂, identifying an amide. Counting this carbon as C1 gives three carbons and the name propanamide.",
      formulaHint: "Does NH₂ attach to the carbon of C=O or to a neighbouring carbon? Check the remaining bonds for H.",
      formulaExplanation: "The carbonyl carbon bonds directly to NH₂, giving C(=O)NH₂, abbreviated CONH₂. In CH₃CH(NH₂)CHO, NH₂ is one carbon away from the carbonyl."
    }),
    question(9, [2, 3], [32, 46, 2], {
      level: 1, formulaLevel: 1,
      hint: "Find the two carbon groups connected by oxygen. Which is longer, and which becomes the alkoxy prefix?",
      explanation: "The longer carbon group has two carbons, giving ethane. The other side gives the methoxy group CH₃O–. The two ends of ethane are equivalent, so the name is methoxyethane.",
      formulaHint: "Follow each bond from oxygen. Is there any H on that oxygen? Compare the two carbon groups it connects.",
      formulaExplanation: "The oxygen has two single bonds to carbon and carries no H. It joins CH₃ to CH₂CH₃, giving CH₃OCH₂CH₃."
    }),
    question(10, [2, 1, 0], [47, 48, 49], {
      level: 1, formulaLevel: 1,
      hint: "Trace the carbon chain up to the chlorine label. Which numbering gives the halogen the lower position?",
      explanation: "The chain has three carbons. Chlorine is on an end carbon, so use the prefix chloro- at position 1 to give 1-chloropropane.",
      formulaHint: "Read Cl as a single element symbol. How many H atoms fit on the carbon bonded to it?",
      formulaExplanation: "Cl takes one bond on an end carbon. That carbon also bonds to the next carbon, leaving two H atoms. This gives CH₃CH₂CH₂Cl."
    }),
    question(11, [2, 1, 0], [12, 39, 50], {
      level: 2, formulaLevel: 2,
      hint: "At the single-bonded oxygen, identify the alkyl group away from C=O. Count the carbonyl carbon with the acid part.",
      explanation: "The single-bonded oxygen leads to one carbon, giving methyl. The acid part has three carbons including the carbonyl carbon, giving propanoate. Methyl ethanoate would have only two carbons in the acid part.",
      formulaHint: "Use the single-bonded oxygen as the boundary. How many carbons are beyond it on the side away from C=O?",
      formulaExplanation: "The single-bonded oxygen leads to just one CH₃. The other side of the carbonyl is CH₃CH₂, so the ester is CH₃CH₂C(=O)OCH₃."
    }),
    question(12, [1, 0], [11, 51, 50], {
      level: 2, formulaLevel: 2,
      hint: "Follow the single-bonded oxygen away from C=O. How many carbons form the alkyl group? Name that part first.",
      explanation: "The oxygen carries an ethyl group. The carbonyl carbon and its neighbouring methyl carbon give the two-carbon acid part, ethanoate. The systematic name is ethyl ethanoate.",
      formulaHint: "Locate the two-carbon arm. Does it bond to the carbonyl carbon directly or through oxygen?",
      formulaExplanation: "The carbonyl carbon bonds directly to CH₃ and through O to CH₂CH₃. This gives CH₃C(=O)OCH₂CH₃. Exchanging the two carbon groups would give a different ester."
    }),
    question(13, [3, 1, 0], [52, 34, 53], {
      level: 2, formulaLevel: 2,
      hint: "Trace the longest carbon path that contains the carbon carrying OH. What remains outside that path?",
      explanation: "The longest chain containing the OH-bearing carbon has three carbons. Starting at that end puts OH at C1 and the remaining methyl group at C2, giving 2-methylpropan-1-ol.",
      formulaHint: "At the fork, which arm leads to OH? Check whether OH touches the fork itself.",
      formulaExplanation: "The OH is on a CH₂ next to the fork. The junction is CH bonded to two CH₃ groups and CH₂OH, so one methyl group goes in parentheses after CH."
    }),
    question(14, [0, 1, 3, 4], [54, 55, 56], {
      level: 2, formulaLevel: 2,
      hint: "Which end gives the carbon bearing NH₂ the smaller position number? Count all carbons along that path.",
      explanation: "The four-carbon chain places NH₂ at 2 or 3. Starting nearer the amino group gives the lower position and the name butan-2-amine.",
      formulaHint: "Compare the carbon groups on either side of the carbon bonded to NH₂. How much room remains for H there?",
      formulaExplanation: "The carbon carrying NH₂ lies between CH₃ and CH₂CH₃. Three single bonds leave one H on it, giving CH(NH₂) within the chain."
    }),
    question(15, [3, 1, 0], [36, 4, 57], {
      level: 2, formulaLevel: 2,
      hint: "Start the parent at the carbon of the aldehyde. At the fork, follow one arm and identify what remains.",
      explanation: "The aldehyde carbon is C1. Either arm completes a three-carbon parent, propanal. The other arm is a methyl group at C2, giving 2-methylpropanal.",
      formulaHint: "Inspect the carbon next to the end carbonyl. How many separate carbon groups meet there?",
      formulaExplanation: "The end carbon has C=O and one H, giving CHO. The neighbouring CH joins two CH₃ groups, so the branch appears immediately before CHO in CH₃CH(CH₃)CHO."
    }),
    question(16, [3, 1, 0], [42, 58, 59], {
      level: 2, formulaLevel: 2,
      hint: "Which atom of the triple bond starts the parent chain? Follow a longest route through the fork.",
      explanation: "The nitrile carbon is C1. The junction and one end carbon give a three-carbon parent. The other arm is methyl at C2, giving 2-methylpropanenitrile.",
      formulaHint: "Find the junction connected to the triple bond. Does a CH₂ separate it from that bond?",
      formulaExplanation: "The fork is a CH connected directly to the carbon of C≡N. Its other two neighbours are CH₃ groups. Write one of them in parentheses, giving CH₃CH(CH₃)C≡N."
    }),
    question(17, [4, 3, 1, 0], [60, 61, 62], {
      level: 2, formulaLevel: 2,
      hint: "Count the carboxyl carbon as C1. Which numbered carbon carries the methyl group?",
      explanation: "The carboxyl carbon is C1. The longest chain through it has four carbons, giving butanoic acid. A methyl group branches from C3, giving 3-methylbutanoic acid.",
      formulaHint: "Between the fork and the carbon with two oxygen neighbours, look for any intervening CH₂ groups.",
      formulaExplanation: "One CH₂ separates the junction from COOH. The junction is CH bonded to two methyl groups, so the sequence is CH₃CH(CH₃)CH₂COOH."
    }),
    question(18, [0, 1, 4], [63, 46, 34], {
      level: 2, formulaLevel: 2,
      hint: "Trace the longest carbon chain without crossing oxygen. At which position does the group containing oxygen attach?",
      explanation: "The three connected carbons form propane. The group attached through oxygen is methoxy, and it joins the middle carbon at C2. This gives 2-methoxypropane.",
      formulaHint: "At the fork, follow the arm containing oxygen. Is the first atom in this arm carbon or oxygen?",
      formulaExplanation: "The middle CH bonds directly to O, which then bonds to CH₃. The entire OCH₃ group is a branch, giving CH₃CH(OCH₃)CH₃."
    }),
    question(19, [1, 2, 4], [64, 65, 66], {
      level: 2, formulaLevel: 2,
      hint: "List the positions of both OH groups from each end. Which list has the lower first number?",
      explanation: "The chain has three carbons and two OH groups. Their positions are 1,2 or 2,3. Choose 1,2 and keep the final e of propane before -diol, giving propane-1,2-diol.",
      formulaHint: "Which carbons carry OH? Check whether each is a chain end or an internal carbon.",
      formulaExplanation: "One OH is on an end CH₂ and the other is on the adjacent CH. The opposite end is CH₃, giving HOCH₂CH(OH)CH₃."
    }),
    question(20, [4, 2, 1, 0], [67, 68, 69], {
      level: 2, formulaLevel: 2,
      hint: "Which group supplies the suffix and sets the numbering direction? Locate the halogen after numbering.",
      explanation: "The alcohol supplies the suffix. Number the four-carbon chain from the OH end to give butan-1-ol. Bromine is on C2, so the name is 2-bromobutan-1-ol.",
      formulaHint: "Start at the carbon bonded to OH. How many carbon–carbon bonds lead to the carbon bearing Br?",
      formulaExplanation: "The OH end is CH₂OH. Its neighbour has bonds to two carbons and Br, leaving one H. This puts CH(Br) immediately beside CH₂OH."
    }),
    question(21, [0, 1, 3, 4], [70, 71, 72], {
      level: 2, formulaLevel: 2,
      hint: "Try both numbering directions. Which feature takes priority for the lower position, OH or C=C?",
      explanation: "The OH group gets position 2 instead of 3, even though the double bond then begins at C3. The chain ends at C4, giving but-3-en-2-ol. Pent-3-en-2-ol would extend one carbon past the double bond.",
      formulaHint: "Check whether OH is on a double-bond carbon or beside it. Count the double bond twice when finding H.",
      formulaExplanation: "The terminal double bond gives CH=CH₂. The adjacent carbon is CH bearing OH and bonded to CH₃. The full structure is CH₃CH(OH)CH=CH₂."
    }),
    question(22, [3, 1, 0], [45, 73, 74], {
      level: 2, formulaLevel: 2,
      hint: "Inspect the connection between nitrogen and the carbonyl carbon. Start the parent there and find the branch.",
      explanation: "The C(=O)NH₂ group gives the amide ending, and its carbon is C1. A three-carbon chain leaves a methyl branch on C2, giving 2-methylpropanamide.",
      formulaHint: "Find the carbon bonded to nitrogen and oxygen. Is the next carbon a junction or a CH₂?",
      formulaExplanation: "The end group C(=O)NH₂ is condensed to CONH₂. The next carbon is CH bonded to two methyl groups, giving CH₃CH(CH₃)CONH₂."
    }),
    question(23, [4, 3, 1, 0], [75, 76, 77], {
      level: 3, formulaLevel: 3,
      hint: "Identify the group at the end of the chain and the group on an internal carbon. Which has priority for the suffix?",
      explanation: "The aldehyde takes priority over the alcohol. Its carbon is C1 of butanal. The OH gives the prefix hydroxy- at C3, so the name is 3-hydroxybutanal.",
      formulaHint: "Locate the C=O and OH groups separately. How many carbon atoms lie between the two carbon sites?",
      formulaExplanation: "The carbonyl at the end is CHO. A CH₂ separates it from the CH bearing OH. That CH also bonds to CH₃, giving CH₃CH(OH)CH₂CHO."
    }),
    question(24, [4, 3, 1, 0], [78, 79, 80], {
      level: 3, formulaLevel: 3,
      hint: "Only one carbonyl carbon also bonds to OH. Which group sets C1, and how is the other C=O named?",
      explanation: "The acid group sets C1 of butanoic acid. The other carbonyl is on C3 and takes the prefix oxo- because the acid supplies the suffix. The name is 3-oxobutanoic acid.",
      formulaHint: "Compare the neighbours of the two carbonyl carbons. What lies between them?",
      formulaExplanation: "The carbonyl bonded to OH forms COOH. The other carbonyl lies between CH₃ and CH₂. That CH₂ joins the two carbonyl carbons, giving CH₃C(=O)CH₂COOH."
    }),
    question(25, [3, 1, 0], [81, 82, 83], {
      level: 2, formulaLevel: 3,
      hint: "Which group sets the start of the chain? Decide whether nitrogen is attached to the carbonyl carbon or its neighbour.",
      explanation: "The COOH carbon is C1 of propanoic acid. NH₂ is on C2, giving 2-aminopropanoic acid. In 2-hydroxypropanamide, NH₂ would attach directly to the carbonyl carbon.",
      formulaHint: "Follow the bond from nitrogen. Does it lead directly to the carbon of C=O? Include the H atoms on both nitrogen and oxygen.",
      formulaExplanation: "The middle CH carries NH₂ and the carbonyl carbon carries OH, giving CH₃CH(NH₂)COOH. Swapping those groups gives CH₃CH(OH)CONH₂ with exactly the same atom counts."
    }),
    question(26, [0, 1, 3, 5, 7], [84, 85, 86], {
      level: 3, formulaLevel: 3,
      hint: "Compare the priority of the ketone and alcohol. After numbering, arrange the two prefixes alphabetically.",
      explanation: "The ketone supplies the suffix, so the five-carbon chain is numbered to put C=O at 2. OH is at C4 and methyl at C3. Alphabetical order gives 4-hydroxy-3-methylpentan-2-one.",
      formulaHint: "Starting at the carbonyl, trace the longer arm. In which order do you meet the methyl branch and the OH group?",
      formulaExplanation: "The carbonyl is between CH₃ and a CH with a methyl branch. The next CH carries OH and leads to the terminal CH₃. The middle sequence is C(=O)CH(CH₃)CH(OH)."
    }),
    question(27, [3, 1, 0], [87, 88, 89], {
      level: 3, formulaLevel: 3,
      hint: "Separate the group attached through oxygen from the acid part. Which part contains the branch, and where does its numbering begin?",
      explanation: "The ester oxygen carries ethyl. Count the carbonyl carbon as C1. Either arm at C2 ends at C3, leaving a methyl branch on C2. This gives ethyl 2-methylpropanoate. A butanoate parent would require a fourth carbon on that path.",
      formulaHint: "Look for the oxygen linking two groups. Trace the carbon chain on each side and locate the fork.",
      formulaExplanation: "The single-bonded oxygen leads to CH₂CH₃. On the acid side, the carbonyl touches CH bonded to two CH₃ groups. This gives CH₃CH(CH₃)C(=O)OCH₂CH₃."
    }),
    question(28, [5, 3, 1, 0], [90, 91, 92], {
      level: 3, formulaLevel: 3,
      hint: "Start at the acid carbon. Locate each substituent on a longest chain, then put their prefixes in alphabetical order.",
      explanation: "The parent is butanoic acid with the carboxyl carbon at C1. Chlorine is at C2 and a methyl branch at C3. Chloro comes before methyl, giving 2-chloro-3-methylbutanoic acid.",
      formulaHint: "Start at the carboxyl carbon. Do you reach the carbon carrying Cl before or after the methyl branch?",
      formulaExplanation: "The carbon next to COOH is CH bonded to Cl. Its neighbour is CH bonded to two CH₃ groups. This gives CH₃CH(CH₃)CH(Cl)COOH."
    }),
    question(29, [4, 3, 1, 0], [93, 94, 95], {
      level: 3, formulaLevel: 3,
      hint: "Compare the nitrile and alcohol for suffix priority. Does the carbon in the triple bond take a chain number?",
      explanation: "The nitrile takes priority over the alcohol. Its carbon is C1 of a four-carbon parent, butanenitrile. The OH at C3 gives the name 3-hydroxybutanenitrile.",
      formulaHint: "Trace the chain from C≡N to the carbon bearing OH. How many CH₂ groups intervene?",
      formulaExplanation: "The carbon of C≡N carries no H. A single CH₂ joins it to CH bearing OH, followed by CH₃. The sequence is CH₃CH(OH)CH₂C≡N."
    }),
    question(30, [5, 3, 2, 1], [96, 97, 98], {
      level: 3, formulaLevel: 3,
      hint: "Which OH belongs to the acid group? Use the acid carbon to number the chain, then order the two remaining prefixes.",
      explanation: "The carboxyl carbon is C1 of butanoic acid. OH is on C2 and NH₂ on C4. Amino precedes hydroxy alphabetically even though its number is larger, giving 4-amino-2-hydroxybutanoic acid.",
      formulaHint: "Distinguish the OH in the acid group from the OH on the chain. Trace each carbon from the nitrogen end.",
      formulaExplanation: "The NH₂ group bonds to an end CH₂. Another CH₂ leads to CH bearing OH beside COOH. The sequence is H₂NCH₂CH₂CH(OH)COOH."
    })
  ];
})();
