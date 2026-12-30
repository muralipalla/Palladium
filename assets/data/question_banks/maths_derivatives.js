// Each set is ordered from first applications to more demanding variations.
// The quiz shuffles the four options. The first expression here is the key.
window.CalculusDerivatives = (() => {
  "use strict";
  const T = String.raw;
  const grades = [];
  const grade = (title, goal, rule, questions) =>
    grades.push({ id: `d${grades.length + 1}`, title, goal, rule, questions });
  const item = (tex, options, hint, steps, domain = "", rule) => ({ tex, options, hint, steps, domain, rule });

  // Keep signs and coefficients readable in both the questions and the solutions.
  const group = u => T`\left(${u}\right)`;
  const frac = (a, b) => T`\frac{${a}}{${b}}`;
  const pow = (u, n) => n === 1 ? u : n === 0 ? "1" : `${u}^{${n}}`;
  const minus = u => String(u).startsWith("-") ? String(u).slice(1) : `-${u}`;
  const sum = (...terms) => terms.filter(v => v !== "0").map((v, i) =>
    i && !String(v).startsWith("-") ? `+${v}` : String(v)).join("") || "0";
  const scale = (a, u) => {
    if (!a || u === "0") return "0";
    if (u === "1") return String(a);
    if (a < 0) return minus(scale(-a, u));
    return a === 1 ? u : `${a}${u}`;
  };
  const monomial = (a, n) => scale(a, pow("x", n));
  const derivative = (a, n) => n === 0 ? "0" : monomial(a * n, n - 1);
  const polynomial = (a, n, b) => sum(monomial(a, n), String(b));
  const gcd = (a, b) => b ? gcd(b, a % b) : a;
  const ratio = (a, b) => {
    const g = gcd(Math.abs(a), b);
    return g === b ? a / b : (a < 0 ? "-" : "") + frac(Math.abs(a) / g, b / g);
  };
  const product = (a, b) => {
    if (a.startsWith("-")) return minus(product(a.slice(1), b));
    if (b.startsWith("-")) return minus(product(a, b.slice(1)));
    if (a === "1" || b === "1") return a === "1" ? b : a;
    if (/^\d/.test(a) && /^(?:\d|\\frac)/.test(b)) return T`${a}\cdot ${b}`;
    if (/^\d/.test(b)) return product(b, a);
    return T`${a}\,${b}`;
  };

  grade("The power rule", "Differentiate constants and multiples of whole-number powers of x.",
    T`\begin{aligned}(c)'&=0\\(ax^n)'&=anx^{n-1}\quad(n\ge 1)\end{aligned}`,
    [
      [7, 0], [-4, 0], [1, 1], [5, 1], [-3, 1], [1, 2],
      [1, 3], [1, 4], [1, 7], [1, 12], [2, 2], [3, 2],
      [2, 3], [4, 3], [3, 5], [7, 4], [6, 6], [9, 8],
      [-1, 2], [-1, 5], [-3, 4], [-5, 7], [-2, 11], [-8, 10]
    ].map(([a, n]) => {
      const u = monomial(a, n);
      if (!n) return item(u, ["0", u, "1", monomial(a, 1)],
        "How much does the output change when x increases by one?", [
          T`The value stays at \(${a}\) for every input. The graph is horizontal.`,
          T`Its slope is zero, so \(f'(x)=0\).`
        ]);
      if (n === 1) return item(u, [String(a), u, "0", String(-a)],
        "Read the slope of this straight line from the coefficient of x.", [
          T`Write the function as \(${a}\cdot x\). The derivative of \(x\) is \(1\).`,
          T`The constant multiplier stays in place, giving \(f'(x)=${a}\cdot 1=${a}\).`
        ]);
      const key = derivative(a, n);
      return item(u, [key, monomial(a, n - 1), monomial(a * n, n), monomial(a * n, n - 2)],
        "Multiply the coefficient by the exponent, then reduce the exponent by one.", [
          T`The new coefficient is \(${a}\cdot ${n}=${a * n}\).`,
          T`The new exponent is \(${n}-1=${n - 1}\), giving \(f'(x)=${key}\).`
        ]);
    }));

  grade("Reciprocals and roots", "Rewrite a reciprocal or radical as a power before differentiating.",
    T`\frac{d}{dx}x^{p/q}=\frac{p}{q}x^{p/q-1}`,
    [
      [1, -1], [1, -2], [3, -3], [-2, -4], [5, -1], [-1, -6],
      [2, -1, 1, "reciprocal"], [1, -3, 1, "reciprocal"], [-4, -2, 1, "reciprocal"],
      [7, -4, 1, "reciprocal"], [6, -5, 1, "reciprocal"], [-3, -7, 1, "reciprocal"],
      [1, 1, 2, "root"], [1, 1, 3, "root"], [3, 1, 4, "root"],
      [-2, 3, 2, "root"], [4, 2, 3, "root"], [1, -1, 2, "root"],
      [1, 5, 2], [3, 4, 3], [-2, 3, 5], [1, -3, 2], [6, -5, 3], [-4, -3, 4]
    ].map(([a, p, q = 1, form]) => {
      const power = n => pow("x", ratio(n, q));
      const asPower = scale(a, power(p));
      let u = asPower;
      if (form === "reciprocal") u = (a < 0 ? "-" : "") + frac(Math.abs(a), power(-p));
      if (form === "root") {
        const radical = T`\sqrt${q === 2 ? "" : `[${q}]`}{${pow("x", Math.abs(p))}}`;
        u = p < 0 ? frac(a, radical) : scale(a, radical);
      }
      const coefficient = ratio(a * p, q);
      const term = n => typeof coefficient === "number" ? scale(coefficient, power(n)) : coefficient + power(n);
      const key = term(p - q);
      return item(u, [key, minus(key), term(p), p === -q ? term(p + q) : scale(a, power(p - q))],
        "Use a negative exponent for a reciprocal and a fractional exponent for a root. Subtract one from that exponent.", [
          form ? T`Rewrite \(${u}=${asPower}\).` : T`The exponent is \(${ratio(p, q)}\).`,
          T`Multiply the coefficient by this exponent to get \(${coefficient}\). The new power is \(${ratio(p, q)}-1=${ratio(p - q, q)}\).`,
          T`Hence \(f'(x)=${key}\).`
        ], q === 1 ? T`x\ne 0` : "x>0");
    }));

  grade("Polynomial sums", "Apply the power rule term by term, preserving each sign.",
    T`(au+bv+c)'=au'+bv'`,
    [
      [1, 2, 1, 1], [1, 3, -1, 1], [2, 2, -3, 1], [-1, 2, 4, 1],
      [1, 4, 3, 2], [2, 5, -1, 3], [-3, 4, 2, 3], [4, 6, -5, 4],
      [3, 2, 2, 1, 5], [1, 2, -6, 1, -7], [-2, 3, 5, 1, 3], [2, 3, -3, 2, 1],
      [1, 4, 4, 3, -5], [3, 5, -5, 2, 2], [-1, 6, 2, 4, 8], [7, 8, -4, 3, -9],
      [1, 3, 1, 2, 1, 1], [2, 3, -1, 2, 3, 1], [1, 4, -3, 3, -5, 1], [-1, 4, 2, 2, -4, 1],
      [3, 5, -1, 4, 4, 2], [5, 6, 2, 3, -8, 2], [-3, 7, -4, 5, 2, 3], [2, 9, -3, 7, -6, 4]
    ].map(([a, m, b, n, c = 0, k = 0]) => {
      const terms = [[a, m], [b, n]];
      if (c) terms.push([c, k]);
      const [p, q, r = "0"] = terms.map(([v, e]) => derivative(v, e));
      const key = sum(p, q, r);
      return item(sum(...terms.map(([v, e]) => monomial(v, e))),
        [key, sum(p, minus(q), r), sum(p, r), k ? sum(p, q, monomial(c, k)) : q],
        "Handle each signed term separately. A constant term has zero derivative.", [
          "Differentiate each term. " + terms.map(([v, e]) =>
            T`\(${group(monomial(v, e))}'=${derivative(v, e)}\)`).join(", ") + ".",
          T`Add these signed derivatives to get \(f'(x)=${key}\).`
        ]);
    }));

  const trig = (name, u) => "\\" + name + group(u);
  const trigTable = {
    sin: { sign: 1, d: u => trig("cos", u), other: "sin" },
    cos: { sign: -1, d: u => trig("sin", u), other: "cos" },
    tan: { sign: 1, d: u => T`\sec^2${group(u)}`, other: "csc", exclude: "cos" },
    cot: { sign: -1, d: u => T`\csc^2${group(u)}`, other: "sec", exclude: "sin" },
    sec: { sign: 1, d: u => product(trig("sec", u), trig("tan", u)), other: "csc", exclude: "cos" },
    csc: { sign: -1, d: u => product(trig("csc", u), trig("cot", u)), other: "sec", exclude: "sin" }
  };
  const trigDomain = (name, u) => trigTable[name].exclude ? T`${trig(trigTable[name].exclude, u)}\ne 0` : "";
  const trigReason = {
    sin: T`Use \(\sin(x+h)=\sin x\cos h+\cos x\sin h\). In the difference quotient, \((\cos h-1)/h\to 0\) and \(\sin h/h\to 1\).`,
    cos: T`Use \(\cos(x+h)=\cos x\cos h-\sin x\sin h\). In the difference quotient, \((\cos h-1)/h\to 0\) and \(\sin h/h\to 1\).`,
    tan: T`Differentiate \(\sin x/\cos x\) by the quotient rule. The numerator simplifies to \(\cos^2 x+\sin^2 x=1\).`,
    cot: T`Differentiate \(\cos x/\sin x\) by the quotient rule. Its numerator becomes \(-\sin^2 x-\cos^2 x=-1\).`,
    sec: T`Write secant as \(1/\cos x\). The reciprocal rule gives \(\sin x/\cos^2 x\).`,
    csc: T`Write cosecant as \(1/\sin x\). The reciprocal rule gives \(-\cos x/\sin^2 x\).`
  };

  grade("Trigonometric derivatives", "Recall the derivatives of the six trigonometric functions in radians.",
    T`(\sin x)'=\cos x,\qquad(\cos x)'=-\sin x`,
    [
      ["sin"], ["cos"], ["tan"], ["cot"], ["sec"], ["csc"],
      ["cos", 3], ["sin", -1], ["sec", 4], ["tan", -3], ["csc", 2], ["cot", -5],
      ["sin", 1, 4], ["cot", 1, -2], ["cos", 1, -6], ["csc", 1, 8], ["sec", 1, -3], ["tan", 1, 7],
      ["csc", -4, 2], ["sin", 5, -1], ["tan", 2, 5], ["cos", -2, -9], ["cot", 6, 3], ["sec", -7, 4]
    ].map(([name, a = 1, b = 0]) => {
      const { sign, d, other } = trigTable[name];
      const u = trig(name, "x");
      const key = scale(a * sign, d("x"));
      const distractor = scale(a, name === "tan" || name === "cot"
        ? "\\" + other + "^2" + group("x")
        : name === "sec" || name === "csc" ? trigTable[other].d("x") : trig(other, "x"));
      const hint = {
        sin: "The derivative of sine is the other basic wave. Check its sign at zero.",
        cos: "Cosine decreases just to the right of zero. Use that to check the sign.",
        tan: "Write tangent as sine over cosine. Which squared function involves cosine in the denominator?",
        cot: "Cotangent decreases between its poles. Recall which squared function involves sine in the denominator.",
        sec: "Start from the reciprocal of cosine. Its derivative contains a tangent factor.",
        csc: "Start from the reciprocal of sine. Its derivative contains a cotangent factor."
      }[name];
      const steps = [trigReason[name], T`In radians, \(\frac{d}{dx}${u}=${scale(sign, d("x"))}\).`];
      if (a !== 1 || b) {
        const shift = b ? T`The constant \(${b}\) drops out. ` : "";
        steps.push(shift + T`Applying the factor \(${a}\) gives \(f'(x)=${key}\).`);
      }
      return item(sum(scale(a, u), String(b)), [key, minus(key), distractor, minus(distractor)], hint, steps,
        trigDomain(name, "x"), T`(${trig(name, "u")})'=${scale(sign, d("u"))}\,u'`);
    }));

  const log = u => T`\ln${group(u)}`;
  grade("Exponential functions", "Differentiate an exponential and account for its base and the slope of its exponent.",
    T`(b^{mx+c})'=m\,b^{mx+c}\ln b\quad(b>0)`,
    [
      ["e"], ["e", 3], ["e", -2], ["e", 1, 1, 4], ["e", 5, 1, -3], ["e", -1, 1, 6],
      ["e", 1, 2], ["e", 1, -1], ["e", 1, 3, -2], ["e", 2, -4, 1], ["e", -3, 2, 1], ["e", -1, -2, -5],
      [2], [3], [5], [10], [7, 4], [4, -3, 1, 2],
      [2, 1, 3], [3, 1, -1], [5, 2, 2, 3], [10, -1, 4, -1], [frac(1, 2), 1, 2, 1], [frac(2, 3), 3, -2, 5]
    ].map(([base, a = 1, m = 1, c = 0]) => {
      const u = polynomial(m, 1, c);
      const b = typeof base === "string" && base !== "e" ? group(base) : String(base);
      const exp = pow(b, u);
      const natural = b === "e";
      // Separate numerical bases from numerical coefficients.
      const timesExp = k => Math.abs(k) === 1 || typeof base === "string" ? scale(k, exp) : T`${k}\cdot ${exp}`;
      const key = natural ? timesExp(a * m) : product(timesExp(a * m), log(base));
      const reduced = scale(a * m, pow(b, polynomial(m, 1, c - 1)));
      const wrong = natural
        ? [minus(key), reduced, Math.abs(m) === 1 ? product(reduced, group(u)) : timesExp(a)]
        : [timesExp(a * m), minus(key), Math.abs(m) === 1 ? frac(timesExp(a), log(base)) : product(timesExp(a), log(base))];
      return item(timesExp(a), [key, ...wrong],
        natural ? "The exponential with base e survives differentiation. Multiply by the derivative of its exponent."
          : "The variable is in the exponent. Include a natural logarithm of the base as well as the inner derivative.", [
          T`The exponent is \(u=${u}\), so \(u'=${m}\).`,
          natural ? T`Use \((e^u)'=u'e^u\). The new coefficient is \(${a * m}\), so \(f'(x)=${key}\).`
            : T`Apply \((b^u)'=u'b^u\ln b\) with \(b=${base}\). Including the factor \(${a}\) gives \(f'(x)=${key}\).`
        ]);
    }));

  grade("Logarithmic functions", "Use the reciprocal of the argument and adjust for the logarithm’s base.",
    T`(\log_b u)'=\frac{u'}{u\ln b}\quad(u>0,\ b>0,\ b\ne 1)`,
    [
      ["e"], ["e", 2], ["e", -3], ["e", 1, 1, 1], ["e", 1, 1, -2], ["e", -2, 1, 3],
      ["e", 1, 2, 1], ["e", 1, 3, -2], ["e", 1, -1, 5], ["e", 3, 2, 5], ["e", -2, 4, 3], ["e", 4, -3, 8],
      [2], [10], [3, -2], [5, 4], [7, 1, 1, 1], [4, 2, 1, -3],
      [2, 1, 3, 2], [3, 1, -2, 1], [10, 3, 5, -1], [5, -2, 3, 1], [frac(1, 2), 1, 4, 1], [frac(2, 3), 2, -1, 7]
    ].map(([base, a = 1, m = 1, c = 0]) => {
      const u = polynomial(m, 1, c);
      const factor = u === "x" ? u : group(u);
      const natural = base === "e";
      const f = natural ? log(u) : T`\log_{${base}}${group(u)}`;
      const denom = natural ? u : product(factor, log(base));
      const key = frac(a * m, denom);
      const wrong = natural
        ? [minus(key), Math.abs(m) === 1 ? scale(a, factor) : frac(a, u), frac(a * m, pow(factor, 2))]
        : [minus(key), frac(a * m, u), Math.abs(m) === 1 ? frac(scale(a, log(base)), u) : frac(a, denom)];
      return item(scale(a, f), [key, ...wrong],
        natural ? "Divide the derivative of the argument by the argument itself. Keep the outside multiplier."
          : "Rewrite this logarithm as a quotient of natural logarithms. Its base is constant.", [
          T`The argument is \(u=${u}\), with \(u'=${m}\).`,
          natural ? T`Multiply \(u'/u\) by \(${a}\) to get \(f'(x)=${key}\).`
            : T`Use \(\log_{${base}}${group("u")}=${frac(log("u"), log(base))}\). Differentiating and including the factor \(${a}\) gives \(f'(x)=${key}\).`
        ], `${u}>0`);
    }));

  // An inner function can also serve as a factor in a product or quotient.
  // Keep a separate parenthesised form for expressions containing a sum.
  const part = (u, du, domain = "", factor = u) => ({ u, du, domain, factor });
  const poly = (a, n = 1, b = 0) => {
    const u = polynomial(a, n, b);
    return {
      ...part(u, derivative(a, n), "", b ? group(u) : u),
      positive: n % 2 === 0 && a > 0 && b > 0,
      scaledDerivative: (k, extraPower = 0) => monomial(k * a * n, n - 1 + extraPower)
    };
  };
  const wave = (name, u = "x") => {
    const { sign, d } = trigTable[name];
    return part(trig(name, u), scale(sign, d(u)), trigDomain(name, u));
  };
  const X = poly(1), X2 = poly(1, 2), X3 = poly(1, 3);
  const SIN = wave("sin"), COS = wave("cos"), TAN = wave("tan");
  const EXP = part("e^x", "e^x");
  const LN = part(log("x"), frac(1, "x"), "x>0");
  const derivativeTimes = (inner, factor) => {
    const n = [null, X, X2, X3].indexOf(factor);
    if (n > 0 && inner.scaledDerivative) return inner.scaledDerivative(1, n);
    if (n > 0 && inner === LN) return pow("x", n - 1);
    return product(factor.factor, inner.du);
  };
  const conditions = (...domains) => [...new Set(domains.filter(Boolean))].join(T`,\quad `);
  const innerStep = ({ u, du }) => T`Set \(u=${u}\). Then \(u'=${du}\).`;

  grade("Chain rule for powers", "Treat the expression inside a power as one variable and include its derivative.",
    T`(u^n)'=nu^{n-1}u'`,
    [
      [poly(2, 1, 1), 2], [poly(3, 1, -1), 3], [poly(2, 1, 5), 4], [poly(5, 1, -2), 6],
      [poly(-2, 1, 7), 3], [poly(-3, 1, 1), 5], [poly(4, 1, 3), -1], [poly(2, 1, -3), -2],
      [poly(1, 2, 1), 3], [poly(1, 2, -4), 5], [poly(3, 2, 2), 4], [poly(-1, 2, 5), 6],
      [poly(2, 3, -1), 2], [poly(1, 4, 3), 3], [poly(1, 2, 2), -1], [poly(1, 3, -3), -3],
      [SIN, 2], [COS, 3], [TAN, 4], [LN, 2],
      [SIN, 5], [COS, -2], [LN, 3], [LN, -1]
    ].map(([inner, n]) => {
      const { u, du, domain } = inner;
      const power = k => pow(group(u), k);
      const coefficient = inner.scaledDerivative ? inner.scaledDerivative(n) : product(String(n), du);
      const key = product(coefficient, power(n - 1));
      return item(power(n), [key, minus(key), scale(n, power(n - 1)), product(coefficient, power(n))],
        "Bring down the outer exponent, reduce it by one, then multiply by the derivative of the entire inside.", [
          innerStep(inner),
          T`Differentiate with respect to \(u\) first. This gives \(${scale(n, pow("u", n - 1))}\).`,
          T`Multiply by \(u'\) and replace \(u\) to get \(f'(x)=${key}\).`
        ], conditions(domain, n < 0 && !inner.positive ? T`${u}\ne 0` : ""));
    }));

  grade("Nested functions", "Apply the chain rule to a trigonometric, exponential or logarithmic outer function.",
    T`(g(u(x)))'=g'(u(x))u'(x)`,
    [
      ["sin", X2], ["cos", X3], ["tan", X2], ["exp", X2],
      ["sin", poly(3, 2, 1)], ["cos", poly(2, 3, -1)], ["exp", poly(-1, 2)], ["exp", poly(2, 3, 1)],
      ["ln", poly(1, 2, 1)], ["ln", poly(2, 2, 5)], ["ln", poly(1, 4, 3)], ["ln", poly(-1, 2, 9)],
      ["sec", X2], ["cot", X3], ["csc", poly(2, 2, -1)], ["tan", poly(-1, 2, 1)],
      ["sin", EXP], ["cos", LN], ["exp", SIN], ["exp", COS],
      ["ln", SIN], ["ln", COS], ["sin", COS], ["tan", EXP]
    ].map(([name, inner]) => {
      const { u, du } = inner;
      const outer = name === "exp" ? part(pow("e", u), pow("e", u))
        : name === "ln" ? part(log(u), frac(1, u), inner.positive ? "" : `${u}>0`) : wave(name, u);
      const key = name === "ln" ? frac(du, u) : product(du, outer.du);
      return item(outer.u, [key, minus(key), outer.du, minus(outer.du)],
        "Name the inside function first. Differentiate the outside while leaving its argument intact.", [
          innerStep(inner),
          T`The derivative of the outer function with respect to \(u\), evaluated at \(${u}\), is \(${outer.du}\).`,
          T`Multiply by \(u'\) to obtain \(f'(x)=${key}\).`
        ], conditions(inner.domain, outer.domain));
    }));

  const pairSteps = (p, q) => [
    T`Take \(u=${p.u}\) and \(v=${q.u}\).`,
    T`Their derivatives are \(u'=${p.du}\) and \(v'=${q.du}\).`
  ];

  grade("Product rule", "Differentiate two factors by changing one at a time and adding.",
    T`(uv)'=u'v+uv'`,
    [
      [X, poly(1, 1, 3)], [X, poly(1, 2, -5)], [X2, poly(1, 1, -1)], [X3, poly(1, 2, 1)],
      [poly(2, 1, 1), poly(1, 2, 4)], [poly(1, 2, -2), poly(3, 1, 5)],
      [X, EXP], [X2, EXP], [X3, EXP], [poly(2, 1, -1), EXP], [poly(1, 2, 3), EXP],
      [X, SIN], [X, COS], [X2, SIN], [X3, COS], [X, TAN], [poly(1, 2, 1), SIN],
      [X, LN], [X2, LN], [poly(1, 1, -2), LN], [EXP, SIN], [EXP, COS], [SIN, COS], [LN, SIN]
    ].map(([p, q]) => {
      const first = derivativeTimes(p, q);
      const second = derivativeTimes(q, p);
      const key = sum(first, second);
      return item(product(p.factor, q.factor), [key, sum(first, minus(second)), first, second],
        "Write two terms. Differentiate the first factor in one term and the second factor in the other.", [
          ...pairSteps(p, q),
          T`Add the two products. This gives \(u'v+uv'=${key}\).`
        ], conditions(p.domain, q.domain));
    }));

  grade("Quotient rule", "Subtract the cross products in order and square the denominator.",
    T`\left(\frac{u}{v}\right)'=\frac{u'v-uv'}{v^2}`,
    [
      [X, poly(1, 1, 1)], [poly(1, 1, -2), X], [poly(1, 1, 2), poly(1, 1, -3)],
      [poly(2, 1, -1), poly(1, 1, 5)], [poly(3, 1, 2), poly(2, 1, -1)], [poly(5, 1, 3), poly(4, 1, 1)],
      [X2, poly(1, 1, 1)], [X3, poly(1, 1, -1)], [X, poly(1, 2, 1)],
      [poly(1, 2, 3), X], [poly(1, 2, 1), poly(1, 2, -1)], [poly(1, 3, 2), poly(1, 2, 3)],
      [SIN, X], [COS, X], [TAN, X], [X, SIN], [X, COS], [SIN, poly(1, 1, 2)],
      [EXP, X], [EXP, poly(1, 2, 1)], [X2, EXP], [LN, X], [X, LN], [SIN, EXP]
    ].map(([p, q]) => {
      const first = derivativeTimes(p, q);
      const second = derivativeTimes(q, p);
      const top = sum(first, minus(second));
      const bottom = pow(q === X ? "x" : group(q.u), 2);
      const key = frac(top, bottom);
      return item(frac(p.u, q.u),
        [key, frac(sum(second, minus(first)), bottom), frac(sum(first, second), bottom), frac(top, q.u)],
        "Start with the numerator’s derivative times the denominator. Subtract the other product and divide by the denominator squared.", [
          ...pairSteps(p, q),
          T`The numerator becomes \(u'v-uv'=${top}\). Divide by \(v^2\) to get \(f'(x)=${key}\).`
        ], conditions(p.domain, q.domain, q.positive || q === EXP || (p === LN && q === X) ? "" : T`${q.u}\ne 0`));
    }));

  const inverse = [
    [T`\arcsin`, 1, "sine"], [T`\arccos`, -1, "sine"],
    [T`\arctan`, 1, "tangent"], [T`\operatorname{arccot}`, -1, "tangent"],
    [T`\operatorname{arcsec}`, 1, "secant"], [T`\operatorname{arccsc}`, -1, "secant"]
  ];
  grade("Inverse trigonometric functions", "Select the matching denominator and sign, then include the inner derivative.",
    T`(\arcsin u)'=\frac{u'}{\sqrt{1-u^2}}`,
    [
      [X, X, X, X, X, X],
      [poly(2), poly(3), poly(4), poly(5), poly(3), poly(2)],
      [poly(2, 1, -1), poly(-2, 1, 1), poly(3, 1, 1), poly(-3, 1, 2), poly(2, 1, 1), poly(-2, 1, 5)],
      [X2, X3, X2, X3, X2, X3]
    ].flatMap(row => row.map((inner, i) => {
      const [name, sign, family] = inverse[i];
      const { u, du } = inner;
      const sq = pow(inner === X ? "x" : group(u), 2);
      const abs = T`\left|${u}\right|`;
      const root = T`\sqrt{${sq}-1}`;
      const [denom, wrong, domain, generalDenom, hint] = {
        sine: [T`\sqrt{1-${sq}}`, `1+${sq}`, `${abs}<1`, T`\sqrt{1-u^2}`,
          "Sine and cosine inverses use a square root. Which one decreases as its argument increases?"],
        tangent: [`1+${sq}`, T`\sqrt{1+${sq}}`, "", "1+u^2",
          "The inverse tangent and cotangent share a denominator. The principal inverse cotangent decreases."],
        secant: [product(abs, root), root, `${abs}>1`, T`|u|\sqrt{u^2-1}`,
          "The inverse secant and cosecant need an absolute value outside the square root. Check the sign before including the inner derivative."]
      }[family];
      const key = scale(sign, frac(du, denom));
      const alternative = frac(du, wrong);
      return item(name + group(u), [key, minus(key), alternative, minus(alternative)], hint, [
        innerStep(inner),
        T`The derivative of \(${name}(u)\) with respect to \(u\) is \(${scale(sign, frac(1, denom))}\) after substituting for \(u\).`,
        T`Multiply by \(u'\) to get \(f'(x)=${key}\).`
      ], domain, T`(${name} u)'=${scale(sign, frac("u'", generalDenom))}`);
    })));

  grade("Logarithmic differentiation", "Take logarithms to differentiate a power whose base and exponent both vary.",
    T`(u^v)'=u^v\left(v'\ln u+v\frac{u'}{u}\right)\quad(u>0)`,
    [
      [X, X, "1"], [X, poly(2), "2"], [X, poly(-1), "-1"], [X, poly(1, 1, 3)],
      [X, X2, "x"], [X, X3, "x^2"], [X, SIN], [X, COS], [X, EXP], [X, TAN],
      [poly(1, 1, 1), X], [poly(1, 1, -2), X], [poly(2, 1, 1), X], [poly(-1, 1, 4), X],
      [poly(1, 2, 1), X], [poly(1, 2, 3), X2], [poly(1, 1, 1), SIN], [poly(2, 1, 3), LN],
      [SIN, X], [COS, X], [LN, X], [LN, X2],
      [SIN, COS, frac(T`\cos^2 x`, SIN.u)], [COS, SIN, minus(frac(T`\sin^2 x`, COS.u))]
    ].map(([base, exponent, simplified]) => {
      const { u, du } = base;
      const { u: v, du: dv } = exponent;
      const y = pow(base === X ? "x" : group(u), v);
      const first = product(dv, log(u));
      const second = simplified || frac(derivativeTimes(base, exponent), u);
      const key = product(y, group(sum(first, second)));
      const domain = base === LN ? "x>1" : base.positive ? "" : `${u}>0`;
      return item(y,
        [key, product(y, group(sum(first, minus(second)))), product(y, first), product(y, second)],
        "Take the natural logarithm of both sides. Use the product rule on the right, then multiply by the original function.", [
          T`Set \(y=${y}\). Taking logs gives \(\ln y=${product(exponent.factor, log(u))}\).`,
          T`Use the product rule with \(u=${u}\) and \(v=${v}\). Thus \(${frac("y'", "y")}=v'\ln u+v${frac("u'", "u")}\).`,
          T`Substitute \(u'=${du}\), \(v'=${dv}\) and multiply by \(y\). This gives \(y'=${key}\).`
        ], conditions(domain, exponent.domain));
    }));

  return grades;
})();
