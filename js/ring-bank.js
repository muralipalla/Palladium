// Single carbocyclic rings. The first ringSize atoms follow the numbering
// used in the solution. Each locant in groups refers to one of those atoms.
(() => {
  "use strict";

  const valence = { C: 4, O: 2, N: 3, Br: 1, Cl: 1 };
  const digits = "₀₁₂₃₄₅₆₇₈₉";
  // Condensed label followed by the path out from the ring. A nested path
  // branches from the preceding atom, as in the carbonyl of a carboxyl group.
  const branches = {
    Me: ["CH₃", "C"], Et: ["CH₂CH₃", "C", "C"],
    OH: ["OH", "O"], oxo: ["=O", "=O"], CH2OH: ["CH₂OH", "C", "O"],
    OMe: ["OCH₃", "O", "C"], OEt: ["OCH₂CH₃", "O", "C", "C"],
    COOH: ["COOH", "C", ["=O"], "O"], CHO: ["CHO", "C", "=O"],
    CH2CN: ["CH₂C≡N", "C", "C", "#N"],
    CN: ["C≡N", "C", "#N"], Br: ["Br", "Br"], Cl: ["Cl", "Cl"]
  };

  function attachments(groups) {
    const labels = groups.map(([, key]) => "(" + branches[key][0] + ")");
    return labels.length === 2 && labels[0] === labels[1] ? labels[0] + "₂" : labels.join("");
  }

  function structuralFormula({ aromatic, ringSize, atoms, groups, bonds }) {
    if (aromatic && groups.length) {
      if (groups.length === 1) return "C₆H₅–" + branches[groups[0][1]][0];
      const locants = groups.map(([position]) => position).join(",");
      return locants + "-C₆H" + digits[6 - groups.length] + attachments(groups);
    }
    const parts = [];
    for (let i = 0; i < ringSize; i++) {
      const bond = i === 0 ? "" : bonds[i - 1].order === 2 ? "=" : "–";
      const carbon = ["C", "CH", "CH₂"][atoms[i].h];
      const attached = groups.filter(([pos]) => pos === i + 1);
      let run = 1;
      if (carbon === "CH₂") {
        while (i + run < ringSize && atoms[i + run].h === 2) run++;
      }
      parts.push(bond + (run > 1 ? "(CH₂)" + digits[run] : carbon + attachments(attached)));
      i += run - 1;
    }
    // All numbered rings here close by a single bond.
    return "cyclo-[" + parts.join("") + "]";
  }

  function ring(name, ringSize, unsaturation = [], groups = []) {
    const aromatic = unsaturation === "aromatic";
    const doubles = aromatic ? [1, 3, 5] : unsaturation;
    const atoms = Array.from({ length: ringSize }, () => ({ element: "C", h: 4 }));
    const bonds = [];
    function link(a, b, order) {
      bonds.push({ a, b, order });
      atoms[a].h -= order;
      atoms[b].h -= order;
    }
    function attach(from, path) {
      let fragment = "";
      for (const token of path) {
        if (Array.isArray(token)) {
          fragment += "(" + attach(from, token) + ")";
        } else {
          const order = token.startsWith("=") ? 2 : token.startsWith("#") ? 3 : 1;
          const element = order === 1 ? token : token.slice(1);
          const index = atoms.length;
          atoms.push({ element, h: valence[element] });
          link(from, index, order);
          from = index;
          fragment += token;
        }
      }
      return fragment;
    }
    const sites = [];
    for (let i = 0; i < ringSize; i++) {
      link(i, (i + 1) % ringSize, doubles.includes(i + 1) ? 2 : 1);
      sites.push((doubles.includes(i) ? "=" : "") + (i === 0 ? "C1" : "C"));
    }
    for (const [pos, key] of groups) {
      sites[pos - 1] += "(" + attach(pos - 1, branches[key].slice(1)) + ")";
    }
    const counts = { H: 0 };
    for (const { element, h } of atoms) {
      if (!Number.isInteger(h) || h < 0) throw Error("Invalid valence in " + name);
      counts[element] = (counts[element] || 0) + 1;
      counts.H += h;
    }
    const result = {
      name, ringSize, aromatic, atoms, bonds, groups, counts,
      molecular: window.formatMolecularFormula(counts), smiles: sites.join("") + "1"
    };
    result.condensed = structuralFormula(result);
    return result;
  }

  function atomCount({ ringSize, atoms, bonds, groups, counts }) {
    const vertices = atoms.slice(0, ringSize);
    const terms = [2, 1, 0].map(h => {
      const n = vertices.filter(atom => atom.h === h).length;
      return n ? n + " × " + h : "";
    }).filter(Boolean);
    const ringH = vertices.reduce((sum, atom) => sum + atom.h, 0);
    const tally = "The " + ringSize + " ring carbons carry " + terms.join(" + ") + " = " + ringH + " H.";
    if (atoms.length === ringSize) return tally;
    // Each branch occupies consecutive atom indices in the same order as
    // the groups. Show its H contribution next to the ring's subtotal.
    const starts = bonds.slice(ringSize).filter(bond => bond.a < ringSize).map(bond => bond.b);
    const fragments = [window.formatMolecularFormula({ C: ringSize, H: ringH }) + " (ring)"];
    const totals = [ringH];
    groups.forEach(([, key], i) => {
      fragments.push(key === "oxo" ? "O" : branches[key][0]);
      const branch = atoms.slice(starts[i], starts[i + 1]);
      totals.push(branch.reduce((sum, atom) => sum + atom.h, 0));
    });
    return tally + " Count " + fragments.join(" + ") + ". Total H = " + totals.join(" + ") + " = " + counts.H + ".";
  }

  // Every answer choice represents a complete structure.
  const molecules = {
    1: ring("cyclobutane", 4),
    2: ring("cyclopentane", 5),
    3: ring("cyclohexane", 6),
    4: ring("cyclohexene", 6, [1]),
    5: ring("methylcyclopentane", 5, [], [[1, "Me"]]),
    6: ring("benzene", 6, "aromatic"),
    7: ring("methylbenzene", 6, "aromatic", [[1, "Me"]]),
    8: ring("chlorobenzene", 6, "aromatic", [[1, "Cl"]]),
    9: ring("phenol", 6, "aromatic", [[1, "OH"]]),
    10: ring("ethylbenzene", 6, "aromatic", [[1, "Et"]]),
    11: ring("cyclopentanol", 5, [], [[1, "OH"]]),
    12: ring("cyclohexanone", 6, [], [[1, "oxo"]]),
    13: ring("1,1-dimethylcyclobutane", 4, [], [[1, "Me"], [1, "Me"]]),
    14: ring("1,3-dimethylcyclohexane", 6, [], [[1, "Me"], [3, "Me"]]),
    15: ring("3-methylcyclohex-1-ene", 6, [1], [[3, "Me"]]),
    16: ring("1,2-dibromocyclopentane", 5, [], [[1, "Br"], [2, "Br"]]),
    17: ring("1,2-dimethylbenzene", 6, "aromatic", [[1, "Me"], [2, "Me"]]),
    18: ring("1,3-dichlorobenzene", 6, "aromatic", [[1, "Cl"], [3, "Cl"]]),
    19: ring("1-bromo-4-chlorobenzene", 6, "aromatic", [[1, "Br"], [4, "Cl"]]),
    20: ring("methoxybenzene", 6, "aromatic", [[1, "OMe"]]),
    21: ring("benzoic acid", 6, "aromatic", [[1, "COOH"]]),
    22: ring("benzaldehyde", 6, "aromatic", [[1, "CHO"]]),
    23: ring("3-methylcyclohexan-1-ol", 6, [], [[1, "OH"], [3, "Me"]]),
    24: ring("3-methylcyclopentan-1-one", 5, [], [[1, "oxo"], [3, "Me"]]),
    25: ring("cyclohex-2-en-1-one", 6, [2], [[1, "oxo"]]),
    26: ring("1-ethyl-3-methylcyclohexane", 6, [], [[1, "Et"], [3, "Me"]]),
    27: ring("2-chlorophenol", 6, "aromatic", [[1, "OH"], [2, "Cl"]]),
    28: ring("3-methylbenzonitrile", 6, "aromatic", [[1, "CN"], [3, "Me"]]),
    29: ring("4-hydroxybenzoic acid", 6, "aromatic", [[1, "COOH"], [4, "OH"]]),
    30: ring("2-bromo-4-methylphenol", 6, "aromatic", [[1, "OH"], [2, "Br"], [4, "Me"]]),
    31: ring("cyclopropane", 3),
    32: ring("cyclobutene", 4, [1]),
    33: ring("cyclopentene", 5, [1]),
    34: ring("methylcyclobutane", 4, [], [[1, "Me"]]),
    35: ring("cyclohexa-1,3-diene", 6, [1, 3]),
    36: ring("methylcyclohexane", 6, [], [[1, "Me"]]),
    37: ring("ethylcyclopentane", 5, [], [[1, "Et"]]),
    38: ring("cyclohexa-1,4-diene", 6, [1, 4]),
    39: ring("bromobenzene", 6, "aromatic", [[1, "Br"]]),
    40: ring("chlorocyclohexane", 6, [], [[1, "Cl"]]),
    41: ring("1,2-dichlorobenzene", 6, "aromatic", [[1, "Cl"], [2, "Cl"]]),
    42: ring("cyclohexanol", 6, [], [[1, "OH"]]),
    43: ring("phenylmethanol", 6, "aromatic", [[1, "CH2OH"]]),
    44: ring("ethylcyclohexane", 6, [], [[1, "Et"]]),
    45: ring("1,3-dimethylbenzene", 6, "aromatic", [[1, "Me"], [3, "Me"]]),
    46: ring("cyclopentanone", 5, [], [[1, "oxo"]]),
    47: ring("cyclobutylmethanol", 4, [], [[1, "CH2OH"]]),
    48: ring("cyclohexanecarbaldehyde", 6, [], [[1, "CHO"]]),
    49: ring("1,2-dimethylcyclobutane", 4, [], [[1, "Me"], [2, "Me"]]),
    50: ring("1,3-dimethylcyclobutane", 4, [], [[1, "Me"], [3, "Me"]]),
    51: ring("ethylcyclobutane", 4, [], [[1, "Et"]]),
    52: ring("1,2-dimethylcyclohexane", 6, [], [[1, "Me"], [2, "Me"]]),
    53: ring("1,4-dimethylcyclohexane", 6, [], [[1, "Me"], [4, "Me"]]),
    54: ring("1,1-dimethylcyclohexane", 6, [], [[1, "Me"], [1, "Me"]]),
    55: ring("1-methylcyclohex-1-ene", 6, [1], [[1, "Me"]]),
    56: ring("4-methylcyclohex-1-ene", 6, [1], [[4, "Me"]]),
    57: ring("3-methylcyclopent-1-ene", 5, [1], [[3, "Me"]]),
    58: ring("1,1-dibromocyclopentane", 5, [], [[1, "Br"], [1, "Br"]]),
    59: ring("1,3-dibromocyclopentane", 5, [], [[1, "Br"], [3, "Br"]]),
    60: ring("1,2-dibromocyclohexane", 6, [], [[1, "Br"], [2, "Br"]]),
    61: ring("1,4-dimethylbenzene", 6, "aromatic", [[1, "Me"], [4, "Me"]]),
    62: ring("1,4-dichlorobenzene", 6, "aromatic", [[1, "Cl"], [4, "Cl"]]),
    63: ring("1,3-dichlorocyclohexane", 6, [], [[1, "Cl"], [3, "Cl"]]),
    64: ring("1-bromo-2-chlorobenzene", 6, "aromatic", [[1, "Br"], [2, "Cl"]]),
    65: ring("1-bromo-3-chlorobenzene", 6, "aromatic", [[1, "Br"], [3, "Cl"]]),
    66: ring("1-bromo-4-chlorocyclohexane", 6, [], [[1, "Br"], [4, "Cl"]]),
    67: ring("2-methylphenol", 6, "aromatic", [[1, "OH"], [2, "Me"]]),
    68: ring("ethoxybenzene", 6, "aromatic", [[1, "OEt"]]),
    69: ring("cyclohexanecarboxylic acid", 6, [], [[1, "COOH"]]),
    70: ring("2-hydroxybenzaldehyde", 6, "aromatic", [[1, "CHO"], [2, "OH"]]),
    71: ring("2-methylcyclohexan-1-ol", 6, [], [[1, "OH"], [2, "Me"]]),
    72: ring("4-methylcyclohexan-1-ol", 6, [], [[1, "OH"], [4, "Me"]]),
    73: ring("1-methylcyclohexan-1-ol", 6, [], [[1, "OH"], [1, "Me"]]),
    74: ring("2-methylcyclopentan-1-one", 5, [], [[1, "oxo"], [2, "Me"]]),
    75: ring("2-ethylcyclobutan-1-one", 4, [], [[1, "oxo"], [2, "Et"]]),
    76: ring("cyclopentanecarbaldehyde", 5, [], [[1, "CHO"]]),
    77: ring("cyclohex-3-en-1-one", 6, [3], [[1, "oxo"]]),
    78: ring("cyclohexa-2,5-dien-1-one", 6, [2, 5], [[1, "oxo"]]),
    79: ring("cyclohex-2-en-1-ol", 6, [2], [[1, "OH"]]),
    80: ring("1-ethyl-2-methylcyclohexane", 6, [], [[1, "Et"], [2, "Me"]]),
    81: ring("1-ethyl-4-methylcyclohexane", 6, [], [[1, "Et"], [4, "Me"]]),
    82: ring("1-ethyl-1-methylcyclohexane", 6, [], [[1, "Et"], [1, "Me"]]),
    83: ring("3-chlorophenol", 6, "aromatic", [[1, "OH"], [3, "Cl"]]),
    84: ring("4-chlorophenol", 6, "aromatic", [[1, "OH"], [4, "Cl"]]),
    85: ring("2-chlorocyclohexan-1-ol", 6, [], [[1, "OH"], [2, "Cl"]]),
    86: ring("2-methylbenzonitrile", 6, "aromatic", [[1, "CN"], [2, "Me"]]),
    87: ring("4-methylbenzonitrile", 6, "aromatic", [[1, "CN"], [4, "Me"]]),
    88: ring("2-phenylacetonitrile", 6, "aromatic", [[1, "CH2CN"]]),
    89: ring("2-hydroxybenzoic acid", 6, "aromatic", [[1, "COOH"], [2, "OH"]]),
    90: ring("3-hydroxybenzoic acid", 6, "aromatic", [[1, "COOH"], [3, "OH"]]),
    91: ring("2,4-dihydroxybenzaldehyde", 6, "aromatic", [[1, "CHO"], [2, "OH"], [4, "OH"]]),
    92: ring("4-bromo-2-methylphenol", 6, "aromatic", [[1, "OH"], [2, "Me"], [4, "Br"]]),
    93: ring("2-bromo-5-methylphenol", 6, "aromatic", [[1, "OH"], [2, "Br"], [5, "Me"]]),
    94: ring("3-bromo-4-methylphenol", 6, "aromatic", [[1, "OH"], [3, "Br"], [4, "Me"]])
  };

  const lessons = [
    {
      id: "01", level: 1, formulaLevel: 1, alternatives: [31, 2, 32],
      hint: "Trace the closed path once. Which stem counts its corners, and which ending describes all single bonds?",
      explanation: "Four carbon corners give but-. The closed path adds cyclo-, and the single bonds give -ane.",
      formulaHint: "Count the edges meeting each corner. How many bonds are still available for hydrogen on each carbon?",
      structureHint: "Check the number of corners against the subscript outside the parentheses. Does any edge have a second line?",
      formulaExplanation: "Each carbon bonds to two neighbours, leaving two bonds for H. Write four CH₂ groups in a closed loop."
    },
    {
      id: "02", level: 1, formulaLevel: 1, alternatives: [1, 33, 34],
      hint: "Start at any corner and count each carbon once. Stop when the next step would return you to the start.",
      explanation: "Five carbons give pent-. They form a ring of single bonds, so combine cyclo-, pent- and -ane.",
      formulaHint: "Trace the loop once. What happens to the H count at the two ends when an open chain closes?",
      structureHint: "Does every carbon lie on the same closed path? Look for a branch or a double bond before choosing.",
      formulaExplanation: "The closing bond gives every carbon two carbon neighbours. Each corner is CH₂, so the repeated group occurs five times."
    },
    {
      id: "03", level: 1, formulaLevel: 1, alternatives: [2, 5, 4],
      hint: "After counting the corners, inspect the inside of the polygon. Which bond pattern do you see?",
      explanation: "The six corners give hex-. All six edges are single bonds, so this saturated ring takes cyclo- and -ane.",
      formulaHint: "Compare opposite corners. How many carbon neighbours and how many H atoms does each have?",
      structureHint: "Compare the number of ring carbons with the total number of carbons. Check for extra lines inside the ring.",
      formulaExplanation: "Each of the six carbons has two single bonds to the ring and two hydrogens. The subscript in (CH₂)₆ counts six copies of CH₂."
    },
    {
      id: "04", level: 1, formulaLevel: 1, alternatives: [3, 35, 57],
      hint: "A short line parallel to a ring edge changes the bond order. How many edges carry that mark?",
      explanation: "The six-carbon ring has one C=C bond, so it takes the ending -ene. A position number is unnecessary because that bond can be placed on any edge of the unsubstituted ring.",
      formulaHint: "Check the two ends of the double bond separately. Each uses one more bond than a saturated ring corner.",
      structureHint: "Count the ring corners before counting the C=C bonds. A side branch would put one carbon outside the loop.",
      formulaExplanation: "Each end of C=C also bonds to another ring carbon, leaving one H. Keep the two CH groups together as CH=CH and complete the ring with four CH₂ groups."
    },
    {
      id: "05", level: 1, formulaLevel: 1, alternatives: [36, 3, 37],
      hint: "Trace just the closed path to choose the parent. Then count the carbons on the line that leaves it.",
      explanation: "Five carbons form the cyclopentane ring. The single carbon outside it is a methyl group. With only one branch, its position needs no number.",
      formulaHint: "Compare the branch point, the free tip and an unbranched corner. How many H atoms fit on each?",
      structureHint: "Count only the carbons on the closed path, then trace the branch. Which group belongs inside the parentheses at the branch point?",
      formulaExplanation: "The branch point has three carbon neighbours, so it is CH. Attach the terminal CH₃ to it in parentheses. The other four ring carbons are CH₂."
    },
    {
      id: "06", level: 1, formulaLevel: 1, alternatives: [4, 35, 38],
      hint: "Look for alternating double and single bonds all the way around a six-carbon ring. Which aromatic parent has that pattern?",
      explanation: "Six carbons joined in a ring with three alternating double bonds depict benzene. The inner lines show one way to draw its delocalised π electrons.",
      formulaHint: "Add the orders of both ring bonds at one corner. Repeat the check at the next corner.",
      structureHint: "Follow the inner strokes all the way around the loop. Do the double bonds alternate with single bonds at every step?",
      formulaExplanation: "Each carbon has a single and a double bond in this drawing, leaving one H. Three consecutive CH=CH units close into the six-carbon ring."
    },
    {
      id: "07", level: 1, formulaLevel: 1, alternatives: [10, 36, 17],
      hint: "Identify the aromatic parent first. Count the unlabelled carbons beyond the ring before naming the branch.",
      explanation: "One unlabelled tip directly attached to benzene represents a methyl group. A single branch needs no position number. Methylbenzene is also known as toluene.",
      formulaHint: "Which ring carbon has lost a hydrogen? Count the hydrogens at the free tip separately.",
      structureHint: "Count the unlabelled sites beyond the ring. Does the side chain turn a corner before it ends?",
      formulaExplanation: "The substituted ring carbon has no H, giving a C₆H₅ ring fragment. A carbon with a single bond at the free tip is CH₃."
    },
    {
      id: "08", level: 1, formulaLevel: 1, alternatives: [39, 40, 41],
      hint: "Read the letters at the end of the bond as one element symbol. Which prefix represents that element on an aromatic ring?",
      explanation: "Cl is chlorine bonded directly to benzene. It gives the prefix chloro-, with no position number needed for a single substituent.",
      formulaHint: "Read the letters at the tip as a single element symbol. Which ring carbon has lost a hydrogen?",
      structureHint: "Check the pattern of inner strokes and the identity of the atom directly joined to the ring.",
      formulaExplanation: "Cl occupies the bond end and replaces one ring H. The other five ring carbons each carry one H, giving C₆H₅ bonded to Cl."
    },
    {
      id: "09", level: 1, formulaLevel: 1, alternatives: [42, 43, 20],
      hint: "Follow the bond from the ring to the OH group. Is there a carbon between the aromatic ring and the oxygen?",
      explanation: "The OH group is bonded directly to a benzene carbon. Phenol is the retained IUPAC name for this structure.",
      formulaHint: "Count the hydrogens still on the ring. Does the oxygen label show another hydrogen?",
      structureHint: "Follow the outward bond. Is the oxygen bonded directly to the ring, and what else is bonded to that oxygen?",
      formulaExplanation: "Five aromatic carbons carry H. The sixth bonds directly to oxygen, which carries its own H. Keep OH together after C₆H₅."
    },
    {
      id: "10", level: 1, formulaLevel: 1, alternatives: [44, 7, 45],
      hint: "Follow the side chain from the aromatic ring. Count every bend and free end after leaving the ring.",
      explanation: "The bend and the free end make a two-carbon chain, an ethyl group. It attaches to benzene at a single site.",
      formulaHint: "Count the hydrogens on the ring, at the bend and at the free end separately.",
      structureHint: "Are the two outside carbons connected to each other or attached at separate ring positions?",
      formulaExplanation: "Replacing one ring H leaves C₆H₅. The side chain has a CH₂ bonded to the ring and a terminal CH₃, in that order."
    },
    {
      id: "11", level: 2, formulaLevel: 2, alternatives: [42, 46, 47],
      hint: "Count the carbons in the ring and look at the bond to oxygen. Which suffix describes an OH group on a saturated carbon?",
      explanation: "The five-membered ring gives cyclopentane. The OH group changes the ending to -ol. All five positions are equivalent for a single OH group.",
      formulaHint: "How many hydrogens remain on the corner bonded to oxygen? Include the H shown with O.",
      structureHint: "Determine the ring size and check whether a carbon comes between the ring and the OH group.",
      formulaExplanation: "The carbon that bonds to OH is CH, giving CH(OH) at that position. Four CH₂ groups complete the ring. Include the H on oxygen in the total."
    },
    {
      id: "12", level: 2, formulaLevel: 2, alternatives: [46, 42, 76],
      hint: "Trace the ring through the carbon at the base of C=O. Which functional group has that carbon bonded to two other carbons?",
      explanation: "The carbonyl carbon is one of six ring carbons. Its bonds to two carbon neighbours make it a ketone, so the ring takes the ending -one.",
      formulaHint: "Check the bond order at the carbonyl carbon. Include both bonds that keep it in the ring.",
      structureHint: "Trace the loop through the carbon bonded to O. Is that carbon one of the corners or part of an outside group?",
      formulaExplanation: "The carbonyl carbon uses two single bonds in the ring and a double bond to oxygen. It carries no H. Write C(=O) at that corner and CH₂ at each of the five others. An outside CHO group would put one carbon beyond the ring."
    },
    {
      id: "13", level: 2, formulaLevel: 2, alternatives: [49, 50, 51],
      hint: "Locate the two branch tips. Trace each back to its attachment point before writing one position number for each branch.",
      explanation: "Both methyl groups attach to the same carbon of cyclobutane. Number it 1 and repeat that number for the two methyl groups, giving 1,1-dimethyl.",
      formulaHint: "Trace each branch to its base. How many hydrogens can the carbon at the base still carry?",
      structureHint: "Do the two tips meet the same ring carbon, different ring carbons or each other?",
      formulaExplanation: "One ring carbon makes four single bonds and has no H. C(CH₃)₂ places both methyl groups on it. The three other corners are CH₂."
    },
    {
      id: "14", level: 2, formulaLevel: 2, alternatives: [52, 53, 54],
      hint: "Start at one branch and walk both ways to the other. Which route gives the smaller second number?",
      explanation: "Two methyl groups sit on a cyclohexane ring. With one attachment at 1, the second is at 3 in one direction and 5 in the other. Use 1,3.",
      formulaHint: "Count the corners with three carbon neighbours separately from the corners with two. Then add the branch hydrogens.",
      structureHint: "Take the shorter path between the two branch points. How many CH₂ groups occur between them?",
      formulaExplanation: "One CH₂ separates the two CH(CH₃) groups on the shorter path. Three more CH₂ groups complete the longer path. Moving a methyl group can change the structure while keeping the atom totals the same."
    },
    {
      id: "15", level: 3, formulaLevel: 3, alternatives: [55, 56, 57],
      hint: "Assign 1 and 2 to the ends of the ring double bond. Try each end as carbon 1 before deciding where the branch falls.",
      explanation: "The C=C bond occupies positions 1 and 2 in the six-carbon ring. The methyl group can then be at 3 or 6. Use 3 and show the double bond with -1-ene.",
      formulaHint: "Add the bond orders at the ends of C=C and at the branch point. Check whether any of those sites coincide.",
      structureHint: "Start at C=C. Does the branch leave a double-bonded carbon, its immediate neighbour or a more distant carbon?",
      formulaExplanation: "Both C=C carbons are CH. The next corner is CH(CH₃), followed by three CH₂ groups. The methyl branch sits beside the double bond."
    },
    {
      id: "16", level: 2, formulaLevel: 2, alternatives: [58, 59, 60],
      hint: "Number one substituted corner 1. Which direction reaches the other halogen first, and which prefix counts the two identical groups?",
      explanation: "Two bromine atoms on adjacent carbons of cyclopentane give 1,2-dibromo. Numbering the other way would give 1,5.",
      formulaHint: "Start with the saturated ring. How many H atoms does each bond to Br replace?",
      structureHint: "Trace the two C–Br bonds back to the ring. Do their bases coincide, touch or have a carbon between them?",
      formulaExplanation: "Each Br replaces one H on a different ring carbon. Write the two CH(Br) groups side by side, followed by the remaining three CH₂ groups."
    },
    {
      id: "17", level: 2, formulaLevel: 2, alternatives: [45, 61, 10],
      hint: "Start at one branch on the aromatic ring. How many steps along the ring lead to the other attachment?",
      explanation: "The two methyl groups occupy neighbouring benzene carbons. One step from carbon 1 reaches carbon 2, giving the 1,2 pattern, also called ortho. Another name for this compound is o-xylene.",
      formulaHint: "Separate hydrogens on the ring from hydrogens on the two tips. How many ring sites carry no H?",
      structureHint: "Look for two attachment points. Count the ring bonds on the shorter path between them.",
      formulaExplanation: "Two branches leave four ring H atoms. Each branch is CH₃. The 1,2 pair places those groups on neighbouring carbons of C₆H₄."
    },
    {
      id: "18", level: 2, formulaLevel: 2, alternatives: [41, 62, 63],
      hint: "Start at one chlorine-bearing carbon and count it as 1. Include every intervening corner before you reach the second attachment.",
      explanation: "One benzene carbon lies between the two chlorine-bearing carbons on the shorter path. This gives 1,3-dichloro, the meta pattern.",
      formulaHint: "Each Cl replaces one ring H. Count the remaining H atoms on the ring.",
      structureHint: "Start at a chlorine-bearing carbon as position 1. Count every intervening carbon on the shorter route to the next Cl.",
      formulaExplanation: "Each Cl replaces one aromatic H, leaving C₆H₄. One CH lies between the substituted carbons on the shorter path, so the two Cl atoms occupy positions 1 and 3."
    },
    {
      id: "19", level: 2, formulaLevel: 2, alternatives: [64, 65, 66],
      hint: "How many ring bonds separate the halogens along each path? If either start gives the same numbers, which prefix comes first alphabetically?",
      explanation: "The halogens are opposite each other, giving positions 1 and 4, the para pattern. Bromo precedes chloro alphabetically, so bromine gets 1.",
      formulaHint: "Read each halogen symbol as one atom. How many ring carbons are still bonded to H?",
      structureHint: "Trace both paths around the ring from Br to Cl. How do the lengths compare?",
      formulaExplanation: "Two attachments leave four ring hydrogens. Both paths from Br to Cl take three ring bonds, so the groups occupy positions 1 and 4 on C₆H₄."
    },
    {
      id: "20", level: 2, formulaLevel: 2, alternatives: [43, 67, 68],
      hint: "Follow the bonds outward from benzene. Which atom joins the ring to the terminal carbon, and what alkoxy prefix fits?",
      explanation: "Oxygen joins the benzene ring to CH₃. This –OCH₃ group supplies the prefix methoxy-, and a single substituent needs no position number. Methoxybenzene is also known as anisole.",
      formulaHint: "Count the bonds already made by oxygen before adding H. Check the terminal carbon separately.",
      structureHint: "Read from the ring outwards. Does the ring touch O or a carbon first? Compare the order of the atoms in each choice.",
      formulaExplanation: "The C₆H₅ ring bonds to O, which bonds to CH₃. The oxygen has both bonds filled. In CH₂OH the CH₂ would touch the ring and oxygen would carry an H."
    },
    {
      id: "21", level: 2, formulaLevel: 2, alternatives: [22, 69, 70],
      hint: "Inspect the carbon just outside the ring. What functional group forms when a carbonyl carbon also bonds to OH?",
      explanation: "A –C(=O)OH group attaches directly to benzene. Benzoic acid is the retained IUPAC name for that combination.",
      formulaHint: "Find the carbon just outside the ring. How many oxygen atoms surround it, and which one has H?",
      structureHint: "Check whether the carbonyl and OH belong to the same outside group or attach to different ring positions.",
      formulaExplanation: "The ring contributes C₆H₅. Outside it, one extra carbon forms a double bond to O and a single bond to OH. Write the group as COOH and include the H on oxygen."
    },
    {
      id: "22", level: 2, formulaLevel: 2, alternatives: [21, 43, 48],
      hint: "Follow the bond from the ring to the carbonyl carbon. Which atom completes its valence, and what functional group does that make?",
      explanation: "The –CHO group bonded directly to benzene is an aldehyde. This structure has the retained IUPAC name benzaldehyde.",
      formulaHint: "The H shown next to the carbonyl carbon already occupies a bond. How many more hydrogens can fit there?",
      structureHint: "Check what bonds to the outside carbon in addition to the ring and the double-bonded oxygen.",
      formulaExplanation: "The carbon outside C₆H₅ bonds to the ring, O by a double bond and H by a single bond. The H drawn separately in the question is included once in the CH label here. Write the group as CHO."
    },
    {
      id: "23", level: 3, formulaLevel: 3, alternatives: [71, 72, 73],
      hint: "Which group supplies the suffix and fixes carbon 1? From that starting point, count both ways to the other branch.",
      explanation: "The OH group sets carbon 1 of cyclohexan-1-ol. The methyl group is at 3 in one direction and 5 in the other, so choose 3.",
      formulaHint: "Count hydrogens at each substituted corner. Then include the H on oxygen and the H atoms on the side chain.",
      structureHint: "How many ring carbons lie between the OH attachment and the methyl attachment along the shorter path?",
      formulaExplanation: "One CH₂ separates CH(OH) from CH(CH₃) on the shorter path. Three more CH₂ groups close the ring. Count the H on oxygen as well as the H on each substituted carbon."
    },
    {
      id: "24", level: 3, formulaLevel: 3, alternatives: [74, 75, 12],
      hint: "Locate the C=O carbon on the closed path. Give the ketone its lowest number before deciding which way to count to the branch.",
      explanation: "The carbonyl carbon is carbon 1 of cyclopentan-1-one. Numbering toward the branch gives methyl the lower of its two possible positions, 3 and 4.",
      formulaHint: "Compare the C=O carbon with the carbon carrying a branch. Which has any H left after counting bond orders?",
      structureHint: "Find the carbonyl corner. Trace the shorter route to the branch and count how many carbons belong to the ring.",
      formulaExplanation: "C(=O) uses all four bonds of the carbonyl carbon. A CH₂ separates it from CH(CH₃) on the shorter path. The remaining two corners are CH₂."
    },
    {
      id: "25", level: 3, formulaLevel: 3, alternatives: [77, 78, 79],
      hint: "Which feature determines carbon 1, the ketone or C=C? After fixing that position, compare the lower-numbered end of C=C in each direction.",
      explanation: "The ketone fixes carbon 1. Numbering toward C=C places it between 2 and 3. The other direction gives 5 and 6. Use the lower pair and combine -2-en- with -1-one.",
      formulaHint: "Treat C=O and C=C separately. How many ring carbons have no H, one H or two H atoms?",
      structureHint: "Start at the carbonyl carbon. How far around the ring do you go before reaching the first end of C=C?",
      formulaExplanation: "The carbonyl carbon has no H. The next two ring carbons form CH=CH, then three CH₂ groups close the loop. Only the oxygen of C=O lies outside the ring."
    },
    {
      id: "26", level: 3, formulaLevel: 3, alternatives: [80, 81, 82],
      hint: "Which branch has two carbons? Find the shortest route to the other branch, then use alphabetical order to break a tie between starting points.",
      explanation: "The two branches give the same lowest pair, 1 and 3, from either start. Ethyl comes before methyl alphabetically, so the two-carbon branch gets 1 and the one-carbon branch gets 3.",
      formulaHint: "Count each branch on its own. A bend and a free tip represent different carbons.",
      structureHint: "Find the longer branch. Count ring bonds along the shorter path to the smaller branch.",
      formulaExplanation: "One CH₂ separates the two substituted CH sites on the shorter path. Attach CH₂CH₃ to the first site and CH₃ to the third. Three more CH₂ groups complete the ring."
    },
    {
      id: "27", level: 2, formulaLevel: 2, alternatives: [83, 84, 85],
      hint: "Which group defines the aromatic parent? Use its attachment as carbon 1 and number toward the other group.",
      explanation: "The OH group defines phenol and fixes carbon 1. Chlorine occupies an adjacent carbon, so choose the smaller of 2 and 6.",
      formulaHint: "Count the ring hydrogens left after two attachments. Include the H written with O.",
      structureHint: "Check the ring bond pattern and how many ring bonds separate the OH and Cl attachment points.",
      formulaExplanation: "The adjacent sites at 1 and 2 carry OH and Cl. Four ring H atoms remain, and the OH adds one more H. The Cl contributes no hydrogen."
    },
    {
      id: "28", level: 3, formulaLevel: 3, alternatives: [86, 87, 88],
      hint: "Identify the group with the triple bond. Which ring carbon becomes position 1 when that group determines the parent name?",
      explanation: "A –C≡N group attached directly to benzene gives benzonitrile. The ring carbon bonded to that group is 1. One intervening ring carbon puts methyl at 3 on the shorter path.",
      formulaHint: "A straight stretch can hide a carbon. Where do the two extra lines of the triple bond begin, and how many H atoms fit there?",
      structureHint: "Does C≡N touch the ring directly? Check the distance from its attachment point to the methyl group.",
      formulaExplanation: "The C₆H₄ ring has groups at 1 and 3. The nitrile carbon bonds once to the ring and three times to N, so neither nitrile atom carries H. The other branch is CH₃."
    },
    {
      id: "29", level: 3, formulaLevel: 3, alternatives: [89, 90, 91],
      hint: "Distinguish the two OH groups by tracing what each one bonds to. Which functional group determines the parent name and numbering?",
      explanation: "The carboxylic acid takes priority and gives benzoic acid. Its ring attachment is 1. The OH directly opposite it is the hydroxy substituent at 4.",
      formulaHint: "One oxygen is double-bonded. Count all oxygen atoms and check which ones carry hydrogen.",
      structureHint: "Follow each OH back to its neighbour. Which OH belongs to a larger group, and how far apart are the two ring attachments?",
      formulaExplanation: "The opposite sites at 1 and 4 leave C₆H₄. COOH adds one carbon, two oxygens and one H. The OH directly on the ring adds another oxygen and another H."
    },
    {
      id: "30", level: 3, formulaLevel: 3, alternatives: [92, 93, 94],
      hint: "Fix the ring position defined by OH. Compare the two possible lists of branch numbers at their first difference, then list the prefixes alphabetically.",
      explanation: "Phenol fixes the OH site at 1. Counting toward Br gives 2 and 4 for the branches. The reverse gives 4 and 6. Choose 2 and 4, then write bromo before methyl.",
      formulaHint: "Count the ring sites left with H. Add the hydrogens on the carbon branch and on oxygen separately.",
      structureHint: "Start at the OH attachment. Which branch is next to it and which is opposite? Match each position to its group in order.",
      formulaExplanation: "Three substitutions leave C₆H₃. Starting with OH at 1 puts the adjacent Br at 2 and the opposite CH₃ at 4. Add one H from OH and three from CH₃ to the ring hydrogens."
    }
  ];

  window.RingCompounds = lessons.map(({ alternatives, ...lesson }) => {
    const molecule = molecules[Number(lesson.id)];
    return {
      ...molecule, ...lesson, countExplanation: atomCount(molecule),
      choices: [molecule, ...alternatives.map(id => molecules[id])]
    };
  });
})();
