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
    60: compound("3-ethyl-3-methylhex-1-yne", "C≡C-C-C-C-C", { 3: [2, 1] }),
    61: compound("4-methylhex-2-yne", "C-C≡C-C-C-C", { 4: [1] })
  };

  // Both quizzes use the same structures. The skill being tested determines
  // the difficulty, hint and worked explanation for each one.
  function question(number, alternatives, teaching) {
    const molecule = molecules[number];
    return {
      id: String(number).padStart(2, "0"), ...molecule, ...teaching,
      choices: [molecule, ...alternatives.map(i => molecules[i])]
    };
  }

  window.Hydrocarbons = [
    question(1, [2, 11, 21], {
      level: 1, formulaLevel: 1,
      hint: "Count the ends and bends. What kind of bond does each line show?",
      explanation: "Two ends and one bend give three carbons. The stem prop- and the single-bond ending -ane give propane.",
      formulaHint: "At each end and at the bend, how many hydrogens complete four bonds?",
      formulaExplanation: "Each end carbon makes one single bond to carbon, leaving room for three H atoms. The bend has two single bonds, so it is CH₂ between two CH₃ groups."
    }),
    question(2, [1, 3, 12], {
      level: 1, formulaLevel: 1,
      hint: "Trace the path from end to end. Does any carbon connect to three other carbons?",
      explanation: "Both bends belong to one four-carbon chain. There is no fork, so the parent is butane with no substituents.",
      formulaHint: "Count the carbon neighbours of each bend. How many bonds remain for H?",
      formulaExplanation: "The two inner carbons are consecutive CH₂ groups. The branched isomer also has formula C₄H₁₀, but it has a CH joined to three CH₃ groups."
    }),
    question(3, [2, 5, 7], {
      level: 1, formulaLevel: 1,
      hint: "Trace a single path between two ends. Which arm lies outside that path?",
      explanation: "Any two ends and the junction give a three-carbon parent. The remaining arm is a methyl group at C2. Butane has the same total of four carbons in one continuous path.",
      formulaHint: "At the fork, count all the single bonds before adding H. Put the side arm in parentheses.",
      formulaExplanation: "Three CH₃ groups meet at one CH. Write two along the path and the third in parentheses immediately after the CH. The unbranched isomer has two CH₂ groups instead."
    }),
    question(4, [2, 5, 13], {
      level: 1, formulaLevel: 1,
      hint: "Follow the bends. Does the path ever divide into two routes?",
      explanation: "Three bends and two ends form an unbranched five-carbon parent. All the bonds are single, giving pentane.",
      formulaHint: "Count the ends and bends as carbon atoms. The line segments are bonds.",
      formulaExplanation: "Each of the three bends gives a CH₂ group. The two ends are CH₃ groups, with all three CH₂ groups in a row between them."
    }),
    question(5, [4, 7, 3], {
      level: 2, formulaLevel: 2,
      hint: "Follow the longest route through the fork. From which end do you reach the fork sooner?",
      explanation: "The longest path has four carbons. The remaining methyl branch gets position 2 because numbering from the other end gives 3.",
      formulaHint: "Which arm continues past its first carbon? Compare the H count there with the H count at the junction.",
      formulaExplanation: "The CH at the junction joins two CH₃ groups and one longer CH₂CH₃ arm. Put one of the short arms in parentheses after CH."
    }),
    question(6, [31, 8, 32], {
      level: 2, formulaLevel: 2,
      hint: "Compare the lengths of the three arms. Which two give the longest path through the fork?",
      explanation: "Joining the two equal two-carbon arms through the junction gives a five-carbon chain. The methyl branch sits at C3, the middle carbon, from either end.",
      formulaHint: "Compare the groups on either side of the branch point. How many carbons extend in each direction?",
      formulaExplanation: "All four structures have formula C₆H₁₄. Here the CH bearing the methyl group has a two-carbon ethyl group on each side. In 2-methylpentane one side has only one carbon."
    }),
    question(7, [5, 4, 3], {
      level: 2, formulaLevel: 2,
      hint: "How many arms can one continuous path use without passing through the centre twice?",
      explanation: "One path uses two arms and the centre, so the parent is propane. Both remaining methyl groups attach to C2, giving 2,2-dimethylpropane.",
      formulaHint: "How many bonds has the central carbon already made? Which groups repeat around it?",
      formulaExplanation: "The central carbon has four carbon neighbours, leaving no bonds for H. Two CH₃ groups are the ends of the written path. The other two attach to that same C and appear as (CH₃)₂."
    }),
    question(8, [6, 31, 32], {
      level: 2, formulaLevel: 2,
      hint: "Follow a longest chain through both forks. Which positions carry the short branches?",
      explanation: "A four-carbon chain passes through both junctions. The methyl groups occupy adjacent positions 2 and 3. A 2,2 arrangement would put both on the same carbon.",
      formulaHint: "Do the short arms meet at one carbon or attach to neighbours? Count the remaining bonds for H at each junction.",
      formulaExplanation: "Two neighbouring CH groups each carry one CH₃ branch, giving CH(CH₃)CH(CH₃) along the chain. Putting both branches on one carbon would leave it with no H."
    }),
    question(9, [33, 34, 35], {
      level: 3, formulaLevel: 3,
      hint: "Compare the longest paths through the forks. Which leaves more branches, and how should you order their names?",
      explanation: "Among the six-carbon paths, choose one leaving two branches. The upper path leaves only one. Numbering gives 2,3 or 4,5, so use 2,3. Alphabetical order puts ethyl at C3 before methyl at C2.",
      formulaHint: "Check the spacing between the two junctions. How long is the side arm at each one?",
      formulaExplanation: "All four options have nine carbons. On a six-carbon path, the adjacent CH groups carry a one-carbon branch (CH₃) and a two-carbon branch (CH₂CH₃). There is no CH₂ between the junctions."
    }),
    question(10, [36, 37, 38], {
      level: 3, formulaLevel: 3,
      hint: "Write the branch positions from both ends. Compare the lists one number at a time.",
      explanation: "A five-carbon parent leaves three methyl branches. The lists 2,2,4 and 2,4,4 first differ at the second entry. The lower value there is 2, so choose 2,2,4.",
      formulaHint: "Trace the path from the carbon with four neighbours to the CH junction. What lies between them?",
      formulaExplanation: "Three options have identical counts of C, CH, CH₂ and CH₃ groups. Here a single CH₂ separates the C with two methyl branches from the CH with one methyl branch."
    }),
    question(11, [1, 12, 21], {
      level: 1, formulaLevel: 1,
      hint: "Two parallel strokes join one pair of carbons. Which ending describes that bond?",
      explanation: "A three-carbon chain gives prop- and a double bond gives -ene. There is only one distinct double-bond position in this chain, so propene needs no position number.",
      formulaHint: "A double bond uses two of the four bonds at each carbon. What else is attached to each end of C=C?",
      formulaExplanation: "The end carbon of the double bond has room for two hydrogens. Its partner also bonds to a CH₃ group, leaving room for one H. This gives a CH₂=CH unit."
    }),
    question(12, [39, 11, 22], {
      level: 1, formulaLevel: 1,
      hint: "Number from the end nearer the double bond. What is the first number it touches?",
      explanation: "The chain has four carbons. The double bond starts at an end, between C1 and C2, giving but-1-ene. In but-2-ene it would join the two inner carbons.",
      formulaHint: "Does the double bond reach an end? Compare the H count on that carbon with an end joined by a single bond.",
      formulaExplanation: "The double bond reaches an end, giving CH₂=CH followed by CH₂CH₃. A double bond between the two inner carbons would give CH₃ groups at both ends."
    }),
    question(13, [14, 12, 23], {
      level: 1, formulaLevel: 1,
      hint: "Trace the whole path once, treating parallel strokes as a single connection. Which end gives the double bond the lower position?",
      explanation: "Four carbon-to-carbon connections link five carbons. Start at the end with the double bond to give it position 1, so the name is pent-1-ene.",
      formulaHint: "Count the carbon atoms along the path. Count both strokes of the double bond when finding the H atoms on each end of that bond.",
      formulaExplanation: "The double bond uses two bonds at the terminal carbon, giving CH₂. Its partner is CH, followed by two CH₂ groups and a final CH₃."
    }),
    question(14, [13, 39, 16], {
      level: 1, formulaLevel: 1,
      hint: "First count the whole chain. Then compare the position of the double bond from the two ends.",
      explanation: "The parent has five carbons. The double bond gets position 2 from one end and 3 from the other. The lower number gives pent-2-ene.",
      formulaHint: "Look for the groups outside the double bond. Are the two sides the same length?",
      formulaExplanation: "Both double-bond carbons are CH. One side of CH=CH has CH₃ and the other has CH₂CH₃. In the four-carbon alternative with an internal double bond, both sides are CH₃."
    }),
    question(15, [16, 13, 14], {
      level: 2, formulaLevel: 2,
      hint: "Number from the end nearer the double bond. Which numbered carbon carries the branch?",
      explanation: "The longest path has four carbons. Starting at the terminal double bond gives but-1-ene. The methyl branch is directly on the double-bond carbon at C2.",
      formulaHint: "At the branch point, count the double bond twice. How many more bonds can that carbon make?",
      formulaExplanation: "One carbon has a double bond and two single bonds, so it carries no H. The CH₃ branch joins that carbon directly, giving CH₂=C(CH₃) followed by CH₂CH₃."
    }),
    question(16, [15, 14, 13], {
      level: 2, formulaLevel: 2,
      hint: "Which feature determines the numbering direction first, the branch or the double bond?",
      explanation: "Give the double bond the lower number first. It starts at C1 of a four-carbon parent. The methyl group is at C3, one carbon beyond the double bond.",
      formulaHint: "Does the branch join a double-bond carbon or the next carbon along the chain?",
      formulaExplanation: "The CH₂=CH unit comes before the fork. The next carbon is CH with a methyl branch, written CH(CH₃). Attaching the branch directly to C=C would remove the H from its inner carbon."
    }),
    question(17, [40, 41, 44], {
      level: 2, formulaLevel: 2,
      hint: "Start at each end in turn. Where would the double bond begin in each numbering?",
      explanation: "The six-carbon chain gives the double bond position 2 or 4. The lower value is 2. In hex-3-ene the double bond would be in the middle.",
      formulaHint: "Compare the lengths of the two groups attached to the CH=CH unit.",
      formulaExplanation: "The CH=CH unit has a methyl group on one side and a three-carbon propyl group on the other. Hex-3-ene has a two-carbon ethyl group on each side."
    }),
    question(18, [42, 43, 44], {
      level: 2, formulaLevel: 2,
      hint: "Trace a path across the double bond and out to an end on each side. Which branches remain?",
      explanation: "The longest chain has four carbons with the double bond at 2. Each double-bond carbon also carries one methyl branch, giving the positions 2 and 3.",
      formulaHint: "Check the symmetry across C=C. How many single bonds does each double-bond carbon already have?",
      formulaExplanation: "Each double-bond carbon also bonds to two CH₃ groups, so neither carries H. One methyl group on each side appears as a branch in parentheses."
    }),
    question(19, [45, 46, 47], {
      level: 3, formulaLevel: 3,
      hint: "Compare the double-bond positions first. Would the direction that gives the branches lower numbers also favour the double bond?",
      explanation: "The five-carbon parent gives the double bond position 2 or 3. Position 2 takes priority, even though that puts both methyl groups at C4. Reversing would put them at C2 but the double bond at 3.",
      formulaHint: "Find the carbon with four single bonds. Which group is next to it, and how many H atoms lie on the two double-bond carbons?",
      formulaExplanation: "The carbon with four single bonds sits next to CH=CH. It carries no H and joins three CH₃ groups. Two of those groups are the branches in C(CH₃)₂."
    }),
    question(20, [48, 49, 50], {
      level: 3, formulaLevel: 3,
      hint: "Do all the longest paths contain the double bond? Break the tie before numbering or alphabetising the branches.",
      explanation: "Several paths have five carbons. Choose one with C=C and number from that end. Either two-carbon arm can complete the parent. The other is ethyl at C3, cited alphabetically before methyl at C2.",
      formulaHint: "Trace from the double bond through both junctions. At which junction does each side arm attach?",
      formulaExplanation: "The CH₂=C end has a methyl branch on its inner carbon. The neighbouring CH carries an ethyl branch and continues into another two-carbon arm. Moving both branches to the same carbon changes the structure."
    }),
    question(21, [1, 11, 22], {
      level: 1, formulaLevel: 1,
      hint: "Mark both ends of the triple bond. Then find the far end of the adjoining single bond, even though the line stays straight.",
      explanation: "The triple bond joins two carbons, and the single bond adds a third. A three-carbon chain has only one distinct triple-bond position, so the name is propyne.",
      formulaHint: "Mark both ends of C≡C and the end of the adjoining single bond. Which triple-bond carbon still has room for H?",
      formulaExplanation: "The terminal triple-bond carbon has one H. The other makes a single bond to CH₃ as well, so it carries no H. The terminal unit is HC≡C."
    }),
    question(22, [24, 12, 23], {
      level: 1, formulaLevel: 1,
      hint: "Follow the three parallel lines. Does the triple bond reach an end of the chain?",
      explanation: "Four carbons form the chain. The triple bond reaches one end, so it joins C1 and C2. This gives but-1-yne.",
      formulaHint: "A triple bond uses three bonds at each carbon. Check whether a single bond continues past one end or both.",
      formulaExplanation: "Of the two triple-bond carbons, only the terminal one carries H. Its partner bonds to CH₂CH₃. In the isomer with an internal triple bond, neither triple-bond carbon carries H."
    }),
    question(23, [25, 22, 13], {
      level: 1, formulaLevel: 1,
      hint: "Count both triple-bond carbons, then follow the single bonds all the way to the last line end.",
      explanation: "The two triple-bond carbons and three more carbons give a five-carbon parent. The triple bond starts at C1, giving pent-1-yne.",
      formulaHint: "Count the carbon where the extra parallel lines stop. How many CH₂ groups follow it before the last CH₃?",
      formulaExplanation: "The triple bond starts at an end, giving HC≡C. Two CH₂ groups and then CH₃ follow. Omitting one CH₂ would give a four-carbon chain."
    }),
    question(24, [22, 25, 39], {
      level: 2, formulaLevel: 2,
      hint: "Locate both ends of the triple bond within the straight line. Count the carbons beyond those ends.",
      explanation: "One carbon lies beyond each end of the triple bond. The chain has four carbons, with the triple bond at position 2 from either direction.",
      formulaHint: "Does a single bond extend past each end of C≡C? Check the remaining valence on both carbons.",
      formulaExplanation: "Both triple-bond carbons also make a single bond, so neither carries H. A CH₃ group sits on each side of C≡C."
    }),
    question(25, [23, 24, 27], {
      level: 2, formulaLevel: 2,
      hint: "Compare the number of carbons outside the triple bond on the two sides. Which end gives it the lower number?",
      explanation: "One carbon on one side and two on the other complete a five-carbon chain. The two directions give positions 2 and 3 for the triple bond, so use 2.",
      formulaHint: "Read from either end. What groups sit on opposite sides of C≡C?",
      formulaExplanation: "A methyl group and an ethyl group flank C≡C. Neither triple-bond carbon carries H. Reading from the opposite end gives the same connections."
    }),
    question(26, [51, 52, 28], {
      level: 2, formulaLevel: 2,
      hint: "Number the chain from each end. Does the triple-bond position change?",
      explanation: "Each side of C≡C has two more carbons. The triple bond joins C3 and C4 in a six-carbon chain, so its position is 3 from either end.",
      formulaHint: "Compare the carbon groups extending beyond each end of the triple bond. Are the arms equal?",
      formulaExplanation: "Each side of C≡C has a CH₂ and a terminal CH₃. These equal ethyl groups distinguish this structure from hex-2-yne, which has unequal arms."
    }),
    question(27, [23, 25, 53], {
      level: 1, formulaLevel: 2,
      hint: "Start at the triple-bond end and trace one path through the fork. What is the position of the fork?",
      explanation: "The fork is the third carbon from the triple-bond end. Either arm completes a four-carbon chain. The remaining arm is methyl at C3, giving 3-methylbut-1-yne.",
      formulaHint: "Is there a CH₂ between the triple bond and the fork? Count the H atoms on the fork itself.",
      formulaExplanation: "The terminal HC≡C unit joins the CH at the fork directly. Two CH₃ groups attach to that CH, so write one in parentheses and the other as the chain end."
    }),
    question(28, [51, 54, 61], {
      level: 2, formulaLevel: 2,
      hint: "Check the longest path through the fork. Compare triple-bond positions first, even if the branch then gets a higher number.",
      explanation: "Either short arm at the fork completes a five-carbon chain. Number it to put the triple bond at 2 instead of 3. The methyl branch is then at C4.",
      formulaHint: "Does the triple bond reach an end? Find the fork and compare the lengths of its two outgoing arms.",
      formulaExplanation: "The internal C≡C has CH₃ on one side and a CH junction on the other. Both arms from the CH are CH₃ groups. An extra CH₂ in one arm would give a longer chain."
    }),
    question(29, [55, 56, 57], {
      level: 3, formulaLevel: 2,
      hint: "Beyond the triple bond, follow the longest arm. How many branches remain, and do they share a position?",
      explanation: "The two-carbon arm completes a five-carbon parent starting at the terminal triple bond. Two one-carbon branches share C3, giving 3,3-dimethyl. An ethyl branch would connect two carbons in sequence.",
      formulaHint: "How many single bonds meet at the junction beyond C≡C? Which arms can you group together in parentheses?",
      formulaExplanation: "The junction has four single bonds, so it carries no H. The two methyl branches on it contribute six H atoms and appear together as (CH₃)₂. The chain continues through CH₂CH₃."
    }),
    question(30, [58, 59, 60], {
      level: 3, formulaLevel: 3,
      hint: "Compare the arms at the junction. After choosing the longest chain and numbering the triple bond, how should you order the remaining branches?",
      explanation: "Either two-carbon arm completes a six-carbon chain. Number it to give the triple bond position 2 instead of 4. Both branches are at C4. Alphabetical order places ethyl before methyl.",
      formulaHint: "Locate every carbon that carries no H. Compare the lengths of the arms extending from the junction beside C≡C.",
      formulaExplanation: "Both triple-bond carbons and the junction have no H. The junction meets one methyl and two ethyl arms beyond C≡C. Continue along one ethyl arm and put the other ethyl and the methyl in parentheses."
    })
  ];
})();
