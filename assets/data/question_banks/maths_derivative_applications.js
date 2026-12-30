// Each grade builds one skill. The quiz shuffles the options, with the key first here.
window.CalculusApplications = (() => {
  "use strict";
  const t = String.raw;
  const grades = [];
  function grade(title, goal, rule, questions) {
    grades.push({ id: "a" + (grades.length + 1), title, goal, rule, questions });
  }
  function question(instruction, tex, choices, hint, steps, rule) {
    const options = [...new Set(choices)].slice(0, 4);
    return { instruction, tex, options, hint, steps, rule };
  }

  const gcd = (a, b) => b ? gcd(b, a % b) : a;
  function ratio(n, d = 1) {
    if (d < 0) return ratio(-n, -d);
    if (n % d === 0) return String(n / d);
    const g = gcd(Math.abs(n), d);
    return (n < 0 ? "-" : "") + t`\frac{${Math.abs(n) / g}}{${d / g}}`;
  }
  const term = (n, u) => n === 0 ? "" : n === 1 ? u : n === -1 ? "-" + u : n + u;
  const sum = (...terms) => terms.filter(Boolean).map((s, i) =>
    (i && !String(s).startsWith("-") ? "+" : "") + s).join("") || "0";
  // Polynomial coefficients are listed in ascending powers.
  const polynomial = (c, variable = "x") => sum(...c.map((n, i) =>
    i === 0 ? n : term(n, variable + (i === 1 ? "" : "^" + i))).reverse());
  const derivative = c => c.slice(1).map((n, i) => n * (i + 1));
  const value = (c, x) => c.reduceRight((v, a) => v * x + a, 0);
  const offset = (u, a) => sum(u, -a);
  const factor = a => a === 0 ? "x" : "(" + offset("x", a) + ")";
  const number = n => String(Number(n.toFixed(8)));
  function numbers(key, distractors, unit = "") {
    return [key, ...distractors, key + 1, key - 1, key + 2].map(n =>
      number(n) + (unit ? t`\,${unit}` : ""));
  }
  const answer = (choices, title = "The answer is") => t`${title} \(${choices[0]}\).`;

  // Instantaneous change of a measured quantity. Keep the sign and units.
  const rateModels = [
    ["A runner’s position", "s", "m", "s", [2, 5], 4],
    ["The volume of water in a tank", "V", "L", "min", [80, -3], 6],
    ["A drone’s altitude", "h", "m", "s", [10, 0, 2], 3],
    ["A bath’s temperature", "T", "°C", "min", [75, -6, 0.2], 5],
    ["A ball’s height", "h", "m", "s", [2, 25, -5], 3],
    ["The distance covered by a bicycle", "s", "m", "s", [0, 2, 1], 8],
    ["The mass of a melting block of ice", "M", "g", "min", [500, -2, -1], 5],
    ["The water depth at a jetty", "h", "cm", "h", [220, -12, 2], 3],
    ["The area covered by a spreading stain", "A", "cm²", "s", [5, 3, 4], 2],
    ["The distance along a rail from a marker", "s", "cm", "s", [0, 1, 0, 2], 3],
    ["The volume of water collected after a storm", "V", "L", "h", [0, 18, 6, -1], 4],
    ["A lift’s height", "h", "m", "s", [4, 0, 3, -0.5], 2],
    ["The signed position of a robot on a line", "s", "m", "s", [7, 3, -6, 1], 2],
    ["The charge stored on a capacitor", "Q", "mC", "s", [1, 4, 2, -0.5], 1],
    ["The volume of fuel left in a tank", "V", "L", "min", [250, -1, 0, -1], 4],
    ["A particle’s position on a line", "s", "cm", "s", [9, -8, 0, 0, 1], 2]
  ];
  const rates = rateModels.map(([context, symbol, unit, time, c, x]) => {
    const d = derivative(c);
    const rate = value(d, x);
    const rateUnit = unit === "°C" ? t`{}^\circ\mathrm{C/${time}}` : t`\mathrm{${unit.replace("²", "^2")}/${time}}`;
    const choices = numbers(rate, [value(c, x), -rate, (value(c, x) - c[0]) / x, value(d, 1), c[1], 0], rateUnit);
    return question(t`${context} is modelled in ${unit}, with time \(t\) in ${time}. Find its signed instantaneous rate of change at \(t=${x}\).`,
      `${symbol}(t)=${polynomial(c, "t")}`, choices,
      "Differentiate with respect to time before inserting the given time.",
      [t`The time derivative is \(${symbol}'(t)=${polynomial(d, "t")}\).`,
       t`At \(t=${x}\), this gives \(${symbol}'(${x})=${choices[0]}\).`]);
  });
  for (const [name, unit, law, d, x, rate, errors] of [
    ["The length of a crystal", "mm", t`6\sqrt t`, t`3/\sqrt t`, 4, 1.5, [3, 12, 6]],
    ["The radius of a ripple", "cm", t`2\sqrt{t+1}`, t`1/\sqrt{t+1}`, 15, 0.25, [0.5, 8, 4]],
    ["The concentration of a solution", "g/L", t`24/(t+2)`, t`-24/(t+2)^2`, 2, -1.5, [1.5, -6, 6]],
    ["The displacement of a spring", "cm", t`4\sin(3t)`, t`12\cos(3t)`, 0, 12, [4, 0, -12]],
    ["The height of a point on a wheel", "m", t`3+2\cos(2t)`, t`-4\sin(2t)`, t`\pi/4`, -4, [4, -2, 3]],
    ["The mass of a sample", "g", t`40e^{-0.2t}`, t`-8e^{-0.2t}`, 0, -8, [8, 40, -0.2]],
    ["The water level in a tube", "cm", t`5\ln(1+2t)`, t`10/(1+2t)`, 2, 2, [1, 5, 10]],
    ["The position of a cart", "m", t`t^2e^{-t}`, t`(2t-t^2)e^{-t}`, 2, 0, [2, 4, -4]]
  ]) {
    const choices = numbers(rate, errors, unit === "g/L" ? t`\mathrm{g/(L\,s)}` : t`\mathrm{${unit}/s}`);
    rates.push(question(t`${name} is given by \(f\) in ${unit}. Time \(t\) is in seconds. Find the instantaneous rate at \(t=${x}\).`,
      "f(t)=" + law, choices, "Apply the chain or product rule as needed. A negative derivative represents a decrease.",
      [t`Differentiate the model to obtain \(f'(t)=${d}\).`, t`Substitution gives \(f'(${x})=${choices[0]}\).`]));
  }
  grade("Instantaneous rates", "Find how fast a measured quantity is changing at one instant.",
    t`\left.\frac{dy}{dt}\right|_{t=a}=f'(a),\quad y=f(t)`, rates);

  const related = [];
  const units = p => t`\mathrm{cm${p === 1 ? "" : "^" + p}/s}`;
  for (const [shape, name, symbol, law, power, c, pi, cases] of [
    ["square", "side", "A", "x^2", 2, 1, false, [[5,2],[8,-3],[12,1]]],
    ["circle", "radius", "A", t`\pi x^2`, 2, 1, true, [[4,3],[6,-2],[10,2]]],
    ["cube", "edge", "V", "x^3", 3, 1, false, [[3,2],[4,-1],[5,3,true]]],
    ["sphere", "radius", "V", t`\tfrac43\pi x^3`, 3, 4/3, true, [[3,1],[5,-2],[6,3,true]]],
    ["cube", "edge", "S", "6x^2", 2, 6, false, [[2,3],[7,-2,true]]],
    ["sphere", "radius", "S", t`4\pi x^2`, 2, 4, true, [[3,2],[9,-1,true]]]
  ]) {
    const quantity = { A: "area", S: "surface area", V: "volume" }[symbol];
    const unit = units(power);
    for (const [x, dx, inverse] of cases) {
      const k = c * power;
      const coeff = k * x ** (power - 1);
      const suffix = pi ? t`\pi` : "";
      const chain = t`By the chain rule, \(\dot ${symbol}=${k}${suffix} x${power === 3 ? "^2" : ""}\dot x\).`;
      if (inverse) {
        const choices = numbers(dx, [-dx,dx*power,dx*x,dx/2], units(1));
        related.push(question(t`A ${shape} has a changing ${name} \(x\). Lengths are in cm and time is in seconds. Given the rate of change of its ${quantity}, find \(\dot x\).`,
          t`${symbol}=${law},\quad x=${x},\quad \dot ${symbol}=${coeff*dx}${suffix}`, choices,
          "Differentiate with respect to time and isolate the unknown rate by division.",
          [chain,t`At \(x=${x}\), this becomes \(${coeff*dx}${suffix}=${coeff}${suffix}\dot x\).`,
           t`Dividing by \(${coeff}${suffix}\) gives \(\dot x=${choices[0]}\).`]));
        continue;
      }
      const choices = [coeff * dx, -coeff * dx, coeff, coeff * dx / power, coeff * dx * x, coeff * dx * 2]
        .filter(Number.isInteger)
        .map(n => t`${number(n)}${suffix}\,${unit}`);
      related.push(question(t`A ${shape} has a changing ${name} \(x\). Lengths are in cm and time is in seconds. Find the signed rate of change of its ${quantity}.`,
        t`${symbol}=${law},\quad x=${x},\quad \dot x=${dx}`, choices,
        t`A dot means a derivative with respect to time. Multiply the derivative with respect to \(x\) by \(\dot x\).`,
        [chain,
         t`At \(x=${x}\), multiply \(${coeff}${suffix}\) by \(${dx}\) to get \(${choices[0]}\).`]));
    }
  }
  for (const [w, h, dw, dh] of [[5,7,2,3],[8,4,3,-2],[6,9,-2,4],[12,5,-3,-1]]) {
    const rate = h * dw + w * dh;
    const choices = numbers(rate, [dw * dh, w * dw + h * dh, h * dw - w * dh, h * dw, w * dh], units(2));
    related.push(question("A rectangle changes in both dimensions. Lengths are in cm and dotted quantities are rates in cm/s. Find the signed rate of change of area.",
      t`w=${w},\quad h=${h},\quad \dot w=${dw},\quad \dot h=${dh}`, choices,
      "Both factors in the area formula vary, so apply the product rule.",
      [t`From \(A=wh\), obtain \(\dot A=h\dot w+w\dot h\).`,
       t`The two contributions are \(${h * dw}\) and \(${w * dh}\). Adding gives \(${choices[0]}\).`],
      t`(uv)'=u'v+uv'`));
  }
  for (const [x, y, dx] of [[3,4,2],[8,6,-3],[5,12,6],[12,5,1]]) {
    const L = Math.hypot(x, y);
    const rate = -x * dx / y;
    const choices = numbers(rate, [-rate, -dx, dx, x * dx], t`\mathrm{m/s}`);
    related.push(question(t`A ${L} m ladder slides along a wall. Its foot is \(x\) metres from the wall and the top is \(y\) metres above ground. Find the signed vertical velocity of the top.`,
      t`x=${x},\quad y=${y},\quad \dot x=${dx}\,\mathrm{m/s}`, choices,
      "The ladder length is fixed. Differentiate the Pythagorean relation in time.",
      [t`Differentiate \(x^2+y^2=${L * L}\) to get \(2x\dot x+2y\dot y=0\).`,
       t`Solve for \(\dot y=-x\dot x/y=-(${x})(${dx})/${y}=${choices[0]}\).`],
      t`x^2+y^2=L^2\implies x\dot x+y\dot y=0`));
  }
  grade("Related rates", "Connect changing quantities by differentiating their common equation in time.",
    t`\frac{dy}{dt}=\frac{dy}{dx}\frac{dx}{dt}`, related);

  // The tangent and normal share a point. A null slope denotes a vertical line.
  function lines(normal) {
    const q = normal ? -1 : 1;
    const curves = [
      [[0,0,1], q], [[1,2,1], q+1], [[3,0,-1], -q], [[2,-1,2], q],
      [[-2,3,-1], q+1], [[4,-2,1], -q], [[3,4,1], -2], [[1,0,1], 0],
      [[0,0,0,1], q], [[1,-2,0,1], -q], [[-1,1,2,-1], q], [[0,-3,0,1], q],
      [[3,2,0,-1], q+1], [[1,-1,1,1], -q], [[0,1,0,0,1], q], [[2,-4,0,0,1], 1]
    ].map(([c, x]) => [polynomial(c), polynomial(derivative(c)), z => value(c,z), x, value(derivative(c),x), 1]);
    curves.push(
      [t`\frac{4}{x}`, t`-\frac4{x^2}`, x => x ? 4/x : NaN, 2*q, -1, 1],
      [t`\frac{3}{x}`, t`-\frac3{x^2}`, x => x ? 3/x : NaN, q, -3, 1],
      [t`\sqrt x`, t`\frac1{2\sqrt x}`, Math.sqrt, 4, 1, 4],
      [t`2\sqrt{x+1}`, t`\frac1{\sqrt{x+1}}`, x => 2*Math.sqrt(x+1), 3, 1, 2],
      [t`\sin x`, t`\cos x`, Math.sin, 0, 1, 1],
      [t`\cos x`, t`-\sin x`, Math.cos, 0, 0, 1],
      [t`e^{2x}`, t`2e^{2x}`, x => Math.exp(2*x), 0, 2, 1],
      [t`\ln x`, t`\frac1x`, x => x>0 ? Math.log(x) : NaN, 1, 1, 1]
    );
    const name = normal ? "normal" : "tangent";
    return curves.map(([f, d, curve, x0, n, den]) => {
      const y0 = curve(x0);
      const slope = normal ? (n ? -den/n : null) : n/den;
      const right = factor(x0);
      const line = (a,b,y = y0) => {
        if (!b) return "x=" + x0;
        if (!a) return "y=" + y;
        return offset("y",y) + "=" + (a % b === 0 ? term(a/b,right) : ratio(a,b) + right);
      };
      const [a,b] = normal ? [-den,n] : [n,den];
      const choices = [line(a,b), line(-b,a), line(-a,b), line(a,b,y0+1), line(b,a),
        "x=" + (x0 + 1), "y=" + (y0 - 1)];
      const steps = [
        t`The point of contact is \((${x0},${y0})\). The derivative is \(f'(x)=${d}\).`,
        t`The tangent slope is \(f'(${x0})=${ratio(n,den)}\).`
      ];
      if (normal) steps.push(n ? t`Its negative reciprocal gives the normal slope \(${ratio(a,b)}\).`
        : "A horizontal tangent has a vertical normal.");
      steps.push(t`The ${name} through the point is \(${choices[0]}\).`);
      const item = question(`Find the equation of the ${name} at the given value of x.`,
        t`f(x)=${f},\quad x=${x0}`, choices,
        normal ? "Find the tangent slope first. A normal is perpendicular to the tangent."
          : "Evaluate the function and its derivative at the contact point.", steps);
      item.graph = { kind: "line", curve, x0, slope };
      return item;
    });
  }
  grade("Tangent lines", "Use the derivative as the slope of the tangent through a point.",
    t`y-f(a)=f'(a)(x-a)`, lines(false));
  grade("Normal lines", "Find the perpendicular line, including the vertical case.",
    t`\begin{aligned}m_n&=-1/f'(a)\quad(f'(a)\ne0)\\x&=a\quad(f'(a)=0)\end{aligned}`, lines(true));

  const estimates = [];
  for (const [f, d, fn, derivativeAt, settings] of [
    ["x^2","2x",x=>x*x,x=>2*x,[[5,0.02],[10,-0.1],[3,0.04],[-2,-0.03]]],
    ["x^3","3x^2",x=>x**3,x=>3*x*x,[[2,0.01],[3,-0.04],[4,0.02],[5,-0.01]]],
    [t`\sqrt x`,t`1/(2\sqrt x)`,Math.sqrt,x=>1/(2*Math.sqrt(x)),[[4,0.08],[9,-0.12],[25,0.3],[100,-0.6]]],
    [t`\sqrt[3]x`,t`1/(3x^{2/3})`,Math.cbrt,x=>1/(3*Math.cbrt(x)**2),[[8,0.12],[27,-0.27],[64,0.48],[125,-0.75]]],
    ["1/x","-1/x^2",x=>1/x,x=>-1/x**2,[[1,0.03],[2,-0.04],[4,0.08],[10,-0.2]]],
    [t`\ln x`,"1/x",Math.log,x=>1/x,[[1,0.04]]],
    ["e^x","e^x",Math.exp,Math.exp,[[0,-0.03]]],
    [t`\sin x`,t`\cos x`,Math.sin,Math.cos,[[0,0.02]]],
    [t`\cos x`,t`-\sin x`,Math.cos,x=>-Math.sin(x),[[0,0.05]]]
  ]) {
    for (const [a,h] of settings) {
      const x = number(a + h);
      const y = fn(a), m = derivativeAt(a), delta = h*m;
      const slope = Number.isInteger(m) ? number(m) : ratio(1, Math.round(1/m));
      const options = numbers(y+delta, [y-delta, delta, y+h, y, y-h, y+2*delta, h, -h]);
      estimates.push(question(t`Use the linear approximation at \(a=${a}\) to estimate \(f(${x})\).`,
        t`f(x)=${f},\quad a=${a},\quad x=${x}`, options,
        "Take a small signed step from the given base point along its tangent.",
        [t`Here \(h=x-a=${h}\) and \(f(a)=${number(y)}\).`,
         t`From \(f'(x)=${d}\), the slope at the base point is \(${slope}\). The predicted change is \((${slope})(${h})=${number(delta)}\).`,
         t`Add the predicted change to \(f(a)\) to obtain \(f(${x})\approx ${options[0]}\).`]));
    }
  }
  grade("Linear approximation", "Estimate a function value from a nearby point and its tangent slope.",
    t`f(a+h)\approx f(a)+h f'(a)`, estimates);

  // Construct curves from the zeros of their derivatives. Scale the derivative
  // so that integrating each coefficient produces an integer.
  function curveFromRoots(roots, k, constant) {
    let d = [k];
    for (const r of roots) {
      const out = Array(d.length + 1).fill(0);
      d.forEach((a, i) => { out[i] -= a*r; out[i+1] += a; });
      d = out;
    }
    const c = [constant, ...d.map((a,i) => a/(i+1))];
    const factors = [...new Set(roots)].map(r => {
      const count = roots.filter(b => b === r).length;
      return factor(r) + (count > 1 ? "^" + count : "");
    }).join("");
    return { c, d, f: polynomial(c), factored: term(k, factors) };
  }

  const left = a => t`(-\infty,${a})`;
  const right = a => t`(${a},\infty)`;
  const between = (a,b) => `(${a},${b})`;
  const outside = (a,b) => left(a) + t`\cup` + right(b);
  const none = t`\varnothing`;
  const all = t`\mathbb R`;
  const intervals = [
    [0,2], [2,2], [-3,4], [4,-2], [-1,-6], [3,4], [-4,-2], [1,-4],
    [-1,1,3], [0,3,6], [-2,2,-3], [-3,1,6], [1,3,3], [-4,-1,-6],
    [-2,0,-6], [2,5,6], [-3,3,-3], [-4,2,3], [-1,2,-6], [1,4,-6],
    [-2,1,4,12], [-3,-1,2,-12], [-4,0,2,12], [-2,0,3,-12]
  ].map((args, i) => {
    const roots = args.slice(0,-1);
    const k = args.at(-1);
    const { f, factored } = curveFromRoots(roots, k, i % 5 - 2);
    const [a,b,c] = roots;
    const up = i % 4 === 0 || i % 4 === 3;
    const target = up ? ">0" : "<0";
    const sign = up ? "positive" : "negative";
    const positiveRight = k > 0;
    let plus, minus, other;
    if (roots.length === 1) {
      plus = right(a); minus = left(a); other = [all,none];
    } else if (roots.length === 2) {
      plus = outside(a,b); minus = between(a,b); other = [left(a), right(b)];
    } else {
      plus = between(a,b) + t`\cup` + right(c);
      minus = left(a) + t`\cup` + between(b,c);
      other = [outside(a,c),between(a,c)];
    }
    const choices = [...(up === positiveRight ? [plus,minus] : [minus,plus]), ...other];
    return question(t`Where is the derivative strictly ${sign}, so the function is ${up ? "increasing" : "decreasing"} on each corresponding interval?`,
      `f(x)=${f}`, choices,
      "Factor the derivative. Mark each zero on a number line and test the sign in each interval.",
      [t`The derivative is \(f'(x)=${factored}\). It vanishes at \(x=${roots.join(", ")}\).`,
       t`To the right of \(${roots.at(-1)}\) the derivative is ${positiveRight ? "positive" : "negative"}. Each root is simple, so its sign reverses at each crossing.`,
       t`Thus \(f'(x)${target}\) on \(${choices[0]}\). Exclude the zeros for this strict inequality.`]);
  });
  grade("Increasing and decreasing intervals", "Solve a strict sign inequality for the derivative using a sign chart.",
    t`\begin{aligned}f'>0&\implies f\text{ increases}\\f'<0&\implies f\text{ decreases}\end{aligned}`, intervals);

  const set = xs => xs.length ? t`\{${[...new Set(xs)].sort((a,b)=>a-b).join(",")}\}` : none;
  const stationary = [
    [0,2], [3,2], [-4,4], [5,-2], [-2,-6], [1,8],
    [-1,1,6],[0,2,3],[-3,0,-6],[-2,3,6],[1,4,-6],[-4,-2,3],
    [2,2,3], [-3,-3,-3],[-2,0,2,12],[-1,1,3,12],[-3,0,4,-12],[1,2,2,12]
  ].map((args,i) => {
    const roots = args.slice(0,-1);
    const {f,factored} = curveFromRoots(roots,args.at(-1),i % 7 + 1);
    const xs = [...new Set(roots)];
    const key = set(xs);
    return question("Find the set of all x-coordinates of stationary points.",
      `f(x)=${f}`, [key,set(xs.map(x=>-x)),set([xs[0]]),set(xs.slice(1)),set(xs.map(x=>x+1)),none,set([xs[0]-1])],
      "A horizontal tangent has slope zero. Look for zeros of the derivative.",
      [t`Differentiating and factoring gives \(f'(x)=${factored}\).`,
       t`Set each linear factor equal to zero. Listing each solution once gives \(${key}\).`]);
  });
  for (const [f,d,key,other,why] of [
    ["x^3+3x","3x^2+3",none,["0","-1","-1,1"],"The derivative is at least 3 on the real line."],
    [t`e^x- x`,"e^x-1","0",["-1","1","-1,1"],t`Solve \(e^x=1\) to obtain \(x=0\).`],
    [t`x-2\ln x,\quad x>0`,"1-2/x","2",["-2","0","-2,2"],t`Solving \(1=2/x\) gives \(x=2\), which is positive.`],
    [t`xe^x`,t`(1+x)e^x`,"-1",["0","1","-1,0"],t`The exponential factor is positive, leaving \(1+x=0\).`],
    [t`x+\frac4x,\quad x\ne0`,"1-4/x^2","-2,2",["2","-2","-4,4"],t`The equation \(x^2=4\) has two nonzero roots.`],
    [t`\sin x,\quad 0<x<2\pi`,t`\cos x`,t`\pi/2,3\pi/2`,[t`\pi/2`,t`\pi`,t`0,\pi`],t`In this interval cosine is zero at \(\pi/2\) and \(3\pi/2\).`]
  ]) {
    const wrap = s => s === none ? s : t`\{${s}\}`;
    stationary.push(question("Find all x-coordinates where the tangent is horizontal.", "f(x)=" + f,
      [key,...other,none].map(wrap), "Check the domain when solving for a zero derivative.",
      [t`The derivative is \(f'(x)=${d}\).`,why,t`The solution set is \(${wrap(key)}\).`]));
  }
  grade("Stationary points", "Find every input at which a differentiable curve has a horizontal tangent.",
    t`f'(a)=0`, stationary);

  const maximum = t`\text{Local maximum}`, minimum = t`\text{Local minimum}`;
  const inflection = t`\text{Stationary, neither extremum}`;
  const regular = t`\text{Not stationary}`;
  const undecided = t`\text{Test inconclusive}`;
  const signCases = [
    [0,2],[1,-4],[-2,6],[3,-2],[-1,-1,3],[2,2,-6],
    [-1,3,6],[-1,3,-6],[-2,2,3],[-4,-1,6],[0,3,-3],[2,5,-6],
    [-3,1,1,12],[-2,-2,3,-12],[-4,0,2,12],[-2,1,4,-12],
    [-1,0,1,-12],[-3,-2,2,12],[1,1,1,4],[-1,-1,-1,-4],
    [0,0,2,12],[-3,2,2,-12],[-2,2,4,12],[-3,0,3,-12]
  ];
  const firstTest = signCases.map((args,i) => {
    const roots = args.slice(0,-1);
    const {d, factored} = curveFromRoots(roots,args.at(-1),0);
    const x = [0,1,-2,3,-1,2,-1,3,2,-4,1,5,1,-2,0,1,-1,2,1,-1,2,2,0,3][i];
    const before = value(d,x-0.5)>0, after = value(d,x+0.5)>0;
    const key = !roots.includes(x) ? regular : before===after ? inflection : before ? maximum : minimum;
    const reason = key === regular ? "The derivative is nonzero at the given point."
      : key === inflection ? "The derivative vanishes but its sign stays the same."
      : before ? "The function changes from increasing to decreasing." : "The function changes from decreasing to increasing.";
    return question(t`Use the first derivative to classify the point at \(x=${x}\).`,
      t`f'(x)=${factored},\quad x=${x}`, [key,maximum,minimum,inflection,regular],
      "Check the derivative at the point, then test it immediately to the left and right.",
      [t`At the point, \(f'(${x})=${value(d,x)}\). Test \(${x-0.5}\) and \(${x+0.5}\) on opposite sides.`,
       t`The signs are \(${before ? "+" : "-"}\) on the left and \(${after ? "+" : "-"}\) on the right. ${reason}`,
       answer([key],"The classification is")]);
  });
  grade("First derivative test", "Read changes of sign around a point to distinguish a peak, a trough and a stationary point without a turn.",
    t`\begin{aligned}+\ \to\ -&:\text{ local maximum}\\-\ \to\ +&:\text{ local minimum}\end{aligned}`,firstTest);

  const secondTest = [
    [[0,2],0], [[-1,-4],-1], [[3,-2],3], [[-2,4],-2], [[2,6],0], [[-1,8],-1],
    [[-1,1,3],1], [[-1,1,-3],1], [[-2,4,6],-2], [[-2,1,-6],1], [[1,1,3],1], [[-3,-3,-3],-3],
    [[0,4,6],2], [[-2,3,-6],-2], [[0,0,0,4],0], [[1,1,1,-4],1],
    [[-1,0,1,12],0], [[-2,0,2,12],2], [[-2,1,3,-12],-2], [[-3,-1,2,-12],-1],
    [[-2,-2,3,12],-2], [[-1,2,2,-12],-1], [[-2,0,1,12],2], [[-3,1,4,-12],4]
  ].map(([args,x],i) => {
    const {d,f} = curveFromRoots(args.slice(0,-1),args.at(-1),2*i-5);
    const dd = derivative(d);
    const m = value(d,x), k = value(dd,x);
    const key = m ? regular : !k ? undecided : k>0 ? minimum : maximum;
    const why = m ? "A nonzero slope rules out a stationary point."
      : !k ? "A zero second derivative at a stationary point leaves this test inconclusive."
      : k>0 ? "A stationary point with positive second derivative is a local minimum."
        : "A stationary point with negative second derivative is a local maximum.";
    return question(t`What can the second derivative test alone establish at \(x=${x}\)? First check stationarity.`,
      t`f(x)=${f},\quad x=${x}`, [key,maximum,minimum,regular,undecided],
      "Check that the first derivative is zero. A zero second derivative requires another test.",
      [t`Use \(f'(x)=${polynomial(d)}\) and \(f''(x)=${polynomial(dd)}\).`,
       t`Then \(f'(${x})=${m}\) and \(f''(${x})=${k}\). ${why}`,answer([key],"The result is")]);
  });
  grade("Second derivative test", "Check stationarity, then use curvature to classify the point or recognise an inconclusive test.",
    t`\begin{aligned} f'(a)&=0\\f''(a)>0&:\text{ local minimum}\\ f''(a)<0&:\text{ local maximum}\end{aligned}`, secondTest);

  const closed = [
    [[0,2],-2,3],[[1,-2],-1,4],[[2,4],0,5],[[-2,-2],-4,1],
    [[-1,6],0,3],[[0,-4],-3,-1],[[3,-2],-2,2],[[2,2],-1,2],
    [[-1,1,3],-2,2],[[-1,1,-3],-3,2],[[-2,2,3],-3,3],[[0,3,-6],-1,4],
    [[-2,1,6],-3,2],[[1,3,-3],0,5],[[-3,0,-6],-2,2],[[-1,2,6],0,3],
    [[1,1,3],-1,3],[[-2,-2,-3],-3,0],[[-2,0,2,12],-3,3],[[-1,0,1,-12],-2,2],
    [[-3,1,2,12],-3,3],[[-2,-1,2,-12],-3,2],[[-1,1,3,12],-2,2],[[-2,0,1,-12],-3,3]
  ].map(([args,lo,hi],i) => {
    const roots = args.slice(0,-1);
    const {c,f,factored} = curveFromRoots(roots,args.at(-1),i%9-3);
    const candidates = [lo,...new Set(roots.filter(r=>lo<r && r<hi)),hi];
    const results = candidates.map(x=>value(c,x));
    const largest = i%4===0 || i%4===1;
    const type = largest ? "maximum" : "minimum";
    const key = (largest ? Math.max : Math.min)(...results);
    const choices = numbers(key,[...results, -key, ...candidates]);
    return question(`Find the absolute ${type} value of the function on the closed interval.`,
      t`f(x)=${f},\quad ${lo}\le x\le ${hi}`,choices,
      "Compare the function values at both endpoints and every stationary point inside the interval.",
      [t`Factor the derivative to obtain \(f'(x)=${factored}\). Include only roots inside the interval along with both endpoints.`,
       t`Evaluate the candidates. ` + candidates.map((x,j)=>t`\(f(${x})=${results[j]}\)`).join(", ") + ".",
       answer(choices,`The absolute ${type} is`)]);
  });
  grade("Absolute extrema", "Compare endpoint and stationary values on a closed interval.",
    t`\text{Check }a,\ b,\ \text{and all critical points in }(a,b)`,closed);


  // Geometry models use x for the dimension to choose. Constraints are built
  // into each objective so that only feasible, positive lengths are considered.
  const geometry = [];
  for (const [place, total, wall] of [
    ["flower bed",36,false], ["dog run",84,false], ["vegetable garden",60,true], ["play area",96,true]
  ]) {
    const b = wall ? 2 : 1;
    const a = wall ? total : total/2;
    const x = a/(2*b);
    const where = wall ? "against a long wall. Only the three exposed sides need fencing"
      : "with fencing on all four sides";
    geometry.push(question(t`A rectangular ${place} is built ${where}. The two sides of length \(x\) are fenced. Which \(x\) gives the largest area using all the fencing?`,
      t`\text{Fence length}=${total}\,\mathrm m`, numbers(x,[total/2,total/3,total/6,total/8],t`\mathrm m`),
      "Subtract both sides of length x from the available fencing. How many remaining sides need fencing?",
      [t`The other dimension is \(${sum(a,term(-b,"x"))}\), so \(A(x)=${sum(term(a,"x"),term(-b,"x^2"))}\) for \(0<x<${a/b}\).`,
       t`Set \(A'(x)=${sum(a,term(-2*b,"x"))}=0\). This gives \(x=${x}\,\mathrm m\).`,
       t`Since \(A''(x)=${-2*b}<0\) throughout, this gives the maximum area.`]));
  }
  for (const [area,wall] of [[64,false],[225,false],[98,true],[288,true]]) {
    const n = wall ? 1 : 2;
    const x = Math.sqrt(n*area/2);
    const setting = wall ? "A wall forms one side, so fence only the opposite side and the two widths."
      : "Fence all four sides.";
    geometry.push(question(t`A rectangular enclosure must have the stated area. ${setting} What width \(x\) minimises the total fence length?`,
      t`A=${area}\,\mathrm{m^2}`, numbers(x,[2*x,x/2,area/2,area],t`\mathrm m`),
      "Write the length as the required area divided by the width.",
      [t`The length is \(${area}/x\). The fence length is \(F(x)=2x+${n*area}/x\) for \(x>0\).`,
       t`Solving \(F'(x)=2-${n*area}/x^2=0\) gives \(x^2=${x*x}\), hence \(x=${x}\,\mathrm m\).`,
       t`The derivative is negative below \(${x}\) and positive above it, so this width minimises fencing.`]));
  }
  for (const [a,b] of [[12,1],[24,2],[30,3],[40,4]]) {
    const x = a/(2*b);
    geometry.push(question(t`A rectangle in the first quadrant has one corner at the origin and sides along the axes. Its opposite corner \((x,y)\) lies on the given line. Which \(x\) maximises the area?`,
      `y=${a}-${term(b,"x")}`, numbers(x,[a/b,x/2,3*x/2,a]),
      "The rectangle has area xy. Eliminate y using the line equation.",
      [t`Write \(A(x)=${term(a,"x")}-${term(b,"x^2")}\) with \(0<x<${a/b}\).`,
       t`Then \(A'(x)=${a}-${2*b}x=0\) at \(x=${x}\). Since \(A''(x)=${-2*b}<0\) everywhere, this gives the maximum.`]));
  }
  for (const L of [18,24,36,48]) {
    const x = L/6;
    geometry.push(question(t`Cut equal squares of side \(x\) from the corners of a square sheet. Fold up the sides to make an open box. Which cut size maximises its volume?`,
      t`\text{Sheet side}=${L}\,\mathrm{cm}`, numbers(x,[L/4,L/3,L/2],t`\mathrm{cm}`),
      "The height equals the cut size. The base loses two cut sizes in each dimension.",
      [t`The volume is \(V=x(${L}-2x)^2\) with \(0<x<${L/2}\).`,
       t`Applying the product rule gives \(V'=(${L}-2x)(${L}-6x)\). Only \(x=${x}\) is inside the allowed interval.`,
       t`The first factor stays positive while the second changes from positive to negative. The best cut is \(${x}\,\mathrm{cm}\).`]));
  }
  for (const [r,caps] of [[3,2],[5,2],[4,1],[6,1]]) {
    const volume = caps*r**3;
    const kind = caps===2 ? "closed" : "open at the top";
    geometry.push(question(t`A cylindrical can is ${kind}. For the specified volume, what radius \(r\) minimises the total material area? Ignore seams and thickness.`,
      t`V=${volume}\pi\,\mathrm{cm^3}`, numbers(r,[2*r,r/2,3*r,r+1],t`\mathrm{cm}`),
      "Express the height in terms of radius, and include only the circular faces present.",
      [t`From \(V=\pi r^2h\), the height is \(${volume}/r^2\). The surface area satisfies \(S/\pi=${term(caps,"r^2")}+${2*volume}/r\).`,
       t`For \(r>0\), solve \(S'/\pi=${2*caps}r-${2*volume}/r^2=0\). This gives \(r^3=${r**3}\).`,
       t`The derivative changes from negative to positive as \(r\) passes \(${r}\). The minimum occurs at \(r=${r}\,\mathrm{cm}\).`]));
  }
  for (const [m,c,a,b] of [[1,0,2,6],[-1,4,6,4],[2,1,4,4],[-2,3,1,11]]) {
    const u = m*m + 1, v = a+m*(b-c), x = v/u;
    geometry.push(question(t`Which x-coordinate on the line gives the point closest to \((${a},${b})\)?`,
      "y=" + sum(term(m,"x"),c), numbers(x,[a,b,-x,v,0]),
      "Minimising squared distance gives the same point and avoids differentiating a square root.",
      [t`The squared distance is \(D=(${offset("x",a)})^2+(${sum(term(m,"x"),c-b)})^2\).`,
       t`Set \(D'=${sum(term(2*u,"x"),-2*v)}=0\) to get \(x=${x}\). Since \(D''=${2*u}>0\) everywhere, this is the closest point.`]));
  }
  grade("Geometric optimisation", "Use a geometric constraint to optimise area, perimeter, volume or distance.",
    t`\text{Check the feasible domain and the sign of }f'`,geometry);


  const applied = [];
  for (const [item,a,b,unitCost,fixed] of [
    ["tickets",120,1,0,0], ["posters",200,2,0,0], ["hats",360,3,0,0], ["kits",500,5,0,0],
    ["mugs",160,1,40,600], ["notebooks",100,2,20,250], ["shirts",450,3,120,1800],
    ["bags",800,4,160,2500]
  ]) {
    const profit = unitCost > 0;
    const aim = profit ? "profit" : "revenue";
    const fn = profit ? "P" : "R";
    const x = (a-unitCost)/(2*b);
    const costs = profit ? t` Total cost \(C\) is also in rupees.` : "";
    const givens = t`p=${a}-${term(b,"x")}` + (profit ? t`,\quad C=${fixed}+${unitCost}x` : "");
    const choices = numbers(x,[a/(2*b),a/b,2*x,x/2,a-unitCost,a]);
    applied.push(question(t`A seller can sell \(x\) ${item} at a price \(p\) rupees each.${costs} How many ${item} should be sold to maximise ${aim} at a nonnegative price?`,
      givens, choices, profit ? "Multiply price by quantity and subtract total cost before differentiating."
        : "Multiply the unit price by the number sold. Check the price constraint.",
      [t`For \(0\le x\le ${a/b}\), use \(${fn}=${profit ? "xp-C" : "xp"}=${sum(term(-b,"x^2"),term(a-unitCost,"x"),-fixed)}\).`,
       t`Set \(${fn}'=${a-unitCost}-${2*b}x=0\). The solution \(x=${x}\) is an allowable whole number.`,
       t`Since \(${fn}''=${-2*b}<0\) throughout, selling \(${x}\) ${item} maximises ${aim}.`]));
  }
  for (const [item,fixed,base,b] of [
    ["badges",900,10,1], ["books",3200,80,2], ["frames",4800,100,3], ["tiles",10000,15,1]
  ]) {
    const x = Math.sqrt(fixed/b);
    applied.push(question(t`A workshop spends \(C\) rupees on a batch of \(x\) ${item}. What positive batch size minimises the average cost per item?`,
      `C=${fixed}+${base}x+${term(b,"x^2")}`, numbers(x,[fixed/b,x/2,x*2]),
      "Divide total cost by batch size before taking the derivative.",
      [t`Average cost is \(A=C/x=${fixed}/x+${base}+${term(b,"x")}\).`,
       t`Set \(A'=${b}-${fixed}/x^2=0\). The positive solution is \(x=${x}\).`,
       t`For positive sizes, \(A''=2(${fixed})/x^3>0\). The minimum is attained at exactly \(${x}\) ${item}.`]));
  }
  for (const [item,demand,fee,holding] of [
    ["boxes",1200,50,12],["cables",2400,100,12],["filters",900,60,30],["pens",2400,30,10]
  ]) {
    const a = demand*fee, b = holding/2;
    const x = Math.sqrt(a/b);
    applied.push(question(t`A store needs \(D\) ${item} per year. Each order costs \(F\) rupees. Holding one item for a year costs \(H\) rupees. If the average stock is half an order, which order size minimises annual ordering and holding costs?`,
      t`D=${demand},\quad F=${fee},\quad H=${holding}`, numbers(x,[demand/x,2*x,x/2,demand]),
      "Divide annual demand by the size of each order to count the orders.",
      [t`For order size \(x>0\), annual cost is \(C=FD/x+Hx/2=${a}/x+${term(b,"x")}\).`,
       t`Solve \(C'=${b}-${a}/x^2=0\) for the positive root \(x=${x}\).`,
       t`The derivative changes from negative to positive, so order \(${x}\) ${item} at a time. This gives \(${demand/x}\) orders per year.`]));
  }


  for (const [mode,a,b,lo,hi] of [
    ["van",250,5,30,90],["truck",320,8,45,80],["boat",90,3,10,25],["coach",360,4,50,80]
  ]) {
    const optimum = a/b;
    const key = Math.max(lo, Math.min(hi,optimum));
    const choices = numbers(key,[lo,hi,optimum,(lo+hi)/2,2*optimum],t`\mathrm{km/h}`);
    applied.push(question(t`A ${mode} travels at a constant speed \(v\) in km/h. The model gives the trip cost \(C\) in rupees. Which allowed speed minimises the cost?`,
      t`C=${a**2}/v+${b**2}v,\quad ${lo}\le v\le ${hi}`, choices,
      "Check whether the zero of the derivative lies in the allowed speed range.",
      [t`For \(v>0\), \(C'=${b**2}-${a**2}/v^2\). This is negative below \(${optimum}\) and positive above it.`,
       optimum < lo ? "Cost increases over the entire allowed range. Choose the lower endpoint."
         : optimum > hi ? "Cost decreases over the entire allowed range. Choose the upper endpoint."
         : "The change from decreasing to increasing occurs within the allowed range.",
       answer(choices,"The least costly speed is")]));
  }
  for (const [quantity,unit,amplitude,power,scale] of [
    ["The power output of a test motor","s",60,1,3],
    ["The number of visits per hour after an advert","h",200,1,6],
    ["The brightness of a pulse","ms",5,2,2],
    ["The rate of water entering a reservoir after rain","h",8,2,4]
  ]) {
    const x = power*scale;
    const extra = power === 2 ? "t" : "";
    const choices = numbers(x,[scale,2*scale,0,3*scale,4*scale],t`\mathrm{${unit}}`);
    applied.push(question(t`${quantity} follows this model. Time \(t\) is in ${unit}. When does the model reach its peak?`,
      t`f(t)=${amplitude}t${power===2 ? "^2" : ""}e^{-t/${scale}},\quad t\ge 0`, choices,
      "Differentiate the product and factor out the positive exponential.",
      [t`The product rule gives \(f'(t)=${amplitude}${extra}e^{-t/${scale}}(${power}-t/${scale})\).`,
       t`For \(t>0\), only the bracket determines the sign. It changes from positive to negative at \(t=${x}\).`,
       t`The initial value is zero and the model rises before declining. The peak occurs at \(t=${choices[0]}\).`]));
  }
  grade("Optimisation in context", "Model revenue, cost or output and find the best feasible choice.",
    t`\text{Check critical points and allowed endpoints.}`,applied);

  return grades;
})();
