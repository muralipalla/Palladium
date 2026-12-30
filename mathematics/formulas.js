// Keep formulae as TeX and mark just the maths in running text with \( ... \).
(() => {
  const t = String.raw;
  const formula = (label, tex) => ({ label, tex });

  window.MathematicsNotes = [
    {
      id: "trigonometry",
      title: "Trigonometry",
      topics: [
        {
          id: "radians",
          title: "Degrees, radians and the unit circle",
          intro: t`Use radians for arc length, sector area and calculus. A full turn is \(2\pi\) radians.`,
          entries: [
            formula("Degrees to radians", t`\theta_{\rm rad}=\theta_{\rm deg}\cdot\frac{\pi}{180}`),
            formula("Radians to degrees", t`\theta_{\rm deg}=\theta_{\rm rad}\cdot\frac{180}{\pi}`),
            formula("Unit circle point", t`(x,y)=(\cos\theta,\sin\theta)`),
            formula("Arc length", t`s=r\theta\quad(\theta\ge 0)`),
            formula("Sector area", t`A=\tfrac12 r^2\theta\quad(0\le\theta\le2\pi)`)
          ],
          example: t`For a circle of radius 6 cm, \(60^\circ=\pi/3\) gives an arc of length \(6\cdot\pi/3=2\pi\) cm.`
        },
        {
          id: "standard-angles",
          title: "Exact values at standard angles",
          intro: t`For sine, take the square roots of \(0,1,2,3,4\) and divide by 2. Reverse that list for cosine. A dash means undefined.`,
          entries: [
            formula("Common angles", t`\begin{array}{cc|ccc}
              \text{deg}&\text{rad}&\sin&\cos&\tan\\ \hline
              0&0&0&1&0\\[3pt]
              30&\pi/6&1/2&\sqrt3/2&1/\sqrt3\\[3pt]
              45&\pi/4&1/\sqrt2&1/\sqrt2&1\\[3pt]
              60&\pi/3&\sqrt3/2&1/2&\sqrt3\\[3pt]
              90&\pi/2&1&0&\text{—}
            \end{array}`)
          ],
          example: t`At \(30^\circ\), divide sine by cosine to get \(\tan 30^\circ=\frac{1/2}{\sqrt3/2}=\frac{\sqrt3}{3}\).`
        },
        {
          id: "pythagorean-identities",
          title: "Ratios and Pythagorean identities",
          intro: t`Divide the unit circle identity by \(\cos^2 x\) or \(\sin^2 x\) to obtain the other two identities. Only divide by a nonzero value.`,
          entries: [
            formula("Tangent", t`\tan x=\frac{\sin x}{\cos x}`),
            formula("Cotangent", t`\cot x=\frac{\cos x}{\sin x}`),
            formula("Secant", t`\sec x=\frac1{\cos x}`),
            formula("Cosecant", t`\csc x=\operatorname{cosec}x=\frac1{\sin x}`),
            formula("Unit circle", t`\sin^2 x+\cos^2 x=1`),
            formula("Tangent and secant", t`1+\tan^2 x=\sec^2 x`),
            formula("Cotangent and cosecant", t`1+\cot^2 x=\csc^2 x`)
          ],
          example: t`If \(\tan x=3/4\), then \(\sec^2 x=1+9/16=25/16\). In quadrant III, cosine is negative, so \(\sec x=-5/4\).`
        },
        {
          id: "related-angles",
          title: "Related angles and periods",
          intro: "Reduce the angle to one turn. Use the quadrant to choose the sign. In formulas with two signs, take the upper signs together or the lower signs together.",
          entries: [
            formula("Odd functions", t`\sin(-x)=-\sin x,\quad\tan(-x)=-\tan x`),
            formula("Even function", t`\cos(-x)=\cos x`),
            formula("Quarter turn · sine", t`\sin(\tfrac\pi2\pm x)=\cos x`),
            formula("Quarter turn · cosine", t`\cos(\tfrac\pi2\pm x)=\mp\sin x`),
            formula("Quarter turn · tangent", t`\tan(\tfrac\pi2\pm x)=\mp\cot x`),
            formula("Half turn · sine", t`\sin(\pi\pm x)=\mp\sin x`),
            formula("Half turn · cosine", t`\cos(\pi\pm x)=-\cos x`),
            formula("Half turn · tangent", t`\tan(\pi\pm x)=\pm\tan x`),
            formula("Full turn", t`\begin{aligned}\sin(2\pi+x)&=\sin x\\\cos(2\pi+x)&=\cos x\end{aligned}`)
          ],
          example: t`Write \(150^\circ=180^\circ-30^\circ\). In quadrant II, \(\cos150^\circ=-\cos30^\circ=-\sqrt3/2\).`
        },
        {
          id: "sum-difference",
          title: "Sums and differences of angles",
          intro: "Split an unfamiliar angle into two standard angles. The cosine formula changes the sign between the two products.",
          entries: [
            formula("Sine", t`\sin(A\pm B)=\sin A\cos B\pm\cos A\sin B`),
            formula("Cosine", t`\cos(A\pm B)=\cos A\cos B\mp\sin A\sin B`),
            formula("Tangent, where defined", t`\tan(A\pm B)=\frac{\tan A\pm\tan B}{1\mp\tan A\tan B}`)
          ],
          example: t`Split \(75^\circ\) into \(45^\circ+30^\circ\). Then \(\sin75^\circ=\frac{\sqrt2}{2}\frac{\sqrt3}{2}+\frac{\sqrt2}{2}\frac12=\frac{\sqrt6+\sqrt2}{4}\).`
        },
        {
          id: "multiple-angles",
          title: "Double and triple angles",
          intro: "Choose the form of cosine that uses the function you already know. For tangent, check that both sides exist.",
          entries: [
            formula("Double angle · sine", t`\sin 2x=2\sin x\cos x`),
            formula("Double angle · cosine", t`\begin{aligned}\cos 2x&=\cos^2 x-\sin^2 x\\&=2\cos^2 x-1\\&=1-2\sin^2 x\end{aligned}`),
            formula("Double angle · tangent", t`\tan 2x=\frac{2\tan x}{1-\tan^2 x}`),
            formula("Triple angle · sine", t`\sin 3x=3\sin x-4\sin^3 x`),
            formula("Triple angle · cosine", t`\cos 3x=4\cos^3 x-3\cos x`),
            formula("Triple angle · tangent", t`\tan 3x=\frac{3\tan x-\tan^3 x}{1-3\tan^2 x}`)
          ],
          example: t`If \(\sin x=3/5\), use the sine form to get \(\cos 2x=1-2(3/5)^2=7/25\).`
        },
        {
          id: "half-angles",
          title: "Half angles and power reduction",
          intro: t`To take a square root, choose the sign from the quadrant of \(x/2\). In the tangent identities, use a fraction whose denominator is nonzero.`,
          entries: [
            formula("Half angle · sine", t`\sin\tfrac x2=\pm\sqrt{\tfrac{1-\cos x}{2}}`),
            formula("Half angle · cosine", t`\cos\tfrac x2=\pm\sqrt{\tfrac{1+\cos x}{2}}`),
            formula("Half angle · tangent", t`\tan\tfrac x2=\frac{\sin x}{1+\cos x}=\frac{1-\cos x}{\sin x}`),
            formula("Squared sine", t`\sin^2 x=\tfrac12(1-\cos 2x)`),
            formula("Squared cosine", t`\cos^2 x=\tfrac12(1+\cos 2x)`)
          ],
          example: t`Since \(15^\circ\) is in quadrant I, take the positive root. Then \(\sin15^\circ=\sqrt{(1-\cos30^\circ)/2}=\frac{\sqrt{2-\sqrt3}}2\).`
        },
        {
          id: "product-to-sum",
          title: "Products into sums",
          intro: "Replace two factors with a sum or difference before integrating. For a sine times a cosine, write the sine first.",
          entries: [
            formula("Two sines", t`2\sin A\sin B=\cos(A-B)-\cos(A+B)`),
            formula("Two cosines", t`2\cos A\cos B=\cos(A-B)+\cos(A+B)`),
            formula("Sine and cosine", t`2\sin A\cos B=\sin(A+B)+\sin(A-B)`)
          ],
          example: t`For \(A=2x\) and \(B=5x\), the difference is negative. Thus \(2\sin2x\cos5x=\sin7x-\sin3x\).`
        },
        {
          id: "sum-to-product",
          title: "Sums into products",
          intro: t`First find the half-sum \(p=(A+B)/2\) and half-difference \(q=(A-B)/2\). Both are angles.`,
          entries: [
            formula("Sum of sines", t`\sin A+\sin B=2\sin p\cos q`),
            formula("Difference of sines", t`\sin A-\sin B=2\cos p\sin q`),
            formula("Sum of cosines", t`\cos A+\cos B=2\cos p\cos q`),
            formula("Difference of cosines", t`\cos A-\cos B=-2\sin p\sin q`)
          ],
          example: t`For \(5x\) and \(x\), the half-sum is \(3x\) and the half-difference is \(2x\). Hence \(\cos5x-\cos x=-2\sin3x\sin2x\).`
        },
        {
          id: "trig-equations",
          title: "General solutions of equations",
          intro: t`Use any integer \(n\) to include all turns. For a restricted interval, keep only the solutions inside it.`,
          entries: [
            formula("Equal sines", t`\sin x=\sin a\iff x=n\pi+(-1)^n a`),
            formula("Equal cosines", t`\cos x=\cos a\iff x=2n\pi\pm a`),
            formula("Equal tangents, where defined", t`\tan x=\tan a\iff x=n\pi+a`)
          ],
          example: t`On \(0\le x<2\pi\), write \(\sin x=1/2=\sin(\pi/6)\). The solutions in quadrants I and II are \(\pi/6\) and \(5\pi/6\).`
        },
        {
          id: "principal-values",
          title: "Inverse trigonometric functions",
          intro: t`Each inverse returns just one principal angle. The notation \(\sin^{-1}x\) means \(\arcsin x\). The reciprocal of \(\sin x\) is \(\csc x\).`,
          entries: [
            formula("Inverse sine", t`\arcsin:[-1,1]\to[-\tfrac\pi2,\tfrac\pi2]`),
            formula("Inverse cosine", t`\arccos:[-1,1]\to[0,\pi]`),
            formula("Inverse tangent", t`\arctan:\mathbb R\to(-\tfrac\pi2,\tfrac\pi2)`),
            formula("Inverse cotangent", t`\cot^{-1}:\mathbb R\to(0,\pi)`),
            formula("Inverse secant, |x| ≥ 1", t`\sec^{-1}x=\arccos(1/x)`),
            formula("Inverse cosecant, |x| ≥ 1", t`\csc^{-1}x=\arcsin(1/x)`),
            formula("Complementary angles", t`\arcsin x+\arccos x=\tfrac\pi2,\quad |x|\le1`)
          ],
          example: t`Since \(\sin(5\pi/6)=1/2\), the principal value of \(\arcsin(\sin(5\pi/6))\) is \(\pi/6\).`
        }
      ]
    },
    {
      id: "algebra",
      title: "Algebraic identities",
      topics: [
        {
          id: "squares",
          title: "Squares and conjugate factors",
          intro: "Read the identities from left to right to expand, or from right to left to factorise. Check the sign of the middle term.",
          entries: [
            formula("Square of a sum", t`(a+b)^2=a^2+2ab+b^2`),
            formula("Square of a difference", t`(a-b)^2=a^2-2ab+b^2`),
            formula("Difference of squares", t`a^2-b^2=(a-b)(a+b)`),
            formula("Sum of squares", t`a^2+b^2=(a+b)^2-2ab`),
            formula("Three terms", t`\begin{aligned}(a+b+c)^2={}&a^2+b^2+c^2\\&+2(ab+bc+ca)\end{aligned}`),
            formula("Common first term", t`(x+a)(x+b)=x^2+(a+b)x+ab`)
          ],
          example: t`The middle term of \(9x^2-12x+4\) is \(-2(3x)(2)\). This makes the expression \((3x-2)^2\).`
        },
        {
          id: "cubes",
          title: "Cubes and their factors",
          intro: "For a sum or difference of cubes, the linear factor keeps the original sign. The middle term of the quadratic factor takes the opposite sign.",
          entries: [
            formula("Cube of a sum", t`(a+b)^3=a^3+3a^2b+3ab^2+b^3`),
            formula("Cube of a difference", t`(a-b)^3=a^3-3a^2b+3ab^2-b^3`),
            formula("Sum of cubes", t`a^3+b^3=(a+b)(a^2-ab+b^2)`),
            formula("Difference of cubes", t`a^3-b^3=(a-b)(a^2+ab+b^2)`),
            formula("Three cubes", t`\begin{aligned}&a^3+b^3+c^3-3abc\\&=(a+b+c)\\&\quad\cdot(a^2+b^2+c^2-ab-bc-ca)\end{aligned}`),
            formula("When a + b + c = 0", t`a^3+b^3+c^3=3abc`)
          ],
          example: t`Write \(8x^3+27=(2x)^3+3^3\). The factors are \((2x+3)(4x^2-6x+9)\).`
        },
        {
          id: "polynomial-factors",
          title: "Factors and remainders",
          intro: t`When dividing a polynomial by \(x-r\), substitute \(x=r\) to find the remainder. In the power identities, \(n\) is a positive integer.`,
          entries: [
            formula("Remainder theorem", t`P(x)=(x-r)Q(x)+P(r)`),
            formula("Factor theorem", t`(x-r)\mid P(x)\iff P(r)=0`),
            formula("Difference of powers", t`a^n-b^n=(a-b)\sum_{k=0}^{n-1}a^{n-1-k}b^k`),
            formula("Sum of odd powers", t`a^n+b^n=(a+b)\sum_{k=0}^{n-1}a^{n-1-k}(-b)^k`)
          ],
          example: t`For \(P(x)=x^3-4x^2+x+6\), \(P(2)=8-16+2+6=0\). Dividing gives \(P(x)=(x-2)(x^2-2x-3)\).`
        },
        {
          id: "indices",
          title: "Exponents, radicals and surds",
          intro: t`Take \(a,b>0\) for arbitrary real exponents and let \(n\) be a positive integer. A square root always gives the nonnegative value.`,
          entries: [
            formula("Product", t`a^p a^q=a^{p+q}`),
            formula("Quotient", t`\frac{a^p}{a^q}=a^{p-q}`),
            formula("Power of a power", t`(a^p)^q=a^{pq}`),
            formula("Power of a product", t`(ab)^p=a^pb^p`),
            formula("Zero and negative powers", t`a^0=1,\quad a^{-p}=\frac1{a^p}`),
            formula("Fractional powers", t`a^{m/n}=\sqrt[n]{a^m}`),
            formula("Square root of a square", t`\sqrt{x^2}=|x|,\quad x\in\mathbb R`),
            formula("Rationalise, a ≠ b", t`\frac1{\sqrt a-\sqrt b}=\frac{\sqrt a+\sqrt b}{a-b}`)
          ],
          example: t`First take the cube root, then square and invert. This gives \(27^{-2/3}=1/(\sqrt[3]{27})^2=1/9\).`
        },
        {
          id: "logarithms",
          title: "Laws of logarithms",
          intro: t`For real logarithms use \(x,y>0\) and a base \(b>0\), \(b\ne1\). A logarithm turns a product into a sum. Keep any sum inside a logarithm together.`,
          entries: [
            formula("Definition", t`\log_b x=p\iff b^p=x`),
            formula("Two reference values", t`\log_b 1=0,\quad \log_b b=1`),
            formula("Product", t`\log_b(xy)=\log_b x+\log_b y`),
            formula("Quotient", t`\log_b(x/y)=\log_b x-\log_b y`),
            formula("Power", t`\log_b(x^p)=p\log_b x`),
            formula("Change of base", t`\log_b x=\frac{\ln x}{\ln b},\quad\ln x=\log_e x`),
            formula("Inverse operations", t`b^{\log_b x}=x,\quad\log_b(b^p)=p`)
          ],
          example: t`Combine the two logarithms first. Then \(\log_2 24-\log_2 3=\log_2(24/3)=\log_2 8=3\).`
        },
        {
          id: "quadratics",
          title: "Quadratics and completing the square",
          intro: t`Write \(P(x)=ax^2+bx+c\), with real coefficients and \(a\ne0\). The sign of the discriminant tells you how many distinct real roots there are.`,
          entries: [
            formula("Discriminant", t`\Delta=b^2-4ac`),
            formula("Roots", t`\alpha,\beta=\frac{-b\pm\sqrt{\Delta}}{2a}`),
            formula("Number of real roots", t`\begin{cases}2&\Delta>0\\1&\Delta=0\\0&\Delta<0\end{cases}`),
            formula("Sum and product", t`\alpha+\beta=-\frac ba,\quad\alpha\beta=\frac ca`),
            formula("Factored form", t`P(x)=a(x-\alpha)(x-\beta)`),
            formula("Completed square", t`P(x)=a\left(x+\frac b{2a}\right)^2-\frac{\Delta}{4a}`),
            formula("Vertex", t`\left(-\frac b{2a},-\frac{\Delta}{4a}\right)`)
          ],
          example: t`Add and subtract \(3^2\) to get \(x^2+6x+4=(x+3)^2-5\). The minimum value is \(-5\) at \(x=-3\).`
        },
        {
          id: "binomial",
          title: "Binomial theorem",
          intro: t`For an integer \(n\ge0\), the expansion has \(n+1\) terms. Start the index at \(r=0\), so the term numbered \(r+1\) contains \(b^r\).`,
          entries: [
            formula("Coefficient", t`\binom nr=\frac{n!}{r!(n-r)!},\quad 0\le r\le n`),
            formula("Expansion", t`(a+b)^n=\sum_{r=0}^{n}\binom nr a^{n-r}b^r`),
            formula("General term", t`T_{r+1}=\binom nr a^{n-r}b^r`),
            formula("Symmetry", t`\binom nr=\binom n{n-r}`),
            formula("Sum of coefficients in (1 + x)ⁿ", t`\sum_{r=0}^{n}\binom nr=2^n`)
          ],
          example: t`To find the coefficient of \(x^2\) in \((2+x)^5\), set \(r=2\). It is \(\binom52 2^3=80\).`
        },
        {
          id: "progressions",
          title: "Arithmetic and geometric progressions",
          intro: t`Let \(a\) be the first term, \(T_n\) the term at position \(n\) and \(S_n\) the sum of the first \(n\) terms. Look for a common difference \(d\) or a common ratio \(r\).`,
          entries: [
            formula("Arithmetic term", t`T_n=a+(n-1)d`),
            formula("Arithmetic sum", t`S_n=\tfrac n2[2a+(n-1)d]`),
            formula("Geometric term", t`T_n=ar^{n-1}`),
            formula("Geometric sum, r ≠ 1", t`S_n=\frac{a(1-r^n)}{1-r}`),
            formula("Geometric sum, r = 1", t`S_n=na`),
            formula("Infinite geometric series", t`S_\infty=\frac{a}{1-r},\quad |r|<1`)
          ],
          example: t`In \(12+6+3+\cdots\), each term is half the previous term. Since \(|r|=1/2<1\), the sum is \(12/(1-1/2)=24\).`
        }
      ]
    },
    {
      id: "calculus",
      title: "Calculus",
      topics: [
        {
          id: "standard-limits",
          title: "Standard limits",
          intro: t`Use radians in trigonometric limits. Match the entire argument of the sine or tangent with the denominator, multiplying and dividing by a constant if needed.`,
          entries: [
            formula("Sine", t`\lim_{x\to0}\frac{\sin x}{x}=1`),
            formula("Tangent", t`\lim_{x\to0}\frac{\tan x}{x}=1`),
            formula("Cosine", t`\lim_{x\to0}\frac{1-\cos x}{x^2}=\frac12`),
            formula("Exponential, a > 0", t`\lim_{x\to0}\frac{a^x-1}{x}=\ln a`),
            formula("Natural logarithm", t`\lim_{x\to0}\frac{\ln(1+x)}{x}=1`),
            formula("Power", t`\lim_{x\to0}\frac{(1+x)^r-1}{x}=r`),
            formula("Euler’s number", t`\lim_{x\to0}(1+x)^{1/x}=e`)
          ],
          example: t`To evaluate \(\lim_{x\to0}\sin(3x)/x\), rewrite the expression as \(3\sin(3x)/(3x)\). The limit is \(3\cdot1=3\).`
        },
        {
          id: "first-principles",
          title: "Continuity and the derivative",
          intro: "A derivative measures instantaneous change. At an interior point, the two one-sided slopes must agree and be finite. Differentiability implies continuity.",
          entries: [
            formula("Continuity at a", t`\lim_{x\to a}f(x)=f(a)`),
            formula("Derivative at a", t`f'(a)=\lim_{h\to0}\frac{f(a+h)-f(a)}h`),
            formula("Tangent line", t`y-f(a)=f'(a)(x-a)`),
            formula("Second derivative", t`f''(x)=\frac{d}{dx}f'(x)`)
          ],
          example: t`For \(f(x)=x^2\), the difference quotient at \(a=3\) is \(((3+h)^2-9)/h=6+h\) for \(h\ne0\). Its limit is 6.`
        },
        {
          id: "power-rule",
          title: "Derivatives of powers and sums",
          intro: t`A prime denotes differentiation with respect to \(x\). Bring down the power, then subtract one from the exponent. Rewrite roots and reciprocals as powers first.`,
          entries: [
            formula("Constant", t`(c)'=0`),
            formula("Power, where differentiable", t`(x^n)'=nx^{n-1},\quad n\ne0`),
            formula("Reciprocal", t`\left(\frac1x\right)'=-\frac1{x^2},\quad x\ne0`),
            formula("Square root", t`(\sqrt x)'=\frac1{2\sqrt x},\quad x>0`),
            formula("Constant multiple", t`(cu)'=cu'`),
            formula("Sum or difference", t`(u\pm v)'=u'\pm v'`)
          ],
          example: t`For \(x>0\), rewrite \(y=3\sqrt x-2/x+5\) as \(3x^{1/2}-2x^{-1}+5\). Then \(y'=3/(2\sqrt x)+2/x^2\).`,
          grades: ["d1", "d2", "d3"]
        },
        {
          id: "trig-derivatives",
          title: "Derivatives of trigonometric functions",
          intro: "Use radians and work where each function is defined. The three names starting with “co” give derivatives with a minus sign.",
          entries: [
            formula("Sine", t`(\sin x)'=\cos x`),
            formula("Cosine", t`(\cos x)'=-\sin x`),
            formula("Tangent", t`(\tan x)'=\sec^2 x`),
            formula("Cotangent", t`(\cot x)'=-\csc^2 x`),
            formula("Secant", t`(\sec x)'=\sec x\tan x`),
            formula("Cosecant", t`(\csc x)'=-\csc x\cot x`)
          ],
          example: t`For \(y=2\cos x-3\cot x\), the two minus signs in the second term cancel. Hence \(y'=-2\sin x+3\csc^2 x\).`,
          grades: ["d4"]
        },
        {
          id: "exponential-derivatives",
          title: "Exponential and logarithmic derivatives",
          intro: t`Check whether the variable is in the exponent or in a logarithm. Here \(a\) is a constant with \(a>0\) and \(a\ne1\).`,
          entries: [
            formula("Natural exponential", t`(e^x)'=e^x`),
            formula("Other bases", t`(a^x)'=a^x\ln a`),
            formula("Natural logarithm, x > 0", t`(\ln x)'=\frac1x`),
            formula("Logarithm of a modulus, x ≠ 0", t`(\ln|x|)'=\frac1x`),
            formula("Other logarithms, x > 0", t`(\log_a x)'=\frac1{x\ln a}`)
          ],
          example: t`For \(x>0\), differentiate \(2^x+\log_2 x\) term by term. The result is \(2^x\ln2+1/(x\ln2)\).`,
          grades: ["d5", "d6"]
        },
        {
          id: "chain-rule",
          title: "Chain rule",
          intro: t`Name the inner function \(u=g(x)\). Differentiate the outside with respect to \(u\), keep \(u\) in place and multiply by \(u'\).`,
          entries: [
            formula("Composite function", t`\frac{d}{dx}f(g(x))=f'(g(x))g'(x)`),
            formula("Power of a function", t`(u^n)'=nu^{n-1}u'`),
            formula("Sine of a function", t`(\sin u)'=(\cos u)u'`),
            formula("Exponential", t`(e^u)'=e^u u'`),
            formula("Logarithm, u ≠ 0", t`(\ln|u|)'=\frac{u'}u`)
          ],
          example: t`Set \(u=1+x^2\) in \(y=\sin(1+x^2)\). Since \(u'=2x\), the derivative is \(y'=2x\cos(1+x^2)\).`,
          grades: ["d7", "d8"]
        },
        {
          id: "product-quotient",
          title: "Product and quotient rules",
          intro: t`For a product, differentiate one factor at a time and add. For instance, \((x\sin x)'=\sin x+x\cos x\). In a quotient, start with the numerator’s derivative and square the original denominator.`,
          entries: [
            formula("Product", t`(uv)'=u'v+uv'`),
            formula("Quotient, v ≠ 0", t`\left(\frac uv\right)'=\frac{u'v-uv'}{v^2}`),
            formula("Reciprocal, v ≠ 0", t`\left(\frac1v\right)'=-\frac{v'}{v^2}`)
          ],
          example: t`For \(y=x/e^x\), both \(v\) and \(v'\) equal \(e^x\). Hence \(y'=(e^x-xe^x)/e^{2x}=(1-x)e^{-x}\).`,
          grades: ["d9", "d10"]
        },
        {
          id: "inverse-trig-derivatives",
          title: "Inverse trigonometric derivatives",
          intro: t`Use principal inverse functions in radians, with \(\cot^{-1}x\in(0,\pi)\). For an inner function \(u(x)\), replace \(x\) by \(u\) and multiply by \(u'\).`,
          entries: [
            formula("Inverse sine, |x| < 1", t`(\arcsin x)'=\frac1{\sqrt{1-x^2}}`),
            formula("Inverse cosine, |x| < 1", t`(\arccos x)'=-\frac1{\sqrt{1-x^2}}`),
            formula("Inverse tangent", t`(\arctan x)'=\frac1{1+x^2}`),
            formula("Inverse cotangent", t`(\cot^{-1} x)'=-\frac1{1+x^2}`),
            formula("Inverse secant, |x| > 1", t`(\sec^{-1}x)'=\frac1{|x|\sqrt{x^2-1}}`),
            formula("Inverse cosecant, |x| > 1", t`(\csc^{-1}x)'=-\frac1{|x|\sqrt{x^2-1}}`)
          ],
          example: t`For \(y=\arctan(3x)\), the inner derivative is 3. Thus \(y'=3/(1+9x^2)\).`,
          grades: ["d11"]
        },
        {
          id: "log-differentiation",
          title: "Logarithmic differentiation",
          intro: t`Take logarithms when both base and exponent vary. For products and quotients use \(\ln|y|\) on intervals where all factors are nonzero. Multiply by \(y\) at the end.`,
          entries: [
            formula("Logarithmic derivative", t`(\ln|y|)'=\frac{y'}y`),
            formula("Variable power, u > 0", t`y=u^v\implies\ln y=v\ln u`),
            formula("After the product rule", t`y'=u^v\left(v'\ln u+v\frac{u'}u\right)`),
            formula("Product of nonzero factors", t`\frac{(uv)'}{uv}=\frac{u'}u+\frac{v'}v`)
          ],
          example: t`For \(y=x^x\) with \(x>0\), take \(\ln y=x\ln x\). Then \(y'/y=1+\ln x\), giving \(y'=x^x(1+\ln x)\).`,
          grades: ["d12"]
        },
        {
          id: "implicit-parametric",
          title: "Implicit and parametric derivatives",
          intro: t`In an implicit equation, treat \(y\) as a function of \(x\). If both coordinates depend on \(t\), differentiate each one with respect to \(t\).`,
          entries: [
            formula("Positive integer power of y", t`\frac{d}{dx}(y^n)=ny^{n-1}\frac{dy}{dx}`),
            formula("Circle, y ≠ 0", t`x^2+y^2=r^2\implies\frac{dy}{dx}=-\frac xy`),
            formula("Parametric slope, dx/dt ≠ 0", t`\frac{dy}{dx}=\frac{dy/dt}{dx/dt}`),
            formula("Second derivative, dx/dt ≠ 0", t`\frac{d^2y}{dx^2}=\frac{\frac d{dt}\left(\frac{dy}{dx}\right)}{dx/dt}`)
          ],
          example: t`When \(x=t^2\) and \(y=t^3\), the slope is \(3t^2/(2t)=3t/2\) for \(t\ne0\). At \(t=2\), the slope is 3.`
        },
        {
          id: "instantaneous-rate",
          title: "Instantaneous rate of change",
          intro: "Differentiate the formula first, then substitute the given time. State the rate in units of the quantity per unit of time.",
          entries: [
            formula("Average rate over h ≠ 0", t`\frac{Q(t+h)-Q(t)}{h}`),
            formula("Instantaneous rate", t`Q'(t)=\lim_{h\to0}\frac{Q(t+h)-Q(t)}h`),
            formula("Velocity from position", t`v(t)=s'(t)`),
            formula("Speed and acceleration", t`\text{speed}=|v(t)|,\quad a(t)=v'(t)`)
          ],
          example: t`A particle’s position is \(s(t)=t^2-6t\) metres with \(t\) in seconds. Then \(v(t)=2t-6\). At 2 seconds its velocity is \(-2\) m/s and its speed is 2 m/s.`,
          grades: ["a1"]
        },
        {
          id: "related-rates",
          title: "Related rates",
          intro: "Write an equation connecting the changing quantities. Differentiate with respect to time before substituting the measurements at that instant. Use a negative rate for a shrinking length.",
          entries: [
            formula("Chain rule for a changing radius", t`\frac{dA}{dt}=\frac{dA}{dr}\frac{dr}{dt}`),
            formula("Area of a circle", t`A=\pi r^2,\quad \frac{dA}{dt}=2\pi r\frac{dr}{dt}`),
            formula("Volume of a sphere", t`V=\frac43\pi r^3,\quad \frac{dV}{dt}=4\pi r^2\frac{dr}{dt}`),
            formula("Legs x, y of a right triangle with fixed hypotenuse", t`x\frac{dx}{dt}+y\frac{dy}{dt}=0`)
          ],
          example: t`A circular ripple’s radius grows at 3 cm/s. When \(r=4\) cm, its area grows at \(2\pi(4)(3)=24\pi\) cm²/s.`,
          grades: ["a2"]
        },
        {
          id: "tangents-normals",
          title: "Tangent and normal lines",
          intro: t`Both lines pass through \((a,f(a))\). The tangent has slope \(m=f'(a)\). The normal is perpendicular to the tangent.`,
          entries: [
            formula("Tangent", t`y-f(a)=m(x-a)`),
            formula("Normal when m ≠ 0", t`y-f(a)=-\frac1m(x-a)`),
            formula("Horizontal tangent when m = 0", t`y=f(a)`),
            formula("Vertical normal when m = 0", t`x=a`)
          ],
          example: t`For \(y=x^2\) at \((1,1)\), the tangent slope is \(2(1)=2\). The tangent is \(y-1=2(x-1)\) and the normal is \(y-1=-\tfrac12(x-1)\).`,
          grades: ["a3", "a4"]
        },
        {
          id: "linear-approximation",
          title: "Linear approximation and differentials",
          intro: t`Choose a nearby point \(a\) where \(f(a)\) and \(f'(a)\) are easy to find. Use the tangent line to estimate the value a small distance \(h\) away.`,
          entries: [
            formula("Actual change", t`\Delta y=f(a+h)-f(a)`),
            formula("Differential for dx = h", t`dy=f'(a)h\approx\Delta y`),
            formula("Approximate value", t`f(a+h)\approx f(a)+hf'(a)`)
          ],
          example: t`To estimate \(\sqrt{25.2}\), take \(f(x)=\sqrt x\), \(a=25\) and \(h=0.2\). Since \(f'(25)=1/10\), the estimate is \(5+0.2/10=5.02\).`,
          grades: ["a5"]
        },
        {
          id: "increasing-decreasing",
          title: "Increasing, decreasing and stationary points",
          intro: t`Split the domain at breaks and at points where \(f'\) vanishes or is undefined. Test the sign of \(f'\) on each open interval. To find a stationary point, solve \(f'(c)=0\) and evaluate \(f(c)\).`,
          entries: [
            formula("Strictly increasing if", t`f'(x)>0\quad\text{throughout the interval}`),
            formula("Strictly decreasing if", t`f'(x)<0\quad\text{throughout the interval}`),
            formula("Stationary point", t`(c,f(c))\quad\text{where } f'(c)=0`)
          ],
          example: t`For \(f(x)=x^3-3x\), \(f'(x)=3(x-1)(x+1)\). The stationary points are \((-1,2)\) and \((1,-2)\). The function increases on \((-\infty,-1)\) and \((1,\infty)\), and decreases on \((-1,1)\).`,
          grades: ["a6", "a7"]
        },
        {
          id: "first-derivative-test",
          title: "First derivative sign test",
          intro: t`At an interior point \(c\) where \(f\) is continuous, compare the signs of \(f'\) immediately to the left and right. This test also works at a sharp corner.`,
          entries: [
            formula("Local maximum", t`f'\colon +\ \longrightarrow\ -`),
            formula("Local minimum", t`f'\colon -\ \longrightarrow\ +`),
            formula("Neither maximum nor minimum", t`f'\colon +\ \longrightarrow\ +\quad\text{or}\quad -\ \longrightarrow\ -`)
          ],
          example: t`For \(f(x)=x^3\), \(f'(0)=0\) but \(3x^2\) is positive on both sides of 0. The curve keeps rising through the stationary point \((0,0)\).`,
          grades: ["a8"]
        },
        {
          id: "second-derivative-test",
          title: "Second derivative test",
          intro: t`First check that \(f'(c)=0\). If the second derivative at \(c\) vanishes or does not exist, check how \(f'\) changes sign instead.`,
          entries: [
            formula("Local minimum at c", t`f'(c)=0,\quad f''(c)>0`),
            formula("Local maximum at c", t`f'(c)=0,\quad f''(c)<0`),
            formula("Inconclusive", t`f'(c)=0,\quad f''(c)=0`)
          ],
          example: t`For \(f(x)=x^3-12x\), \(f'(x)=3x^2-12=0\) at \(x=\pm2\). Since \(f''(x)=6x\), the point \((-2,16)\) is a local maximum and \((2,-16)\) is a local minimum.`,
          grades: ["a9"]
        },
        {
          id: "absolute-extrema",
          title: "Absolute extrema on a closed interval",
          intro: t`A continuous function on \([a,b]\) attains a maximum and a minimum. Compare the function values at both endpoints and every interior critical point, including corners.`,
          entries: [
            formula("Endpoints", t`x=a,\quad x=b`),
            formula("Interior candidates, a < c < b", t`f'(c)=0\quad\text{or}\quad f'(c)\text{ is undefined}`),
            formula("Example with one interior candidate", t`\max_{a\le x\le b}f(x)=\max\{f(a),f(c),f(b)\}`)
          ],
          example: t`On \([0,5]\), \(f(x)=x^2-4x+3\) has \(f'(x)=2x-4\), so check \(0,2,5\). The values are \(3,-1,8\). The absolute minimum is \(-1\) at 2 and the absolute maximum is 8 at 5.`,
          grades: ["a10"]
        },
        {
          id: "geometric-optimisation",
          title: "Geometric optimisation",
          intro: "Use the fixed length, area or volume to express the quantity you want to optimise in one variable. Find the feasible interval and check where the largest or smallest value occurs.",
          entries: [
            formula("Rectangle with fixed perimeter P", t`y=\frac P2-x,\quad 0<x<\frac P2`),
            formula("Area in one variable", t`A(x)=x\left(\frac P2-x\right)`),
            formula("Closed cylinder with fixed volume V", t`h=\frac V{\pi r^2},\quad r>0`),
            formula("Total surface area", t`S(r)=2\pi r^2+\frac{2V}r`)
          ],
          example: t`A rectangle has perimeter 24 m. Its area is \(A(x)=x(12-x)\). The derivative \(12-2x\) changes from positive to negative at \(x=6\), so a 6 m square gives the maximum area of 36 m².`,
          grades: ["a11"]
        },
        {
          id: "profit-optimisation",
          title: "Revenue, cost and optimal output",
          intro: t`Let \(q\) be output and \(p(q)\) the selling price per unit. Check critical points and feasible endpoints. For whole units, compare the neighbouring feasible integers too.`,
          entries: [
            formula("Revenue", t`R(q)=q\,p(q)`),
            formula("Profit after cost", t`P(q)=R(q)-C(q)`),
            formula("Marginal profit", t`P'(q)=R'(q)-C'(q)`),
            formula("Stationary profit", t`P'(q)=0\iff R'(q)=C'(q)`)
          ],
          example: t`For \(0\le q\le20\), let \(p(q)=20-q\) and \(C(q)=4q+12\). Profit is \(16q-q^2-12\). Its derivative \(16-2q\) changes from positive to negative at 8 units, giving maximum profit \(P(8)=52\).`,
          grades: ["a12"]
        },
        {
          id: "power-integrals",
          title: "Antiderivatives of powers and sums",
          intro: t`An antiderivative \(F\) satisfies \(F'=f\). Add an arbitrary constant \(C\) once per indefinite integral, on each interval of definition. Check by differentiating.`,
          entries: [
            formula("Constant", t`\int k\,dx=kx+C`),
            formula("Power, n ≠ −1", t`\int x^n\,dx=\frac{x^{n+1}}{n+1}+C`),
            formula("Exceptional power, x ≠ 0", t`\int\frac{dx}{x}=\ln|x|+C`),
            formula("Reciprocal root, x > 0", t`\int\frac{dx}{\sqrt x}=2\sqrt x+C`),
            formula("Linearity, F′ = f and G′ = g", t`\int(af+bg)\,dx=aF+bG+C`)
          ],
          example: t`For \(x>0\), rewrite \(3/\sqrt x\) as \(3x^{-1/2}\). Raise each power by one to get \(\int(3/\sqrt x-2x)\,dx=6\sqrt x-x^2+C\).`,
          grades: ["i1", "i2", "i3"]
        },
        {
          id: "exponential-integrals",
          title: "Integrals of exponentials",
          intro: t`The derivative of \(a^x\) introduces a factor of \(\ln a\), so divide by that factor when integrating. Use \(a>0\), \(a\ne1\) and \(k\ne0\).`,
          entries: [
            formula("Natural exponential", t`\int e^x\,dx=e^x+C`),
            formula("Other bases", t`\int a^x\,dx=\frac{a^x}{\ln a}+C`),
            formula("Scaled exponent", t`\int e^{kx}\,dx=\frac{e^{kx}}{k}+C`),
            formula("Scaled exponent in base a", t`\int a^{kx}\,dx=\frac{a^{kx}}{k\ln a}+C`)
          ],
          example: t`Since \((5^x)'=5^x\ln 5\), dividing by \(\ln 5\) gives \(\int 3\cdot5^x\,dx=3\cdot5^x/\ln5+C\).`,
          grades: ["i4"]
        },
        {
          id: "trig-integrals",
          title: "Standard trigonometric integrals",
          intro: "Work in radians on an interval where the integrand is defined. Read each formula backwards to check the derivative and its sign.",
          entries: [
            formula("Sine", t`\int\sin x\,dx=-\cos x+C`),
            formula("Cosine", t`\int\cos x\,dx=\sin x+C`),
            formula("Secant squared", t`\int\sec^2 x\,dx=\tan x+C`),
            formula("Cosecant squared", t`\int\csc^2 x\,dx=-\cot x+C`),
            formula("Secant times tangent", t`\int\sec x\tan x\,dx=\sec x+C`),
            formula("Cosecant times cotangent", t`\int\csc x\cot x\,dx=-\csc x+C`),
            formula("Tangent", t`\int\tan x\,dx=-\ln|\cos x|+C`),
            formula("Cotangent", t`\int\cot x\,dx=\ln|\sin x|+C`),
            formula("Secant", t`\int\sec x\,dx=\ln|\sec x+\tan x|+C`),
            formula("Cosecant", t`\int\csc x\,dx=\ln|\csc x-\cot x|+C`)
          ],
          example: t`The derivative of \(\cot x\) is \(-\csc^2 x\). Thus \(\int 4\csc^2 x\,dx=-4\cot x+C\).`,
          grades: ["i5"]
        },
        {
          id: "linear-substitution",
          title: "Substitution with a linear expression",
          intro: t`For \(u=ax+b\), write \(du=a\,dx\). Divide by the nonzero constant \(a\) to compensate for the inner derivative.`,
          entries: [
            formula("General form, F′ = f", t`\int f(ax+b)\,dx=\frac{F(ax+b)}a+C`),
            formula("Power, n ≠ −1", t`\int (ax+b)^n\,dx=\frac{(ax+b)^{n+1}}{a(n+1)}+C`),
            formula("Cosine", t`\int\cos(ax+b)\,dx=\frac{\sin(ax+b)}a+C`),
            formula("Reciprocal, ax + b ≠ 0", t`\int\frac{dx}{ax+b}=\frac1a\ln|ax+b|+C`)
          ],
          example: t`For \(\int(3x-2)^4\,dx\), put \(u=3x-2\). Then \(dx=du/3\), giving \(u^5/15+C=(3x-2)^5/15+C\).`,
          grades: ["i6"]
        },
        {
          id: "log-integrals",
          title: "Logarithmic integrals",
          intro: "Differentiate the denominator. If the numerator is a constant multiple of that derivative, factor out the constant and use a logarithm. Exclude zeros of the denominator.",
          entries: [
            formula("Logarithmic form", t`\int\frac{f'(x)}{f(x)}\,dx=\ln|f(x)|+C`),
            formula("Quadratic denominator", t`\int\frac{x}{x^2+a}\,dx=\tfrac12\ln|x^2+a|+C`),
            formula("Logarithm in the denominator, x > 0 and x ≠ 1", t`\int\frac{dx}{x\ln x}=\ln|\ln x|+C`)
          ],
          example: t`The derivative of \(x^2+4\) is \(2x\), half the numerator \(4x\). So \(\int\frac{4x}{x^2+4}\,dx=2\ln(x^2+4)+C\).`,
          grades: ["i7"]
        },
        {
          id: "substitution",
          title: "Substitution and the reverse chain rule",
          intro: t`Choose an inner expression \(u=g(x)\) whose derivative accounts for the remaining factor. Replace every \(x\) and \(dx\), integrate in \(u\), then substitute back.`,
          entries: [
            formula("Change of variable", t`du=g'(x)\,dx`),
            formula("Reverse chain rule, F′ = f", t`\int f(g(x))g'(x)\,dx=F(g(x))+C`),
            formula("Power, n ≠ −1", t`\int u^nu'\,dx=\frac{u^{n+1}}{n+1}+C`),
            formula("Exponential", t`\int e^u u'\,dx=e^u+C`),
            formula("Cosine", t`\int (\cos u)u'\,dx=\sin u+C`)
          ],
          example: t`For \(\int x\cos(x^2)\,dx\), put \(u=x^2\) and \(x\,dx=du/2\). Then \(\tfrac12\int\cos u\,du=\tfrac12\sin(x^2)+C\).`,
          grades: ["i8"]
        },
        {
          id: "inverse-trig-integrals",
          title: "Inverse trigonometric integrals",
          intro: t`Use \(a>0\). A sum of squares suggests inverse tangent. A square root of a difference of squares suggests inverse sine. Complete the square first if needed.`,
          entries: [
            formula("Inverse tangent", t`\int\frac{dx}{a^2+x^2}=\frac1a\arctan\frac xa+C`),
            formula("Inverse sine, |x| < a", t`\int\frac{dx}{\sqrt{a^2-x^2}}=\arcsin\frac xa+C`),
            formula("Inverse secant, |x| > a", t`\int\frac{dx}{x\sqrt{x^2-a^2}}=\frac1a\sec^{-1}\frac{|x|}{a}+C`)
          ],
          example: t`Complete the square to get \(x^2+4x+13=(x+2)^2+9\). With \(u=x+2\), \(\int\frac{dx}{x^2+4x+13}=\frac13\arctan\frac{x+2}3+C\).`,
          grades: ["i9"]
        },
        {
          id: "integrating-trig-identities",
          title: "Integration using trigonometric identities",
          intro: "Reduce even powers with double angles. For a product with different angles, first convert the product into a sum.",
          entries: [
            formula("Sine squared", t`\int\sin^2 x\,dx=\frac x2-\frac{\sin 2x}4+C`),
            formula("Cosine squared", t`\int\cos^2 x\,dx=\frac x2+\frac{\sin 2x}4+C`),
            formula("Tangent squared", t`\tan^2 x=\sec^2 x-1`),
            formula("Cotangent squared", t`\cot^2 x=\csc^2 x-1`),
            formula("Sine and cosine", t`2\sin A\cos B=\sin(A+B)+\sin(A-B)`)
          ],
          example: t`Write \(\sin^2(3x)=(1-\cos6x)/2\). Integrating term by term gives \(\int\sin^2(3x)\,dx=x/2-\sin(6x)/12+C\).`,
          grades: ["i10"]
        },
        {
          id: "by-parts",
          title: "Integration by parts",
          intro: t`Choose \(u\) so its derivative is simpler, and choose \(dv\) so you can integrate it to find \(v\). Check that the new integral is easier.`,
          entries: [
            formula("Product rule in reverse", t`\int u\,dv=uv-\int v\,du`),
            formula("With functions of x", t`\int uv'\,dx=uv-\int u'v\,dx`),
            formula("Logarithm, x > 0", t`\int\ln x\,dx=x\ln x-x+C`)
          ],
          example: t`In \(\int xe^x\,dx\), take \(u=x\) and \(dv=e^x\,dx\). This gives \(du=dx\) and \(v=e^x\), so the answer is \(xe^x-\int e^x\,dx=(x-1)e^x+C\).`,
          grades: ["i11"]
        },
        {
          id: "partial-fractions",
          title: "Integration by partial fractions",
          intro: "Divide polynomials first if the numerator has equal or higher degree. Factor the denominator, include a term for every power of a repeated factor, then clear denominators to find the constants.",
          entries: [
            formula("Distinct linear factors, a ≠ b", t`\frac{px+q}{(x-a)(x-b)}=\frac A{x-a}+\frac B{x-b}`),
            formula("Repeated linear factor", t`\frac{px+q}{(x-a)^2}=\frac A{x-a}+\frac B{(x-a)^2}`),
            formula("Linear factor, x ≠ a", t`\int\frac{A}{x-a}\,dx=A\ln|x-a|+C`),
            formula("Squared factor, x ≠ a", t`\int\frac{B}{(x-a)^2}\,dx=-\frac B{x-a}+C`)
          ],
          example: t`For \(\int\frac{dx}{x(x+1)}\), write \(1=A(x+1)+Bx\). Setting \(x=0,-1\) gives \(A=1,B=-1\), so the integral is \(\ln|x|-\ln|x+1|+C\).`,
          grades: ["i12"]
        },
        {
          id: "definite-integrals",
          title: "Definite integrals and the fundamental theorem",
          intro: t`For continuous \(f\) with \(F'=f\), use the given antiderivative \(F\) at both limits. Subtract the entire lower-limit value. Any constant of integration cancels.`,
          entries: [
            formula("Evaluate the antiderivative", t`\int_a^b f(x)\,dx=\big[F(x)\big]_a^b`),
            formula("Upper value minus lower value", t`\big[F(x)\big]_a^b=F(b)-F(a)`),
            formula("Net change", t`\int_a^b F'(x)\,dx=F(b)-F(a)`)
          ],
          example: t`Suppose \(F(x)=x^3+2x\) is a primitive of \(f\). Then \(F(3)=33\) and \(F(1)=3\), so \(\int_1^3 f(x)\,dx=33-3=30\).`,
          grades: ["f1"]
        },
        {
          id: "definite-polynomials",
          title: "Definite integrals of polynomials",
          intro: "Integrate each term using the power rule. When a limit is negative, put it in brackets before raising it to a power.",
          entries: [
            formula("Constant term", t`\int_a^b k\,dx=k(b-a)`),
            formula("Powers for integers n ≥ 0", t`\int_a^b x^n\,dx=\frac{b^{n+1}-a^{n+1}}{n+1}`),
            formula("Term by term", t`\int_a^b (f+g)\,dx=\int_a^b f\,dx+\int_a^b g\,dx`)
          ],
          example: t`For \(\int_{-1}^2(3x^2-2x+2)\,dx\), take \(F(x)=x^3-x^2+2x\). Then \(F(2)=8\) and \(F(-1)=-4\), giving \(8-(-4)=12\).`,
          grades: ["f2"]
        },
        {
          id: "definite-trigonometry",
          title: "Exact trigonometric integrals",
          intro: t`Use radians and keep the angle values exact. For a multiple \(kx\) with \(k\ne0\), divide by \(k\) when finding the antiderivative.`,
          entries: [
            formula("Sine", t`\int_a^b \sin(kx)\,dx=\frac{\cos(ka)-\cos(kb)}k`),
            formula("Cosine", t`\int_a^b \cos(kx)\,dx=\frac{\sin(kb)-\sin(ka)}k`),
            formula("Secant squared, where cos x stays nonzero", t`\int_a^b \sec^2 x\,dx=\tan b-\tan a`)
          ],
          example: t`For \(\int_0^{\pi/3}\sin(2x)\,dx\), the endpoint cosines are \(\cos0=1\) and \(\cos(2\pi/3)=-1/2\). The value is \((1-(-1/2))/2=3/4\).`,
          grades: ["f3"]
        },
        {
          id: "definite-log-exponential",
          title: "Logarithmic and exponential integrals",
          intro: t`Keep exponentials and logarithms exact until the last step. If the interval contains zero, the integral of \(1/x\) diverges even when both endpoints are nonzero.`,
          entries: [
            formula("Exponential, k ≠ 0", t`\int_a^b e^{kx}\,dx=\frac{e^{kb}-e^{ka}}k`),
            formula("Reciprocal, ab > 0", t`\int_a^b \frac{dx}{x}=\ln|b|-\ln|a|`),
            formula("Logarithm, a and b positive", t`\int_a^b\ln x\,dx=\big[x\ln x-x\big]_a^b`),
            formula("Inverse operations, u > 0", t`e^{\ln u}=u,\quad \ln(e^u)=u`)
          ],
          example: t`A primitive of \(e^{2x}\) is \(e^{2x}/2\). At \(x=\ln 3\), \(e^{2x}=3^2=9\). Thus \(\int_0^{\ln3}e^{2x}\,dx=(9-1)/2=4\).`,
          grades: ["f4"]
        },
        {
          id: "reversing-splitting",
          title: "Reversing and splitting limits",
          intro: t`Write \(I(a,b)=\int_a^b f(x)\,dx\). Match each pair of bounds to the given data. Reversing the direction changes the sign.`,
          entries: [
            formula("Identical limits", t`I(a,a)=0`),
            formula("Reversed limits", t`I(b,a)=-I(a,b)`),
            formula("Additivity at c", t`I(a,b)=I(a,c)+I(c,b)`)
          ],
          example: t`Given \(I(1,5)=9\) and \(I(1,3)=4\), subtract to find \(I(3,5)=9-4=5\). Reversing the limits gives \(I(5,3)=-5\).`,
          grades: ["f5"]
        },
        {
          id: "symmetric-limits",
          title: "Even and odd functions on symmetric limits",
          intro: t`Check that the integral exists on the whole interval \([-a,a]\), where \(a>0\). Compare \(f(-x)\) with \(f(x)\) to determine parity. Split a sum into even and odd terms when helpful.`,
          entries: [
            formula("Even function, f(−x) = f(x)", t`\int_{-a}^a f(x)\,dx=2\int_0^a f(x)\,dx`),
            formula("Odd function, f(−x) = −f(x)", t`\int_{-a}^a f(x)\,dx=0`)
          ],
          example: t`On \([-1,1]\), the odd function \(f(x)=x\) gives a signed integral of 0. The area between the line and the axis is \(2\int_0^1 x\,dx=1\).`,
          grades: ["f6"]
        },
        {
          id: "integral-reflection",
          title: "Reflection about the midpoint",
          intro: t`Pair \(x\) with \(a+b-x\) on \([a,b]\). The reflected integral has the same value as the original. Add the two expressions if their integrands simplify together.`,
          entries: [
            formula("Reflection identity", t`\int_a^b f(x)\,dx=\int_a^b f(a+b-x)\,dx`),
            formula("Constant pair sum", t`f(x)+f(a+b-x)=k`),
            formula("Integral for a constant pair sum", t`\int_a^b f(x)\,dx=\frac{k(b-a)}2`)
          ],
          example: t`Let \(f(x)=\frac{x^3}{x^3+(1-x)^3}\). On \([0,1]\), \(f(x)+f(1-x)=1\). Thus \(2\int_0^1 f(x)\,dx=1\) and the integral is \(1/2\).`,
          grades: ["f7"]
        },
        {
          id: "changing-bounds",
          title: "Substitution with new bounds",
          intro: t`When replacing \(x\) by \(u=g(x)\), change both limits too. Keep them in the order they arise, even if the new upper value is smaller.`,
          entries: [
            formula("Differential", t`du=g'(x)\,dx`),
            formula("New lower and upper limits", t`x=a\mapsto u=g(a),\quad x=b\mapsto u=g(b)`),
            formula("Integral in u", t`\int_a^b f(g(x))g'(x)\,dx=\int_{g(a)}^{g(b)} f(u)\,du`)
          ],
          example: t`In \(\int_1^2\frac{2x}{1+x^2}\,dx\), set \(u=1+x^2\), so \(du=2x\,dx\). The bounds become 2 and 5. The answer is \(\int_2^5\frac{du}{u}=\ln(5/2)\).`,
          grades: ["f8"]
        },
        {
          id: "definite-by-parts",
          title: "Integration by parts with endpoints",
          intro: t`Choose \(u\) to simplify on differentiation and find \(v\) by integrating \(dv\). Evaluate the product at both endpoints before subtracting the remaining integral.`,
          entries: [
            formula("Integration by parts", t`\int_a^b u\,dv=\big[uv\big]_a^b-\int_a^b v\,du`),
            formula("Endpoint term", t`\big[uv\big]_a^b=u(b)v(b)-u(a)v(a)`)
          ],
          example: t`For \(\int_0^1 xe^x\,dx\), choose \(u=x\) and \(dv=e^x\,dx\). Then \(du=dx\) and \(v=e^x\). The result is \([xe^x]_0^1-\int_0^1 e^x\,dx=e-(e-1)=1\).`,
          grades: ["f9"]
        },
        {
          id: "absolute-value-integrals",
          title: "Absolute values and sign changes",
          intro: t`For a continuous function, find the zeros and split where the sign changes. Below the axis, replace \(f\) by \(-f\). Above it, keep \(f\) unchanged.`,
          entries: [
            formula("Remove the absolute value", t`|f(x)|=\begin{cases}f(x)&f(x)\ge0\\-f(x)&f(x)<0\end{cases}`),
            formula("Area between curve and axis, a < b", t`A=\int_a^b |f(x)|\,dx`)
          ],
          example: t`For \(\int_0^3|x-1|\,dx\), split at \(x=1\). The two pieces are \(\int_0^1(1-x)\,dx=1/2\) and \(\int_1^3(x-1)\,dx=2\). The total is \(5/2\).`,
          grades: ["f10"]
        },
        {
          id: "area-between-curves",
          title: "Area between two curves",
          intro: t`Solve \(f(x)=g(x)\) for the intersections. On each interval, subtract the lower curve from the upper curve. Add the pieces to obtain the area in square units.`,
          entries: [
            formula("Area between curves, a < b", t`A=\int_a^b |f(x)-g(x)|\,dx`),
            formula("If f is above g on [a, b]", t`A=\int_a^b\big(f(x)-g(x)\big)\,dx`)
          ],
          example: t`The curves \(y=x\) and \(y=x^2\) meet at \(x=0,1\). The line lies above the parabola between them, so the area is \(\int_0^1(x-x^2)\,dx=1/2-1/3=1/6\) square unit.`,
          grades: ["f11"]
        },
        {
          id: "variable-limits",
          title: "Differentiating integrals with variable limits",
          intro: t`For continuous \(f\), evaluate it at each moving limit and multiply by that limit’s derivative. Subtract the contribution from the lower limit. A fixed limit contributes zero.`,
          entries: [
            formula("Variable upper limit", t`\frac d{dx}\int_a^x f(t)\,dt=f(x)`),
            formula("Variable lower limit", t`\frac d{dx}\int_x^b f(t)\,dt=-f(x)`),
            formula("Both limits variable", t`\begin{aligned}\frac d{dx}\int_{u(x)}^{v(x)} f(t)\,dt
              &=f(v(x))v'(x)\\&\quad-f(u(x))u'(x)\end{aligned}`)
          ],
          example: t`For \(I(x)=\int_x^{x^2}\cos t\,dt\), the upper limit has derivative \(2x\) and the lower limit has derivative 1. Hence \(I'(x)=2x\cos(x^2)-\cos x\).`,
          grades: ["f12"]
        },
        {
          id: "standard-arctangent",
          title: "Reciprocal of a sum of squares",
          intro: t`Take \(a>0\). The denominator \(x^2+a^2\) stays positive for every real \(x\). Scale \(x\) by \(a\) to get the derivative of inverse tangent.`,
          entries: [
            formula("Scale the variable", t`u=\frac xa,\quad dx=a\,du`),
            formula("Recognise inverse tangent", t`\frac{dx}{x^2+a^2}=\frac1a\frac{du}{1+u^2}`),
            formula("Standard integral", t`\int\frac{dx}{x^2+a^2}=\frac1a\arctan\frac xa+C`)
          ],
          example: t`In \(\int\frac{6\,dx}{x^2+9}\), the constant square is \(3^2\). Multiply \(6\) by \(1/3\) to get \(2\arctan(x/3)+C\).`,
          grades: ["s1"]
        },
        {
          id: "standard-difference-squares",
          title: "Reciprocal of x² − a²",
          intro: t`Let \(a>0\) and exclude \(x=\pm a\). Factor the denominator and subtract the two simple fractions. The absolute value keeps the logarithm real on each interval.`,
          entries: [
            formula("Factorise", t`x^2-a^2=(x-a)(x+a)`),
            formula("Partial fractions", t`\frac{2a}{x^2-a^2}=\frac1{x-a}-\frac1{x+a}`),
            formula("Standard integral", t`\int\frac{dx}{x^2-a^2}=\frac1{2a}\ln\left|\frac{x-a}{x+a}\right|+C`)
          ],
          example: t`For \(a=2\), \(\frac4{x^2-4}=\frac1{x-2}-\frac1{x+2}\). Integrating gives \(\ln|x-2|-\ln|x+2|+C\).`,
          grades: ["s2"]
        },
        {
          id: "standard-reversed-squares",
          title: "Reciprocal of a² − x²",
          intro: t`Use \(a>0\) and \(x\ne\pm a\). Reversing the difference of squares changes the sign of the antiderivative. Equivalently, invert the fraction inside the logarithm.`,
          entries: [
            formula("Reverse the sign", t`\frac1{a^2-x^2}=-\frac1{x^2-a^2}`),
            formula("Partial fractions", t`\frac{2a}{a^2-x^2}=\frac1{a+x}+\frac1{a-x}`),
            formula("Standard integral", t`\int\frac{dx}{a^2-x^2}=\frac1{2a}\ln\left|\frac{a+x}{a-x}\right|+C`)
          ],
          example: t`In \(\int\frac{dx}{9-x^2}\), \(a=3\). The factor is \(1/6\), and the \(3-x\) term gives a minus sign. The result is \(\tfrac16(\ln|3+x|-\ln|3-x|)+C\).`,
          grades: ["s3"]
        },
        {
          id: "standard-root-sum",
          title: "Reciprocal of √(x² + a²)",
          intro: t`Take \(a>0\). Here \(R=\sqrt{x^2+a^2}\) is greater than \(|x|\), so \(x+R\) is positive even for negative \(x\). The formula works on the entire real line.`,
          entries: [
            formula("Derivative of the root", t`R'=\frac{x}{R}`),
            formula("Logarithmic derivative", t`\frac{1+R'}{x+R}=\frac{1+x/R}{x+R}=\frac1R`),
            formula("Standard integral", t`\int\frac{dx}{\sqrt{x^2+a^2}}=\ln|x+R|+C`)
          ],
          example: t`For \(x^2+16\), take \(a=4\). The sum \(x+\sqrt{x^2+16}\) stays positive, so \(\int\frac{dx}{\sqrt{x^2+16}}\) equals \(\ln(x+\sqrt{x^2+16})+C\).`,
          grades: ["s4"]
        },
        {
          id: "standard-root-difference",
          title: "Reciprocal of √(x² − a²)",
          intro: t`For \(a>0\), the denominator requires \(|x|>a\). Take \(R=\sqrt{x^2-a^2}\) and keep the absolute value in the logarithm. The integration constant may differ on the two intervals.`,
          entries: [
            formula("Right interval, x > a", t`x+R>0`),
            formula("Left interval, x < −a", t`x+R<0`),
            formula("Standard integral", t`\int\frac{dx}{\sqrt{x^2-a^2}}=\ln|x+R|+C`)
          ],
          example: t`For \(a=3\) on \(x<-3\), \(x+\sqrt{x^2-9}\) is negative. The formula becomes \(\ln(-x-\sqrt{x^2-9})+C\), whose derivative is \(1/\sqrt{x^2-9}\).`,
          grades: ["s5"]
        },
        {
          id: "standard-root-arcsine",
          title: "Reciprocal of √(a² − x²)",
          intro: t`Let \(a>0\) and \(-a<x<a\). Write \(x=a\sin\theta\) with \(-\pi/2<\theta<\pi/2\) so that \(\cos\theta\) is positive.`,
          entries: [
            formula("Match the differential", t`dx=a\cos\theta\,d\theta`),
            formula("Simplify the root", t`\sqrt{a^2-x^2}=a\cos\theta`),
            formula("Standard integral", t`\int\frac{dx}{\sqrt{a^2-x^2}}=\arcsin\frac xa+C`)
          ],
          example: t`In \(\int\frac{dx}{\sqrt{25-x^2}}\), put \(x=5\sin\theta\). The factors \(5\cos\theta\) cancel, leaving \(\int d\theta=\arcsin(x/5)+C\).`,
          grades: ["s6"]
        },
        {
          id: "reciprocal-quadratic",
          title: "Completing the square in a denominator",
          intro: t`Let \(Q=ax^2+bx+c\) with \(a\ne0\). To find \(J=\int dx/Q\), complete the square, keep the factor \(1/a\) and choose the row matching the sign of \(d\). Use \(k>0\) and exclude all zeros of \(Q\).`,
          entries: [
            formula("Shift the variable", t`u=x+\frac b{2a},\quad du=dx`),
            formula("Read the remaining constant", t`Q=a(u^2+d),\quad d=\frac{4ac-b^2}{4a^2}`),
            formula("Sum of squares, d = k²", t`J=\frac1{ak}\arctan\frac uk+C`),
            formula("Repeated root, d = 0", t`J=-\frac1{au}+C`),
            formula("Difference of squares, d = −k²", t`J=\frac1{2ak}\ln\left|\frac{u-k}{u+k}\right|+C`)
          ],
          example: t`For \(Q=2x^2+4x+10\), factor out 2 to get \(Q=2((x+1)^2+4)\). Then \(u=x+1\) and \(k=2\), giving \(J=\tfrac14\arctan((x+1)/2)+C\).`,
          grades: ["s7"]
        },
        {
          id: "reciprocal-quadratic-root",
          title: "Completing the square under a root",
          intro: t`For \(Q=ax^2+bx+c\) with \(a\ne0\), find \(J=\int dx/\sqrt Q\) only where \(Q>0\). Use \(k>0\). If \(a<0\) and \(d\ge0\), there is no real interval of definition.`,
          entries: [
            formula("Shift the variable", t`u=x+\frac b{2a},\quad d=\frac{4ac-b^2}{4a^2}`),
            formula("Completed square", t`Q=a(u^2+d)`),
            formula("a > 0, d = k², all u", t`J=\frac{\ln|u+\sqrt{u^2+k^2}|}{\sqrt a}+C`),
            formula("a > 0, d = −k², |u| > k", t`J=\frac{\ln|u+\sqrt{u^2-k^2}|}{\sqrt a}+C`),
            formula("a > 0, d = 0, u > 0", t`J=\frac{\ln u}{\sqrt a}+C`),
            formula("a > 0, d = 0, u < 0", t`J=-\frac{\ln(-u)}{\sqrt a}+C`),
            formula("a < 0, d = −k², |u| < k", t`J=\frac1{\sqrt{-a}}\arcsin\frac uk+C`)
          ],
          example: t`For \(Q=8+2x-x^2\), write \(Q=9-(x-1)^2\). Use \(u=x-1\) and \(k=3\). The result is \(J=\arcsin((x-1)/3)+C\) on \(-2<x<4\).`,
          grades: ["s8"]
        },
        {
          id: "linear-over-quadratic",
          title: "Linear numerator over a quadratic",
          intro: t`Let \(Q=ax^2+bx+c\) with \(a\ne0\). Split \(px+q\) into a multiple of \(Q'\) and a constant. The first part gives a logarithm. Complete the square for the rest. Exclude \(Q=0\).`,
          entries: [
            formula("Match the numerator", t`px+q=\lambda(2ax+b)+\mu`),
            formula("Compare coefficients", t`\lambda=\frac p{2a},\quad \mu=q-b\lambda`),
            formula("Choose a primitive H", t`H'=\frac1Q`),
            formula("Combine the two terms", t`\int\frac{px+q}{Q}\,dx=\lambda\ln|Q|+\mu H+C`)
          ],
          example: t`For \(Q=x^2+2x+5=(x+1)^2+4\), write \(4x+5=2Q'+1\). Thus \(\int\frac{4x+5}{Q}\,dx\) equals \(2\ln Q+\tfrac12\arctan((x+1)/2)+C\).`,
          grades: ["s9"]
        },
        {
          id: "linear-over-quadratic-root",
          title: "Linear numerator over a quadratic root",
          intro: t`For \(Q=ax^2+bx+c\), take \(a\ne0\) and work where \(Q>0\). Split off a multiple of \(Q'\). The derivative of the square root explains the factor of 2 in the answer.`,
          entries: [
            formula("Split the numerator", t`px+q=\lambda Q'+\mu`),
            formula("Choose the constants", t`\lambda=\frac p{2a},\quad \mu=q-b\lambda`),
            formula("Recognise the first part", t`(2\sqrt Q)'=\frac{Q'}{\sqrt Q}`),
            formula("Choose a primitive H", t`H'=\frac1{\sqrt Q}`),
            formula("Combine the two terms", t`\int\frac{px+q}{\sqrt Q}\,dx=2\lambda\sqrt Q+\mu H+C`)
          ],
          example: t`For \(Q=x^2+4\), write \(2x+3=Q'+3\). Then \(\int\frac{2x+3}{\sqrt Q}\,dx\) equals \(2\sqrt Q+3\ln|x+\sqrt Q|+C\).`,
          grades: ["s10"]
        },
        {
          id: "integrating-square-roots",
          title: "Integrating √(a² + x²) and √(a² − x²)",
          intro: t`Let \(a>0\). Both primitives start with half of \(x\) times the root. The remaining term is a logarithm for the sum and an inverse sine for the difference.`,
          entries: [
            formula("Sum, all real x", t`R=\sqrt{a^2+x^2}`),
            formula("Logarithm for the sum of squares", t`\int R\,dx=\frac{xR+a^2\ln|x+R|}2+C`),
            formula("Difference, |x| ≤ a", t`S=\sqrt{a^2-x^2}`),
            formula("Inverse sine for the difference", t`\int S\,dx=\frac{xS+a^2\arcsin(x/a)}2+C`)
          ],
          example: t`With \(a=2\), the coefficient \(a^2/2\) is 2. For \(\sqrt{4+x^2}\), add \(2\ln|x+R|\) to \(xR/2\). For \(\sqrt{4-x^2}\), add \(2\arcsin(x/2)\) to \(xS/2\). Include \(C\) in each case.`,
          grades: ["s11"]
        },
        {
          id: "integrating-root-difference",
          title: "Integrating √(x² − a²)",
          intro: t`Take \(a>0\) and \(|x|\ge a\). The minus sign before the logarithm comes from \(x^2=R^2+a^2\). Work on one interval at a time and check derivatives where \(|x|>a\).`,
          entries: [
            formula("Name the root and integral", t`R=\sqrt{x^2-a^2},\quad I=\int R\,dx`),
            formula("Use parts with u = R and dv = dx", t`I=xR-\int\frac{x^2}R\,dx`),
            formula("Separate the repeated integral", t`2I=xR-a^2\int\frac{dx}{R}`),
            formula("Solve for I", t`I=\frac{xR-a^2\ln|x+R|}2+C`)
          ],
          example: t`For \(\sqrt{x^2-9}\), let \(R=\sqrt{x^2-9}\) and write \(x^2/R=R+9/R\). The result is \(xR/2-\tfrac92\ln|x+R|+C\).`,
          grades: ["s12"]
        },
        {
          id: "substitution-partial-fractions",
          title: "Substitution and partial fractions",
          intro: t`Look for a repeated expression \(g(x)\) with its derivative nearby. Put \(u=g(x)\), then factor the new denominator. Work on intervals where neither factor vanishes.`,
          entries: [
            formula("Change variable", t`u=g(x),\quad du=g'(x)\,dx`),
            formula("Split distinct factors, a ≠ b", t`\frac{pu+q}{(u+a)(u+b)}=\frac A{u+a}+\frac B{u+b}`),
            formula("Clear the denominator", t`pu+q=A(u+b)+B(u+a)`),
            formula("Set u = −a and u = −b", t`A=\frac{q-pa}{b-a},\quad B=\frac{q-pb}{a-b}`)
          ],
          example: t`In \(\int\frac{2x\,dx}{(x^2+1)(x^2+3)}\), take \(u=x^2\). The coefficients are \(1/2\) and \(-1/2\). Integrate the two fractions and substitute back to get \(\tfrac12\ln\frac{x^2+1}{x^2+3}+C\).`,
          grades: ["m1"]
        },
        {
          id: "substitution-by-parts",
          title: "Substitution and integration by parts",
          intro: t`A substitution may leave a product such as \(ue^u\) or \(u\cos u\). Differentiate the factor \(u\) in the next step to simplify the product.`,
          entries: [
            formula("Look for a complete differential", t`u=g(x),\quad du=g'(x)\,dx`),
            formula("Transfer the derivative", t`\int u\,dv=uv-\int v\,du`),
            formula("Exponential product", t`\int ue^u\,du=(u-1)e^u+C`),
            formula("Cosine product", t`\int u\cos u\,du=u\sin u+\cos u+C`)
          ],
          example: t`In \(\int x^3 e^{x^2}\,dx\), take \(u=x^2\) so \(x^3\,dx=u\,du/2\). By parts, \(\tfrac12\int ue^u\,du\) gives \(\tfrac12(x^2-1)e^{x^2}+C\).`,
          grades: ["m2"]
        },
        {
          id: "trig-identity-substitution",
          title: "Trigonometric identities and substitution",
          intro: "When a sine or cosine has an odd power, keep one factor for the differential. Rewrite the remaining even power using the Pythagorean identity.",
          entries: [
            formula("Keep one sine", t`\sin^3 x=(1-\cos^2 x)\sin x`),
            formula("Substitute cosine", t`u=\cos x,\quad du=-\sin x\,dx`),
            formula("Keep one cosine", t`\cos^3 x=(1-\sin^2 x)\cos x`),
            formula("Substitute sine", t`u=\sin x,\quad du=\cos x\,dx`)
          ],
          example: t`For \(\int\sin^3 x\cos^2 x\,dx\), keep one sine and put \(u=\cos x\). The integral becomes \(\int(u^4-u^2)\,du\), giving \(\cos^5 x/5-\cos^3 x/3+C\).`,
          grades: ["m3"]
        },
        {
          id: "division-completing-square",
          title: "Polynomial division and completing the square",
          intro: t`If the numerator \(P\) has degree at least that of the denominator \(Q\), divide first. Complete the square in the remaining fraction. A sum of squares with a constant numerator gives inverse tangent.`,
          entries: [
            formula("Quotient S and remainder R", t`P=SQ+R,\quad \deg R<\deg Q`),
            formula("Integrate the polynomial separately", t`\int\frac P Q\,dx=\int S\,dx+\int\frac RQ\,dx`),
            formula("Shift the variable, k > 0", t`u=x+h,\quad Q=u^2+k^2`),
            formula("Constant remainder r", t`\int\frac{r\,du}{u^2+k^2}=\frac rk\arctan\frac uk+C`)
          ],
          example: t`Divide \(x^2+2x+7\) by \(x^2+2x+5\). The quotient is 1 and the remainder is 2. Integrating \(1+\frac2{(x+1)^2+4}\) gives \(x+\arctan((x+1)/2)+C\).`,
          grades: ["m4"]
        },
        {
          id: "shift-split-root",
          title: "Completing the square and splitting the numerator",
          intro: t`Shift the variable to remove the linear term under the root. Write the numerator in the same variable. One part matches the derivative of the radicand and the other uses a standard integral.`,
          entries: [
            formula("Shift by u = x − h", t`px+q=pu+(ph+q)`),
            formula("Difference of squares, a > 0 and |u| < a", t`R=\sqrt{a^2-u^2}`),
            formula("Linear part", t`\int\frac{u\,du}R=-R+C`),
            formula("Constant part", t`\int\frac{du}R=\arcsin\frac ua+C`)
          ],
          example: t`For \(\int\frac{3-x}{\sqrt{8+2x-x^2}}\,dx\) on \((-2,4)\), put \(u=x-1\). The fraction becomes \((2-u)/\sqrt{9-u^2}\). Integrate to get \(2\arcsin(u/3)+\sqrt{9-u^2}+C\), then replace \(u\) by \(x-1\).`,
          grades: ["m5"]
        },
        {
          id: "parts-partial-fractions",
          title: "Integration by parts and partial fractions",
          intro: t`For a logarithm alone, take \(dv=dx\). The new integral is rational. Divide out any polynomial part before splitting the remaining fraction. Exclude the zeros of \(Q\).`,
          entries: [
            formula("Take u = ln |Q|", t`du=\frac{Q'}Q\,dx,\quad v=x`),
            formula("Apply parts", t`\int\ln|Q|\,dx=x\ln|Q|-\int\frac{xQ'}Q\,dx`),
            formula("For Q = x² − 1, divide", t`\frac{xQ'}Q=2+\frac2{x^2-1}`),
            formula("Separate the fractions", t`\frac2{x^2-1}=\frac1{x-1}-\frac1{x+1}`)
          ],
          example: t`For \(Q=x^2-1\), the three terms give \(H=2x+\ln\left|\frac{x-1}{x+1}\right|\). Subtract this entire expression to get \(\int\ln|Q|\,dx=x\ln|Q|-H+C\).`,
          grades: ["m6"]
        },
        {
          id: "cyclic-by-parts",
          title: "Integration by parts twice",
          intro: t`When an exponential multiplies a sine or cosine, two rounds of integration by parts bring back the original integral. Move it to the left, solve the equation and add \(C\) at the end.`,
          entries: [
            formula("Name the two integrals", t`\begin{aligned}I&=\int e^x\sin x\,dx\\J&=\int e^x\cos x\,dx\end{aligned}`),
            formula("First round, differentiate sine", t`I=e^x\sin x-J`),
            formula("Second round, differentiate cosine", t`J=e^x\cos x+I`),
            formula("Eliminate J", t`I=e^x(\sin x-\cos x)-I`)
          ],
          example: t`Add \(I\) to both sides so that \(2I=e^x(\sin x-\cos x)\). Divide by 2 to get \(I=\tfrac12e^x(\sin x-\cos x)+C\).`,
          grades: ["m7"]
        },
        {
          id: "trig-substitution-reduction",
          title: "Trigonometric substitution and power reduction",
          intro: t`For \(\sqrt{a^2-x^2}\) with \(a>0\) and \(|x|<a\), use \(x=a\sin\theta\) on \(-\pi/2<\theta<\pi/2\). The cosine is positive. Reduce any remaining square with a double angle.`,
          entries: [
            formula("Replace the root and differential", t`\begin{aligned}\sqrt{a^2-x^2}&=a\cos\theta\\dx&=a\cos\theta\,d\theta\end{aligned}`),
            formula("Reduce sine squared", t`\sin^2\theta=\tfrac12(1-\cos2\theta)`),
            formula("Reduce cosine squared", t`\cos^2\theta=\tfrac12(1+\cos2\theta)`),
            formula("Return to x", t`\begin{aligned}\theta&=\arcsin\frac xa\\\sin2\theta&=\frac{2x\sqrt{a^2-x^2}}{a^2}\end{aligned}`)
          ],
          example: t`For \(\int\frac{x^2\,dx}{\sqrt{4-x^2}}\), put \(x=2\sin\theta\). Then \(4\int\sin^2\theta\,d\theta\) gives \(2\theta-\sin2\theta\). Substitute back to get \(2\arcsin(x/2)-\tfrac x2\sqrt{4-x^2}+C\).`,
          grades: ["m8"]
        },
        {
          id: "parity-substitution",
          title: "Symmetric limits and substitution",
          intro: t`On \([-a,a]\) with \(a>0\), separate odd and even terms before substituting. If the integral exists, the odd part cancels and the even part needs only the positive half of the interval.`,
          entries: [
            formula("Odd part, O(−x) = −O(x)", t`\int_{-a}^a O(x)\,dx=0`),
            formula("Even part, E(−x) = E(x)", t`\int_{-a}^a E(x)\,dx=2\int_0^a E(x)\,dx`),
            formula("On the positive half", t`|x|=x,\quad u=x^2,\quad du=2x\,dx`)
          ],
          example: t`In \(\int_{-1}^1(x^3+|x|e^{x^2})\,dx\), the cubic cancels. What remains is \(2\int_0^1 xe^{x^2}\,dx\). Set \(u=x^2\) to get \(\int_0^1 e^u\,du=e-1\).`,
          grades: ["m9"]
        },
        {
          id: "reflection-substitution",
          title: "Reflection and substitution",
          intro: t`For \(I=\int_0^\pi x f(x)\,dx\), first check \(f(\pi-x)=f(x)\). Reflection changes the factor \(x\) to \(\pi-x\). Adding the two integrals removes the variable factor.`,
          entries: [
            formula("Reflect the integrand", t`I=\int_0^\pi(\pi-x) f(x)\,dx`),
            formula("Add and divide by two", t`I=\frac\pi2\int_0^\pi f(x)\,dx`),
            formula("For a remaining sine factor", t`u=\cos x,\quad du=-\sin x\,dx`),
            formula("Change the limits", t`x=0\mapsto u=1,\quad x=\pi\mapsto u=-1`)
          ],
          example: t`Take \(f(x)=\sin x/(1+\cos^2 x)\). Reflection leaves both \(\sin x\) and \(\cos^2 x\) unchanged. Substitution gives \(I=\tfrac\pi2\int_{-1}^1\frac{du}{1+u^2}\). Hence \(I=\tfrac\pi2[\arctan u]_{-1}^1=\pi^2/4\).`,
          grades: ["m10"]
        },
        {
          id: "absolute-value-substitution",
          title: "Splitting an absolute value and substituting",
          intro: t`Locate every sign change inside the limits. Write a separate integral for each interval and keep its sign when changing variables.`,
          entries: [
            formula("Sign change in [0, 2]", t`x^2-1=0\quad\text{at }x=1`),
            formula("Remove the modulus", t`|x^2-1|=\begin{cases}1-x^2&0\le x\le1\\x^2-1&1<x\le2\end{cases}`),
            formula("Substitute on both pieces", t`u=x^2-1,\quad du=2x\,dx`),
            formula("Transform the three bounds", t`x=0,1,2\quad\mapsto\quad u=-1,0,3`)
          ],
          example: t`For \(\int_0^2 2x|x^2-1|\,dx\), split at 1 and substitute. The first piece is \(\int_{-1}^0(-u)\,du=1/2\), and the second is \(\int_0^3 u\,du=9/2\). The total is 5.`,
          grades: ["m11"]
        },
        {
          id: "bounds-by-parts",
          title: "Changing limits and integrating by parts",
          intro: t`After substituting \(u=g(x)\), use the new limits for both the product and the remaining integral. Evaluate the answer directly in \(u\).`,
          entries: [
            formula("New limits", t`A=g(a),\quad B=g(b)`),
            formula("Parts in the new variable", t`\int_A^B p\,dq=[pq]_A^B-\int_A^B q\,dp`),
            formula("For ln u with positive bounds", t`\int_A^B\ln u\,du=[u\ln u]_A^B-\int_A^B du`)
          ],
          example: t`For \(\int_0^1 2x\ln(1+x^2)\,dx\), set \(u=1+x^2\). The integral becomes \(\int_1^2\ln u\,du\). By parts the value is \([u\ln u-u]_1^2=2\ln2-1\).`,
          grades: ["m12"]
        }
      ]
    }
  ];
})();
