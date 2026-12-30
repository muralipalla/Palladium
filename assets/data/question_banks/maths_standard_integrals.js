// Work on any connected open interval allowed by the stated real domain.
// C is arbitrary on that interval. Logarithms of expressions of either sign
// use absolute values. The quiz shuffles the choices, with the key first here.
(() => {
  'use strict';
  const t = String.raw;

  // Generic integrals for the grade catalogue. The first six and last
  // two forms take a > 0. The expanded quadratics have a nonzero leading term.
  const forms = [
    t`\int\frac{dx}{x^2+a^2}`,
    t`\int\frac{dx}{x^2-a^2}`,
    t`\int\frac{dx}{a^2-x^2}`,
    t`\int\frac{dx}{\sqrt{x^2+a^2}}`,
    t`\int\frac{dx}{\sqrt{x^2-a^2}}`,
    t`\int\frac{dx}{\sqrt{a^2-x^2}}`,
    t`\int\frac{dx}{ax^2+bx+c}`,
    t`\int\frac{dx}{\sqrt{ax^2+bx+c}}`,
    t`\int\frac{px+q}{ax^2+bx+c}\,dx`,
    t`\int\frac{px+q}{\sqrt{ax^2+bx+c}}\,dx`,
    t`\int\sqrt{a^2\pm x^2}\,dx`,
    t`\int\sqrt{x^2-a^2}\,dx`
  ];
  const bank = [];
  function grade(title, goal, rule, questions) {
    bank.push({id:'s'+(bank.length+1), title, goal, form:forms[bank.length], rule, questions});
  }
  function question(integrand, choices, hint, steps, extra={}) {
    const options = choices.map(s => s+'+C');
    return {
      instruction: 'Find the indefinite integral.',
      tex: t`\int ${integrand}\,dx`,
      options, hint,
      steps: [...steps,t`The antiderivative is \(${options[0]}\).`],
      ...extra
    };
  }

  const gcd = (a,b) => b ? gcd(b,a%b) : a;
  const frac = (a,b) => t`\frac{${a}}{${b}}`;
  const par = s => t`\left(${s}\right)`;
  const abs = s => t`\left|${s}\right|`;
  const logAbs = s => t`\ln${abs(s)}`;
  const root = s => t`\sqrt{${s}}`;
  function term(n,body='',d=1) {
    if (!n) return '0';
    const g = gcd(Math.abs(n),Math.abs(d));
    const a = Math.abs(n)/g, b = Math.abs(d)/g;
    const factor = b!==1 ? frac(a,b) : a===1 && body ? '' : String(a);
    return (n*d<0 ? '-' : '')+factor+body;
  }
  const join = (...parts) => parts.filter(s=>s!=='0').map((s,i)=>
    i && !s.startsWith('-') ? '+'+s : s).join('') || '0';
  const line = (m,b) => join(term(m,'x'),term(b));
  const square = u => (u==='x'||u==='u' ? u : par(u))+'^2';
  const scaledArg = (u,a) => a===1 ? u : frac(u,a);
  const inverse = (kind,u,a) => (kind==='P' ? t`\arctan` : t`\arcsin`)+par(scaledArg(u,a));

  // P = u² + a², D = u² − a², R = a² − u². Throughout, a,m > 0,
  // u = mx+b. The square-root variants use the positive real root.
  function quadratic(kind,u,a) {
    const v = square(u);
    return kind==='R' ? a*a+'-'+v : v+(kind==='P'?'+':'-')+a*a;
  }
  function domain(kind,radical,u,a) {
    if (kind==='P') return {};
    const comparison = radical ? (kind==='R' ? '<' : '>') : t`\ne `;
    return {domain:abs(u)+comparison+a};
  }
  const rules = {
    P: t`\int\frac{du}{u^2+a^2}=\frac1a\arctan\left(\frac ua\right)+C`,
    D: t`\int\frac{du}{u^2-a^2}=\frac1{2a}\ln\left|\frac{u-a}{u+a}\right|+C`,
    R: t`\int\frac{du}{a^2-u^2}=\frac1{2a}\ln\left|\frac{a+u}{a-u}\right|+C`,
    sqrtP: t`\int\frac{du}{\sqrt{u^2+a^2}}=\ln\left|u+\sqrt{u^2+a^2}\right|+C`,
    sqrtD: t`\int\frac{du}{\sqrt{u^2-a^2}}=\ln\left|u+\sqrt{u^2-a^2}\right|+C`,
    sqrtR: t`\int\frac{du}{\sqrt{a^2-u^2}}=\arcsin\left(\frac ua\right)+C`
  };
  const key = (kind,radical) => (radical?'sqrt':'')+kind;
  const withPositiveScale = rule => t`\begin{gathered}${rule}\\[2pt]a>0\end{gathered}`;

  // Primitive of 1/Q or 1/sqrt(Q) with respect to u. A divisor is
  // kept separate until it can be reduced with the outside coefficient.
  function primitive(kind,radical,a,m,b,u,Q) {
    if (radical) {
      if (kind==='R') return {body:inverse('R',u,a),divisor:1};
      return {body:logAbs(u+'+'+root(Q)),divisor:1};
    }
    if (kind==='P') return {body:inverse('P',u,a),divisor:a};
    let top, bottom;
    if (u==='u') {
      top = kind==='D' ? 'u-'+a : a+'+u';
      bottom = kind==='D' ? 'u+'+a : a+'-u';
    } else {
      top = line(m,b+(kind==='D'?-a:a));
      bottom = kind==='D' ? line(m,b+a) : line(-m,a-b);
    }
    return {body:logAbs(frac(top,bottom)),divisor:2*a};
  }
  function standardStep(kind,radical,a) {
    const Q = quadratic(kind,'u',a);
    const {body,divisor} = primitive(kind,radical,a,1,0,'u',Q);
    const denominator = radical ? root(Q) : Q;
    return t`A primitive of \(${frac(1,denominator)}\) in \(u\) is \(${term(1,body,divisor)}\).`;
  }
  function choices(kind,radical,a,m,b,u,Q,k,d) {
    const {body,divisor} = primitive(kind,radical,a,m,b,u,Q);
    const denominator = divisor*d;
    const result = term(k,body,denominator);
    // Sign reversal, missed scale, and a nearby but different formula.
    const multiplier = radical ? (m===1?2:m) : (kind==='P' && a>1 ? a : 2);
    let wrong;
    if (radical && kind==='R') wrong = inverse('P',u,a);
    else if (!radical && kind==='P') wrong = inverse('P',u,a===1?2:a*a);
    else wrong = logAbs(radical ? root(Q) : Q);
    return [result,term(-k,body,denominator),term(k*multiplier,body,denominator),term(k,wrong,denominator)];
  }

  // Each row gives a, m, b and numerator k. The initial rows in the
  // arctangent and arcsine sets differ from the earlier inverse-trig bank.
  const initial = [
    [1,1,0,1],[2,1,0,1],[3,1,0,1],[4,1,0,1],
    [5,1,0,3],[2,1,0,5],[3,1,0,-2],[6,1,0,4]
  ];
  const newInverse = [
    [3,1,0,1],[4,1,0,1],[5,1,0,1],[6,1,0,1],
    [2,1,0,3],[1,1,0,2],[7,1,0,-2],[8,1,0,4]
  ];
  const scaled = [
    [3,2,0,1],[2,3,0,5],[5,2,0,3],[1,4,0,1],
    [4,3,0,2],[7,2,0,-3],[3,5,0,4],[5,4,0,-2],
    [2,1,1,1],[3,1,-2,2],[4,1,3,-1],[1,1,-4,3],
    [3,2,1,1],[5,2,-3,4],[2,3,4,5],[4,3,-1,-2]
  ];
  const hints = {
    P: 'A sum of two squares calls for inverse tangent. Divide by the positive square root of the constant.',
    D: 'Factor the difference of squares. In the log ratio, the factor with the minus sign goes on top.',
    R: 'Keep the constant square first. The factors are a plus the variable and a minus the variable.',
    sqrtP: 'With a sum under the root, try the logarithm of the variable plus the root.',
    sqrtD: 'Use a logarithm with absolute values so that the formula also works on the negative branch.',
    sqrtR: 'A constant square minus a variable square under the root gives inverse sine. Normalise its argument.'
  };
  function direct(kind,radical) {
    const trig = (!radical && kind==='P') || (radical && kind==='R');
    return [...(trig?newInverse:initial),...scaled].map(([a,m,b,k]) => {
      const u = line(m,b);
      const Q = quadratic(kind,u,a);
      const denominator = radical ? root(Q) : Q;
      const steps = [
        t`Match \(u=${u}\) and \(a=${a}\). Since \(du=${term(m,'dx')}\), the outside factor is \(${term(k,'',m)}\).`,
        standardStep(kind,radical,a),
        t`Multiply by \(${term(k,'',m)}\) and put \(u=${u}\) back.`
      ];
      const hint = hints[key(kind,radical)]+(m>1 ? ' Account for the slope of the linear expression.' : '');
      const abbreviate = radical && kind!=='R' && (m>1 || b!==0);
      const extra = domain(kind,radical,u,a);
      if (abbreviate) extra.instruction = t`Find the indefinite integral. Write \(Q=${Q}\).`;
      return question(frac(k,denominator),choices(kind,radical,a,m,b,u,abbreviate?'Q':Q,k,m),
        hint,steps,extra);
    });
  }
  grade('Sum of squares','Recognise the inverse tangent form and scale its argument.',
    withPositiveScale(rules.P),direct('P',false));
  grade('Square minus a constant','Use a logarithm of a ratio for a variable square minus a positive constant.',
    withPositiveScale(rules.D),direct('D',false));
  grade('Constant minus a square','Keep the sign of the logarithm when the order of the squares is reversed.',
    withPositiveScale(rules.R),direct('R',false));
  grade('Reciprocal roots of sums','Integrate the reciprocal of a square root containing a sum of squares.',
    withPositiveScale(rules.sqrtP),direct('P',true));
  grade('Reciprocal roots of differences','Handle both real branches of a reciprocal root using a logarithm.',
    withPositiveScale(rules.sqrtD),direct('D',true));
  grade('The arcsine form','Scale a reciprocal root to the standard inverse sine integral.',
    withPositiveScale(rules.sqrtR),direct('R',true));

  // Q = h(±(mx+b)² ± a²). Show Q expanded in the integral, so the
  // learner has to find the square. In grades 7 and 8 the final parameter
  // is h for a rational denominator and sqrt(h) for a radical.
  function expanded(kind,a,m,b,h=1) {
    const sign = kind==='R'?-1:1;
    const A = sign*h*m*m;
    const B = sign*2*h*m*b;
    const C = sign*h*b*b+(kind==='D'?-1:1)*h*a*a;
    return {A,B,C,tex:join(term(A,'x^2'),line(B,C))};
  }
  function aboutQ(Q,kind,radical) {
    const instruction = t`Find the indefinite integral. Write \(Q=${Q}\).`;
    if (kind==='P') return {instruction};
    return {instruction,domain:radical ? 'Q>0' : t`Q\ne 0`};
  }
  const completion = t`Ax^2+Bx+D=A\left(x+\frac{B}{2A}\right)^2+D-\frac{B^2}{4A}`;
  function complete(radical) {
    return [
      ['P',1,1,1,1], ['P',2,1,-1,1], ['P',3,1,2,2], ['P',2,1,-3,3],
      ['D',1,1,2,1], ['D',2,1,-3,1], ['D',3,1,-1,2], ['D',4,1,2,3],
      ['R',2,1,-1,1], ['R',3,1,1,1], ['R',4,1,-2,2], ['R',3,1,4,3],
      ['P',1,2,3,1], ['D',2,2,-1,3], ['R',3,2,2,4],
      ['P',2,3,-1,-2], ['D',1,3,2,4], ['R',4,3,-2,-1],
      ['P',3,1,-4,1,2], ['D',2,1,3,3,2], ['R',2,1,-3,5,2],
      ['P',2,2,1,3,3], ['D',3,2,-2,-1,2], ['R',2,3,1,4,2]
    ].map(([kind,a,m,b,k,scale=1]) => {
      const h = radical ? scale*scale : scale;
      const {B,C,tex:Q} = expanded(kind,a,m,b,h);
      const leading = kind==='R' ? -h : h;
      const u = line(m,b);
      const core = quadratic(kind,u,a);
      const factored = h===1 ? core : term(h,par(core));
      const reduced = quadratic(kind,'u',a);
      const divisor = scale*m;
      const transformed = term(k,t`\int ${frac('du',radical?root(reduced):reduced)}`,divisor);
      const steps = [
        t`Start with \(${term(leading,par(term(m,'x')+'+p')+'^2')}\). Match the linear coefficient to get \(${term(2*leading*m,'p')}=${B}\), so \(p=${b}\).`,
        t`The square contributes \(${leading*b*b}\) to the constant term \(${C}\). The remainder is \(${C-leading*b*b}\), giving \(Q=${factored}\).`,
        t`Put \(u=${u}\), so \(du=${term(m,'dx')}\). ${radical && scale>1 ? t`Take \(\sqrt{${h}}=${scale}\) outside the root. ` : ''}The integral becomes \(${transformed}\).`,
        standardStep(kind,radical,a),
        t`Apply the factor \(${term(k,'',divisor)}\) and restore \(u=${u}\).`
      ];
      const inAnswers = radical && kind!=='R' && scale>1 ? frac('Q',h) : 'Q';
      return question(frac(k,radical?root(Q):Q),
        choices(kind,radical,a,m,b,u,inAnswers,k,divisor),
        'Form a square that accounts for both the quadratic and the linear term. Use the remaining constant to pick the standard integral.',
        steps,aboutQ(Q,kind,radical));
    });
  }
  grade('Complete the square','Convert a quadratic denominator into a sum or difference of two squares.',
    completion,complete(false));
  grade('Complete the square under a root','Rewrite the radicand and account for any factor taken outside the root.',
    completion,complete(true));

  // Begin with the desired multiple n/d of Q' and a nonzero remainder r.
  // Reconstruct the linear numerator so that both parts are needed.
  const splits = [
    ['P',1,1,0,1,1,1], ['P',2,1,0,1,2,3], ['D',3,1,0,1,1,-2], ['R',2,1,0,1,2,5],
    ['P',1,1,1,1,1,3], ['P',2,1,-1,1,2,-2], ['D',1,1,3,1,1,1], ['D',2,1,-1,1,2,4],
    ['R',3,1,1,1,1,3], ['R',4,1,-2,1,2,1], ['P',3,1,2,-1,2,1], ['D',4,1,1,-1,1,5],
    ['P',2,2,1,1,2,1], ['D',3,2,-1,1,2,-3], ['R',1,2,2,1,2,1], ['P',1,2,-3,1,4,2],
    ['D',2,2,3,1,4,-1], ['R',3,2,-2,1,4,4], ['P',4,3,1,1,6,3], ['D',1,3,-2,1,6,-2],
    ['R',2,3,1,-1,3,1], ['D',3,2,1,-3,4,2], ['P',2,3,-1,5,6,3], ['R',5,3,-2,2,3,-5]
  ];
  function splitNumerator(radical) {
    return splits.map(([kind,a,m,b,n,d,r]) => {
      const {A,B,tex:Q} = expanded(kind,a,m,b);
      const u = line(m,b);
      const numerator = line(2*A*n/d,B*n/d+r);
      const derivative = line(2*A,B);
      const decomposition = join(term(n,"Q'",d),term(r));
      const {body,divisor} = primitive(kind,radical,a,m,b,u,'Q');
      const part = radical ? root('Q') : logAbs('Q');
      const first = (sign=1) => term(sign*(radical?2:1)*n,part,d);
      const second = (sign=1) => term(sign*r,body,m*divisor);
      const options = [join(first(),second()),join(first(),second(-1)),first(),join(first(-1),second())];
      const steps = [
        t`Differentiate the quadratic to get \(Q'=${derivative}\). Match coefficients of \(x\), giving \(${numerator}=${decomposition}\).`,
        t`The derivative part integrates to \(${first()}\) because a primitive of \(${frac("Q'",radical?root('Q'):'Q')}\) is \(${radical?'2'+root('Q'):logAbs('Q')}\).`,
        t`For the remainder, write \(Q=${quadratic(kind,u,a)}\). Set \(u=${u}\) and use \(dx=${term(1,'du',m)}\).`,
        standardStep(kind,radical,a),
        t`Multiply this primitive by \(${term(r,'',m)}\), restore \(x\) and add the two parts.`
      ];
      return question(frac(numerator,radical?root(Q):Q),options,
        'Differentiate Q. Express the numerator as a multiple of that derivative plus a constant. Integrate each part separately.',
        steps,aboutQ(Q,kind,radical));
    });
  }
  grade('Split a linear numerator','Separate a logarithmic derivative from the remaining quadratic integral.',
    t`\int\frac{kQ'+r}{Q}\,dx=k\ln|Q|+r\int\frac{dx}{Q}`,splitNumerator(false));
  grade('Split a numerator over a root','Separate the derivative of a square root from a reciprocal-root integral.',
    t`\int\frac{kQ'+r}{\sqrt{Q}}\,dx=2k\sqrt{Q}+r\int\frac{dx}{\sqrt{Q}}`,splitNumerator(true));

  // A common identity follows from parts: uR' = R ± a²/R, with the
  // sign determined by the constant term inside the root.
  function rootIntegral(kind,a,m,b,k) {
    const linearU = line(m,b);
    const u = linearU==='x' ? 'x' : 'u';
    const radicand = quadratic(kind,linearU,a);
    const R = root(radicand);
    const notation = root(quadratic(kind,u,a));
    const instruction = u==='x' ? t`Find the indefinite integral. Write \(R=${notation}\).`
      : t`Find the indefinite integral. Write \(u=${linearU}\) and \(R=${notation}\).`;
    const sign = kind==='D' ? -1 : 1;
    const base = kind==='R' ? inverse('R',u,a) : logAbs(u+'+R');
    const product = u+'R';
    const combine = (s,n) => term(n,par(join(product,term(s*a*a,base))),2*m);
    const options = [combine(sign,k),combine(-sign,k),term(k,product,2*m),combine(sign,2*k)];
    const coefficient = a*a===1 ? '' : a*a;
    const J = t`\int R\,d${u}`;
    const K = t`\int ${frac('d'+u,'R')}`;
    const correction = (sign===1 ? '+' : '-')+coefficient+K;
    const steps = [
      t`Since \(R^2=${quadratic(kind,u,a)}\), differentiation gives \(${u}R'=R${sign===1?'-':'+'}${frac(a*a,'R')}\), where the derivative is with respect to \(${u}\).`,
      t`Integrate by parts with \(R\) and \(d${u}\). Moving the repeated integral to the left gives \(2${J}=${product}${correction}\).`,
      t`A primitive of \(1/R\) is \(${base}\). Substitute it into the identity.`,
      t`The original integral is \(${term(k,J,m)}\), so multiply the right side by \(${term(k,'',2*m)}\).`
    ];
    const standardRoot = kind==='R' ? 'a^2-u^2' : kind==='P' ? 'u^2+a^2' : 'u^2-a^2';
    const standardPrimitive = kind==='R' ? t`\arcsin\left(\frac ua\right)` : logAbs('u+R');
    const rule = t`\begin{aligned}R&=\sqrt{${standardRoot}},\quad a>0\\[3pt]2\int R\,du&=uR${sign===1?'+':'-'}a^2${standardPrimitive}+C\end{aligned}`;
    return question(term(k,R),options,
      'Use integration by parts on the root. Rewrite the square of the variable in terms of the radicand to recover the original integral.',
      steps,{instruction,rule,...domain(kind,true,linearU,a)});
  }
  const mixedRoots = [
    [1,1,0,1],[2,1,0,1],[3,1,0,2],[4,1,0,-1],
    [1,2,0,1],[3,2,0,2],[2,3,0,5],[5,4,0,-3],
    [2,1,-1,1],[4,1,3,2],[3,2,1,3],[2,3,-2,-1]
  ].flatMap(row => ['P','R'].map(kind=>rootIntegral(kind,...row)));
  grade('Roots of a constant plus or minus a square','Choose a logarithm for a sum of squares and inverse sine for a constant minus a square.',
    t`2\int R\,du=uR+a^2\int\frac{du}{R}`,mixedRoots);
  const outsideRoots = [
    [1,1,0,1],[2,1,0,1],[3,1,0,1],[4,1,0,1],
    [5,1,0,2],[2,1,0,3],[3,1,0,-4],[6,1,0,5],
    [1,2,0,1],[3,2,0,1],[2,3,0,1],[5,2,0,2],
    [4,3,0,5],[7,2,0,-1],[3,5,0,2],[5,4,0,-3],
    [2,1,1,1],[3,1,-1,2],[4,1,2,-1],[1,1,-2,3],
    [3,2,1,1],[5,2,-3,4],[2,3,4,5],[4,3,-1,-2]
  ].map(row=>rootIntegral('D',...row));
  grade('Roots of a difference','Subtract the logarithmic term for a variable square minus a positive constant.',
    t`2\int R\,du=uR-a^2\int\frac{du}{R}`,outsideRoots);

  window.CalculusStandardIntegrals = bank;
})();
