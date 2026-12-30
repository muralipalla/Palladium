// Each grade is ordered from introductory examples to more involved ones.
// The quiz shuffles choices. Keep the correct primitive first in this file.
(() => {
  'use strict';

  const t = String.raw;
  const bank = [];
  function grade(title, goal, rule, questions) {
    bank.push({ id: 'i' + (bank.length + 1), title, goal, rule, questions });
  }

  function question(tex, primitives, hint, steps, domain, rule) {
    const options = primitives.map(f => f + '+C');
    return { tex, options, hint, rule, steps: [...steps, t`The antiderivative is \(${options[0]}\).`],
      ...(domain ? { domain } : {}) };
  }

  // Keep rational coefficients reduced and put the sign outside the fraction.
  const gcd = (a, b) => b ? gcd(b, a % b) : a;
  function term(n, body = '', d = 1) {
    if (!n) return '0';
    const sign = n * d < 0 ? '-' : '';
    const divisor = gcd(Math.abs(n), Math.abs(d));
    const top = Math.abs(n) / divisor;
    const bottom = Math.abs(d) / divisor;
    const number = top === 1 && body ? '' : String(top);
    // Separate numerical bases (4 times 5^x is not 45^x) and mixed fractions.
    const product = (number || bottom !== 1) && /^(?:\d|\\frac)/.test(body) ? '\\cdot ' : '';
    if (bottom === 1) return sign + number + product + body;
    return sign + t`\frac{${top}}{${bottom}}` + product + body;
  }

  const join = (...terms) => terms.filter(s => s !== '0').map((s, i) =>
    i && !s.startsWith('-') ? '+' + s : s).join('') || '0';
  const pow = (base, n, d = 1) => !n ? '' : n === d ? base : t`${base}^{${term(n, '', d)}}`;
  const xpow = (n, d) => pow('x', n, d);
  const linear = (a, b) => join(term(a, 'x'), term(b));
  const par = s => t`\left(${s}\right)`;
  const frac = (p, q) => t`\frac{${p}}{${q}}`;
  const logAbs = s => t`\ln\left|${s}\right|`;
  const trig = (f, arg) => '\\' + f + ' ' + (arg === 'x' ? 'x' : par(arg));
  const nonzero = s => t`${s}\ne 0`;

  grade('The power rule', 'Raise the exponent of a monomial by one and divide by the new exponent.',
    t`\int kx^n\,dx=\frac{k}{n+1}x^{n+1}+C,\quad n\ne-1`, [
      [1,0], [5,0], [-3,0], [1,1], [2,1], [7,1], [-5,1], [1,2],
      [3,2], [5,2], [-6,2], [1,3], [8,3], [-3,3], [10,4], [7,4],
      [2,5], [-9,5], [3,6], [-8,7], [12,8], [5,9], [-4,11], [6,14]
    ].map(([k,n]) => {
      const tex = term(k, xpow(n));
      if (!n) return question(tex, [term(k,'x'), term(k,'x^2'), term(-k,'x'), term(k,'x^2',2)],
        'Which function has this constant slope?', [
          t`A constant can be written as \(${k}\cdot x^0\).`,
          t`Raise the exponent to \(1\) and divide the coefficient by \(1\).`
        ]);
      return question(tex, [
        term(k, xpow(n+1), n+1), term(k, xpow(n+1)), term(k, xpow(n), n+1),
        n === 1 ? term(k, 'x^3', 3) : term(k, xpow(n+1), n)
      ], 'Increase the exponent before dividing the coefficient.', [
        t`The new exponent is \(${n}+1=${n+1}\).`,
        t`Divide the original coefficient by this new exponent to get \(${term(k,'',n+1)}\).`
      ]);
    }));

  grade('Reciprocals and roots', 'Rewrite a root or reciprocal as a power before integrating.',
    t`\sqrt[q]{x^p}=x^{p/q},\qquad \frac{1}{x^r}=x^{-r}`, [
      [1,-2,1], [2,-3,1], [-3,-4,1], [5,-6,1], [-2,-5,1], [7,-3,1],
      [1,1,2], [3,1,2], [-4,1,3], [5,1,4], [1,3,2], [-2,2,3],
      [1,-1,2], [-5,-1,2], [2,-1,3], [4,-1,4], [5,-2,3], [-3,-3,4],
      [3,5,2], [-2,4,3], [4,3,5], [2,-3,2], [-7,-4,3], [6,-5,4]
    ].map(([k,n,d]) => {
      const power = xpow(Math.abs(n));
      const root = d === 1 ? power : d === 2 ? t`\sqrt{${power}}` : t`\sqrt[${d}]{${power}}`;
      const tex = n < 0 ? term(k < 0 ? -1 : 1, frac(Math.abs(k),root)) : term(k,root);
      const p = n+d;
      return question(tex, [
        term(k*d,xpow(p,d),p), term(k,xpow(p,d)),
        term(k*d,xpow(p,d),n), term(k*d,xpow(n,d),p)
      ], 'Use a negative exponent for a reciprocal and a fractional exponent for a root.', [
        t`Rewrite the integrand as \(${term(k,xpow(n,d))}\).`,
        t`The new exponent is \(${term(n,'',d)}+1=${term(p,'',d)}\). Divide \(${k}\) by this exponent to get \(${term(k*d,'',p)}\).`
      ], d === 1 ? nonzero('x') : 'x>0');
    }));

  // Each row gives the nonzero (coefficient, exponent) pairs of a polynomial.
  grade('Polynomial sums', 'Integrate each term separately, keeping its sign.',
    t`\int (ax^m+bx^n)\,dx=\frac{ax^{m+1}}{m+1}+\frac{bx^{n+1}}{n+1}+C`, [
      [[2,1],[3,0]], [[3,1],[-4,0]], [[-1,1],[5,0]], [[3,2],[2,1]],
      [[6,2],[-1,0]], [[1,3],[-3,1]], [[-4,3],[8,2]], [[5,4],[-7,1]],
      [[1,2],[1,1],[1,0]], [[2,2],[-3,1],[4,0]], [[-6,2],[2,1],[-3,0]], [[3,3],[5,2],[-2,0]],
      [[8,3],[-6,2],[7,1]], [[4,3],[-7,1],[2,0]], [[1,4],[-3,2],[6,0]], [[-10,4],[4,3],[-8,1]],
      [[9,5],[-3,2],[2,0]], [[4,6],[1,4],[-5,1]], [[-7,6],[-1,3],[5,2]], [[2,7],[-9,5],[4,3]],
      [[1,3],[-2,2],[3,1],[-4,0]], [[5,4],[-8,3],[6,2],[-1,0]],
      [[-6,5],[7,4],[-4,1],[3,0]], [[9,8],[-3,5],[1,2],[-2,0]]
    ].map(row => {
      const parts = row.map(([k,n]) => term(k,xpow(n)));
      const primitives = row.map(([k,n]) => term(k,xpow(n+1),n+1));
      const [a,m] = row[0];
      const [b,n] = row[1];
      return question(join(...parts), [join(...primitives),
        join(term(a,xpow(m+1)), ...primitives.slice(1)),
        join(primitives[0],term(-b,xpow(n+1),n+1),...primitives.slice(2)),
        join(...primitives.slice(0,-1), parts.at(-1))
      ], 'Split the polynomial into signed terms. Add a single integration constant at the end.', [
        t`Apply the power rule separately to each term. One primitive of \(${parts[0]}\) is \(${primitives[0]}\).`,
        t`The remaining terms give \(${join(...primitives.slice(1))}\). Combine the results.`
      ]);
    }));

  grade('Exponential functions', 'Account for the base and the slope of the exponent.',
    t`\int a^{mx}\,dx=\frac{a^{mx}}{m\ln a}+C,\quad a>0,\ a\ne1,\ m\ne0`, [
      [1,'e',1], [3,'e',1], [-2,'e',1], [1,'e',2], [5,'e',3], [1,'e',-1],
      [-3,'e',2], [4,'e',-2], [2,'e',5], [-7,'e',-3],
      [1,2,1], [1,3,1], [1,10,1], [4,5,1], [-2,7,1], [3,2,1],
      [1,2,2], [2,3,2], [3,5,-1], [-2,10,3], [4,7,-2], [-6,2,-3], [5,3,4], [-3,4,5]
    ].map(([k,a,m]) => {
      const exp = t`${a}^{${term(m,'x')}}`;
      const tex = term(k,exp);
      if (a === 'e') {
        const errors = m === 1 ? [term(-k,exp),term(k,'x'+exp),term(k,exp,2)]
          : [tex,term(k,exp,m === -1 ? 2 : -m),term(k,'x'+exp,m)];
        return question(tex, [term(k,exp,m), ...errors],
          'Differentiate the exponent. The antiderivative must cancel that factor.', [
            t`Differentiating \(${exp}\) gives \(${term(m,exp)}\).`,
            m === 1 ? t`The exponential is its own derivative, so keep the coefficient \(${k}\).`
              : t`Divide the coefficient \(${k}\) by \(${m}\), giving \(${term(k,'',m)}\).`
          ]);
      }
      const log = t`\ln ${a}`;
      const base = frac(exp,log);
      return question(tex, [term(k,base,m), term(k,exp,m), term(k,exp + t`\,` + log,m),
        Math.abs(m) === 1 ? term(-k,base,m) : term(k,base)
      ], 'A base other than e introduces a natural logarithm when differentiated.', [
        t`Differentiating \(${exp}\) introduces a factor of \(${term(m,log)}\).`,
        t`Divide by this factor. The numerical coefficient becomes \(${term(k,'',m)}\).`
      ]);
    }));

  // Integrand, primitive up to sign, sign, and a commonly confused function.
  const standard = [
    [t`\sin x`, t`\cos x`, -1, t`\sin x`],
    [t`\cos x`, t`\sin x`, 1, t`\cos x`],
    [t`\sec^2 x`, t`\tan x`, 1, t`\cot x`, t`\cos x`],
    [t`\csc^2 x`, t`\cot x`, -1, t`\tan x`, t`\sin x`],
    [t`\sec x\tan x`, t`\sec x`, 1, t`\tan x`, t`\cos x`],
    [t`\csc x\cot x`, t`\csc x`, -1, t`\cot x`, t`\sin x`],
    [t`\tan x`, logAbs(t`\cos x`), -1, t`\sec^2 x`, t`\cos x`],
    [t`\cot x`, logAbs(t`\sin x`), 1, t`\csc^2 x`, t`\sin x`]
  ];
  grade('Standard trigonometric forms', 'Recognise a trigonometric derivative in reverse and check its sign.',
    t`\int\sin x\,dx=-\cos x+C,\quad\int\cos x\,dx=\sin x+C`,
    [1, 2, -3].flatMap((factor,r) => standard.map(([f,g,sign,other,restriction],j) => {
      const k = r ? factor * (1 + j % 3) : 1;
      return question(term(k,f), [term(k*sign,g),term(-k*sign,g),term(k,other),term(-k,other)],
        j < 6 ? 'Look for a function whose derivative has this exact form, up to sign.'
          : 'Write the ratio using sine and cosine. Compare the numerator with the derivative of the denominator.', [
          t`Recall that \(\frac{d}{dx}${par(g)}=${term(sign,f)}\).`,
          t`To match the integrand, multiply \(${g}\) by \(${k*sign}\).`
        ], restriction && nonzero(restriction), t`\int ${f}\,dx=${term(sign,g)}+C`);
    })));

  grade('Linear substitution', 'Undo a linear inner function by dividing by its slope.',
    t`u=ax+b,\qquad dx=\frac{du}{a},\quad a\ne0`, [
      [2,1,2], [3,-2,3], [5,4,4], [-2,7,3], [4,-1,5], [-3,-1,6],
      [3,1,-2], [-4,3,-3], [2,5,-4], [-2,1,-5], [3,2,'root'], [-5,3,'root'],
      [2,3,'sin'], [3,-4,'cos'], [-4,1,'sin'], [-2,3,'cos'], [5,-1,'sin'], [6,2,'cos'],
      [2,-1,'exp'], [-3,4,'exp'], [4,5,'exp'], [-5,-2,'exp'], [3,-2,'sec'], [-2,5,'sec']
    ].map(([a,b,kind]) => {
      const u = linear(a,b);
      const y = par(u);
      let tex, primitive, factor = 1, divisor = 1, domain;
      if (typeof kind === 'number') {
        tex = pow(y,kind);
        primitive = pow(y,kind+1);
        divisor = kind+1;
        if (kind < 0) domain = nonzero(u);
      } else if (kind === 'root') {
        tex = t`\sqrt{${u}}`;
        primitive = pow(y,3,2);
        factor = 2;
        divisor = 3;
        domain = u + '>0';
      } else if (kind === 'sec') {
        tex = t`\sec^2${y}`;
        primitive = trig('tan',u);
        domain = nonzero(trig('cos',u));
      } else if (kind === 'exp') {
        tex = primitive = t`e^{${u}}`;
      } else {
        tex = trig(kind,u);
        primitive = trig(kind === 'sin' ? 'cos' : 'sin',u);
        factor = kind === 'sin' ? -1 : 1;
      }
      const inU = s => s.replace(y,'u').replace(u,'u');
      return question(tex, [term(factor,primitive,a*divisor),term(factor,primitive,divisor),
        term(-factor,primitive,a*divisor),term(a*factor,primitive,divisor)
      ], 'Name the entire linear expression u. Express dx in terms of du before integrating.', [
        t`Put \(u=${u}\), so \(du=${a}\,dx\) and \(dx=${term(1,'du',a)}\).`,
        t`One primitive of \(${inU(tex)}\) in \(u\) is \(${term(factor,inU(primitive),divisor)}\). Multiply by \(${term(1,'',a)}\) and restore \(x\).`
      ], domain);
    }));

  // Each row specifies f, its derivative (coefficient and body), and the numerator coefficient.
  grade('The logarithmic form', 'Match a numerator with the derivative of its denominator.',
    t`\int\frac{f'(x)}{f(x)}\,dx=\ln|f(x)|+C,\qquad f(x)\ne0`, [
      ['x',1,'',1], ['x',1,'',-3], ['x+4',1,'',2], ['x-5',1,'',1],
      ['2x+1',2,'',1], ['3x-7',3,'',6], ['5-2x',-2,'',4], ['1-4x',-4,'',-1],
      ['x^2+1',2,'x',2], ['x^2-9',2,'x',1], ['3x^2+2',6,'x',4], ['5-x^2',-2,'x',3],
      ['x^3+2',3,'x^2',6], ['4-x^3',-3,'x^2',1], ['2x^4-1',8,'x^3',-4], ['x^5+5',5,'x^4',3],
      [t`1+\sin x`,1,t`\cos x`,1], [t`3+\cos x`,-1,t`\sin x`,2],
      [t`2-\sin x`,-1,t`\cos x`,3], [t`1-\cos x`,1,t`\sin x`,-2],
      ['e^x+1',1,'e^x',1], ['3-e^x',-1,'e^x',5], ['1+e^{2x}',2,'e^{2x}',3], ['e^{3x}-2',3,'e^{3x}',-1]
    ].map(([u,a,body,k]) => {
      const numerator = term(k,body);
      const primitive = logAbs(u);
      const inverse = frac(1,u);
      return question(frac(numerator,u), [term(k,primitive,a),term(-k,primitive,a),
        term(k,inverse,a),Math.abs(a) === 1 ? term(-k,inverse,a) : term(k,primitive)
      ], 'Differentiate the denominator and compare the result with the numerator, including its sign.', [
        t`Set \(u=${u}\). Then \(du=${term(a,body + t`\,dx`)}\).`,
        t`The integral becomes \(${term(k,t`\int\frac{du}{u}`,a)}\). Use \(\ln|u|\) and substitute back.`
      ], nonzero(u));
    }));

  // Outer functions and one primitive, determined before restoring the inner function.
  function outer(kind, u) {
    if (kind === 'sin') return [trig('sin',u),trig('cos',u),-1,1];
    if (kind === 'cos') return [trig('cos',u),trig('sin',u),1,1];
    if (kind === 'exp') return [t`e^{${u}}`,t`e^{${u}}`,1,1];
    const base = u === 'u' ? 'u' : par(u);
    if (kind === 'root') return [t`\sqrt{${u}}`,pow(base,3,2),2,3];
    return [pow(base,kind),pow(base,kind+1),1,kind+1];
  }

  grade('Nonlinear substitution', 'Find the inner function whose derivative is already a factor.',
    t`\int f(g(x))g'(x)\,dx=\int f(u)\,du,\qquad u=g(x)`, [
      ['x^2+1',2,'x',2,3], ['x^2-3',2,'x',1,4], ['x^3+1',3,'x^2',6,2],
      ['2x^2+5',4,'x',3,5], ['1-x^3',-3,'x^2',2,7], ['4-x^2',-2,'x',5,3],
      ['x^2+2',2,'x',4,'root'], ['1+x^4',4,'x^3',1,'root'], ['x^2+7',2,'x',-3,'root'],
      ['x^2',2,'x',2,'exp'], ['3x^2',6,'x',1,'exp'], ['-x^2',-2,'x',3,'exp'],
      ['x^3+2',3,'x^2',1,'exp'], ['4-x^4',-4,'x^3',2,'exp'],
      ['x^2',2,'x',1,'sin'], ['x^2',2,'x',4,'cos'], ['2x^3',6,'x^2',3,'sin'],
      ['1-x^3',-3,'x^2',1,'cos'], ['x^4+2',4,'x^3',5,'sin'], ['x^5',5,'x^4',2,'cos'],
      [t`\sin x`,1,t`\cos x`,1,3], [t`\cos x`,-1,t`\sin x`,4,5],
      [t`\sin x`,1,t`\cos x`,3,'exp'], [t`\cos x`,-1,t`\sin x`,2,'exp']
    ].map(([u,a,body,k,kind]) => {
      const [f,g,p,q] = outer(kind,u);
      const [fu,gu] = outer(kind,'u');
      return question(term(k,body) + t`\,` + f,
        [term(k*p,g,a*q),term(-k*p,g,a*q),
          term(k*p,g,Math.abs(a) === 1 ? 2*q : q),
          term(k*p,g,Math.abs(a) === 1 ? -2*q : -q)],
        'Look for a composite function multiplied by a constant times its inner derivative.', [
          t`Set \(u=${u}\). Then \(du=${term(a,body)}\,dx\), so \(${term(k,body)}\,dx=${term(k,'du',a)}\).`,
          t`The integral is \(${term(k,t`\int ${fu}\,du`,a)}\). One primitive of \(${fu}\) is \(${term(p,gu,q)}\). Now replace \(u\).`
        ]);
    }));

  grade('Inverse trigonometric forms', 'Distinguish the square-root form of arcsine from the quadratic form of arctangent.',
    t`\begin{aligned}\int\frac{du}{\sqrt{1-u^2}}&=\arcsin u+C\\[4pt]\int\frac{du}{1+u^2}&=\arctan u+C\end{aligned}`,
    [[1,1,1],[2,1,1],[3,1,2],[5,1,-3],[4,1,4],[7,1,3],[1,2,1],[1,3,-2],
      [2,3,1],[3,2,4],[5,3,-2],[4,5,3]].flatMap(([a,m,k]) => [true,false].map(sine => {
      const z = term(m,'x',a);
      const polynomial = join(term(a*a),term((sine ? -1 : 1)*m*m,'x^2'));
      const denominator = sine ? t`\sqrt{${polynomial}}` : polynomial;
      const primitive = trig(sine ? 'arcsin' : 'arctan', z);
      const other = trig(sine ? 'arctan' : 'arcsin', z);
      const d = sine ? m : a*m;
      const standardForm = sine ? t`\frac{du}{\sqrt{1-u^2}}` : t`\frac{du}{1+u^2}`;
      return question(frac(k,denominator), [
        term(k,primitive,d),term(-k,primitive,d),term(k,other,d),
        d === 1 ? term(-k,other,d) : term(k,primitive)
      ], 'Scale x until the denominator contains one plus or minus the square of a new variable.', [
        t`With \(u=${z}\), we have \(dx=${term(a,'du',m)}\). The denominator is \(${sine ? term(a,t`\sqrt{1-u^2}`) : term(a*a,'(1+u^2)')}\).`,
        t`This gives \(${term(k,t`\int ${standardForm}`,d)}\). Use the ${sine ? 'arcsine' : 'arctangent'} formula and replace \(u\).`
      ], sine ? t`|x|<${term(a,'',m)}` : undefined);
    })));

  // A pair of terms after a trigonometric identity. Each wrong choice
  // reverses one or both signs in the resulting primitive.
  const identityQuestions = [];
  function identity(tex, rewrite, first, second, hint, domain) {
    const negate = s => s.startsWith('-') ? s.slice(1) : '-' + s;
    const choices = [join(first,second),join(first,negate(second)),
      join(negate(first),second),join(negate(first),negate(second))];
    identityQuestions.push(question(tex,choices,hint,[
      t`Rewrite the integrand as \(${rewrite}\).`,
      t`Integrate term by term, dividing by the slope of each angle. The two terms give \(${first}\) and \(${second}\), respectively.`
    ],domain));
  }
  for (const a of [1,2,3]) {
    const arg = term(a,'x');
    const double = term(2*a,'x');
    for (const [f,sign] of [['sin',-1],['cos',1]]) {
      identity(trig(f,arg).replace(f,f+'^2'),
        join(frac(1,2), term(sign,trig('cos',double),2)), term(1,'x',2), term(sign,trig('sin',double),4*a),
        'Use the double-angle formula for cosine to replace the square.');
    }
    identity(trig('tan',arg).replace('tan','tan^2'),trig('sec',arg).replace('sec','sec^2')+'-1',
      term(1,trig('tan',arg),a),'-x', 'Replace tangent squared using the Pythagorean identity for secant.',
      nonzero(trig('cos',arg)));
    identity(trig('cot',arg).replace('cot','cot^2'),trig('csc',arg).replace('csc','csc^2')+'-1',
      term(-1,trig('cot',arg),a),'-x', 'Replace cotangent squared using the Pythagorean identity for cosecant.',
      nonzero(trig('sin',arg)));
    identityQuestions.push(question(trig('sin',arg)+trig('cos',arg),
      [term(-1,trig('cos',double),4*a),term(1,trig('cos',double),4*a),
        term(-1,trig('cos',double),2*a),term(1,trig('cos',double),2*a)],
      'Use the sine double-angle identity.', [
        t`The integrand is \(${term(1,trig('sin',double),2)}\).`,
        t`Integrating sine introduces a minus sign. Divide the half by the angle’s slope, \(${2*a}\).`
      ]));
  }
  for (const [a,b] of [[2,1],[4,2],[5,3]]) {
    const sum = a+b;
    const diff = a-b;
    for (const [f,g] of [['sin','cos'],['cos','cos'],['sin','sin']]) {
      const mixed = f !== g;
      const func = mixed ? 'sin' : 'cos';
      const prim = mixed ? 'cos' : 'sin';
      const sign = mixed ? -1 : 1;
      const sumSign = g === 'sin' ? -1 : 1;
      identity(trig(f,term(a,'x')) + trig(g,term(b,'x')),
        join(term(1,trig(func,term(diff,'x')),2), term(sumSign,trig(func,term(sum,'x')),2)),
        term(sign,trig(prim,term(diff,'x')),2*diff), term(sign*sumSign,trig(prim,term(sum,'x')),2*sum),
        'Turn the product into a sum using the difference and sum of the two angles.');
    }
  }
  grade('Trigonometric identities', 'Use a trigonometric identity to replace a square or product with simpler terms.',
    t`\begin{aligned}
      2\sin^2 u&=1-\cos 2u\\
      2\cos^2 u&=1+\cos 2u\\
      \tan^2 u&=\sec^2 u-1\\
      \cot^2 u&=\csc^2 u-1\\
      2\sin A\cos B&=\sin(A+B)+\sin(A-B)\\
      2\cos A\cos B&=\cos(A-B)+\cos(A+B)\\
      2\sin A\sin B&=\cos(A-B)-\cos(A+B)
    \end{aligned}`,identityQuestions);

  function byParts(tex, u, du, dv, v, method, remainder, first, second, domain) {
    const flip = s => s.startsWith('-') ? s.slice(1) : '-' + s;
    return question(tex, [join(first,second), join(first,flip(second)), first, join(flip(first),second)],
      'Choose u so that differentiating it simplifies the product. Integrate the other factor to get v.', [
        t`Take \(u=${u}\) and \(dv=${dv}\), so \(du=${du}\) and \(v=${v}\).`,
        t`The product \(uv\) is \(${first}\). ${method} This gives \(\int v\,du=${remainder}\) up to a constant.`,
        t`Subtract \(${remainder}\) from \(${first}\).`
      ],domain);
  }
  const partsQuestions = [];
  for (const f of ['exp','sin','cos']) {
    for (const a of [1,2,3,4,5]) {
      const arg = term(a,'x');
      const [body,base,sign] = outer(f,arg);
      const remSign = f === 'exp' ? 1 : -1;
      partsQuestions.push(byParts('x'+t`\,`+body, 'x','dx',body+t`\,dx`,term(sign,base,a),
        t`Integrate \(${term(sign,base,a)}\) with respect to \(x\), dividing once more by \(${a}\).`,
        term(remSign,body,a*a), term(sign,'x'+t`\,`+base,a), term(-remSign,body,a*a)));
    }
  }
  for (const n of [0,1,2,3,4,5]) {
    const p = n+1;
    const log = t`\ln x`;
    partsQuestions.push(byParts(xpow(n)+log, log, frac('dx','x'),xpow(n)+'dx',term(1,xpow(p),p),
      t`Cancel a factor of \(x\) in \(v\,du\) to obtain \(${term(1,xpow(n),p)}\,dx\).`,
      term(1,xpow(p),p*p), term(1,xpow(p)+log,p),term(-1,xpow(p),p*p),'x>0'));
  }
  for (const [func,den,sign,rem] of [
    ['arctan','1+x^2',1,term(1,t`\ln(1+x^2)`,2)],
    ['arcsin',t`\sqrt{1-x^2}`,1,t`-\sqrt{1-x^2}`],
    ['arccos',t`\sqrt{1-x^2}`,-1,t`\sqrt{1-x^2}`]
  ]) {
    const f = trig(func,'x');
    const substitution = func === 'arctan' ? t`w=1+x^2,\ dw=2x\,dx` : t`w=1-x^2,\ dw=-2x\,dx`;
    partsQuestions.push(byParts(f,f,term(sign,frac('dx',den)),'dx','x',
      t`To integrate \(${term(sign,frac('x',den))}\,dx\), use \(${substitution}\).`,rem,'x'+f,
      rem.startsWith('-') ? rem.slice(1) : '-'+rem, func === 'arctan' ? undefined : '|x|<1'));
  }
  grade('Integration by parts', 'Transfer a derivative from one factor to the other to simplify the integral.',
    t`\int u\,dv=uv-\int v\,du`,partsQuestions);

  // Start with the two nonzero coefficients and reconstruct the numerator.
  // This gives integer decompositions and prevents accidental cancellation.
  const fractions = [
    [0,1,1,-1], [0,2,1,-1], [0,-3,-1,1], [1,2,2,-2], [-1,1,1,-1], [2,5,-1,1],
    [-2,3,2,-2], [-3,-1,-3,3], [0,3,1,1], [1,3,2,1], [-2,1,3,-1], [0,-1,-1,4],
    [-1,2,1,2], [2,3,-2,3], [-4,1,1,-3], [-2,2,3,1], [3,5,4,-1], [-3,-5,-2,1],
    [1,1,1,1], [2,2,2,-1], [-1,-1,1,3], [3,3,-2,5], [-4,-4,3,2], [-2,-2,-3,-1]
  ].map(([p,q,a,b]) => {
    const u = linear(1,p);
    const v = linear(1,q);
    const repeated = p === q;
    const numerator = repeated ? linear(a,a*p+b) : linear(a+b,a*q+b*p);
    const denominator = repeated ? pow(par(u),2) : (p ? par(u) : u)+par(v);
    const left = logAbs(u);
    const right = repeated ? frac(1,u) : logAbs(v);
    const c = repeated ? -b : b;
    const options = [join(term(a,left),term(c,right)),join(term(a,left),term(-c,right)),
      join(term(-a,left),term(c,right)),join(term(-a,left),term(-c,right))];
    const decomposition = join(term(a,frac(1,u)),term(b,frac(1,repeated ? denominator : v)));
    const steps = repeated ? [
      t`Write the fraction as \(${frac('A',u)}+${frac('B',denominator)}\). Clearing the denominator gives \(${numerator}=A${par(u)}+B\).`,
      t`Match coefficients of \(x\) to get \(A=${a}\), then set \(x=${-p}\) to get \(B=${b}\).`,
      t`Integrate \(${decomposition}\). The first term gives a logarithm and the second uses the exponent \(-2\).`
    ] : [
      t`Use \(${frac('A',u)}+${frac('B',v)}\). Clearing denominators gives \(${numerator}=A${par(v)}+B${par(u)}\).`,
      t`In this polynomial identity, set \(x=${-p}\) to get \(A=${a}\) and \(x=${-q}\) to get \(B=${b}\).`,
      t`Integrate \(${decomposition}\) as two logarithmic terms.`
    ];
    return question(frac(numerator,denominator),options,
      repeated ? 'Include a fraction for each power of the repeated factor.'
        : 'Give each linear factor its own constant numerator. Clear denominators before solving.',
      steps, repeated ? t`x\ne ${ -p }` : t`x\ne ${-p},\quad x\ne ${-q}`,
      repeated ? t`\frac{mx+n}{(x+p)^2}=\frac{A}{x+p}+\frac{B}{(x+p)^2}` : undefined);
  });
  grade('Partial fractions', 'Split a rational function into terms with linear denominators.',
    t`\frac{mx+n}{(x+p)(x+q)}=\frac{A}{x+p}+\frac{B}{x+q},\quad p\ne q`,fractions);

  window.CalculusIntegration = bank;
})();
