// Open chains with zero or one multiple bond. The backbone is written in naming
// order. Each branch entry gives its 1-based position and its length in carbons.
(() => {
  "use strict";

  function compound(name, backbone, branches = {}) {
    const bonds = Array.from(backbone.replaceAll("C", ""), b => ({ "-": 1, "=": 2, "≡": 3 })[b]);
    const counts = [0, 0, 0, 0]; // C, CH, CH₂, CH₃
    const groups = ["C", "CH", "CH₂", "CH₃"];
    const symbols = ["", "", "=", "≡"];
    function group(h) {
      if (!Number.isInteger(h) || h < 0 || h > 3) throw Error("Check carbon valence in " + name);
      counts[h]++;
      return groups[h];
    }
    let condensed = "";
    for (let i = 0; i <= bonds.length; i++) {
      const arms = branches[i + 1] || [];
      const left = bonds[i - 1] || 0;
      const right = bonds[i] || 0;
      const h = 4 - left - right - arms.length;
      condensed += symbols[left];
      // A terminal triple bond on the left reads HC≡C, not CH≡C.
      const label = group(h);
      condensed += i === 0 && right === 3 ? "HC" : label;
      for (const length of arms) {
        condensed += "(";
        for (let k = 1; k < length; k++) condensed += group(2);
        condensed += group(3) + ")";
      }
    }
    condensed = condensed.replaceAll("(CH₃)(CH₃)", "(CH₃)₂");
    const carbons = counts.reduce((sum, n) => sum + n, 0);
    const hydrogens = counts.reduce((sum, n, h) => sum + n * h, 0);
    return { name, bonds, branches, condensed, carbons, hydrogens, counts };
  }

  // All alternatives are other real hydrocarbons. A reversed chain or another
  // way to condense the same structure must never become a wrong option.
  const molecules = {
    1: compound("propane", "C-C-C"),
    2: compound("butane", "C-C-C-C"),
    3: compound("2-methylpropane", "C-C-C", { 2: [1] }),
    4: compound("pentane", "C-C-C-C-C"),
    5: compound("2-methylbutane", "C-C-C-C", { 2: [1] }),
    6: compound("3-methylpentane", "C-C-C-C-C", { 3: [1] }),
    7: compound("2,2-dimethylpropane", "C-C-C", { 2: [1, 1] }),
    8: compound("2,3-dimethylbutane", "C-C-C-C", { 2: [1], 3: [1] }),
    9: compound("3-ethyl-2-methylhexane", "C-C-C-C-C-C", { 2: [1], 3: [2] }),
    10: compound("2,2,4-trimethylpentane", "C-C-C-C-C", { 2: [1, 1], 4: [1] }),
    11: compound("propene", "C=C-C"),
    12: compound("but-1-ene", "C=C-C-C"),
    13: compound("pent-1-ene", "C=C-C-C-C"),
    14: compound("pent-2-ene", "C-C=C-C-C"),
    15: compound("2-methylbut-1-ene", "C=C-C-C", { 2: [1] }),
    16: compound("3-methylbut-1-ene", "C=C-C-C", { 3: [1] }),
    17: compound("hex-2-ene", "C-C=C-C-C-C"),
    18: compound("2,3-dimethylbut-2-ene", "C-C=C-C", { 2: [1], 3: [1] }),
    19: compound("4,4-dimethylpent-2-ene", "C-C=C-C-C", { 4: [1, 1] }),
    20: compound("3-ethyl-2-methylpent-1-ene", "C=C-C-C-C", { 2: [1], 3: [2] }),
    21: compound("propyne", "C≡C-C"),
    22: compound("but-1-yne", "C≡C-C-C"),
    23: compound("pent-1-yne", "C≡C-C-C-C"),
    24: compound("but-2-yne", "C-C≡C-C"),
    25: compound("pent-2-yne", "C-C≡C-C-C"),
    26: compound("hex-3-yne", "C-C-C≡C-C-C"),
    27: compound("3-methylbut-1-yne", "C≡C-C-C", { 3: [1] }),
    28: compound("4-methylpent-2-yne", "C-C≡C-C-C", { 4: [1] }),
    29: compound("3,3-dimethylpent-1-yne", "C≡C-C-C-C", { 3: [1, 1] }),
    30: compound("4-ethyl-4-methylhex-2-yne", "C-C≡C-C-C-C", { 4: [2, 1] }),

    // Additional structures used only as distractors.
    31: compound("2-methylpentane", "C-C-C-C-C", { 2: [1] }),
    32: compound("2,2-dimethylbutane", "C-C-C-C", { 2: [1, 1] }),
    33: compound("3-ethyl-3-methylhexane", "C-C-C-C-C-C", { 3: [2, 1] }),
    34: compound("2,3,3-trimethylhexane", "C-C-C-C-C-C", { 2: [1], 3: [1, 1] }),
    35: compound("4-ethyl-2-methylhexane", "C-C-C-C-C-C", { 2: [1], 4: [2] }),
    36: compound("2,2,3-trimethylpentane", "C-C-C-C-C", { 2: [1, 1], 3: [1] }),
    37: compound("2,3,4-trimethylpentane", "C-C-C-C-C", { 2: [1], 3: [1], 4: [1] }),
    38: compound("2,3,3-trimethylpentane", "C-C-C-C-C", { 2: [1], 3: [1, 1] }),
    39: compound("but-2-ene", "C-C=C-C"),
    40: compound("hex-1-ene", "C=C-C-C-C-C"),
    41: compound("hex-3-ene", "C-C-C=C-C-C"),
    42: compound("2,3-dimethylbut-1-ene", "C=C-C-C", { 2: [1], 3: [1] }),
    43: compound("3,3-dimethylbut-1-ene", "C=C-C-C", { 3: [1, 1] }),
    44: compound("2-methylpent-2-ene", "C-C=C-C-C", { 2: [1] }),
    45: compound("4,4-dimethylpent-1-ene", "C=C-C-C-C", { 4: [1, 1] }),
    46: compound("3,4-dimethylpent-2-ene", "C-C=C-C-C", { 3: [1], 4: [1] }),
    47: compound("2,4-dimethylpent-2-ene", "C-C=C-C-C", { 2: [1], 4: [1] }),
    48: compound("3-ethyl-3-methylpent-1-ene", "C=C-C-C-C", { 3: [2, 1] }),
    49: compound("3-ethyl-2-methylpent-2-ene", "C-C=C-C-C", { 2: [1], 3: [2] }),
    50: compound("2,3-dimethylhex-1-ene", "C=C-C-C-C-C", { 2: [1], 3: [1] }),
    51: compound("hex-2-yne", "C-C≡C-C-C-C"),
    52: compound("hex-1-yne", "C≡C-C-C-C-C"),
    53: compound("4-methylpent-1-yne", "C≡C-C-C-C", { 4: [1] }),
    54: compound("3-methylpent-1-yne", "C≡C-C-C-C", { 3: [1] }),
    55: compound("3,4-dimethylpent-1-yne", "C≡C-C-C-C", { 3: [1], 4: [1] }),
    56: compound("4,4-dimethylpent-2-yne", "C-C≡C-C-C", { 4: [1, 1] }),
    57: compound("3-ethylpent-1-yne", "C≡C-C-C-C", { 3: [2] }),
    58: compound("4-ethyl-4-methylhex-1-yne", "C≡C-C-C-C-C", { 4: [2, 1] }),
    59: compound("4,4-dimethylhept-2-yne", "C-C≡C-C-C-C-C", { 4: [1, 1] }),
    60: compound("3-ethyl-3-methylhex-1-yne", "C≡C-C-C-C-C", { 3: [2, 1] })
  };

  function question(number, level, alternatives, hint, explanation) {
    const molecule = molecules[number];
    return {
      id: String(number).padStart(2, "0"), level, ...molecule, hint, explanation,
      choices: [molecule, ...alternatives.map(i => molecules[i])]
    };
  }

  window.Hydrocarbons = [
    question(1, 1, [2, 11, 21], "Count the ends as well as the bend.",
      "Two ends and one bend form a three-carbon chain. All its bonds are single."),
    question(2, 1, [1, 3, 12], "Check whether any carbon joins three other carbons.",
      "The four carbons form one continuous chain with no branches or multiple bonds."),
    question(3, 1, [2, 5, 7], "Trace a single path between two ends. What lies outside it?",
      "Any two ends and the junction give a three-carbon parent. The remaining methyl group attaches to C2."),
    question(4, 1, [2, 5, 13], "A bend changes the direction of the chain. It does not by itself create a branch.",
      "Three bends and two ends make an unbranched chain of five carbons with only single bonds."),
    question(5, 2, [4, 7, 3], "At the junction, follow the longer route to an end.",
      "The longest chain has four carbons. Numbering from the nearer end puts the methyl group at 2 instead of 3."),
    question(6, 2, [31, 8, 32], "Compare the lengths of all three arms meeting at the junction.",
      "The junction links two arms of two carbons each, giving a five-carbon parent. The short arm is a methyl group at C3."),
    question(7, 2, [5, 4, 3], "How many bonds has the central carbon already made?",
      "Only three carbons fit on one continuous path. The other two methyl groups both join C2, which has no hydrogens."),
    question(8, 2, [6, 31, 32], "Check whether the short arms join the same carbon or neighbouring carbons.",
      "A four-carbon parent passes through both junctions. C2 and C3 each carry a methyl group."),
    question(9, 3, [33, 34, 35], "If two longest chains tie, compare how many branches each leaves.",
      "Of the six-carbon paths, choose the one leaving two branches. Numbering from the nearer end gives positions 2 and 3 instead of 4 and 5. Cite ethyl at C3 before methyl at C2."),
    question(10, 3, [36, 37, 38], "List the branch positions from both ends. Compare them one at a time.",
      "The five-carbon path leaves three methyl groups. The lists 2,2,4 and 2,4,4 first differ at the second entry, so 2,2,4 wins."),
    question(11, 1, [1, 12, 21], "Two parallel lines join the same pair of carbons.",
      "This chain has three carbons and one double bond. Only one position is possible, so the bond number is omitted."),
    question(12, 1, [39, 11, 22], "Find the end nearer the double bond.",
      "The four-carbon chain has a double bond at one end. Number from that end so the double bond joins C1 and C2."),
    question(13, 1, [14, 12, 23], "Trace the chain once, treating parallel lines as a single connection.",
      "The five-carbon chain has a double bond at one end. Start there to give the bond locant 1."),
    question(14, 2, [13, 15, 16], "Compare the two possible positions of the double bond when you reverse the chain.",
      "The double bond is inside a five-carbon chain. Numbering from the nearer end gives 2 rather than 3."),
    question(15, 2, [16, 13, 14], "Check whether the branch is attached directly to a double-bond carbon.",
      "The longest chain containing C=C has four carbons. Starting at the double bond puts the methyl group at C2, on the double bond itself."),
    question(16, 2, [15, 14, 13], "Which feature determines the numbering direction, the branch or the double bond?",
      "Number from the terminal double bond to get but-1-ene. The methyl branch is then at C3, one carbon beyond the double bond."),
    question(17, 2, [40, 41, 44], "Count the carbons on each side of the double bond.",
      "There are six carbons in the chain. The two numbering directions put the double bond at 2 or 4, so use 2."),
    question(18, 3, [42, 43, 44], "Trace a path across the double bond and out to one end on each side.",
      "The longest path has four carbons with the double bond at 2. Each double-bond carbon also bears one methyl group, giving 2,3-dimethyl."),
    question(19, 3, [45, 46, 47], "Choose the numbering direction before assigning any branch positions.",
      "In this five-carbon chain, the double bond gets 2 rather than 3, even though that puts both methyl groups at C4."),
    question(20, 3, [48, 49, 50], "Keep the double bond in the parent and compare the two arms at the next junction.",
      "Either two-carbon arm completes a five-carbon chain starting at C=C. A methyl group remains at C2 and an ethyl group at C3. Cite ethyl first."),
    question(21, 1, [1, 11, 22], "A straight segment can include a triple bond. Count its two ends.",
      "The straight chain contains three carbons. Only one triple-bond position is possible, so no locant is needed."),
    question(22, 1, [24, 12, 23], "Look for the end at which all three parallel lines stop.",
      "Four carbons form the chain. The triple bond reaches one end, so it joins C1 to C2."),
    question(23, 1, [25, 22, 13], "Follow the single bonds beyond the triple bond, including the final line end.",
      "The two triple-bond carbons and three more carbons give a five-carbon parent. The triple bond starts at C1."),
    question(24, 2, [22, 25, 39], "Check whether a single bond extends past each end of the triple bond.",
      "One carbon lies beyond each end of C≡C. The four-carbon chain has its triple bond at 2 from either direction."),
    question(25, 2, [23, 24, 27], "Compare the number of carbons outside the triple bond on the two sides.",
      "One carbon on one side and two on the other complete a five-carbon chain. The triple bond takes 2 rather than 3."),
    question(26, 2, [51, 52, 28], "Compare the number of carbons extending beyond each end of the triple bond.",
      "Each side of C≡C has two more carbons. The triple bond joins C3 and C4 in a six-carbon chain."),
    question(27, 2, [23, 25, 16], "Start at the terminal triple bond and trace one path through the junction.",
      "The parent has four carbons with the triple bond at C1. The extra methyl group attaches to C3."),
    question(28, 3, [51, 53, 54], "Compare the triple-bond locants first, even if that puts the branch farther away.",
      "Number the five-carbon chain to put the triple bond at 2 instead of 3. The methyl group is then at 4."),
    question(29, 3, [55, 56, 57], "Beyond the triple bond, follow the longest arm. Check how many arms remain.",
      "The two-carbon arm completes a five-carbon parent starting at the terminal triple bond. Two methyl groups share C3."),
    question(30, 3, [58, 59, 60], "At a junction with several arms, choose the longest continuation that keeps the triple bond in the chain.",
      "The six-carbon chain gives the triple bond 2 rather than 4. One two-carbon arm and one methyl group remain at C4. Cite ethyl before methyl.")
  ];
})();
