// The first option is correct. The quiz shuffles the four choices for display.
(() => {
  'use strict';

  const t = String.raw;
  const bank = [];
  const evaluate = 'Evaluate the definite integral.';
  function grade(title, goal, rule, questions) {
    bank.push({ id: 'f' + (bank.length + 1), title, goal, rule, questions });
  }
  function item(tex, options, hint, steps, extra = {}) {
    return { instruction: evaluate, tex, options, hint,
      steps: [...steps, t`The result is \(${options[0]}\).`], ...extra };
  }

  // Arithmetic stays exact. For rational answers, possible errors are supplied
  // as numerators over the same denominator and checked for coincidences.
  const gcd = (a,b) => b ? gcd(b,a%b) : a;
  const frac = (u,v) => t`\frac{${u}}{${v}}`;
  function term(n, body = '', d = 1) {
    if (!n) return '0';
    const divisor = gcd(Math.abs(n), Math.abs(d));
    const top = Math.abs(n)/divisor;
    const bottom = Math.abs(d)/divisor;
    const scale = bottom !== 1 ? frac(top,bottom) : top === 1 && body ? '' : String(top);
    const separator = scale && body.startsWith('\\frac') ? '\\cdot ' : '';
    return (n*d < 0 ? '-' : '') + scale + separator + body;
  }
  const rat = (n,d) => term(n,'',d);
  const par = s => t`\left(${s}\right)`;
  const join = (...parts) => parts.filter(s => s !== '0').map((s,i) =>
    i && !s.startsWith('-') ? '+' + s : s).join('') || '0';
  const linear = (a,b,variable='x') => join(term(a,variable),term(b));
  const pow = (base,n) => !n ? '' : n === 1 ? base : t`${base}^{${n}}`;
  const xpow = n => pow('x',n);
  const pi = (n,d=1) => {
    if (n%d===0) return term(n/d,t`\pi`);
    const g = gcd(Math.abs(n),d);
    return (n<0?'-':'') + frac(term(Math.abs(n)/g,t`\pi`),d/g);
  };
  const exp = arg => t`e^{${arg}}`;
  const log = arg => t`\ln ${arg}`;
  const integral = (a,b,f='f(x)',x='x') => t`\int_{${a}}^{${b}} ${f}\,d${x}`;
  const limits = (f,a,b) => t`\left[${f}\right]_{${a}}^{${b}}`;
  const split = (a,b) => t`${a},\qquad ${b}`;
  function numbers(n,d=1,...errors) {
    return [...new Set([n,...errors,-n,2*n,n+d,n-d,n+2*d])].slice(0,4).map(v => rat(v,d));
  }
  const endpointChoices = (A,B,d=1) => numbers(B-A,d,A-B,A+B,B,A);
  const difference = (B,A) => B + '-' + (String(A).startsWith('-') ? par(A) : A);

  // F is supplied in this grade. Finding a primitive is introduced separately.
  const endpoints = [
    [0,3,2,1,1], [1,4,3,1,-2], [2,5,-2,1,7], [4,1,5,1,2],
    [1,3,1,2,0], [-2,1,1,2,3], [1,4,-2,2,5], [-3,2,3,2,-4],
    [0,2,1,3,2], [-2,1,2,3,-1], [3,-1,1,3,-3], [-2,3,-1,3,4],
    [1,9,1,'root',3], [4,16,2,'root',-3], [25,1,-3,'root',2],
    [1,3,6,'inverse',2], [2,5,10,'inverse',-1], [-4,-1,12,'inverse',3]
  ].map(([a,b,k,n,c]) => {
    const f = n === 'root' ? term(k,t`\sqrt{x}`) : n === 'inverse' ? frac(k,'x') : term(k,xpow(n));
    const F = x => k*(n === 'root' ? Math.sqrt(x) : n === 'inverse' ? 1/x : x**n)+c;
    const A = F(a), B = F(b);
    return item(split(integral(a,b), 'F(x)='+join(f,term(c))),endpointChoices(A,B),
      'Evaluate the given antiderivative at each limit. Subtract the lower value from the upper value.', [
        t`The upper limit gives \(F(${b})=${B}\). The lower limit gives \(F(${a})=${A}\).`,
        t`Use \(F(${b})-F(${a})=${difference(B,A)}\).`
      ], { instruction: t`Given \(F'(x)=f(x)\), evaluate the integral.` });
  });
  const knownValues = [];
  for (const [a,b,A,B] of [[1,6,4,11],[-1,3,-2,8],[3,7,2,-5],[-4,-1,-9,-4],[5,2,9,-1],[4,-3,-3,-8]]) {
    knownValues.push(item(split(integral(a,b),t`F(${a})=${A},\ F(${b})=${B}`),endpointChoices(A,B),
      'The values of the antiderivative are already given. Look at the order of the limits.', [
        t`Read the limits in the order written, from \(${a}\) to \(${b}\).`,
        t`Use \(F(${b})-F(${a})=${difference(B,A)}\).`
      ], { instruction: t`Given \(F'=f\), use the two endpoint values to evaluate the integral.` }));
  }
  grade('Using an antiderivative', 'Read both limits and subtract the endpoint values in the correct order.',
    t`\int_a^b f(x)\,dx=F(b)-F(a),\quad F'=f`, [...knownValues,...endpoints]);

  // Coefficients are listed from highest degree to constant.
  const polynomial = (row,primitive=false) => join(...row.map((k,i) => {
    const n = row.length-1-i;
    return primitive ? term(k,xpow(n+1),n+1) : term(k,xpow(n));
  }));
  const at = (row,x) => row.reduce((value,k) => value*x+k,0);
  grade('Polynomial integrals', 'Integrate each power separately before substituting the two limits.',
    t`\int_a^b x^n\,dx=\left[\frac{x^{n+1}}{n+1}\right]_a^b,\quad n=0,1,2,\ldots`, [
      [0,3,[2,0]], [1,4,[1,0]], [-2,1,[3,0]], [0,2,[1,3]],
      [1,3,[2,-1]], [-1,2,[-1,4]], [0,2,[1,0,0]], [1,3,[3,0,0]],
      [-2,0,[2,0,-3]], [-1,2,[1,2,0]], [2,4,[1,-1,1]], [3,1,[2,0,5]],
      [0,2,[1,0,0,0]], [1,2,[4,0,-2,0]], [-1,1,[1,3,0,-2]], [-2,1,[2,0,-3,1]],
      [1,3,[-1,3,2,-1]], [2,-1,[3,0,-2,4]], [0,2,[1,0,0,-1,0]], [-1,2,[5,0,-3,0,1]],
      [1,2,[2,-1,0,3,-1]], [-2,1,[1,0,2,0,-4,1]], [-1,2,[-3,0,0,5,-2,3]],
      [1,-1,[7,2,0,0,-2,0,1]]
    ].map(([a,b,row]) => {
      const d = row.reduce((m,k,i) => m*(i+1)/gcd(m,i+1),1);
      const scaled = [...row.map((k,i) => k*(d/(row.length-i))),0];
      const A = at(scaled,a), B = at(scaled,b);
      return item(integral(a,b,par(polynomial(row))),
        numbers(B-A,d,A-B,B+A,B,(at(row,b)-at(row,a))*d),
        'Raise each exponent by one and divide by the new exponent. A constant term integrates to a multiple of x.', [
          t`One antiderivative is \(F(x)=${polynomial(row,true)}\).`,
          t`Evaluate \(F(${b})-F(${a})=${difference(rat(B,d),rat(A,d))}\).`
        ]);
    }));

  // Angles are multiples of pi/12. The two endpoint values are A*s/2
  // and B*s/2 for the antiderivative in the second column.
  const trigForms = {
    sin: [t`\sin x`,t`-\cos x`], cos: [t`\cos x`,t`\sin x`],
    sec: [t`\sec^2 x`,t`\tan x`], csc: [t`\csc^2 x`,t`-\cot x`]
  };
  grade('Trigonometric integrals', 'Use exact values of trigonometric functions at standard angles in radians.',
    t`\int_a^b \sin x\,dx=[-\cos x]_a^b`, [
      ['sin',0,6,-2,0], ['cos',0,6,0,2], ['sin',0,12,-2,2], ['cos',6,12,2,0],
      ['sin',0,4,-2,-1], ['cos',0,2,0,1], ['sin',4,8,-1,1], ['cos',-2,6,-1,2],
      ['sin',3,6,-1,0,2], ['cos',0,3,0,1,2], ['sin',6,10,0,1,3], ['cos',0,8,0,1,3],
      ['sin',2,10,-1,1,3], ['cos',-3,3,-1,1,2], ['sin',9,3,1,-1,2], ['cos',8,16,1,-1,3],
      ['sec',0,3,0,2], ['sec',-3,3,-2,2], ['csc',3,6,-2,0], ['csc',9,3,2,-2],
      ['sec',4,0,2,0,3], ['csc',2,10,-2,2,3], ['sec',-4,4,-2,2,3], ['csc',10,6,2,0,3]
    ].map(([key,a,b,A,B,r]) => {
      const [f,F] = trigForms[key];
      const u = pi(a,12), v = pi(b,12);
      const exact = n => term(n,r ? t`\sqrt{${r}}` : '',2);
      const n = B-A;
      return item(integral(u,v,f),[...new Set([n,-n,A,B,2*n,0])].slice(0,4).map(exact),
        'Recall the derivative that matches this integrand. Use the unit circle to check signs at both endpoints.', [
          t`Use the antiderivative \(F(x)=${F}\).`,
          t`The endpoint values are \(F(${v})=${exact(B)}\) and \(F(${u})=${exact(A)}\). Subtract the second from the first.`
        ], { rule: t`${integral('a','b',f)}=${limits(F,'a','b')}` });
    }));

  const logarithms = [
    [1,2,1,0,1], [2,6,1,0,1], [1,4,1,0,3], [9,3,1,0,2],
    [0,4,1,1,1], [1,7,1,2,2], [2,8,1,-1,3], [0,2,2,1,1],
    [0,3,3,1,2], [1,5,2,2,3], [0,2,-1,3,1], [1,3,-2,7,4]
  ].map(([a,b,m,c,k]) => {
    const u = linear(m,c);
    const A = m*a+c, B = m*b+c;
    const L = log(Math.max(A,B)/Math.min(A,B));
    const sign = Math.sign(B-A);
    const answer = term(sign*k,L,m);
    return item(integral(a,b,frac(k,u)),
      [answer,term(-sign*k,L,m),term(sign*k,L,2*m),term(sign*2*k,L,m)],
      'Use a logarithm, dividing by the slope of the denominator. Subtract logarithms by dividing their arguments.', [
        t`The denominator is positive on this interval. Use \(F(x)=${term(k,log(par(u)),m)}\).`,
        t`The logarithm difference is \(\ln ${B}-\ln ${A}=${term(sign,L)}\). Multiply by \(${rat(k,m)}\).`
      ], { rule: t`\int_a^b\frac{dx}{mx+c}=\left[\frac{1}{m}\ln|mx+c|\right]_a^b` });
  });
  const exponentials = [
    [0,1,1,1], [0,2,1,3], [1,2,1,1], [2,0,1,2], [0,1,2,1], [0,2,2,3],
    [1,2,2,2], [1,0,3,2], [0,1,-1,1], [0,2,-1,2], [-1,1,1,1], [-1,1,2,3]
  ].map(([a,b,m,k]) => {
    const f = exp(term(m,'x'));
    const endpoint = x => x === 0 ? '' : pow('e',m*x);
    const part = (x,s) => term(s*k,endpoint(x),m);
    return item(integral(a,b,term(k,f)), [join(part(b,1),part(a,-1)),join(part(b,-1),part(a,1)),
      join(part(b,1),part(a,1)),part(b,1)], 'Divide by the coefficient of x in the exponent. Remember that e to the power zero is one.', [
      t`Use \(F(x)=${term(k,f,m)}\) to cancel the inner derivative \(${m}\).`,
      t`Evaluate \(F(${b})-F(${a})=${difference(part(b,1),part(a,1))}\).`
    ]);
  });
  grade('Logarithms and exponentials', 'Evaluate logarithmic and exponential antiderivatives at both endpoints.',
    t`\int_a^b e^{mx}\,dx=\left[\frac{e^{mx}}{m}\right]_a^b,\quad m\ne0`,
    [...logarithms,...exponentials]);

  const directed = [[0,4,3],[1,5,-7],[-2,2,5],[-4,1,-2]].map(([a,b,u]) =>
    item(integral(a,b)+'='+u,numbers(-u,1,u,0,2*u),
      'Only the direction of integration changes.', [
        t`Both integrals cover the same interval, with their limits exchanged.`,
        t`Multiply the given value \(${u}\) by \(-1\).`
      ], { instruction: t`Use the given value to find \(${integral(b,a)}\).`,
        rule: t`\int_b^a f(x)\,dx=-\int_a^b f(x)\,dx` }));
  // u, v are the signed values on consecutive intervals. Each two-letter
  // code names a directed integral, so the prompt can hide any of the three.
  for (const [a,b,c,u,v,p,q,target] of [
    [0,2,5,3,4,'ab','bc','ac'], [1,3,7,8,-2,'ab','bc','ac'],
    [-2,1,4,-5,7,'ab','bc','ac'], [-4,-1,3,-3,-6,'ab','bc','ac'],
    [0,3,8,4,5,'ab','ac','bc'], [1,4,6,9,-3,'ab','ac','bc'],
    [-2,0,3,6,-10,'bc','ac','ab'], [-6,1,7,-4,11,'bc','ac','ab'],
    [0,2,7,8,3,'ba','bc','ac'], [2,5,8,-4,7,'ab','cb','ac'],
    [-5,0,5,2,-8,'ba','cb','ac'], [-2,1,3,-9,-4,'ba','cb','ac'],
    [1,3,4,6,7,'ab','bc','ca'], [0,1,5,9,-5,'ba','bc','ca'],
    [-3,2,4,-1,6,'ab','cb','ca'], [-1,4,8,-7,-2,'ba','cb','ca'],
    [-3,0,6,4,-11,'ba','ac','cb'], [1,6,9,-8,3,'bc','ca','ba'],
    [-5,-2,8,-5,2,'cb','ca','ab'], [-6,3,5,3,9,'ca','ab','cb']
  ]) {
    const points = {a,b,c};
    const values = {ab:u,bc:v,ac:u+v,ba:-u,cb:-v,ca:-u-v};
    const expr = s => integral(points[s[0]],points[s[1]]);
    const positive = s => s[0]<s[1] ? s : s[1]+s[0];
    const normal = s => expr(positive(s))+'='+values[positive(s)];
    const A = values[p], B = values[q];
    const solve = {ac:join(term(u),term(v)),ab:difference(u+v,v),bc:difference(u+v,u)};
    const steps = [
      t`Write the given values with increasing limits. This gives \(${normal(p)}\) and \(${normal(q)}\).`,
      t`Split at \(x=${b}\) and solve for the missing integral. Then \(${expr(positive(target))}=${solve[positive(target)]}=${values[positive(target)]}\).`
    ];
    if (target!==positive(target)) steps.push('Reverse the limits of this last integral, changing its sign.');
    directed.push(item(split(expr(p)+'='+A,expr(q)+'='+B),
      numbers(values[target],1,A+B,A-B,B-A,-A-B,A,B),
      'First put all limits in increasing order. The integral over the whole interval equals the sum over its two pieces.',
      steps, {instruction:t`Use the given values to find \(${expr(target)}\).`}));
  }
  grade('Splitting and reversing limits', 'Combine signed integrals over adjacent intervals and account for their direction.',
    t`\int_a^c f(x)\,dx=\int_a^b f(x)\,dx+\int_b^c f(x)\,dx`,directed);

  const oddRule = t`f(-x)=-f(x)\ \Longrightarrow\ \int_{-a}^{a}f(x)\,dx=0`;
  const symmetry = [
    [1,'x','x'], [2,'x^3','x^3'], [3,'x^5','x^5'], [2,'3x^3-x','3x^3-x'],
    [pi(1),t`\sin x`,t`\sin x`], [1,t`x\cos x`,'x'], [2,'xe^{x^2}','x'],
    [3,t`\frac{x}{1+x^2}`,'x']
  ].map(([a,f,odd],i) => {
    const why = i < 5 ? t`Replacing \(x\) with \(-x\) changes the sign of \(${odd}\).`
      : 'The factor x is odd and the remaining factor is even, so their product is odd.';
    const scale = ['1','8','243','20','2',t`\pi`,'e^4',t`\ln 10`][i];
    return item(integral('-'+a,a,par(f)),['0',scale,'-'+scale,scale==='1'?'2':frac(scale,2)],
      'Replace x by its negative and simplify. Compare the two halves of the interval.', [
        why, 'An odd function has opposite signed integrals on the two halves. They cancel.'
      ], {rule:oddRule});
  });
  for (const [a,k,n,odd] of [
    [1,1,2,''], [2,3,2,''], [3,-2,2,''], [2,1,4,''], [1,5,4,''], [2,7,6,''],
    [2,3,0,'x'], [3,-1,0,'x^3'], [1,2,0,t`\sin x`], [4,1,0,t`x\cos x`],
    [2,1,2,'x^3'], [1,-3,2,t`\sin x`], [2,2,2,'xe^{x^2}'],
    [3,1,4,'2x'], [1,4,4,t`\frac{x}{1+x^2}`], [2,-1,6,t`5\sin x`]
  ]) {
    const even = term(k,xpow(n));
    const f = odd ? par(join(odd,even)) : even;
    const p = n+1, half = k*a**p;
    symmetry.push(item(integral(-a,a,f),numbers(2*half,p,0,half,-2*half),
      'Separate even and odd parts. Only the even part contributes on a symmetric interval.', [
        odd ? t`The odd part \(${odd}\) integrates to zero. The even part is \(${even}\).`
          : t`The integrand \(${even}\) is even, so the two halves contribute equally.`,
        t`Compute \(${integral(0,a,even)}=${limits(term(k,xpow(p),p),0,a)}=${rat(half,p)}\), then double this value.`
      ]));
  }
  grade('Symmetric limits', 'Cancel odd terms and double the contribution from even terms on a symmetric interval.',
    t`\int_{-a}^{a}f(x)\,dx=\int_0^a \left(f(x)+f(-x)\right)\,dx`,symmetry);

  const reflected = [[0,4,7],[1,5,-3],[-3,1,8],[2,7,-4],[-5,-2,3],[-4,6,-9]]
    .map(([a,b,value]) => {
      const inside = (a+b || '')+'-x';
      return item(integral(a,b,'f('+inside+')'),numbers(value,1,-value,2*value,0),
        'Try replacing the argument of f by a new variable. Keep track of both the differential and the limits.', [
          t`With \(u=${inside}\), \(dx=-du\). The limits change from \(${a},${b}\) to \(${b},${a}\).`,
          t`Reverse the limits to cancel the minus sign. The result equals \(${integral(a,b,'f(u)','u')}\), whose value is given.`
        ], {instruction:t`Given \(${integral(a,b)}=${value}\), evaluate the integral.`});
    });
  // Under reflection the two summands in the denominator exchange places.
  for (const [a,b,kind] of [
    [0,1,1], [0,4,2], [1,5,3], [0,3,4], [2,7,5], [1,4,'root'],
    [0,2,'exp'], [1,6,'exp'], [-1,3,'exp'], [2,5,'exp'],
    [0,1,'trig'], [0,2,'trig']
  ]) {
    const trig = kind==='trig';
    const v = trig ? pi(1,2) : b;
    const ref = trig ? pi(1,2)+'-x' : (a+b)+'-x';
    const g = x => kind==='exp' ? exp(x) : kind==='root' ? t`\sqrt{${x}}` : pow(x==='x'?x:par(x),kind);
    const f = trig ? pow(t`\sin`,b)+' x' : g('x');
    const h = trig ? pow(t`\cos`,b)+' x' : g(ref);
    const denominator = f+'+'+h;
    const options = trig ? [pi(1,4),pi(1,2),pi(1,8),pi(1)] : numbers(b-a,2,2*(b-a),0,a-b);
    reflected.push(item(integral(a,v,frac(f,denominator)),options,
      'Reflect the variable about the midpoint. Add the original and reflected fractions before integrating.', [
        t`Call the integral \(I\). Replacing \(x\) by \(${ref}\) exchanges \(${f}\) and \(${h}\), leaving the denominator unchanged.`,
        t`The two integrands add to one. Hence \(2I=${integral(a,v,'1')}=${trig ? v : b-a}\). Divide by two.`
      ]));
  }
  for (const [a,b,s] of [[0,6,5],[1,4,3],[2,5,-2],[-2,6,7],[1,8,-3],[-6,1,5]]) {
    const c = a+b;
    reflected.push(item(integral(a,b,'xf(x)'),numbers(c*s,2,2*c*s,2*s,-c*s),
      'Reflect the integral and add the two versions. The coefficients of f(x) will add to a constant.', [
        t`Write the original integral as \(I\). Reflection and the given symmetry imply \(I=${integral(a,b,par(c+'-x')+'f(x)')}\).`,
        t`Adding the two forms gives \(2I=${c}${integral(a,b)}=${c}\cdot${par(s)}=${c*s}\). Divide by two.`
      ], {instruction:t`Given \(f(${c}-x)=f(x)\) and \(${integral(a,b)}=${s}\), evaluate the integral.`}));
  }
  grade('Reflection in the midpoint', 'Replace x by the sum of the limits minus x to reveal a simpler integral.',
    t`\int_a^b f(x)\,dx=\int_a^b f(a+b-x)\,dx`,reflected);

  const changes = [
    [0,1,2,1,2,2], [1,2,2,1,2,2], [0,2,2,-1,1,3], [2,1,2,2,3,2],
    [-2,0,2,1,4,3], [-1,2,2,-2,2,4], [0,1,3,2,3,2], [1,2,3,-1,6,2],
    [-1,1,3,1,2,3], [0,1,4,1,2,5], [-1,0,4,-2,4,2], [1,0,5,2,3,3],
    [0,1,2,1,2,'log'], [1,2,2,2,1,'log'], [0,2,2,1,4,'log'],
    [1,0,3,1,3,'log'], [-1,1,3,2,6,'log'], [0,1,4,1,3,'log'],
    [0,1,2,0,2,'exp'], [0,2,2,0,1,'exp'], [1,0,2,0,4,'exp'],
    [0,1,3,1,3,'exp'], [-1,1,3,1,2,'exp'], [1,0,4,2,1,'exp']
  ].map(([a,b,n,c,k,outer]) => {
    const u = join(xpow(n),term(c));
    const A = a**n+c, B = b**n+c;
    const factor = term(k,xpow(n-1));
    const steps = [
      t`Set \(u=${u}\). Then \(du=${term(n,xpow(n-1))}\,dx\), so \(${factor}\,dx=${term(k,'du',n)}\).`,
      t`Convert both limits. At \(x=${a}\), \(u=${A}\). At \(x=${b}\), \(u=${B}\).`
    ];
    function changed(f,F) {
      const I = integral(A,B,f,'u');
      steps.push(t`Evaluate \(${term(k,I,n)}=${term(k,limits(F,A,B),n)}\).`);
    }
    const hint = t`Use \(u=${u}\) and write down the new limits before integrating.`;
    if (outer==='log') {
      changed(frac(1,'u'),log('u'));
      const L = log(Math.max(A,B)/Math.min(A,B)), s = Math.sign(B-A);
      return item(integral(a,b,frac(factor,u)),[s,-s,2*s,-2*s].map(j=>term(j*k,L,n)),hint,steps);
    }
    if (outer==='exp') {
      changed('e^u','e^u');
      const part = (x,s) => term(s*k,pow('e',x),n);
      return item(integral(a,b,factor+exp(u)),[join(part(B,1),part(A,-1)),join(part(B,-1),part(A,1)),
        join(part(B,1),part(A,1)),part(B,1)],hint,steps);
    }
    const m = outer+1;
    changed(pow('u',outer),term(1,pow('u',m),m));
    const N = k*(B**m-A**m);
    return item(integral(a,b,factor+pow(par(u),outer)),
      numbers(N,n*m,-N,N*n,N*m,k*B**m),hint,steps);
  });
  grade('Changing the limits', 'Use the new variable for the integrand and for both endpoints.',
    t`\int_a^b f(g(x))g'(x)\,dx=\int_{g(a)}^{g(b)}f(u)\,du`,changes);

  const parts = [];
  for (const [m,b] of [[1,1],[1,2],[1,3],[2,1],[3,1],[-1,1],[-1,2],[-2,1]]) {
    const f = exp(term(m,'x'));
    const E = pow('e',m*b);
    const value = (k,r) => join(term(k,E,m*m),rat(r,m*m));
    const p = m*b-1;
    const options = p ? [value(p,1),value(p,-1),value(p,0),value(p+2,-1)] : ['1','-1','e-1','e+1'];
    parts.push(item(integral(0,b,'x'+f),options,
      'Differentiate the factor x and integrate the exponential. Evaluate the product at both limits.', [
        t`Take \(u=x\) and \(dv=${f}\,dx\), so \(du=dx\) and \(v=${term(1,f,m)}\).`,
        t`The product contributes \(${limits(term(1,'x'+f,m),0,b)}=${term(b,E,m)}\).`,
        t`Subtract \(${limits(term(1,f,m*m),0,b)}=${value(1,-1)}\).`
      ]));
  }
  // Endpoints in multiples of pi/2. The entries following b are sin(b), cos(b).
  for (const [f,b,s,c] of [
    ['sin',1,1,0], ['cos',1,1,0], ['sin',2,0,-1], ['cos',2,0,-1],
    ['sin',3,-1,0], ['cos',3,-1,0], ['sin',4,0,1], ['cos',5,1,0]
  ]) {
    const sine = f==='sin';
    const F = sine ? t`\sin x` : t`\cos x`;
    const v = sine ? t`-\cos x` : t`\sin x`;
    const primitive = sine ? t`-x\cos x+\sin x` : t`x\sin x+\cos x`;
    const upper = pi(b,2);
    const k = sine ? -b*c : b*s;
    const r = sine ? s : c-1;
    const answer = join(pi(k,2),term(r));
    const options = !k ? [answer,term(-r),pi(b,2),'0'] : !r ?
      [answer,pi(-k,2),'0',pi(k,4)] :
      [answer,join(pi(k,2),term(-r)),pi(k,2),join(pi(-k,2),term(r))];
    parts.push(item(integral(0,upper,'x'+F),options,
      'Choose u = x. Use exact values of sine and cosine at the two endpoints.', [
        t`Set \(u=x\) and \(dv=${F}\,dx\), so \(v=${v}\).`,
        t`The product minus the remaining integral gives \(${limits(primitive,0,upper)}\).`,
        t`The upper value is \(${join(pi(k,2),term(sine?s:c))}\) and the lower value is \(${sine?0:1}\). Subtract.`
      ]));
  }
  for (const [n,b] of [[0,2],[0,3],[0,5],[1,2],[1,3],[2,2],[2,3],[3,2]]) {
    const p = n+1, B = b**p;
    const main = term(B,log(b),p);
    const right = rat(B-1,p*p);
    parts.push(item(integral(1,b,xpow(n)+log('x')),
      [main+'-'+right,main+'+'+right,main,main+'-'+rat(B,p*p)],
      'Differentiate the logarithm and integrate the other factor. The logarithm vanishes at one.', [
        t`Take \(u=\ln x\) and \(dv=${xpow(n)}\,dx\), so \(du=dx/x\) and \(v=${term(1,xpow(p),p)}\).`,
        t`The endpoint term is \(${limits(term(1,xpow(p)+log('x'),p),1,b)}=${main}\).`,
        t`Subtract \(${integral(1,b,term(1,xpow(n),p))}=${right}\).`
      ]));
  }
  grade('Parts with endpoints', 'Evaluate the boundary term and subtract the remaining definite integral.',
    t`\int_a^b u\,dv=[uv]_a^b-\int_a^b v\,du`,parts);

  const graph = (left,right,first,second=()=>0) => ({ kind:'area',left,right,first,second });
  const absolute = s => t`\left|${s}\right|`;
  const magnitudes = [];
  for (const [a,b,m,c] of [
    [-1,2,1,0], [-3,3,1,0], [0,3,1,-1], [1,6,1,-3],
    [-4,1,1,2], [-2,4,-1,1], [0,4,2,-2], [-3,2,-2,-2],
    [1,4,3,-6], [-4,0,3,6], [0,5,2,-3], [-2,3,-4,1]
  ]) {
    const f = linear(m,c);
    const root = rat(-c,m);
    const A = (m*a+c)**2, B = (m*b+c)**2;
    const d = 2*Math.abs(m);
    magnitudes.push(item(integral(a,b,absolute(f)),numbers(A+B,d,Math.abs(A-B),A,B,2*(A+B)),
      'Find where the line crosses the axis. Each side gives a triangle with positive area.', [
        t`The line \(${'y='+f}\) crosses the axis at \(x=${root}\). Split the interval there.`,
        t`Each triangle has area equal to half its base times its height. The left area is \(${rat(A,d)}\) and the right area is \(${rat(B,d)}\).`,
        'Add the two areas, since the absolute value makes both contributions positive.'
      ], {graph:graph(a,b,x=>m*x+c)}));
  }
  for (const [a,b,r] of [[0,2,1],[0,3,2],[-4,0,3],[1,5,3],[-2,2,1],[-2,3,1],[-4,3,2],[-5,5,3]]) {
    const f = 'x^2-'+r*r;
    const breaks = [a,...[-r,r].filter(x=>a<x && x<b),b];
    const F = x => x**3-3*r*r*x;
    const pieces = breaks.slice(1).map((x,i) => Math.abs(F(x)-F(breaks[i])));
    const N = pieces.reduce((s,p)=>s+p,0);
    magnitudes.push(item(integral(a,b,absolute(f)),numbers(N,3,Math.abs(F(b)-F(a)),pieces[0],2*N),
      'Find which zeros lie inside the interval. The quadratic is negative between its two roots.', [
        t`Split at \(x=${breaks.slice(1,-1).join(',\\ ')}\). The quadratic is negative when \(-${r}<x<${r}\).`,
        t`Use \(F(x)=${term(1,'x^3',3)}-${term(r*r,'x')}\). Take the absolute value of each endpoint difference.`,
        t`From left to right the areas add to \(${pieces.map(p=>rat(p,3)).join('+')}\).`
      ], {graph:graph(a,b,x=>x*x-r*r)}));
  }
  for (const [m,n] of [[1,2],[1,3],[2,2],[3,3]]) {
    const f = m===1 ? t`\sin x` : t`\sin(${m}x)`;
    const upper = pi(n,m);
    magnitudes.push(item(integral(0,upper,absolute(f)),numbers(2*n,m,n%2 ? 2 : 0,n,4*n,0),
      'The absolute value makes each half-wave contribute the same positive area.', [
        t`Split at successive multiples of \(${pi(1,m)}\). The interval contains \(${n}\) half-waves.`,
        t`The first area is \(${integral(0,pi(1,m),f)}=${rat(2,m)}\). Multiply by \(${n}\).`
      ], {graph:graph(0,n*Math.PI/m,x=>Math.sin(m*x))}));
  }
  grade('Absolute values', 'Split where the sign changes and add the magnitudes of the signed integrals.',
    t`\int_a^b |f(x)|\,dx=\sum_i\left|\int_{x_i}^{x_{i+1}} f(x)\,dx\right|`,magnitudes);

  const regions = [];
  function area(a,b,f,g,first,second,options,hint,steps) {
    regions.push(item(split('y='+f,'y='+g)+t`,\quad ${a}\le x\le ${b}`,options,hint,steps,{
      instruction:'Find the area between these curves on the stated interval.',
      graph:graph(a,b,first,second)
    }));
  }
  // For two lines the gap is linear. It forms a trapezium or two triangles.
  for (const [a,b,m,c,p,q] of [
    [0,3,1,1,0,1], [1,4,2,1,1,0], [0,2,-1,5,1,0], [-2,1,1,0,2,3],
    [0,4,1,0,-1,4], [-1,3,2,0,0,2], [-2,2,-1,1,1,0], [1,5,3,-4,1,1]
  ]) {
    const f = x=>m*x+c, g = x=>p*x+q;
    const left = f(a)-g(a), right = f(b)-g(b);
    const crosses = left*right<0;
    const gap = linear(m-p,c-q);
    const d = crosses ? 2*Math.abs(m-p) : 2;
    const N = crosses ? left**2+right**2 : (b-a)*Math.abs(left+right);
    const root = rat(q-c,m-p);
    const steps = [t`Subtract the second equation from the first to get \(${gap}\).`];
    if (crosses) {
      steps.push(t`The lines cross at \(x=${root}\). The upper line changes here, so split the integral.`,
        t`The two triangular areas are \(${rat(left**2,d)}\) and \(${rat(right**2,d)}\). Add them.`);
    } else {
      const top = left+right>0 ? 'first' : 'second';
      steps.push(t`The ${top} line lies above the other inside this interval. The two endpoint gaps are \(${Math.abs(left)}\) and \(${Math.abs(right)}\).`,
        t`Multiply the average gap by the width, \(${frac(Math.abs(left)+'+'+Math.abs(right),2)}\cdot ${b-a}\).`);
    }
    area(a,b,linear(m,c),linear(p,q),f,g,
      numbers(N,d,2*N,Math.abs(left+right)*(b-a)*d/2,Math.abs(left)*(b-a)*d,0,3*N),
      'Check which line is higher at each end. If their order switches, split at the intersection.',steps);
  }
  for (const [a,b,m,c,k] of [
    [0,2,2,0,1], [0,3,3,1,1], [1,4,1,2,1], [-2,2,0,4,1],
    [-1,3,2,1,-1], [-3,1,-1,5,-1], [0,4,1,-2,2], [-2,3,3,1,-2]
  ]) {
    const line = linear(m,c);
    const row = [k,m-k*(a+b),c+k*a*b];
    const quadratic = polynomial(row);
    const gap = [ -Math.abs(k),Math.abs(k)*(a+b),-Math.abs(k)*a*b ];
    const width = b-a;
    const N = Math.abs(k)*width**3;
    area(a,b,quadratic,line,x=>at(row,x),x=>m*x+c,numbers(N,6,2*N,3*N,Math.abs(k)*width**2*6,4*N),
      'Subtract the equations and factor the difference to find which graph lies above the other.', [
        t`The graphs meet at the endpoints \(${a}\) and \(${b}\). The ${k>0?'line':'parabola'} lies above the other curve between them.`,
        t`Upper minus lower gives \(${polynomial(gap)}\). Integrate this gap to get \(${limits(polynomial(gap,true),a,b)}\).`
      ]);
  }
  for (const [r,left,right] of [[1,-2,2],[1,0,3],[2,-3,3],[2,-1,4]]) {
    const f = [1,1,0], g = [1,r*r];
    const points = [left,...[-r,r].filter(x=>left<x && x<right),right];
    const F = x=>x**3-3*r*r*x;
    const pieces = points.slice(1).map((x,i)=>Math.abs(F(x)-F(points[i])));
    const N = pieces.reduce((s,p)=>s+p,0);
    area(left,right,polynomial(f),polynomial(g),x=>at(f,x),x=>at(g,x),
      numbers(N,3,Math.abs(F(right)-F(left)),pieces[0],2*N,3*N),
      'Determine the intersections and check which ones are strictly inside the given interval.', [
        t`The difference is \(x^2-${r*r}\), which changes sign at \(x=${points.slice(1,-1).join(',\\ ')}\) inside the interval.`,
        t`Use \(F(x)=${term(1,'x^3',3)}-${term(r*r,'x')}\) on each piece. Add the absolute endpoint differences \(${pieces.map(p=>rat(p,3)).join('+')}\).`
      ]);
  }
  for (const [r,k] of [[1,1],[2,1],[1,3],[2,2]]) {
    const m = k*r*r;
    area(-r,r,term(k,'x^3'),term(m,'x'),x=>k*x**3,x=>m*x,numbers(k*r**4,2,0,2*k*r**4,3*k*r**4),
      'The difference is odd, but the geometric area is positive on both sides of zero.', [
        t`The curves meet at \(x=-${r},0,${r}\). The two regions have equal area by symmetry.`,
        t`On \(0<x<${r}\), the line is higher. Compute \(${integral(0,r,par(term(m,'x')+'-'+term(k,'x^3')))}=${rat(k*r**4,4)}\) and double it.`
      ]);
  }
  grade('Area between curves', 'Integrate the vertical gap, changing the order of subtraction at crossings.',
    t`A=\int_a^b |f(x)-g(x)|\,dx`,regions);

  const moving = [];
  function variable(a,b,integrand,options,hint,steps,rule) {
    moving.push(item('F(x)='+integral(a,b,integrand,'t'),options,hint,steps,{
      instruction:t`Find \(F'(x)\).`,rule
    }));
  }
  const upperRule = t`\frac{d}{dx}\int_a^{g(x)}f(t)\,dt=f(g(x))g'(x)`;
  const lowerRule = t`\frac{d}{dx}\int_{g(x)}^b f(t)\,dt=-f(g(x))g'(x)`;
  const functions = [
    z=>pow(z,2), z=>linear(2,1,z), z=>t`\sin ${z}`, z=>exp(z),
    z=>pow(z,3), z=>t`\cos ${z}`, z=>log(par('1+'+pow(z,2))), z=>frac(1,'1+'+pow(z,2))
  ];
  for (const [i,fn] of functions.entries()) {
    const lower = i>=4;
    const fixed = [0,1,2,-1,1,0,3,2][i];
    const sign = lower ? -1 : 1;
    const body = fn('x');
    const ans = k => term(k,i===1?par(body):body);
    variable(lower?'x':fixed,lower?fixed:'x',fn('t'),[ans(sign),ans(-sign),ans(sign*2),'0'],
      'Only the moving endpoint contributes. A lower endpoint contributes with a minus sign.', [
        t`The ${lower?'lower':'upper'} limit is \(x\), with derivative \(1\). The fixed endpoint contributes zero.`,
        t`Replacing \(t\) by \(x\) gives \(${body}\). ${lower?'Negate this expression.':'Keep the positive sign.'}`
      ],lower?lowerRule:upperRule);
  }
  for (const [i,m,c,lower] of [[0,2,1,false],[2,3,-1,false],[3,-2,1,false],[5,4,3,true]]) {
    const fn = functions[i];
    const g = linear(m,c);
    const base = fn(par(g));
    const scale = lower ? -m : m;
    variable(lower?g:0,lower?1:g,fn('t'),
      [term(scale,base),term(-scale,base),base,term(scale,fn('x'))],
      'Evaluate the integrand at the moving endpoint, then multiply by the derivative of that endpoint.', [
        t`The moving limit is \(g(x)=${g}\), so \(g'(x)=${m}\).`,
        t`The integrand there is \(${base}\). Multiply by \(${scale}\)${lower?' because the moving limit is the lower one':''}.`
      ],lower?lowerRule:upperRule);
  }
  for (const [i,p,lower] of [[2,2,false],[3,3,false],[5,2,true],[7,3,true]]) {
    const fn = functions[i], g = xpow(p);
    const base = i===7 ? frac(1,'1+'+xpow(2*p)) : fn(par(g));
    const mult = k => term(k,xpow(p-1)) + t`\,` + base;
    const sign = lower ? -1 : 1;
    variable(lower?g:1,lower?2:g,fn('t'),
      [mult(sign*p),mult(-sign*p),term(sign,base),mult(sign)],
      'Use the chain rule. Include the derivative of the endpoint and check the direction of the integral.', [
        t`The moving limit \(g(x)=${g}\) has derivative \(${term(p,xpow(p-1))}\).`,
        t`Substitute the limit into the integrand to get \(${base}\), then multiply by \(${term(sign*p,xpow(p-1))}\)${lower?' for the lower limit':''}.`
      ],lower?lowerRule:upperRule);
  }
  for (const [i,a,b] of [[0,1,2],[4,2,3],[2,1,3],[3,2,1],[5,1,2],[3,1,4],[2,3,2],[5,2,3]]) {
    const fn = functions[i];
    const power = i===0 ? 2 : i===4 ? 3 : 0;
    const endpoint = (m,s) => power ? term(s*m**(power+1),xpow(power))
      : term(s*m,fn(par(term(m,'x'))));
    const expression = (s,r) => power ? term(s*b**(power+1)+r*a**(power+1),xpow(power))
      : join(endpoint(b,s),endpoint(a,r));
    variable(term(a,'x'),term(b,'x'),fn('t'),[expression(1,-1),expression(-1,1),
      expression(1,1),endpoint(b,1)],'Differentiate the upper and lower contributions separately, then subtract the lower one.', [
        t`At the upper endpoint \(t=${term(b,'x')}\), multiply by its derivative \(${b}\). This gives \(${endpoint(b,1)}\).`,
        t`At the lower endpoint \(t=${term(a,'x')}\), multiply by \(${a}\). Subtract the resulting \(${endpoint(a,1)}\).`
      ]);
  }
  grade('Variable limits', 'Differentiate an integral by tracking how each moving endpoint changes.',
    t`\frac{d}{dx}\int_{u(x)}^{v(x)}f(t)\,dt=f(v(x))v'(x)-f(u(x))u'(x)`,moving);

  window.CalculusDefiniteIntegrals = bank;
})();
