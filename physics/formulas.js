// Use TeX for formula rows and \( ... \) for mathematics in prose.
(() => {
  const t = String.raw;
  const formula = (label, tex) => ({ label, tex });

  window.PhysicsNotes = [
    {
      id: "mechanics",
      title: "Mechanics",
      topics: [
        {
          id: "motion",
          title: "Speed, velocity and acceleration",
          keywords: "kinematics velocity time graphs displacement",
          intro: t`In straight-line motion, choose a positive direction. Displacement is the signed change in position. Distance counts every part of the path. For relative motion, subtract velocities measured in the same frame.`,
          entries: [
            formula("Average speed", t`\overline{|v|}=\frac{\text{total distance}}{\text{total time}}`),
            formula("Average velocity", t`\bar v=\frac{x_f-x_i}{t_f-t_i}`),
            formula("Average acceleration", t`\bar a=\frac{v_f-v_i}{t_f-t_i}`),
            formula("Instantaneous velocity", t`v=\frac{dx}{dt}`),
            formula("Instantaneous acceleration", t`a=\frac{dv}{dt}=\frac{d^2x}{dt^2}`),
            formula("Area under the v–t graph", t`\Delta x=\int_{t_i}^{t_f}v\,dt`),
            formula("Velocity of A relative to B", t`\vec v_{A/B}=\vec v_A-\vec v_B`)
          ],
          example: t`A walker goes 60 m east and 20 m west in 40 s. The average speed is \(80/40=2\) m/s. The displacement is 40 m east, so the average velocity is \(40/40=1\) m/s east.`
        },
        {
          id: "constant-acceleration",
          title: "Equations of motion and free fall",
          keywords: "kinematics SUVAT uniformly accelerated motion",
          intro: t`For constant acceleration \(a\) along one axis, use initial velocity \(u\), final velocity \(v\) and displacement \(s\). For free fall near Earth with upward positive, take \(a=-g\) and neglect air resistance.`,
          entries: [
            formula("Velocity after time t", t`v=u+at`),
            formula("Displacement", t`s=ut+\tfrac12 at^2`),
            formula("Eliminate time", t`v^2=u^2+2as`),
            formula("Use average velocity", t`s=\frac{u+v}{2}\,t`)
          ],
          example: t`A ball travels straight up at 14 m/s. At its highest point \(v=0\). With \(g=9.8\,\mathrm{m/s^2}\), its rise is \(s=14^2/(2\times9.8)=10\) m.`
        },
        {
          id: "projectiles",
          title: "Projectile motion",
          keywords: "kinematics trajectory",
          intro: t`Launch at speed \(u\) and angle \(\theta\) above the horizontal. Measure \(x\) and \(y\) from the launch point, with \(y\) positive upwards. Assume uniform gravity and no drag. The flight time and range below require landing at launch height.`,
          entries: [
            formula("Horizontal position", t`x=ut\cos\theta`),
            formula("Vertical position", t`y=ut\sin\theta-\tfrac12 gt^2`),
            formula("Velocity components", t`v_x=u\cos\theta,\quad v_y=u\sin\theta-gt`),
            formula("Maximum rise", t`H=\frac{u^2\sin^2\theta}{2g}`),
            formula("Time of flight", t`T=\frac{2u\sin\theta}{g}`),
            formula("Horizontal range", t`R=\frac{u^2\sin 2\theta}{g}`)
          ],
          example: t`A ball leaves level ground at 20 m/s at \(30^\circ\). Take \(g=10\,\mathrm{m/s^2}\). The vertical component starts at 10 m/s, so \(T=2(10)/10=2\) s. The ball travels \(R=20\cos30^\circ\times2\approx34.6\) m.`
        },
        {
          id: "forces-friction",
          title: "Newton’s laws, inclined planes and friction",
          keywords: "F=ma FBD free body diagram coefficient of friction",
          intro: t`Draw the forces on one body in an inertial frame. On a slope at angle \(\theta\) to the horizontal, resolve the weight along and perpendicular to the slope. Static friction adjusts up to a limit set by the normal force \(N\).`,
          entries: [
            formula("Net force, constant mass", t`\sum\vec F=m\vec a`),
            formula("Action and reaction", t`\vec F_{A\to B}=-\vec F_{B\to A}`),
            formula("Weight down the slope", t`W_{\parallel}=mg\sin\theta`),
            formula("Weight into the slope", t`W_{\perp}=mg\cos\theta`),
            formula("Static friction magnitude", t`0\le f_s\le\mu_s N`),
            formula("Sliding friction magnitude", t`f_k=\mu_k N`)
          ],
          example: t`A 5 kg crate rests on a level floor with \(\mu_s=0.4\). Taking \(g=10\,\mathrm{m/s^2}\) gives \(N=50\) N and a friction limit of \(0.4\times50=20\) N. A horizontal push of 12 N produces 12 N of opposing friction. The crate stays at rest.`
        },
        {
          id: "circular-motion",
          title: "Circular motion and banking",
          keywords: "kinematics centripetal force",
          intro: t`At radius \(r\), velocity is tangential and centripetal acceleration points inwards. The inward component of the net force supplies the centripetal force. Use radians for angular quantities.`,
          entries: [
            formula("Angular speed for uniform motion", t`\omega=\frac{2\pi}{T}=2\pi f`),
            formula("Linear speed", t`v=r\omega`),
            formula("Inward acceleration", t`a_c=\frac{v^2}{r}=r\omega^2`),
            formula("Net inward force", t`F_c=\frac{mv^2}{r}`),
            formula("Tangential acceleration", t`a_t=\frac{dv}{dt}`),
            formula("Bank angle without friction", t`\tan\theta=\frac{v^2}{rg}`)
          ],
          example: t`A 1,000 kg car takes a level bend of radius 50 m at 10 m/s. Its inward acceleration is \(10^2/50=2\,\mathrm{m/s^2}\). The tyres must supply \(1000\times2=2000\) N inwards.`
        },
        {
          id: "work-energy",
          title: "Work, energy and power",
          intro: t`For a constant force, \(\theta\) is its angle to the displacement. Net work changes kinetic energy. If only conservative forces do work, the sum of kinetic and potential energy stays constant.`,
          entries: [
            formula("Work by a constant force", t`W=Fs\cos\theta`),
            formula("Variable force along x", t`W=\int_{x_i}^{x_f}F_x\,dx`),
            formula("Work–energy theorem", t`W_{\rm net}=\Delta K,\quad K=\tfrac12 mv^2`),
            formula("Uniform gravity", t`\Delta U_g=mg\,\Delta h`),
            formula("Ideal spring, extension x", t`F_x=-kx,\quad U_s=\tfrac12 kx^2`),
            formula("Mechanical energy", t`E=K+U`),
            formula("Instantaneous power", t`P=\frac{dW}{dt}=\vec F\cdot\vec v`)
          ],
          example: t`A spring of stiffness 200 N/m is compressed by 0.10 m. It stores \(\tfrac12(200)(0.10)^2=1\) J. If this all becomes kinetic energy of a 0.50 kg cart, the cart reaches \(v=\sqrt{2(1)/0.50}=2\) m/s.`
        },
        {
          id: "momentum-collisions",
          title: "Impulse, momentum and collisions",
          intro: t`Momentum is conserved when the net external impulse is zero. In a head-on collision use signed velocities \(u_1,u_2\) before impact and \(v_1,v_2\) afterwards. An elastic collision also conserves total kinetic energy.`,
          entries: [
            formula("Linear momentum", t`\vec p=m\vec v`),
            formula("Impulse of the net force", t`\vec J=\int\vec F_{\rm net}\,dt=\Delta\vec p`),
            formula("Momentum conservation", t`m_1u_1+m_2u_2=m_1v_1+m_2v_2`),
            formula("Coefficient of restitution", t`e=\frac{v_2-v_1}{u_1-u_2}`),
            formula("Perfectly elastic impact", t`e=1,\quad K_f=K_i`),
            formula("Bodies stick together", t`v=\frac{m_1u_1+m_2u_2}{m_1+m_2}`)
          ],
          example: t`A 2 kg trolley moving right at 3 m/s couples to a stationary 1 kg trolley. Neglect external impulse. Their common velocity is \(v=(2\times3+1\times0)/3=2\) m/s to the right. Kinetic energy falls from 9 J to 6 J.`
        },
        {
          id: "centre-of-mass",
          title: "Centre of mass and equilibrium",
          keywords: "COM center of mass principle of moments",
          intro: t`For a system of fixed masses, \(M\) is their total mass. Measure every position from the same origin. A rigid body in static equilibrium has both zero net force and zero net torque.`,
          entries: [
            formula("Centre of mass", t`\vec r_{\rm cm}=\frac{\sum_i m_i\vec r_i}{M}`),
            formula("Total momentum", t`\vec P=M\vec v_{\rm cm}`),
            formula("External forces", t`\sum \vec F_{\rm ext}=M\vec a_{\rm cm}`),
            formula("Torque about a pivot", t`\vec\tau=\vec r\times\vec F`),
            formula("Balance conditions", t`\sum\vec F=\vec 0,\quad\sum\vec\tau=\vec 0`)
          ],
          example: t`Place 2 kg and 3 kg masses at the 0 m and 1 m marks of a light rod. It balances at \(x_{\rm cm}=(2\times0+3\times1)/5=0.60\) m. The heavier mass is only 0.40 m from the pivot.`
        },
        {
          id: "rotational-motion",
          title: "Angular motion, torque and angular momentum",
          intro: t`Use a fixed axis and a positive sense of rotation. For a rigid body, \(I\) is its moment of inertia about this axis. If the external torque about the axis vanishes, angular momentum about it is conserved.`,
          entries: [
            formula("Angular velocity and acceleration", t`\omega=\frac{d\theta}{dt},\quad\alpha=\frac{d\omega}{dt}`),
            formula("Constant angular acceleration", t`\omega=\omega_0+\alpha t`),
            formula("Angle turned at constant α", t`\Delta\theta=\omega_0t+\tfrac12\alpha t^2`),
            formula("Angular momentum of a particle", t`\vec L=\vec r\times\vec p`),
            formula("Rigid body about the axis", t`L_z=I\omega`),
            formula("Net external torque", t`\tau_z=\frac{dL_z}{dt}=I\alpha`),
            formula("Rotational kinetic energy", t`K_{\rm rot}=\tfrac12 I\omega^2`)
          ],
          example: t`A wheel with \(I=0.50\,\mathrm{kg\,m^2}\) starts from rest. A constant net torque of \(2\,\mathrm{N\,m}\) gives \(\alpha=2/0.50=4\,\mathrm{rad/s^2}\). After 3 s, \(\omega=4\times3=12\) rad/s.`
        },
        {
          id: "moment-of-inertia",
          title: "Moment of inertia and rolling",
          intro: t`Use perpendicular distances to the rotation axis. For the uniform ring and disc, the axis passes through the centre perpendicular to the plane. For the solid sphere, use any diameter.`,
          entries: [
            formula("Point masses", t`I=\sum_i m_i r_i^2`),
            formula("Parallel axes, separation d", t`I=I_{\rm cm}+Md^2`),
            formula("Thin ring", t`I=MR^2`),
            formula("Solid disc", t`I=\tfrac12 MR^2`),
            formula("Solid sphere", t`I=\tfrac25 MR^2`),
            formula("Thin rod, perpendicular at centre", t`I=\tfrac1{12}M\ell^2`),
            formula("Rolling without slipping", t`v_{\rm cm}=R\omega`),
            formula("Rolling kinetic energy", t`K=\tfrac12 Mv_{\rm cm}^2+\tfrac12 I_{\rm cm}\omega^2`)
          ],
          example: t`A 2 kg disc of radius 0.50 m rolls at 3 m/s without slipping. Its angular speed is \(3/0.50=6\) rad/s and \(I_{\rm cm}=0.25\,\mathrm{kg\,m^2}\). The two parts of its kinetic energy give \(K=9+4.5=13.5\) J.`
        },
        {
          id: "gravitation",
          title: "Gravitation and escape speed",
          intro: t`For a point mass or outside a spherically symmetric mass \(M\), measure \(r\) from its centre. The force is attractive. Choose zero potential at infinity and neglect drag and rotation when finding escape speed.`,
          entries: [
            formula("Gravitational force magnitude", t`F=\frac{GMm}{r^2}`),
            formula("Gravitational acceleration", t`g(r)=\frac{GM}{r^2}`),
            formula("At height h above radius R", t`g_h=g_0\left(\frac{R}{R+h}\right)^2`),
            formula("Potential per unit mass", t`V=-\frac{GM}{r}`),
            formula("Gravitational potential energy", t`U=mV=-\frac{GMm}{r}`),
            formula("Escape speed", t`v_e=\sqrt{\frac{2GM}{r}}`)
          ],
          example: t`A spacecraft is one Earth radius above the surface. Its distance from the centre is \(2R\), so gravity there is \(g_h=9.8(R/2R)^2=2.45\,\mathrm{m/s^2}\).`
        },
        {
          id: "satellites",
          title: "Satellites and Kepler’s laws",
          intro: t`For a satellite of mass \(m\) orbiting a much heavier mass \(M\), gravity supplies the inward force. Use orbital radius \(r\) for a circle and semi-major axis \(a\) for an ellipse. The central mass lies at a focus.`,
          entries: [
            formula("Circular orbital speed", t`v=\sqrt{\frac{GM}{r}}`),
            formula("Circular orbital period", t`T=\frac{2\pi r}{v}`),
            formula("Equal areas in equal times", t`\frac{dA}{dt}=\frac{L}{2m}=\text{constant}`),
            formula("Kepler’s third law", t`T^2=\frac{4\pi^2a^3}{GM}`),
            formula("Total orbital energy", t`E=-\frac{GMm}{2a}`)
          ],
          example: t`One satellite circles a planet in 3 hours. A second satellite orbits the same planet at four times the radius. Kepler’s law gives \(T_2/T_1=4^{3/2}=8\), so its period is \(8\times3=24\) hours.`
        }
      ]
    },
    {
      id: "waves",
      title: "Wave motion",
      topics: [
        {
          id: "simple-harmonic-motion",
          title: "Simple harmonic motion",
          keywords: "oscillations SHM amplitude",
          intro: t`In simple harmonic motion (SHM), acceleration points towards equilibrium and is proportional to displacement \(x\). The amplitude \(A\) is the greatest distance from equilibrium.`,
          entries: [
            formula("Angular frequency", t`\omega=2\pi f=\frac{2\pi}{T}`),
            formula("Displacement", t`x=A\cos(\omega t+\phi)`),
            formula("Velocity", t`v=-A\omega\sin(\omega t+\phi)`),
            formula("Speed at position x", t`|v|=\omega\sqrt{A^2-x^2}`),
            formula("Acceleration", t`a=-\omega^2x`),
            formula("Maximum speed", t`v_{\max}=\omega A`)
          ],
          example: t`An oscillator has amplitude 5 cm and angular frequency 10 rad/s. At 3 cm from equilibrium, its speed is \(10\sqrt{5^2-3^2}=40\) cm/s. It reaches 50 cm/s as it passes through equilibrium.`
        },
        {
          id: "springs-pendulums",
          title: "Springs and simple pendulums",
          keywords: "Hooke law SHM oscillations time period",
          intro: t`For a mass on a horizontal spring of stiffness \(k\), measure \(x\) from equilibrium. A simple pendulum of length \(\ell\) behaves like a harmonic oscillator for small swings. Neglect damping in both models.`,
          entries: [
            formula("Spring restoring force", t`F=-kx`),
            formula("Mass on a spring", t`T=2\pi\sqrt{\frac{m}{k}}`),
            formula("Spring potential energy", t`U=\tfrac12 kx^2`),
            formula("Oscillator kinetic energy", t`K=\tfrac12 k(A^2-x^2)`),
            formula("Total energy", t`E=K+U=\tfrac12 kA^2`),
            formula("Small-angle pendulum", t`T\approx 2\pi\sqrt{\frac{\ell}{g}}`)
          ],
          example: t`A pendulum 0.25 m long has a period of \(2\pi\sqrt{0.25/9.8}\approx1.00\) s. Making it 1 m long multiplies the length by four, so the period doubles to about 2 s.`
        },
        {
          id: "travelling-waves",
          title: "Travelling waves and phase",
          keywords: "traveling waves progressive wave equation",
          intro: t`A crest travels one wavelength \(\lambda\) in one period \(T\). In a transverse wave on a string, the crest moves along the string while each point oscillates across it.`,
          entries: [
            formula("Wave speed", t`v=f\lambda=\frac{\lambda}{T}=\frac{\omega}{k}`),
            formula("Wave number", t`k=\frac{2\pi}{\lambda}`),
            formula("Wave moving right", t`y=A\sin(kx-\omega t+\phi)`),
            formula("Wave moving left", t`y=A\sin(kx+\omega t+\phi)`),
            formula("Phase difference at one instant", t`\Delta\phi=\frac{2\pi\Delta x}{\lambda}`),
            formula("Stretched string", t`v=\sqrt{\frac{F_{\rm tension}}{\mu}},\quad \mu=\frac{m}{L}`)
          ],
          example: t`A string carries a 50 Hz wave at 20 m/s. Its wavelength is \(20/50=0.40\) m. Two points 0.10 m apart are a quarter wavelength apart, so their phase difference is \(\pi/2\) radians.`
        },
        {
          id: "sound-waves",
          title: "Sound speed, echoes and intensity",
          intro: t`A sound wave compresses and expands the medium. Its speed depends on the bulk modulus \(B\) and density \(\rho\) of the fluid. For rapid adiabatic changes in an ideal gas, \(B=\gamma p\) with \(\gamma=C_p/C_V\). Use \(T\) in kelvin.`,
          entries: [
            formula("Speed in a fluid", t`v=\sqrt{\frac{B}{\rho}}`),
            formula("Ideal gas of molar mass M", t`v=\sqrt{\frac{\gamma RT}{M}}`),
            formula("Distance to a reflector", t`d=\frac{v\,t_{\rm echo}}{2}`),
            formula("Isotropic source without losses", t`I=\frac{P}{4\pi r^2}`),
            formula("Sound intensity level", t`\beta=10\log_{10}\!\left(\frac{I}{I_0}\right)\,\mathrm{dB}`),
            formula("Reference intensity in air", t`I_0=10^{-12}\,\mathrm{W\,m^{-2}}`)
          ],
          example: t`A clap returns from a cliff after 0.60 s. At 340 m/s, the sound travels \(340\times0.60=204\) m on the round trip. The cliff is \(204/2=102\) m away.`
        },
        {
          id: "wave-interference",
          title: "Superposition and interference",
          intro: t`In a linear medium, overlapping waves add their displacements. For two sinusoids of the same frequency oscillating along the same axis, the resultant amplitude depends on their phase difference \(\delta\).`,
          entries: [
            formula("Superposition", t`y=y_1+y_2`),
            formula("Resultant amplitude", t`A^2=A_1^2+A_2^2+2A_1A_2\cos\delta`),
            formula("Equal amplitudes a", t`A=2a\left|\cos\frac{\delta}{2}\right|`),
            formula("Constructive interference", t`\delta=2n\pi,\quad A=A_1+A_2`),
            formula("Destructive interference", t`\delta=(2n+1)\pi,\quad A=|A_1-A_2|`)
          ],
          example: t`Two waves of amplitude 4 mm meet with a phase difference of \(120^\circ\). Their resultant amplitude is \(2(4)|\cos 60^\circ|=4\) mm. At \(180^\circ\) they cancel completely.`
        },
        {
          id: "standing-waves",
          title: "Standing waves, strings and organ pipes",
          keywords: "stationary wave harmonics fundamental frequency resonance",
          intro: t`Equal waves travelling in opposite directions form a stationary wave. A fixed end or a closed pipe end is a displacement node. An open pipe end is approximately an antinode. Take \(n=1,2,3,\ldots\) and neglect end corrections.`,
          entries: [
            formula("Standing wave with a node at the origin", t`y=2A\sin(kx)\cos(\omega t)`),
            formula("Adjacent nodes", t`\Delta x=\frac{\lambda}{2}`),
            formula("Node to nearest antinode", t`\Delta x=\frac{\lambda}{4}`),
            formula("String fixed at both ends", t`f_n=\frac{nv}{2L}`),
            formula("Pipe open at both ends", t`f_n=\frac{nv}{2L}`),
            formula("Pipe closed at one end", t`f_n=\frac{(2n-1)v}{4L}`)
          ],
          example: t`For a 0.85 m pipe closed at one end, take \(v=340\) m/s. The fundamental is \(340/(4\times0.85)=100\) Hz. The next resonance is the third harmonic at 300 Hz.`
        },
        {
          id: "beats",
          title: "Beats and tuning forks",
          intro: t`Two nearby frequencies produce a repeated rise and fall in loudness as the waves drift in and out of phase. Count one beat from one loud maximum to the next.`,
          entries: [
            formula("Beat frequency", t`f_{\rm beat}=|f_1-f_2|`),
            formula("Time between maxima", t`T_{\rm beat}=\frac{1}{|f_1-f_2|}`),
            formula("Beats in time t", t`N=f_{\rm beat}\,t`),
            formula("Possible unknown frequencies", t`f_2=f_1\pm f_{\rm beat}`)
          ],
          example: t`A 256 Hz tuning fork and a second fork produce 12 beats in 4 s. The beat frequency is \(12/4=3\) Hz, so the other fork could be 253 Hz or 259 Hz.`
        },
        {
          id: "doppler-effect",
          title: "Doppler effect in sound",
          intro: t`For subsonic motion along one line, measure velocities relative to the medium. Take \(v_o\) as positive when the observer moves towards the source and \(v_s\) as positive when the source moves towards the observer. Use negative values for motion away. The sound speed is \(v\).`,
          entries: [
            formula("Observed frequency", t`f'=f\frac{v+v_o}{v-v_s}`),
            formula("Stationary source", t`f'=f\left(1+\frac{v_o}{v}\right)`),
            formula("Stationary observer", t`f'=f\frac{v}{v-v_s}`),
            formula("Wavelength towards observer", t`\lambda'=\frac{v-v_s}{f}`)
          ],
          example: t`A siren emits 640 Hz as it approaches a stationary listener at 20 m/s. With sound travelling at 340 m/s, the listener hears \(640\times340/(340-20)=680\) Hz.`
        },
        {
          id: "electromagnetic-waves",
          title: "Electromagnetic waves in vacuum",
          keywords: "EM waves radio waves light spectrum electric magnetic fields",
          intro: t`In a plane electromagnetic wave, the electric and magnetic fields oscillate in phase, perpendicular to each other and to the direction of travel. For a sinusoidal wave, \(E_0\) and \(B_0\) are the peak field strengths.`,
          entries: [
            formula("Speed of light", t`c=\frac{1}{\sqrt{\mu_0\varepsilon_0}}`),
            formula("Frequency and wavelength", t`c=f\lambda`),
            formula("Peak field strengths", t`E_0=cB_0`),
            formula("Mean intensity", t`I=\tfrac12\varepsilon_0 cE_0^2`)
          ],
          example: t`A radio station broadcasts at 100 MHz. In vacuum, \(c\approx3.00\times10^8\) m/s and \(f=1.00\times10^8\) Hz, so \(\lambda=c/f=3.00\) m. A signal at twice the frequency has half the wavelength.`
        }
      ]
    },
    {
      id: "heat",
      title: "Heat",
      topics: [
        {
          id: "thermal-expansion",
          title: "Temperature scales and thermal expansion",
          intro: t`A temperature rise of 1 °C equals a rise of 1 K. For a freely expanding isotropic solid, use the linear expansion coefficient \(\alpha\) and keep only first-order terms in \(\alpha\Delta T\).`,
          entries: [
            formula("Celsius to kelvin", t`T_{\rm K}=t_{\rm C}+273.15`),
            formula("Celsius to Fahrenheit", t`t_{\rm F}=\tfrac95 t_{\rm C}+32`),
            formula("Length change", t`\Delta L\approx\alpha L_0\Delta T`),
            formula("Area change", t`\Delta A\approx2\alpha A_0\Delta T`),
            formula("Volume change", t`\Delta V\approx3\alpha V_0\Delta T`)
          ],
          example: t`A 2 m steel rod warms from 20 °C to 70 °C. With \(\alpha=12\times10^{-6}\,\mathrm{K^{-1}}\), the increase in length is \(12\times10^{-6}\times2\times50\) m, or 1.2 mm.`
        },
        {
          id: "calorimetry",
          title: "Calorimetry and changes of state",
          intro: t`Use specific heat capacity \(c\) while the temperature changes and specific latent heat \(L\) during a phase change at constant temperature. In an insulated mixture, include the container when it absorbs or releases appreciable heat.`,
          entries: [
            formula("Heat capacity", t`C=mc`),
            formula("Heating or cooling at constant c", t`Q=mc(T_f-T_i)`),
            formula("Melting or freezing", t`|Q|=mL_f`),
            formula("Vaporisation or condensation", t`|Q|=mL_v`),
            formula("Heat balance without external work", t`\sum_i Q_i=0`)
          ],
          example: t`How much heat melts 0.10 kg of ice at 0 °C and warms the water to 10 °C at normal pressure? Melting takes \(0.10\times334=33.4\) kJ. Heating takes \(0.10\times4.2\times10=4.2\) kJ. The total is 37.6 kJ.`
        },
        {
          id: "ideal-gases",
          title: "Gas laws and kinetic theory",
          keywords: "thermodynamics KTG PV=nRT kinetic theory of gases",
          intro: t`Use absolute pressure \(p\) and temperature \(T\) in kelvin. An ideal gas contains \(n\) moles or \(N\) molecules. In the speed formula, express the molar mass \(M\) in kg/mol.`,
          entries: [
            formula("Ideal gas equation", t`pV=nRT=Nk_{\rm B}T`),
            formula("Boyle’s law at fixed n and T", t`p_1V_1=p_2V_2`),
            formula("Charles’s law at fixed n and p", t`\frac{V_1}{T_1}=\frac{V_2}{T_2}`),
            formula("Pressure and mass density", t`p=\tfrac13\rho v_{\rm rms}^2`),
            formula("Root mean square speed", t`v_{\rm rms}=\sqrt{\frac{3RT}{M}}`),
            formula("Mean translational energy per molecule", t`\langle K\rangle=\tfrac32 k_{\rm B}T`)
          ],
          example: t`A fixed amount of gas occupies 3.0 L at 300 K. A freely moving piston keeps the pressure constant as the gas warms to 400 K. Its volume becomes \(3.0\times400/300=4.0\) L.`
        },
        {
          id: "first-law",
          title: "First law of thermodynamics",
          intro: t`Take heat \(Q\) entering the system and work \(W\) done by the system as positive. For a fixed amount of ideal gas, the internal energy \(U\) depends only on temperature. Here \(C_V\) and \(C_p\) are molar heat capacities.`,
          entries: [
            formula("Energy balance", t`\Delta U=Q-W`),
            formula("Work against external pressure", t`W=\int_{V_i}^{V_f}p_{\rm ext}\,dV`),
            formula("Constant external pressure", t`W=p_{\rm ext}(V_f-V_i)`),
            formula("Ideal gas with constant heat capacity", t`\Delta U=nC_V\Delta T`),
            formula("Ideal gas heat capacities", t`C_p-C_V=R,\quad\gamma=\frac{C_p}{C_V}`),
            formula("Monatomic ideal gas", t`C_V=\tfrac32R,\quad C_p=\tfrac52R`)
          ],
          example: t`A gas absorbs 500 J and expands by 2 L against \(10^5\) Pa. Since 2 L is \(0.002\,\mathrm{m^3}\), the work is \(10^5\times0.002=200\) J. Its internal energy increases by \(500-200=300\) J.`
        },
        {
          id: "gas-processes",
          title: "Isothermal, adiabatic and other gas processes",
          keywords: "thermodynamics",
          intro: t`Consider a fixed amount of ideal gas doing only pressure–volume work. For the isothermal and adiabatic formulas, assume reversible changes. Take the molar heat capacities as constant.`,
          entries: [
            formula("Isochoric, fixed volume", t`W=0,\quad Q=nC_V\Delta T`),
            formula("Isobaric, fixed pressure", t`W=p\Delta V,\quad Q=nC_p\Delta T`),
            formula("Isothermal, fixed temperature", t`\Delta U=0,\quad Q=W=nRT\ln\frac{V_f}{V_i}`),
            formula("Adiabatic, no heat transfer", t`Q=0,\quad pV^\gamma=\text{constant}`),
            formula("Adiabatic temperature", t`T_iV_i^{\gamma-1}=T_fV_f^{\gamma-1}`),
            formula("Adiabatic work", t`W=\frac{p_iV_i-p_fV_f}{\gamma-1}`)
          ],
          example: t`One mole of ideal gas doubles its volume reversibly at 300 K. It does \(W=8.314\times300\ln 2\approx1729\) J of work. The gas must absorb the same amount of heat to keep its temperature constant.`
        },
        {
          id: "heat-engines",
          title: "Heat engines and refrigerators",
          keywords: "thermodynamics efficiency second law Carnot cycle",
          intro: t`Use positive magnitudes for the heat exchanged with the hot and cold reservoirs, \(Q_h\) and \(Q_c\). An engine delivers work. A refrigerator uses work to remove heat from the cold reservoir. Carnot limits use temperatures in kelvin.`,
          entries: [
            formula("Work per cycle", t`W=Q_h-Q_c`),
            formula("Engine efficiency", t`\eta=\frac{W}{Q_h}=1-\frac{Q_c}{Q_h}`),
            formula("Carnot engine", t`\eta_{\max}=1-\frac{T_c}{T_h}`),
            formula("Refrigerator coefficient of performance", t`\mathrm{COP}=\frac{Q_c}{W}`),
            formula("Carnot refrigerator", t`\mathrm{COP}_{\max}=\frac{T_c}{T_h-T_c}`)
          ],
          example: t`An engine absorbs 800 J from a 600 K reservoir and releases 500 J to a 300 K reservoir each cycle. It delivers 300 J, giving an efficiency of \(300/800=37.5\%\). The Carnot limit is \(1-300/600=50\%\).`
        },
        {
          id: "heat-transfer",
          title: "Conduction and Newton’s law of cooling",
          intro: t`For steady conduction through a uniform slab, \(k\) is thermal conductivity and \(L\) is thickness. For cooling, assume a uniform body temperature, constant surroundings \(T_s\) and a small temperature difference.`,
          entries: [
            formula("Heat flow through a slab", t`\dot Q=\frac{kA(T_h-T_c)}{L}`),
            formula("Thermal resistance", t`R_{\rm th}=\frac{L}{kA}`),
            formula("Layers in series", t`R_{\rm total}=\sum_iR_i`),
            formula("Newton’s cooling law", t`\frac{dT}{dt}=-b(T-T_s)`),
            formula("Temperature after time t", t`T(t)=T_s+(T_0-T_s)e^{-bt}`)
          ],
          example: t`A slab of area 2 m² and thickness 0.10 m has conductivity \(0.50\,\mathrm{W\,m^{-1}K^{-1}}\). For a 15 K difference across it, heat flows at \(0.50\times2\times15/0.10=150\) W.`
        },
        {
          id: "thermal-radiation",
          title: "Thermal radiation and black bodies",
          keywords: "blackbody radiation",
          intro: t`Use absolute temperature for radiation. A black body has emissivity \(\varepsilon=1\). For a grey surface surrounded by a large enclosure at \(T_s\), subtract absorbed radiation to find the net outward power.`,
          entries: [
            formula("Stefan–Boltzmann law", t`P_{\rm emitted}=\varepsilon\sigma AT^4`),
            formula("Net radiated power", t`P_{\rm net}=\varepsilon\sigma A(T^4-T_s^4)`),
            formula("Stefan–Boltzmann constant", t`\sigma\approx5.67\times10^{-8}\,\mathrm{W\,m^{-2}K^{-4}}`),
            formula("Wien’s displacement law for a black body", t`\lambda_{\max}T\approx2.90\times10^{-3}\,\mathrm{m\,K}`)
          ],
          example: t`A black body at 5800 K has its peak emission per unit wavelength at \(\lambda_{\max}\approx(2.90\times10^{-3})/5800\) m. This is 500 nm, in the visible range.`
        }
      ]
    },
    {
      id: "solids-fluids",
      title: "Mechanics of solids and fluids",
      topics: [
        {
          id: "elasticity",
          title: "Elasticity, stress and strain",
          intro: t`For a wire of original length \(L\) and area \(A\), a tensile force \(F\) produces extension \(\Delta L\). Use Hooke’s law in the linear elastic range. Strain has no units and elastic moduli are measured in pascals.`,
          entries: [
            formula("Tensile stress", t`\sigma=\frac{F}{A}`),
            formula("Longitudinal strain", t`\varepsilon=\frac{\Delta L}{L}`),
            formula("Young’s modulus", t`Y=\frac{\sigma}{\varepsilon}=\frac{FL}{A\,\Delta L}`),
            formula("Shear modulus", t`G=\frac{\text{shear stress}}{\text{shear strain}}`),
            formula("Bulk modulus", t`B=-\frac{\Delta p}{\Delta V/V}`),
            formula("Poisson’s ratio", t`\nu=-\frac{\varepsilon_{\rm lateral}}{\varepsilon_{\rm axial}}`),
            formula("Energy stored in a stretched wire", t`U=\tfrac12 F\Delta L`)
          ],
          example: t`A 2 m wire with area \(1\,\mathrm{mm^2}=10^{-6}\,\mathrm{m^2}\) carries 100 N. Its stress is \(10^8\) Pa. With \(Y=2\times10^{11}\) Pa, the strain is \(5\times10^{-4}\). The wire stretches by \(2\times5\times10^{-4}\) m, or 1 mm.`
        },
        {
          id: "hydrostatic-pressure",
          title: "Pressure at depth and Pascal’s law",
          keywords: "hydrostatics fluid statics hydraulics",
          intro: t`In a stationary liquid of uniform density \(\rho\), pressure increases with depth \(h\) below the surface. An extra pressure applied to a confined liquid is transmitted throughout it.`,
          entries: [
            formula("Mass density", t`\rho=\frac{m}{V}`),
            formula("Average pressure", t`p=\frac{F_{\perp}}{A}`),
            formula("Absolute pressure at depth", t`p=p_{\rm surface}+\rho gh`),
            formula("Gauge pressure in an open tank", t`p-p_{\rm atm}=\rho gh`),
            formula("Ideal hydraulic lift, same level", t`\frac{F_1}{A_1}=\frac{F_2}{A_2}`)
          ],
          example: t`At 3 m below the surface of an open pool, water adds a pressure of \(1000\times9.8\times3=29{,}400\) Pa. With atmospheric pressure of 101 kPa, the absolute pressure is \(101+29.4=130.4\) kPa.`
        },
        {
          id: "buoyancy",
          title: "Buoyancy and Archimedes’ principle",
          intro: t`The upthrust on an immersed object equals the weight of the fluid it displaces. Use the submerged volume \(V_{\rm sub}\) and the fluid density \(\rho_f\). For floating equilibrium, assume only weight and buoyancy act.`,
          entries: [
            formula("Buoyant force", t`F_B=\rho_f g V_{\rm sub}`),
            formula("Apparent weight when suspended", t`W_{\rm app}=mg-F_B`),
            formula("Floating equilibrium", t`F_B=mg`),
            formula("Fraction submerged when floating", t`\frac{V_{\rm sub}}{V}=\frac{\rho_{\rm object}}{\rho_f}`)
          ],
          example: t`A block of volume 5 litres and average density \(600\,\mathrm{kg/m^3}\) floats in water of density \(1000\,\mathrm{kg/m^3}\). The fraction submerged is \(600/1000=0.60\), so it displaces \(0.60\times5=3\) litres.`
        },
        {
          id: "continuity",
          title: "Flow rate and the continuity equation",
          intro: t`In steady flow through a pipe with no branches or leaks, the same mass passes every section each second. Use the mean speed \(v\) across a section of area \(A\). For an incompressible liquid, density is constant.`,
          entries: [
            formula("Volume flow rate", t`Q=\frac{dV}{dt}=Av`),
            formula("Mass flow rate", t`\dot m=\rho Av`),
            formula("Conservation of mass", t`\rho_1A_1v_1=\rho_2A_2v_2`),
            formula("Incompressible flow", t`A_1v_1=A_2v_2`),
            formula("Circular pipe, constant density", t`\frac{v_2}{v_1}=\left(\frac{d_1}{d_2}\right)^2`)
          ],
          example: t`Water travels at 2 m/s in a pipe that narrows from 6 cm to 3 cm in diameter. The area falls to one quarter of its original value, so the speed rises to \(2(6/3)^2=8\) m/s.`
        },
        {
          id: "bernoulli",
          title: "Bernoulli’s equation and efflux",
          intro: t`Follow one streamline in steady, incompressible flow with negligible viscosity and no pump or turbine. Measure \(z\) from a common reference level. Torricelli’s law gives the speed of a jet leaving a small hole at depth \(h\) in a large open tank.`,
          entries: [
            formula("Bernoulli’s equation", t`p+\tfrac12\rho v^2+\rho gz=\text{constant}`),
            formula("Pressure drop at the same height", t`p_1-p_2=\tfrac12\rho(v_2^2-v_1^2)`),
            formula("Torricelli’s law", t`v_{\rm out}=\sqrt{2gh}`)
          ],
          example: t`Water speeds up from 2 m/s to 4 m/s in a horizontal pipe. Taking \(\rho=1000\,\mathrm{kg/m^3}\), the pressure drop is \(\tfrac12(1000)(4^2-2^2)=6000\) Pa. The faster section has 6 kPa less pressure.`
        },
        {
          id: "viscosity",
          title: "Viscosity, drag and terminal speed",
          keywords: "terminal velocity laminar flow",
          intro: t`Dynamic viscosity \(\eta\) measures resistance to shear. Stokes’ law applies to a sphere moving far from walls with Reynolds number much less than one. At terminal speed the forces balance. Poiseuille’s law assumes steady, fully developed laminar flow of a Newtonian liquid through a horizontal circular tube.`,
          entries: [
            formula("Newtonian shear stress magnitude", t`|\tau|=\eta\left|\frac{dv}{dy}\right|`),
            formula("Reynolds number, diameter d", t`\mathrm{Re}=\frac{\rho_f vd}{\eta}`),
            formula("Stokes’ drag on a sphere", t`F_d=6\pi\eta rv`),
            formula("Terminal speed of a sinking sphere", t`v_t=\frac{2r^2(\rho_s-\rho_f)g}{9\eta}`),
            formula("Poiseuille’s volume flow rate", t`Q=\frac{\pi R^4\Delta p}{8\eta L}`)
          ],
          example: t`A bead of radius 0.50 mm moves at 2 mm/s in oil with \(\eta=1\,\mathrm{Pa\,s}\) and \(\rho_f=900\,\mathrm{kg/m^3}\). Its Reynolds number is \(0.0018\), so Stokes’ law gives \(F_d=6\pi(1)(0.0005)(0.002)\approx1.9\times10^{-5}\) N.`
        },
        {
          id: "surface-tension",
          title: "Surface tension and capillarity",
          intro: t`Surface tension \(S\) is force per unit length of boundary. The pull is tangent to the surface and perpendicular to the boundary. A spherical liquid drop has one interface and a soap bubble has two. In a capillary tube, measure the contact angle \(\theta\) through the liquid.`,
          entries: [
            formula("Single surface, perpendicular pull", t`S=\frac{F}{\ell}`),
            formula("Pull on a wire in a soap film", t`F=2S\ell`),
            formula("Work to increase total area", t`W=S\Delta A`),
            formula("Excess pressure in a drop", t`p_{\rm in}-p_{\rm out}=\frac{2S}{R}`),
            formula("Excess pressure in a soap bubble", t`p_{\rm in}-p_{\rm out}=\frac{4S}{R}`),
            formula("Rise in a tube of radius r", t`h=\frac{2S\cos\theta}{\rho gr}`)
          ],
          example: t`A soap bubble of radius 2 mm has \(S=0.030\) N/m. With \(R=0.002\) m, its excess pressure is \(4(0.030)/0.002=60\) Pa. A drop of the same radius and surface tension would have half that excess pressure.`
        }
      ]
    },
    {
      id: "electricity",
      title: "Electricity",
      topics: [
        {
          id: "coulombs-law",
          title: "Coulomb’s law and electric field",
          keywords: "electrostatics Coulombs law",
          intro: t`Like charges repel and unlike charges attract along the line joining them. In vacuum, use \(k=1/(4\pi\varepsilon_0)\approx 9.0\times10^9\,\mathrm{N\,m^2/C^2}\).`,
          entries: [
            formula("Force magnitude", t`F=k\frac{|q_1q_2|}{r^2}`),
            formula("Field of a point charge", t`\vec E=k\frac{q}{r^2}\,\hat r`),
            formula("Superposition of fields", t`\vec E_{\rm net}=\sum_i\vec E_i`),
            formula("Force on a test charge", t`\vec F=q_0\vec E_{\rm net}`)
          ],
          example: t`Charges of \(+2\,\mu\mathrm C\) and \(-3\,\mu\mathrm C\) are 30 cm apart. Their product has magnitude \(6\times10^{-12}\,\mathrm{C^2}\). The attractive force is \(F=\frac{(9\times10^9)(6\times10^{-12})}{0.30^2}=0.60\,\mathrm N\).`
        },
        {
          id: "gauss-law",
          title: "Electric flux and Gauss’s law",
          keywords: "electrostatics electric field line charge",
          intro: t`Measure \(\theta\) from the surface normal. On a closed surface the normal points outwards. Only the enclosed charge determines the net flux, even when external charges affect the field.`,
          entries: [
            formula("Flat area in a uniform field", t`\Phi_E=EA\cos\theta`),
            formula("Closed surface", t`\oint\vec E\cdot d\vec A=\frac{Q_{\rm enc}}{\varepsilon_0}`),
            formula("Infinite uniform line in vacuum", t`E=\frac{|\lambda|}{2\pi\varepsilon_0 r}`),
            formula("Infinite uniform sheet in vacuum", t`E=\frac{|\sigma|}{2\varepsilon_0}`),
            formula("Inside a uniform spherical shell", t`E=0\quad(r<R)`),
            formula("Outside the shell in vacuum", t`E=\frac{|Q|}{4\pi\varepsilon_0r^2}\quad(r>R)`)
          ],
          example: t`A closed cube encloses \(+8.85\,\mathrm{nC}\). The outward flux is \(\frac{8.85\times10^{-9}}{8.85\times10^{-12}}\approx 1000\,\mathrm{N\,m^2/C}\). Doubling the cube’s side leaves this flux unchanged if it encloses the same charge.`
        },
        {
          id: "electric-potential",
          title: "Electric potential and potential energy",
          keywords: "electrostatics voltage",
          intro: t`Potential is energy per unit charge. Add potentials as signed numbers. For point charges in vacuum, take the potential at infinity as zero.`,
          entries: [
            formula("Potential due to point charges", t`V=\sum_i\frac{kq_i}{r_i}`),
            formula("Potential difference", t`V_B-V_A=-\int_A^B\vec E\cdot d\vec\ell`),
            formula("Potential energy of a test charge", t`U=qV`),
            formula("Field for a potential varying only with x", t`E_x=-\frac{dV}{dx}`),
            formula("Energy of two charges", t`U=\frac{kq_1q_2}{r}`),
            formula("Work done by the field", t`W_{A\to B}=-\Delta U=q(V_A-V_B)`)
          ],
          example: t`A \(+3\,\mu\mathrm C\) charge moves from 12 V to 4 V. The field does \(W=3\times10^{-6}(12-4)=24\,\mu\mathrm J\) of work. The potential energy falls by the same amount.`
        },
        {
          id: "electric-dipoles",
          title: "Electric dipoles",
          keywords: "electrostatics dipole moment",
          intro: t`For charges \(-q\) and \(+q\) separated by \(d\), the dipole moment points from negative to positive. The far-field formulas use \(r\gg d\) in vacuum, with \(\theta\) measured from the dipole axis.`,
          entries: [
            formula("Dipole moment", t`p=qd`),
            formula("Far-field potential", t`V\simeq\frac{kp\cos\theta}{r^2}`),
            formula("Axial field magnitude", t`E_{\rm ax}\simeq\frac{2kp}{r^3}`),
            formula("Equatorial field magnitude", t`E_{\rm eq}\simeq\frac{kp}{r^3}`),
            formula("Torque in a uniform field", t`\vec\tau=\vec p\times\vec E`),
            formula("Energy in a uniform field", t`U=-\vec p\cdot\vec E`)
          ],
          example: t`Charges of \(\pm2\,\mu\mathrm C\) are 5 mm apart, so \(p=(2\times10^{-6})(0.005)=10^{-8}\,\mathrm{C\,m}\). In a perpendicular field of \(300\,\mathrm{N/C}\), the torque is \(pE=3\times10^{-6}\,\mathrm{N\,m}\).`
        },
        {
          id: "capacitors",
          title: "Capacitance and stored energy",
          keywords: "electrostatics capacitor dielectric",
          intro: t`Series capacitors on initially neutral junctions carry equal charge magnitudes. Parallel capacitors share the same voltage. For parallel plates, neglect edge effects and let the dielectric fill the gap \(d\).`,
          entries: [
            formula("Charge on either plate, in magnitude", t`Q=CV`),
            formula("Parallel plates", t`C=\frac{\varepsilon_0\varepsilon_r A}{d}`),
            formula("Series", t`\frac1{C_{\rm eq}}=\sum_i\frac1{C_i}`),
            formula("Parallel", t`C_{\rm eq}=\sum_i C_i`),
            formula("Stored energy", t`U=\frac12 CV^2=\frac{Q^2}{2C}=\frac12 QV`),
            formula("Energy density in vacuum", t`u=\frac12\varepsilon_0 E^2`)
          ],
          example: t`Connect \(3\,\mu\mathrm F\) and \(6\,\mu\mathrm F\) in series across 12 V. Their equivalent capacitance is \(3\times6/(3+6)=2\,\mu\mathrm F\). Each stores \(Q=2\times12=24\,\mu\mathrm C\), so the voltage drops are 8 V and 4 V.`
        },
        {
          id: "current-resistance",
          title: "Current, drift speed and Ohm’s law",
          keywords: "Ohms law electric circuits conduction V=IR",
          intro: t`In a uniform wire, \(n\) is the number of mobile electrons per unit volume and \(v_d\) is their drift speed. Conventional current flows opposite to electron drift. An ohmic conductor has constant resistance at fixed temperature.`,
          entries: [
            formula("Current through a cross-section", t`I=\frac{dQ}{dt}`),
            formula("Current magnitude", t`I=neAv_d`),
            formula("Current density in an ohmic material", t`\vec J=\sigma\vec E,\quad \sigma=\frac1\rho`),
            formula("Ohm’s law", t`V=IR`),
            formula("Uniform wire of resistivity ρ", t`R=\rho\frac{\ell}{A}`),
            formula("Small temperature change", t`R\simeq R_0[1+\alpha(T-T_0)]`)
          ],
          example: t`A 5 m wire has area \(0.50\,\mathrm{mm^2}=5.0\times10^{-7}\,\mathrm{m^2}\) and resistivity \(1.7\times10^{-8}\,\Omega\,\mathrm m\). Its resistance is \(R=\frac{(1.7\times10^{-8})(5)}{5.0\times10^{-7}}=0.17\,\Omega\).`
        },
        {
          id: "resistor-networks",
          title: "Resistors and the Wheatstone bridge",
          keywords: "circuits equivalent resistance",
          intro: t`Series resistors carry the same current. Parallel branches share the same voltage. In a Wheatstone bridge, place \(P,Q\) in series in one branch and \(R,S\) in the other, in the same order from the positive terminal.`,
          entries: [
            formula("Series resistance", t`R_{\rm eq}=\sum_i R_i`),
            formula("Parallel resistance", t`\frac1{R_{\rm eq}}=\sum_i\frac1{R_i}`),
            formula("Two parallel resistors", t`R_{\rm eq}=\frac{R_1R_2}{R_1+R_2}`),
            formula("Unloaded two-resistor voltage divider", t`V_2=V\frac{R_2}{R_1+R_2}`),
            formula("Balanced bridge, zero detector current", t`\frac PQ=\frac RS`)
          ],
          example: t`A \(6\,\Omega\) resistor in parallel with \(3\,\Omega\) gives \(R_{\rm eq}=18/9=2\,\Omega\). Add \(4\,\Omega\) in series and the total becomes \(6\,\Omega\). A 12 V supply then delivers \(12/6=2\,\mathrm A\).`
        },
        {
          id: "cells-kirchhoff",
          title: "Cells, internal resistance and Kirchhoff’s rules",
          keywords: "circuits Kirchhoffs laws KCL KVL battery",
          intro: t`A cell of emf \(\mathcal E\) loses \(Ir\) volts across its internal resistance \(r\) while delivering current. In a steady DC loop, count voltage rises as positive and drops as negative.`,
          entries: [
            formula("One cell with external load R", t`I=\frac{\mathcal E}{R+r}`),
            formula("Terminal voltage while discharging", t`V=\mathcal E-Ir`),
            formula("Terminal voltage while charging", t`V=\mathcal E+Ir`),
            formula("Junction rule", t`\sum I_{\rm in}=\sum I_{\rm out}`),
            formula("Closed-loop rule", t`\sum_{\rm loop}\Delta V=0`)
          ],
          example: t`A 1.5 V cell with \(r=0.5\,\Omega\) supplies a \(2.5\,\Omega\) load. The current is \(1.5/(2.5+0.5)=0.5\,\mathrm A\). Its terminal voltage is \(1.5-(0.5)(0.5)=1.25\,\mathrm V\).`
        },
        {
          id: "electric-power",
          title: "Electric power, energy and Joule heating",
          intro: t`Power measures the rate of energy transfer. Use \(I^2R\) or \(V^2/R\) for a resistor. For steady power, multiplying kilowatts by hours gives the energy in kilowatt-hours.`,
          entries: [
            formula("Power absorbed by a load", t`P=VI`),
            formula("Resistive power", t`P=I^2R=\frac{V^2}{R}`),
            formula("Energy at constant power", t`W=Pt`),
            formula("Heat at constant current and resistance", t`Q=I^2Rt`),
            formula("One unit of electrical energy", t`1\,\mathrm{kWh}=3.6\times10^6\,\mathrm J`)
          ],
          example: t`A \(24\,\Omega\) heater runs at 12 V for 5 minutes. It draws \(P=12^2/24=6\,\mathrm W\). In 300 s it converts \(6\times300=1800\,\mathrm J\) of electrical energy to heat.`
        }
      ]
    },
    {
      id: "magnetism",
      title: "Magnetism",
      topics: [
        {
          id: "magnetic-force",
          title: "Magnetic force and charged particle motion",
          intro: t`The magnetic force is perpendicular to velocity, so it changes direction without changing speed. In a uniform magnetic field alone, \(v_\perp\) sets the orbit radius and \(v_\parallel\) sets the advance along the field. Use non-relativistic speeds.`,
          entries: [
            formula("Lorentz force", t`\vec F=q(\vec E+\vec v\times\vec B)`),
            formula("Magnetic force magnitude", t`F_B=|q|vB\sin\theta=|q|v_\perp B`),
            formula("Radius of the circular motion", t`r=\frac{mv_\perp}{|q|B}`),
            formula("Cyclotron period", t`T=\frac{2\pi m}{|q|B}`),
            formula("Pitch of the helix", t`h=|v_\parallel|T`)
          ],
          example: t`An electron travels at \(2\times10^6\,\mathrm{m/s}\) perpendicular to a 0.05 T field. Since \(vB=10^5\,\mathrm{N/C}\), the force magnitude is \(e\,vB=1.6\times10^{-14}\,\mathrm N\). Its direction is opposite to \(\vec v\times\vec B\).`
        },
        {
          id: "current-fields",
          title: "Magnetic fields due to currents",
          keywords: "Amperes law solenoid",
          intro: t`Curl your right fingers around a wire with your thumb along the conventional current. Your fingers show the field direction. These expressions apply to steady currents in vacuum, with \(n\) turns per unit length for a solenoid.`,
          entries: [
            formula("Biot–Savart law", t`d\vec B=\frac{\mu_0}{4\pi}\frac{I\,d\vec\ell\times\hat r}{r^2}`),
            formula("Ampère’s circuital law", t`\oint\vec B\cdot d\vec\ell=\mu_0 I_{\rm enc}`),
            formula("Long straight wire", t`B=\frac{\mu_0 I}{2\pi r}`),
            formula("Centre of a circular coil", t`B=\frac{\mu_0 NI}{2R}`),
            formula("Axis of a circular coil", t`B=\frac{\mu_0 NIR^2}{2(R^2+x^2)^{3/2}}`),
            formula("Inside a long solenoid", t`B\simeq \mu_0 nI`)
          ],
          example: t`At 5 cm from a long wire carrying 10 A, use \(\mu_0/(2\pi)\approx2\times10^{-7}\,\mathrm{T\,m/A}\). The field is \(B=2\times10^{-7}(10)/0.05=4\times10^{-5}\,\mathrm T\), or 40 µT.`
        },
        {
          id: "current-loops",
          title: "Force on a wire and torque on a coil",
          intro: t`For a straight wire, \(\vec\ell\) points along the current. A planar coil has a magnetic moment normal to its plane. In a uniform field, opposite sides experience forces that can turn the coil while the net force stays zero.`,
          entries: [
            formula("Wire in a uniform field", t`\vec F=I\vec\ell\times\vec B`),
            formula("Long parallel wires in vacuum", t`\frac F\ell=\frac{\mu_0 |I_1I_2|}{2\pi d}`),
            formula("Magnetic moment of N turns", t`\vec m=NIA\,\hat n`),
            formula("Torque on the coil", t`\vec\tau=\vec m\times\vec B`),
            formula("Potential energy", t`U=-\vec m\cdot\vec B`),
            formula("Radial-field galvanometer, torsion constant κ", t`\kappa\theta=NIAB`)
          ],
          example: t`A 50-turn coil of area \(20\,\mathrm{cm^2}=0.002\,\mathrm{m^2}\) carries 0.5 A. Its moment is \(50(0.5)(0.002)=0.05\,\mathrm{A\,m^2}\). With the coil’s plane parallel to a 0.2 T field, the torque is maximal at \(0.05(0.2)=0.010\,\mathrm{N\,m}\).`
        },
        {
          id: "magnetic-materials",
          title: "Magnetism and matter",
          intro: t`Magnetisation \(M\) is magnetic moment per unit volume. In a linear, isotropic material its ratio to the magnetising field \(H\) is the susceptibility \(\chi_m\). It is negative for diamagnets and positive for paramagnets.`,
          entries: [
            formula("Uniform magnetisation", t`\vec M=\frac{\vec m_{\rm net}}{V}`),
            formula("Magnetic field in matter", t`\vec B=\mu_0(\vec H+\vec M)`),
            formula("Linear response", t`\vec M=\chi_m\vec H`),
            formula("Relative permeability", t`\mu_r=1+\chi_m`),
            formula("Permeability and field", t`\mu=\mu_0\mu_r,\quad\vec B=\mu\vec H`)
          ],
          example: t`A sample in a field \(H=2000\,\mathrm{A/m}\) has \(\chi_m=5\times10^{-4}\). Its magnetisation is \(M=(5\times10^{-4})(2000)=1\,\mathrm{A/m}\), aligned with the field.`
        },
        {
          id: "induction",
          title: "Magnetic flux and electromagnetic induction",
          keywords: "EMI Faraday Lenz motional emf",
          intro: t`Measure \(\theta\) between the field and the coil’s normal. Faraday’s law uses the flux through each of \(N\) identical turns. The minus sign expresses Lenz’s law. The induced current opposes the change in flux.`,
          entries: [
            formula("Magnetic flux", t`\Phi_B=\int\vec B\cdot d\vec A`),
            formula("Flat loop in a uniform field", t`\Phi_B=BA\cos\theta`),
            formula("Induced emf", t`\mathcal E=-N\frac{d\Phi_B}{dt}`),
            formula("Average emf", t`\mathcal E_{\rm avg}=-N\frac{\Delta\Phi_B}{\Delta t}`),
            formula("Rod, velocity and field mutually perpendicular", t`|\mathcal E|=B\ell v`)
          ],
          example: t`The flux through each turn of a 100-turn coil falls from 5 mWb to 1 mWb in 0.20 s. With that flux taken as positive, the average emf is \(-100(-0.004)/0.20=+2.0\,\mathrm V\).`
        },
        {
          id: "inductance",
          title: "Self-inductance and mutual inductance",
          intro: t`A changing current induces an emf in the same coil and can also induce one in a neighbouring coil. Take the inductances as constant. In a long solenoid, \(A\) is the cross-sectional area and \(\ell\) is the length.`,
          entries: [
            formula("Self-flux linkage", t`N\Phi_B=LI`),
            formula("Back emf", t`\mathcal E_L=-L\frac{dI}{dt}`),
            formula("Long air-core solenoid", t`L\simeq\frac{\mu_0N^2A}{\ell}`),
            formula("Magnetic energy stored", t`U=\frac12 LI^2`),
            formula("Emf magnitude in a second coil", t`|\mathcal E_2|=M\left|\frac{dI_1}{dt}\right|`)
          ],
          example: t`Current in a 0.20 H inductor increases uniformly from 1 A to 4 A in 0.10 s. The rate of change is \(3/0.10=30\,\mathrm{A/s}\), giving a back emf of \(-(0.20)(30)=-6\,\mathrm V\).`
        },
        {
          id: "alternating-current",
          title: "Alternating current and RMS values",
          keywords: "AC circuits",
          intro: t`For a sinusoidal supply, \(V_0\) and \(I_0\) are peak values. Root mean square (RMS) current gives the same heating in a resistor as an equal steady current. The phase angle \(\phi\) is positive when current lags voltage.`,
          entries: [
            formula("Angular frequency", t`\omega=2\pi f=\frac{2\pi}{T}`),
            formula("Instantaneous voltage", t`v=V_0\sin\omega t`),
            formula("Instantaneous current", t`i=I_0\sin(\omega t-\phi)`),
            formula("RMS values", t`V_{\rm rms}=\frac{V_0}{\sqrt2},\quad I_{\rm rms}=\frac{I_0}{\sqrt2}`),
            formula("Average power", t`P_{\rm avg}=V_{\rm rms}I_{\rm rms}\cos\phi`)
          ],
          example: t`A sinusoidal source supplies 12 V RMS at 50 Hz. The peak voltage is \(12\sqrt2\approx17.0\,\mathrm V\), and one cycle lasts \(1/50=0.020\,\mathrm s\).`
        },
        {
          id: "lcr-circuit",
          title: "Series LCR circuit and resonance",
          keywords: "AC RLC circuit",
          intro: t`In a series circuit, the inductor and capacitor contribute opposite reactances. At resonance they cancel. For a fixed sinusoidal voltage, the current is then largest and in phase with the voltage. Assume \(R>0\).`,
          entries: [
            formula("Inductive reactance", t`X_L=\omega L`),
            formula("Capacitive reactance", t`X_C=\frac1{\omega C}`),
            formula("Impedance magnitude", t`Z=\sqrt{R^2+(X_L-X_C)^2}`),
            formula("RMS current", t`I_{\rm rms}=\frac{V_{\rm rms}}{Z}`),
            formula("Phase and power factor", t`\tan\phi=\frac{X_L-X_C}{R},\quad\cos\phi=\frac RZ`),
            formula("Resonant frequency", t`f_0=\frac1{2\pi\sqrt{LC}}`)
          ],
          example: t`If \(R=30\,\Omega\), \(X_L=60\,\Omega\) and \(X_C=20\,\Omega\), then \(Z=\sqrt{30^2+40^2}=50\,\Omega\). A 100 V RMS supply drives 2 A RMS. The current lags because \(X_L>X_C\).`
        },
        {
          id: "transformers",
          title: "AC generators and transformers",
          intro: t`A generator coil rotates so that its normal makes an angle \(\omega t\) with a uniform field. In an ideal transformer, the primary and secondary windings share the same changing flux. Use RMS voltages and currents for the ratios.`,
          entries: [
            formula("Peak generator emf", t`\mathcal E_0=NBA\omega`),
            formula("Instantaneous generator emf", t`\mathcal E=\mathcal E_0\sin\omega t`),
            formula("Transformer voltage ratio", t`\frac{V_s}{V_p}=\frac{N_s}{N_p}`),
            formula("Ideal current ratio under load", t`\frac{I_s}{I_p}=\frac{N_p}{N_s}`),
            formula("Efficiency", t`\eta=\frac{P_{\rm out}}{P_{\rm in}}\times100\%`)
          ],
          example: t`An ideal step-down transformer has 500 primary turns and 100 secondary turns. With 20 V across the primary, \(V_s=20(100/500)=4\,\mathrm V\). A secondary current of 2 A requires \(I_p=2(100/500)=0.40\,\mathrm A\).`
        }
      ]
    },
    {
      id: "optics",
      title: "Optics",
      topics: [
        {
          id: "reflection-mirrors",
          title: "Reflection and spherical mirrors",
          keywords: "ray optics concave convex mirror formula focal length",
          intro: t`Measure the angles of incidence and reflection from the normal. For rays close to the principal axis, measure distances from the pole, positive in the direction of incident light. A real object has \(u<0\) and a concave mirror has \(f<0\).`,
          entries: [
            formula("Law of reflection", t`i=r`),
            formula("Focal length and radius", t`f=\frac{R}{2}`),
            formula("Mirror formula", t`\frac1v+\frac1u=\frac1f`),
            formula("Lateral magnification", t`m=\frac{h_i}{h_o}=-\frac vu`)
          ],
          example: t`An object stands 30 cm in front of a concave mirror of focal length 10 cm. Use \(u=-30\) cm and \(f=-10\) cm. Then \(1/v=-1/10+1/30=-1/15\) in inverse centimetres. The image is 15 cm in front of the mirror. Since \(m=-0.5\), it is inverted and half as tall.`
        },
        {
          id: "refraction",
          title: "Refraction and total internal reflection",
          keywords: "Snell law TIR optical fibre fiber ray optics apparent depth",
          intro: t`Light changes speed and wavelength at a boundary while its frequency stays constant. Measure \(i\) and \(r\) from the normal. Total internal reflection requires \(n_1>n_2\) and an incidence angle greater than the critical angle \(i_c\).`,
          entries: [
            formula("Refractive index", t`n=\frac{c}{v}=\frac{\lambda_0}{\lambda}`),
            formula("Snell’s law", t`n_1\sin i=n_2\sin r`),
            formula("Critical angle", t`\sin i_c=\frac{n_2}{n_1}`),
            formula("Viewed from air near the normal", t`d_{\rm apparent}\approx\frac{d_{\rm real}}{n}`),
            formula("Parallel slab of thickness t", t`s_{\rm lateral}=\frac{t\sin(i-r)}{\cos r}`)
          ],
          example: t`A ray travels from glass of index 1.50 towards air of index 1.00. Its critical angle is \(\sin^{-1}(1/1.50)\approx41.8^\circ\). At \(45^\circ\) incidence the ray reflects completely inside the glass.`
        },
        {
          id: "lenses",
          title: "Spherical surfaces and thin lenses",
          keywords: "lens maker lensmaker power dioptre convex concave ray optics",
          intro: t`Use paraxial rays and signed distances from the surface pole or lens centre. Positive distances follow the incident light. Each radius points to its centre of curvature. A converging lens has positive focal length. Use metres for power in dioptres.`,
          entries: [
            formula("One refracting surface", t`\frac{n_2}{v}-\frac{n_1}{u}=\frac{n_2-n_1}{R}`),
            formula("Thin lens formula", t`\frac1v-\frac1u=\frac1f`),
            formula("Lateral magnification", t`m=\frac{h_i}{h_o}=\frac vu`),
            formula("Lens maker’s formula in air", t`\frac1f=(n-1)\left(\frac1{R_1}-\frac1{R_2}\right)`),
            formula("Power in air", t`P=\frac{1}{f},\quad 1\,\mathrm{D}=1\,\mathrm{m}^{-1}`),
            formula("Thin lenses in contact", t`P_{\rm eq}=P_1+P_2`)
          ],
          example: t`Place an object 30 cm to the left of a converging lens with \(f=+20\) cm. With light travelling right, \(u=-30\) cm. Then \(1/v=1/20-1/30=1/60\) in inverse centimetres. The real image is 60 cm to the right and \(m=60/(-30)=-2\).`
        },
        {
          id: "prisms",
          title: "Deviation through a prism",
          keywords: "ray optics minimum deviation dispersion",
          intro: t`For a prism in air with apex angle \(A\), label the external angles of incidence and emergence \(i\) and \(e\). The two internal angles to the normals are \(r_1\) and \(r_2\). The path is symmetric at minimum deviation.`,
          entries: [
            formula("Prism geometry", t`r_1+r_2=A`),
            formula("Angle of deviation", t`\delta=i+e-A`),
            formula("Minimum deviation", t`i=e,\quad r_1=r_2=\frac A2`),
            formula("Refractive index", t`n=\frac{\sin[(A+\delta_{\min})/2]}{\sin(A/2)}`),
            formula("Thin prism at small angles", t`\delta\approx(n-1)A`)
          ],
          example: t`A \(60^\circ\) prism shows a minimum deviation of \(30^\circ\). The incidence and emergence angles are both \((60^\circ+30^\circ)/2=45^\circ\). The prism index is \(\sin45^\circ/\sin30^\circ=\sqrt2\approx1.41\).`
        },
        {
          id: "optical-instruments",
          title: "Microscopes and telescopes",
          keywords: "ray optics magnifying glass magnification angular magnifying power",
          intro: t`Use magnitudes for angular magnification. Take the near point \(D=25\) cm for a normal eye. With the final image at infinity, the eye views comfortably without accommodation. Subscripts \(o\) and \(e\) refer to the objective and eyepiece.`,
          entries: [
            formula("Magnifier, image at infinity", t`M_\infty=\frac Df`),
            formula("Magnifier, image at near point", t`M_D=1+\frac Df`),
            formula("Compound microscope, relaxed eye", t`M_\infty=\left|\frac{v_o}{u_o}\right|\frac{D}{f_e}`),
            formula("Astronomical telescope, relaxed eye", t`M_\infty=\frac{f_o}{f_e}`),
            formula("Two convex lenses, relaxed eye and distant object", t`L=f_o+f_e`)
          ],
          example: t`A refracting telescope uses a 100 cm objective and a 5 cm convex eyepiece. For a distant star and a relaxed eye, the separation is \(100+5=105\) cm. The angular magnification is \(100/5=20\) and the view is inverted.`
        },
        {
          id: "double-slit",
          title: "Young’s double-slit interference",
          keywords: "YDSE wave optics bright dark fringes coherent sources",
          intro: t`Use two coherent, in-phase slits a distance \(d\) apart and a screen at \(D\gg d\). For small angles, a point at height \(y\) has path difference \(\Delta\approx dy/D\). The fringe order \(m\) is an integer.`,
          entries: [
            formula("Phase difference", t`\phi=\frac{2\pi\Delta}{\lambda}`),
            formula("Bright fringes", t`\Delta=m\lambda`),
            formula("Dark fringes", t`\Delta=(m+\tfrac12)\lambda`),
            formula("Fringe width", t`\beta=\frac{\lambda D}{d}`),
            formula("Bright fringe position", t`y_m=m\beta`),
            formula("Intensity I₀ per slit, same polarisation", t`I=4I_0\cos^2(\phi/2)`)
          ],
          example: t`Light of wavelength 600 nm illuminates slits 0.30 mm apart, with the screen 2 m away. The fringe width is \(\beta=(600\times10^{-9})(2)/(0.30\times10^{-3})\) m, or 4 mm. The third bright fringe lies 12 mm from the centre.`
        },
        {
          id: "diffraction",
          title: "Single-slit diffraction",
          keywords: "wave optics central maximum angular width",
          intro: t`Illuminate a slit of width \(a\) normally with monochromatic light. In the far field, the first dark fringes mark the edges of the central bright band. For small angles in radians, use \(\sin\theta\approx\tan\theta\approx\theta\).`,
          entries: [
            formula("Dark fringes", t`a\sin\theta_m=m\lambda,\quad m=\pm1,\pm2,\ldots`),
            formula("First minimum on one side", t`\theta_1=\sin^{-1}(\lambda/a)`),
            formula("Central angular width", t`2\theta_1\approx\frac{2\lambda}{a}`),
            formula("Central width on a screen at D", t`w\approx\frac{2D\lambda}{a}`)
          ],
          example: t`Light of wavelength 500 nm passes through a 0.20 mm slit. On a screen 2 m away, the central band spans \(2(2)(500\times10^{-9})/(0.20\times10^{-3})=0.010\) m, or 10 mm. Halving the slit width doubles the band width.`
        },
        {
          id: "polarisation",
          title: "Polarisation of light",
          keywords: "polarization wave optics Malus law Brewster polarizer",
          intro: t`An ideal polariser transmits the component of the electric field along its axis. In Malus’s law, \(\theta\) is the angle between the incident linear polarisation and the analyser axis. Brewster’s angle is measured from the surface normal.`,
          entries: [
            formula("Unpolarised light through one polariser", t`I_1=\tfrac12 I_{\rm in}`),
            formula("Malus’s law for the analyser", t`I_2=I_1\cos^2\theta`),
            formula("Brewster’s law for two dielectrics", t`\tan i_B=\frac{n_2}{n_1}`),
            formula("Refraction at Brewster incidence", t`i_B+r=90^\circ`)
          ],
          example: t`Unpolarised light of intensity 80 W/m² falls on two ideal polarisers whose axes differ by \(60^\circ\). The first transmits 40 W/m². The second transmits \(40\cos^2 60^\circ=10\) W/m².`
        }
      ]
    }
  ];
})();
