// Each exercise connects two techniques. The quiz shuffles the options.
window.CalculusMultistepIntegrals = (() => {
  "use strict";
  const t = String.raw;
  const grades = [];
  function grade(title, goal, rule, techniques, questions) {
    grades.push({ id: "m" + (grades.length + 1), title, goal, rule,
      questions: questions.map(q => ({ ...q, techniques: [...techniques] })) });
  }
  function item(f, choices, hint, steps, { domain = "", bounds, rule } = {}) {
    const options = bounds ? choices : choices.map(s => s + "+C");
    const limits = bounds ? `_{${bounds[0]}}^{${bounds[1]}}` : "";
    return {
      instruction: bounds ? "Evaluate the definite integral exactly." : "Find the general antiderivative.",
      tex: t`\int${limits} ${f}\,dx`, domain, options, hint, rule,
      steps: [...steps, t`The result is \(${options[0]}\).`]
    };
  }

  const frac = (a,b) => t`\frac{${a}}{${b}}`;
  const par = a => t`\left(${a}\right)`;
  const root = a => t`\sqrt{${a}}`;
  const abs = a => t`\left|${a}\right|`;
  const log = a => t`\ln ${a}`;
  const exp = a => `e^{${a}}`;
  const pow = (a,n) => n === 0 ? "" : n === 1 ? a : `${a}^{${n}}`;
  const gcd = (a,b) => b ? gcd(b,a%b) : a;
  function term(n, f = "", d = 1) {
    if (!n) return "0";
    const g = gcd(Math.abs(n),Math.abs(d));
    const a = Math.abs(n)/g, b = Math.abs(d)/g;
    const c = b !== 1 ? frac(a,b) : a === 1 && f ? "" : String(a);
    return (n*d < 0 ? "-" : "") + c + f;
  }
  const add = (...list) => list.map(String).filter(s=>s !== "0").map((s,i) =>
    (i && !s.startsWith("-") ? "+" : "") + s).join("") || "0";
  const linear = (m,b,x="x") => add(term(m,x),b);
  const shift = (h,x="x") => linear(1,h,x);
  const group = (h,x="x") => h ? par(shift(h,x)) : x;
  const times = (...xs) => xs.filter(x=>x && x!=="1").join(t`\,`);
  const polynomial = (c,integrate=false,x="x") => add(...c.map((a,i) =>
    integrate ? term(a,pow(x,i+1),i+1) : term(a,pow(x,i))).reverse());
  const duStep = (u,d) => t`Set \(u=${u}\). Then \(du=${d}\,dx\).`;
  const signedPair = (A,B) => [add(A,B),add(A,neg(B)),add(neg(A),B),add(neg(A),neg(B))];
  const neg = s => s.startsWith("-") ? s.slice(1) : "-" + s;
  const parts = "Integration by parts", sub = "Substitution", partial = "Partial fractions";
  const partsRule = t`\int U\,dV=UV-\int V\,dU`;

  // Choose nonzero residues, then reconstruct the numerator.
  const rational = [];
  for (const [u,d,domain] of [
    ["x^2","2x",""], ["x^3","3x^2","x>0"], ["e^x","e^x",""],
    [t`\sin x`,t`\cos x`,""], [t`\cos x`,t`-\sin x`,""], [t`\ln x`,frac(1,"x"),"x>1"]
  ]) {
    for (const [a,b,A,B] of [[2,3,1,-1],[2,4,2,-1],[3,5,1,2],[2,5,-1,3]]) {
      const m = A+B, c = A*b+B*a;
      const den = x => group(a,x)+group(b,x);
      const num = x => linear(m,c,x);
      const numerator = m && c ? par(num(u)) : num(u);
      const f = frac(times(d,numerator),den(u));
      const simple = add(frac(A,shift(a,"u")),term(Math.sign(B),frac(Math.abs(B),shift(b,"u"))));
      const choices = signedPair(term(A,log(group(a,u))),term(B,log(group(b,u))));
      rational.push(item(f, choices,
        "The same inner function appears in both factors. Find its differential before separating the fractions.",
        [duStep(u,d) + t` This leaves \(\int ${frac(num("u"),den("u"))}\,du\).`,
         t`Write the numerator as \(P(u+${b})+Q(u+${a})\). Taking \(u=-${a}\) and \(u=-${b}\) gives \(P=${A}\), \(Q=${B}\).`,
         t`The integrand in \(u\) becomes \(${simple}\). Integrate the two reciprocals as logarithms and substitute back.`], {domain}));
    }
  }
  grade("Substitution and partial fractions", "Expose a rational function of one variable and separate its linear factors.",
    t`\frac{mu+c}{(u+a)(u+b)}=\frac{P}{u+a}+\frac{Q}{u+b}`, [sub,partial], rational);

  const products = [];
  for (const [u,numerator,domain,denominator] of [
    ["x^2+1","2x",""], ["x^3+2","3x^2","x>0"], ["1+"+root("x+1"),"1","x>-1","2"+root("x+1")],
    ["e^x+1","e^x",""], [t`\ln^2 x+1`,t`2\ln x`,"x>0","x"], [t`2+\sin x`,t`\cos x`,""]
  ]) {
    const v = par(u);
    const d = denominator ? frac(numerator,denominator) : numerator;
    const integrand = factor => {
      const product = times(numerator,v,factor);
      return denominator ? frac(product,denominator) : product;
    };
    const sin = z=>t`\sin ${z}`, cos = z=>t`\cos ${z}`;
    for (const [law,F,G] of [
      [exp,exp,exp], [sin,z=>"-"+cos(z),z=>"-"+sin(z)], [cos,sin,z=>"-"+cos(z)]
    ]) {
      const choices = signedPair(term(F(v).startsWith("-") ? -1 : 1,times(v,F(v).replace(/^-/,""))),neg(G(v)));
      products.push(item(integrand(law(v)), choices,
        "Remove the inner derivative first. In the resulting product, differentiate the linear factor.",
        [duStep(u,d)+t` The integral becomes \(\int u\,${law("u")}\,du\).`,
         t`A primitive of \(${law("u")}\) is \(V=${F("u")}\). By parts the integral is \(uV-\int V\,du\).`,
         t`Here \(\int V\,du=${G("u")}+C\). Subtract this primitive and replace \(u\) by \(${u}\).`], {domain}));
    }
    products.push(item(integrand(log(v)), signedPair(times(frac(pow(v,2),2),log(v)),neg(frac(pow(v,2),4))),
      "After changing variables, differentiate the logarithm so that its reciprocal cancels one power.",
      [duStep(u,d)+t` The integral becomes \(\int u\ln u\,du\).`,
       t`Choose \(U=\ln u\) and \(dV=u\,du\). Then \(dU=du/u\) and \(V=u^2/2\).`,
       t`By parts this gives \(\frac{u^2}{2}\ln u-\int\frac{u}{2}\,du\). Subtract \(u^2/4\) and restore \(x\).`], {domain}));
  }
  grade("Substitution and parts", "Change variables to turn a composite product into one suited to integration by parts.",
    partsRule,[sub,parts],products);


  const trig = [];
  for (const odd of [3,5]) for (const m of [2,4,6]) for (const k of [1,2]) for (const sineOdd of [false,true]) {
    const arg = k===1 ? "x" : "(2x)";
    const U = sineOdd ? t`\cos` : t`\sin`;
    const V = sineOdd ? t`\sin` : t`\cos`;
    const sign = sineOdd ? -1 : 1;
    const p = (odd-1)/2;
    const coeffs = p===1 ? [1,-1] : [1,-2,1];
    const angle = (op,n=1) => pow(op,n)+" "+arg;
    const poly = add(...coeffs.map((c,j)=>term(c,pow("u",m+2*j))));
    const primitive = (s,wrong) => add(...coeffs.map((c,j)=>{
      const r = m+2*j+1;
      return term(s*(wrong ? Math.abs(c) : c),angle(U,r),k*r);
    }));
    const choices = [primitive(sign,false),primitive(-sign,false),primitive(sign,true),primitive(-sign,true)];
    trig.push(item(times(angle(U,m),angle(V,odd)), choices,
      "Keep one factor from the odd power for the differential. Convert the remaining pairs using the Pythagorean identity.",
      [t`Write \(${angle(V,odd)}=${angle(V)}${pow(par("1-"+angle(U,2)),p)}\).`,
       t`Choose \(u=${angle(U)}\). Then \(du=${term(sign*k,angle(V))}\,dx\), so the integral becomes \(${term(sign,t`\int`,k)} ${pow("u",m)}${pow("(1-u^2)",p)}\,du\).`,
       t`The product expands to \(${poly}\). Integrate each power, retain the factor \(${term(sign,"",k)}\) and replace \(u\).`]));
  }
  grade("Trigonometric powers", "Reserve an odd factor and convert the rest to a polynomial in the other trigonometric function.",
    t`\sin^2 z+\cos^2 z=1`,["Trigonometric identity",sub],trig);

  // Build numerator = quotient × denominator + nonzero constant.
  const divide = [];
  const shifts = [[1,2],[-1,3],[2,3],[-2,4],[3,4],[-3,5]];
  for (const [q,k] of [[[1],1], [[0,1],-2], [[-1,2],3], [[1,0,1],2]]) {
    for (const [h,a] of shifts) {
      const D = [h*h+a*a,2*h,1], r = k*a;
      const P = Array(q.length+2).fill(0);
      P[0] = r;
      q.forEach((c,i)=>D.forEach((d,j)=>{ P[i+j]+=c*d; }));
      const arg = frac(shift(h),a);
      const atan = t`\arctan${par(arg)}`;
      const F = polynomial(q,true);
      const choices = [add(F,term(k,atan)),add(F,term(-k,atan)),add(F,term(2*k,atan)),term(k,atan)];
      divide.push(item(frac(polynomial(P),polynomial(D)), choices,
        "Divide until the remainder is constant. Then compare the quadratic with a shifted sum of squares.",
        [t`Polynomial division gives quotient \(${polynomial(q)}\) and remainder \(${r}\). The polynomial part integrates to \(${F}\) up to a constant.`,
         t`Complete the square. The denominator is \(${pow(group(h),2)}+${a*a}\).`,
         t`Put \(u=${arg}\). With \(dx=${a}\,du\), the remainder contributes \(${term(k,t`\int`)}\frac{du}{1+u^2}\). Use the inverse tangent.`]));
    }
  }
  grade("Division and the inverse tangent", "Separate a polynomial part and complete the square in the remainder.",
    t`\int\frac{du}{u^2+a^2}=\frac{1}{a}\arctan\frac{u}{a}+C,\quad a>0`,
    ["Polynomial division","Completing the square"],divide);

  const radicals = [];
  for (const [b,d] of [[1,2],[-1,3],[2,-1],[-3,-2]]) for (const [h,a] of shifts) {
    const Q = polynomial([a*a-h*h,-2*h,-1]);
    const N = linear(b,b*h+d);
    const asin = t`\arcsin${par(frac(shift(h),a))}`;
    const choices = signedPair(term(-b,root(Q)),term(d,asin));
    radicals.push(item(frac(N,root(Q)),choices,
      "Find the centre of the quadratic under the root. Separate the numerator into a multiple of the shifted variable and a constant.",
      [t`Complete the square to get \(${Q}=${a*a}-${pow(group(h),2)}\). Put \(u=${shift(h)}\), so \(du=dx\).`,
       t`The numerator becomes \(${linear(b,d,"u")}\). Split it over \(\sqrt{${a*a}-u^2}\).`,
       t`Since the radicand has derivative \(-2u\), the linear part gives \(${term(-b,root(a*a+"-u^2"))}\). The constant part gives \(${term(d,t`\arcsin(u/${a})`)}\). Restore \(x\).`],
      {domain: t`${abs(shift(h))}<${a}`}));
  }
  grade("Splitting a radical integral", "Complete the square, then separate a derivative term from an inverse sine term.",
    t`\int\frac{bu+d}{\sqrt{a^2-u^2}}\,du=-b\sqrt{a^2-u^2}+d\arcsin\frac{u}{a}+C`,
    ["Completing the square","Splitting the numerator"],radicals);


  const logged = [];
  for (const n of [1,2]) for (const a of [0,1,2,3]) for (const gap of [1,2,3]) {
    const b = a+gap;
    const A = shift(a), B = shift(b);
    const P = pow(group(a),n);
    const L = log(group(b));
    const k = gap**n;
    const top = term(n*k,L);
    const product = frac(term(k,L),P);
    const logPair = (s,r) => add(term(s,log(group(a))),term(r,log(group(b))));
    const firstSign = n===1 ? 1 : -1;
    const answer = (p,s,r) => add(term(p,product),n===2 ? "-"+frac(gap,A) : 0,logPair(s,r));
    const choices = [answer(-1,firstSign,-firstSign),answer(1,firstSign,-firstSign),
      answer(-1,-firstSign,firstSign),answer(-1,firstSign,firstSign)];
    const separated = n===1 ? t`${frac(1,A)}-${frac(1,B)}`
      : t`${frac(gap,P)}-${frac(1,A)}+${frac(1,B)}`;
    logged.push(item(frac(top,pow(group(a),n+1)), choices,
      "Differentiate the logarithm. Its derivative supplies a second linear factor in the denominator.",
      [t`Use \(U=${L}\) and \(dV=${frac(n*k,pow(group(a),n+1))}\,dx\). Then \(dU=${frac(1,B)}\,dx\) and \(V=-${frac(k,P)}\).`,
       t`Integration by parts gives \(-${product}\) plus the integral of \(${frac(k,P+group(b))}\).`,
       t`Separate that rational function into \(${separated}\). Multiply back by the common denominator to check the numerators.`,
       n===1 ? "Integrate the two simple reciprocals as logarithms and combine them with the product."
         : t`The squared denominator contributes \(-${frac(gap,A)}\). The two simple reciprocals give logarithms with opposite signs.`],
      {domain:"x>0"}));
  }
  grade("Parts and partial fractions", "Differentiate a logarithm by parts and then decompose the remaining rational function.",
    partsRule,[parts,partial],logged);

  const cyclic = [];
  for (const [a,b] of [[1,1],[2,1],[1,2],[3,1],[2,3],[3,2],[-1,1],[-2,1],[-1,2],[-3,1],[-2,3],[-3,2]]) {
    for (const sine of [true,false]) {
      const arg = b===1 ? "x" : `(${b}x)`;
      const S = (sine ? t`\sin ` : t`\cos `)+arg;
      const T = (sine ? t`\cos ` : t`\sin `)+arg;
      const E = exp(term(a,"x"));
      const r = sine ? b : -b;
      const D = a*a+b*b;
      const R = (p,q) => E+par(add(term(p,S),term(q,T)));
      const choices = [frac(R(a,-r),D),frac(R(a,r),D),frac(R(-a,-r),D),R(a,-r)];
      cyclic.push(item(times(E,S), choices,
        "Use the exponential as the factor to integrate both times. Give the original integral a name so it can be collected on one side.",
        [t`Call the given integral \(I\) and put \(J=\int ${E}\,${T}\,dx\). Work up to an additive constant.`,
         t`Integration by parts on each product gives \(${term(a,"I")}=${add(times(E,S),term(-r,"J"))}\) and \(${term(a,"J")}=${add(times(E,T),term(r,"I"))}\).`,
         t`Multiply the first equation by \(${a}\) and substitute for \(${term(a,"J")}\). This gives \(${term(a*a,"I")}=${R(a,-r)}-${term(b*b,"I")}\).`,
         t`Move the last term to the left. Its addition gives \(${D}I\), so divide by \(${D}\) and restore the constant.`]));
    }
  }
  grade("Solving a recurring integral", "Use parts twice, then solve a linear equation for the original integral.",
    t`I=A-kI\ \Longrightarrow\ I=\frac{A}{1+k},\quad k\ne-1`,[parts,"Solving a linear equation"],cyclic);

  const circles = [];
  for (const k of [1,2]) for (const h of [0,1,-1]) for (const a of [2,3,4,5]) {
    const y = linear(k,h);
    const Y = y==="x" ? y : par(y);
    const Q = a*a+"-"+pow(Y,2);
    const f = frac(pow(Y,2),root(Q));
    const theta = t`\arcsin${par(frac(y,a))}`;
    const answer = (d,s) => add(term(a*a,theta,2*d),term(s,Y+root(Q),2*d));
    const choices = [answer(k,-1),answer(k,1),answer(3-k,-1),answer(3-k,1)];
    circles.push(item(f,choices,
      "Make the root a cosine by choosing a sine substitution. Check the multiplier in the differential before reducing the squared sine.",
      [t`Put \(${y}=${a}\sin\theta\) with \(-\pi/2<\theta<\pi/2\). The root is \(${a}\cos\theta\) and \(dx=${term(a,t`\cos\theta`,k)}\,d\theta\).`,
       t`Cancel the cosines to get \(${term(a*a,t`\int`,k)}\sin^2\theta\,d\theta\). Use \(\sin^2\theta=(1-\cos 2\theta)/2\).`,
       t`A primitive is \(${term(a*a,t`\theta`,2*k)}-${term(a*a,t`\sin 2\theta`,4*k)}\).`,
       t`Substitute \(\theta=${theta}\). Since \(\sin 2\theta=2\sin\theta\cos\theta\), replace it with \(${frac("2"+Y+root(Q),a*a)}\).`],
      {domain:t`${abs(y)}<${a}`}));
  }
  grade("Trigonometric substitution", "Remove a circular radical and integrate the resulting squared sine by reducing its power.",
    t`\sin^2\theta=\frac{1-\cos 2\theta}{2}`,
    ["Trigonometric substitution","Power reduction"],circles);


  // On the positive half of the interval, |x|^(n-1) is exactly the
  // differential factor needed for the substitution u = x^n.
  const parity = [];
  const odds = [t`\sin x`,frac("x","1+x^2"),t`x^3\cos x`,"x"+exp("-x^2")];
  for (const n of [2,4]) for (const L of [1,2]) for (const a of [1,2]) {
    const X = pow("x",n);
    const z = pow(abs("x"),n-1);
    const b = L**n;
    const ratio = (p,q) => term(p,"",q);
    const forms = [
      [frac(z,a+"+"+X),frac(1,a+"+u"),log(par(a+"+u")), log(par(ratio(a+b,a))),1],
      [z+exp(term(-a,X)),exp(term(-a,"u")),neg(frac(exp(term(-a,"u")),a)),par("1-"+exp(-a*b)),a],
      [z+pow(par(a+"+"+X),2),pow(par(a+"+u"),2),frac(pow(par(a+"+u"),3),3),String((a+b)**3-a**3),3]
    ];
    for (const [even,H,F,difference,d] of forms) {
      const odd = odds[parity.length%odds.length];
      const ans = (scale,divisor=n*d) => /^\d+$/.test(difference)
        ? term(scale*Number(difference),"",divisor) : term(scale,difference,divisor);
      const choices = [ans(2),ans(1),ans(-2),ans(4)];
      parity.push(item(par(add(odd,even)),choices,
        "Test the two summands separately under a change of sign. The absolute value is simpler on the positive half.",
        [t`The term \(${odd}\) is odd and integrates to zero. The other term is even, so double its integral from \(0\) to \(${L}\).`,
         t`Here \(|x|=x\). Use \(u=${X}\), \(du=${term(n,pow("x",n-1))}\,dx\). The limits are now \(0\) and \(${b}\).`,
         t`This gives \(${term(2,t`\int`,n)}_0^{${b}} ${H}\,du\). A primitive of \(${H}\) is \(${F}\). Subtract its value at zero from its value at \(${b}\) and include the outside factor.`],
        {bounds:[-L,L]}));
    }
  }
  grade("Parity and substitution", "Cancel an odd term and then change variables on the positive half of a symmetric interval.",
    t`\int_{-a}^{a}f(x)\,dx=\int_0^a(f(x)+f(-x))\,dx`,["Parity",sub],parity);

  const reflect = [];
  const pi = t`\pi`, sine = t`\sin x`, cosine = t`\cos x`;
  for (const weight of ["x",frac("x^2",t`x^2+(\pi-x)^2`)]) for (const a of [2,3,4,5]) {
    const K = weight==="x" ? pi : "1";
    const angle = par(frac(1,a));
    const forms = [
      [frac(sine,add(a*a,pow(t`\cos`,2)+" x")),frac(1,a*a+"+u^2"),
        term(1,t`\arctan(u/${a})`,a),t`\arctan${angle}`,a],
      [frac(sine,root(a*a+"-"+pow(t`\cos`,2)+" x")),frac(1,root(a*a+"-u^2")),
        t`\arcsin(u/${a})`,t`\arcsin${angle}`,1],
      [times(sine,t`\cos(${a}\cos x)`),t`\cos(${a}u)`,
        term(1,t`\sin(${a}u)`,a),t`\sin(${a})`,a]
    ];
    for (const [kernel,H,F,B,d] of forms) {
      const ans = (p,q,body=K) => term(p,times(body,B),q);
      const choices = [ans(1,d),ans(2,d),ans(-1,d),ans(1,d,K==="1" ? pi : "1")];
      reflect.push(item(times(weight,kernel),choices,
        "Replace x by its reflection about the midpoint. Check which factor stays fixed before adding the two integrals.",
        [t`Write the integrand as \(w(x)g(x)\), where \(w(x)=${weight}\). Under \(x\mapsto\pi-x\), the sine stays fixed and the cosine changes sign. Thus \(g(\pi-x)=g(x)\).`,
         t`Since \(w(x)+w(\pi-x)=${K}\), adding the reflected integral to the original gives \(2I=${K==="1"?"":K}\int_0^\pi ${kernel}\,dx\).`,
         t`Set \(u=\cos x\), \(du=-\sin x\,dx\). Reversing the limits cancels the minus sign, so \(2I=${K==="1"?"":K}\int_{-1}^{1} ${H}\,du\).`,
         t`Use the odd primitive \(${F}\). The endpoint difference is twice its value at \(1\). Divide the equation by two.`],
        {bounds:[0,pi]}));
    }
  }
  grade("Reflection and substitution", "Add the reflected integral to remove a weight and simplify the remaining nonconstant function.",
    t`2I=\int_a^b[f(x)+f(a+b-x)]\,dx`,["Reflection",sub],reflect);


  const split = [];
  for (const [u,d,sets] of [
    ["x^2","2x",[[0,1,2],[0,2,3],[1,2,4],[1,3,4]]],
    ["x^3","3x^2",[[0,1,2],[0,2,3],[1,2,3],[1,3,4]]],
    ["x^4","4x^3",[[0,1,2],[0,2,3],[1,2,3],[1,3,4]]],
    [root("x"),frac(1,"2"+root("x")),[[1,2,4],[1,3,6],[2,3,5],[1,4,5]]],
    [log("x"),frac(1,"x"),[[0,1,3],[0,2,5],[1,2,5],[1,4,6]]],
    ["e^x","e^x",[[1,2,5],[1,3,4],[2,4,5],[1,5,7]]]
  ]) {
    for (const row of sets) {
      // For powers the row contains x values. For the other functions
      // it contains image values with simple exact inverse images.
      const power = u.startsWith("x^") ? Number(u.slice(-1)) : 0;
      const [A,k,B] = power ? row.map(x=>x**power) : row;
      const [lo,c,hi] = row.map(r => power ? r : u===root("x") ? r*r
        : u===log("x") ? (r===0?"1":r===1?"e":exp(r)) : r===1?"0":log(r));
      const p = k-A, q = B-k;
      const choices = [p*p+q*q,q*q-p*p,p*p-q*q,(p+q)**2].map(n=>term(n,"",2));
      split.push(item(times(d,abs(u+"-"+k)),choices,
        "Find where the expression between the bars changes sign. Track the corresponding split point when changing variables.",
        [t`The function \(${u}\) increases here. The expression inside the absolute value is zero at \(x=${c}\). Split there, reversing the sign on the left piece.`,
         duStep(u,d)+t` The lower limit, split point and upper limit become \(${A}\), \(${k}\) and \(${B}\).`,
         t`Evaluate \(\int_{${A}}^{${k}}(${k}-u)\,du+\int_{${k}}^{${B}}(u-${k})\,du\). The contributions are \(${frac(p+"^2",2)}\) and \(${frac(q+"^2",2)}\). Add them.`],
        {bounds:[lo,hi]}));
    }
  }
  grade("Absolute values and substitution", "Split at a sign change and transform the limits on each piece.",
    t`|v|=-v\ (v<0),\qquad |v|=v\ (v\ge0)`,["Splitting at a sign change",sub],split);

  const limits = [];
  for (const [u,d,lo,hi,A,B] of [
    ["x^2+1","2x",0,2,1,5], ["x^3+1","3x^2",0,2,1,9],
    ["1+"+root("x"),frac(1,"2"+root("x")),1,4,2,3],
    [t`\ln^2 x`,frac(t`2\ln x`,"x"),"e","e^2",1,4],
    ["e^x+1","e^x",0,log(3),2,4], ["x^2+x","(2x+1)",1,2,2,6]
  ]) {
    const inner = par(u);
    const sin = x=>t`\sin ${x}`, cos = x=>t`\cos ${x}`;
    for (const [body,U,V,rest,F] of [
      [z=>times(z,exp("-"+z)),"u","-"+exp("-u"),"-"+exp("-u"),
        (x,s)=>term(-(x+s),exp(-x))],
      [z=>times(z,log(z)),log("u"),frac("u^2",2),frac("u^2",4),
        (x,s)=>add(x===1 ? 0 : term(x*x,log(x),2),term(-s*x*x,"",4))],
      [z=>times(z,sin(z)),"u","-"+cos("u"),"-"+sin("u"),
        (x,s)=>add(term(-x,cos(x)),term(s,sin(x)))],
      [z=>times(z,cos(z)),"u",sin("u"),"-"+cos("u"),
        (x,s)=>add(term(x,sin(x)),term(s,cos(x)))]
    ]) {
      const at = (s,reverse) => par(F(reverse?A:B,s))+"-"+par(F(reverse?B:A,s));
      const choices = [at(1,false),at(-1,false),at(1,true),at(-1,true)];
      limits.push(item(times(d,body(inner)),choices,
        "Change both endpoints with the inner function. Use parts in the new variable and evaluate there.",
        [duStep(u,d)+t` At \(x=${lo}\) and \(x=${hi}\), the new limits are \(${A}\) and \(${B}\).`,
         t`For \(\int_{${A}}^{${B}} ${body("u")}\,du\), use parts with \(U=${U}\) and \(V=${V}\).`,
         t`A primitive of \(V\,dU\) is \(${rest}\). Subtract it from \(UV\). The resulting primitive takes values \(${F(A,1)}\) at the lower limit and \(${F(B,1)}\) at the upper limit.`],
        {bounds:[lo,hi]}));
    }
  }
  grade("New limits and parts", "Change both bounds, then integrate the transformed product by parts.",
    t`\int_A^B U\,dV=[UV]_A^B-\int_A^B V\,dU`,["Changing variables and limits",parts],limits);

  return grades;
})();
