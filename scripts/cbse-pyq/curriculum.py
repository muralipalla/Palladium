"""Editorial chapter taxonomy, with the inspected CBSE syllabus as its source."""
import re

SYLLABUS_ROOT = 'https://cbseacademic.nic.in/web_material/CurriculumMain27/SecPart2/'
SOURCE = 'https://cbseacademic.nic.in/curriculum_2027.html'

RAW = {
    'physics': ('Physics', 'Physics', '042', 'Physics', '''
Electric Charges and Fields|coulomb;electric flux;gauss;electric dipole;charge distribution
Electrostatic Potential and Capacitance|electric potential;equipotential;capacitance;capacitor;dielectric;charged metallic spheres
Current Electricity|resistivity;resistance;kirchhoff;wheatstone;metre bridge;potentiometer;drift velocity;cells of emf
Moving Charges and Magnetism|biot;ampere;solenoid;galvanometer;lorentz;cyclotron;magnetic force;steady current;magnetic field produced
Magnetism and Matter|diamagnetic;paramagnetic;ferromagnetic;bar magnet;magnetic material;magnetic susceptibility
Electromagnetic Induction|faraday;lenz;magnetic flux;induced emf;induced current;inductance;conducting rod
Alternating Current|alternating current;alternating voltage;reactance;impedance;transformer;rms;lcr;power factor
Electromagnetic Waves|electromagnetic wave;displacement current;microwave;infrared;radio wave;electromagnetic spectrum
Ray Optics and Optical Instruments|lens;refraction;refractive index;prism;mirror;microscope;telescope;glass slab;ray diagram
Wave Optics|interference;diffraction;polarisation;polarization;young;double slit;double-slit;fringe;huygens;wavefront
Dual Nature of Radiation and Matter|photoelectric;de broglie;stopping potential;threshold frequency;work function;matter wave;photon
Atoms|rutherford;alpha particle;alpha-particle;closest approach;bohr;hydrogen spectrum;hydrogen atom;rydberg
Nuclei|binding energy;mass defect;nuclear;radioactive;half-life;fission;fusion;nucleus;nuclei
Semiconductor Electronics|semiconductor;p-n;pn junction;diode;rectifier;band gap;energy band;doping;logic gate
Communication Systems (historical topic)|modulation;demodulation;communication system;antenna;carrier wave
'''),
    'chemistry': ('Chemistry', 'Chemistry', '043', 'Chemistry', '''
Solutions|raoult;osmotic;colligative;molarity;molality;vapour pressure;vapor pressure;henry;freezing point;boiling point
Electrochemistry|nernst;electrochemical;electrode;conductivity;conductance;kohlrausch;electrolysis;galvanic;cell potential
Chemical Kinetics|rate constant;order of reaction;activation energy;arrhenius;half-life;rate law;kinetics;first order;first-order
The d and f Block Elements|transition element;transition metal;lanthanoid;lanthanide;actinoid;actinide;permanganate;dichromate
Coordination Compounds|coordination;ligand;crystal field;chelate;ambidentate;linkage isomer;complex ion
Haloalkanes and Haloarenes|haloalkane;haloarene;chlorobenzene;bromobenzene;finkelstein;swarts;sn1;sn2;wurtz
Alcohols Phenols and Ethers|alcohol;phenol;ether;williamson;kolbe;reimer;lucas test;ethanol;methanol
Aldehydes Ketones and Carboxylic Acids|aldehyde;ketone;carboxylic;aldol;cannizzaro;tollens;fehling;rosenmund;clemmensen;ethanal
Amines|amine;aniline;diazonium;diazotisation;carbylamine;hoffmann;gabriel;hinsberg
Biomolecules|glucose;fructose;sucrose;protein;amino acid;vitamin;nucleic;dna;rna;carbohydrate;peptide;enzyme
The Solid State (historical topic)|unit cell;crystal lattice;schottky;frenkel;packing efficiency;solid state
Surface Chemistry (historical topic)|adsorption;colloid;coagulation;emulsion;lyophilic;lyophobic;freundlich
Isolation of Elements (historical topic)|metallurgy;extraction of;froth flotation;leaching;roasting;calcination;ellingham
The p Block Elements (historical topic)|p-block;interhalogen;xenon;noble gas;sulphuric acid;nitric acid;phosphorus
Polymers (historical topic)|polymer;nylon;buna;bakelite;neoprene;terylene
Chemistry in Everyday Life (historical topic)|antacid;antihistamine;antibiotic;analgesic;detergent;antiseptic;tranquillizer
'''),
    'mathematics': ('Mathematics', 'Mathematics', '041', 'Maths', '''
Relations and Functions|equivalence relation;reflexive;symmetric;transitive;one-one;one to one;onto;bijective;relation r
Inverse Trigonometric Functions|principal value;inverse trigonometric;arcsin;arccos;arctan
Matrices|matrix;matrices;skew-symmetric;transpose;adjoint
Determinants|determinant;cofactor;minor of;area of triangle;area of the triangle;cramer
Continuity and Differentiability|continuous;continuity;differentiable;differentiability;differentiate;derivative;dy/dx;rolle
Applications of Derivatives|increasing;decreasing;maxima;minima;maximum;minimum;rate of change;tangent;normal to;greatest
Integrals|integrate;integral;integration;∫;\\int
Applications of Integrals|area bounded;area of the region;area enclosed;area under;bounded by the curve
Differential Equations|differential equation;general solution;particular solution;order and degree;homogeneous differential
Vector Algebra|vector;scalar product;dot product;cross product;unit vector;position vector
Three Dimensional Geometry|direction cosine;direction ratio;skew lines;shortest distance;equation of the line;equation of a line;plane
Linear Programming|linear programming;feasible region;objective function;constraints;lpp
Probability|probability;bayes;random variable;independent events;conditional;binomial distribution;dice
'''),
    'english-core': ('English Core', 'English_Core', '301', 'English_core', '''
Reading Comprehension|read the following passage;read the passage;reading comprehension;case-based factual
Notice Writing|notice;notice board
Invitations and Replies|invitation;invite;formal reply;informal reply
Letter Writing|letter to the editor;letter of application;job application;application for the post;bio-data;resume;write a letter
Article and Report Writing|write an article;write a report;article for;report for
The Last Lesson|last lesson;hamel;franz;alsace
Lost Spring|lost spring;saheb;mukesh;firozabad;seemapuri
Deep Water|deep water;douglas;ymca
The Rattrap|rattrap;edla;peddler;crofter;ironmaster
Indigo|indigo;champaran;rajkumar shukla;gandhi
Poets and Pancakes|poets and pancakes;subbu;gemini studios;asokamitran
The Interview|the interview;umberto eco;mukund
Going Places|going places;sophie;danny casey;jansie;geoff
My Mother at Sixty Six|mother at sixty;my mother;kamala das;ashen
Keeping Quiet|keeping quiet;pablo neruda;count to twelve;no engines
A Thing of Beauty|thing of beauty;john keats;endless fountain;immortal drink
A Roadside Stand|roadside stand;robert frost;greedy good-doers;polished traffic
Aunt Jennifer's Tigers|aunt jennifer;adrienne rich;prancing;tigers
The Third Level|third level;charley;galesburg;jack finney
The Tiger King|tiger king;pratibandapuram;maharaja;kalki
Journey to the End of the Earth|journey to the end;antarctica;tishani;students on ice
The Enemy|the enemy;sadao;hana;pearl buck
On the Face of It|on the face;derry;lamb;susan hill
Memories of Childhood|memories of childhood;zitkala;bama;cutting of my long hair;human beings
Should Wizard Hit Mommy (historical topic)|wizard hit mommy;roger skunk;jack and jo
Evans Tries an O Level (historical topic)|evans;jackson;mcleery;stephens
An Elementary School Classroom in a Slum (historical topic)|elementary school;stephen spender;slum
'''),
    'applied-mathematics': ('Applied Mathematics', 'Applied_Mathematics', '241', 'Applied_Mathematics', '''
Numbers Quantification and Numerical Applications|modulo;modular;remainder;race;boat;stream;pipe;mixture;alligation
Algebra|matrix;matrices;determinant;cramer
Calculus|derivative;differentiate;integral;integration;differential equation;maximum;minimum;∫
Probability Distributions|probability;binomial;poisson;normal distribution;random variable;standard deviation
Inferential Statistics|hypothesis;null hypothesis;t-test;sample mean;population mean;significance
Index Numbers and Time Based Data|index number;laspeyre;paasche;fisher;time series;moving average;trend
Financial Mathematics|annuity;emi;perpetuity;compound interest;depreciation;sinking fund;bond;yield
Linear Programming|linear programming;feasible region;objective function;constraints;lpp
'''),
    'english-elective': ('English Elective', 'English_Elective', '001', 'English_elective', '''
Reading Comprehension|read the passage;read the following passage;unseen passage;comprehension
Grammar and Writing|grammar;rewrite;essay;article;report;speech;transformation
I Sell My Dreams|sell my dreams;frau frieda
Eveline|eveline;frank;dublin
A Wedding in Brownsville|wedding in brownsville;margolin
A Lecture Upon the Shadow|lecture upon the shadow;john donne
Poems by Milton|milton;on his blindness;on shakespeare
Poems by Blake|blake;the divine image;the human abstract
Kubla Khan|kubla khan;xanadu;coleridge
Trees|trees;emily dickinson
The Wild Swans of Coole|wild swans;coole;yeats
Time and Time Again|time and time again;a k ramanujan
Freedom|freedom;bernard shaw
The Mark on the Wall|mark on the wall;virginia woolf
Film Making|film-making;film making;ingmar bergman
Why the Novel Matters|why the novel matters;d h lawrence
The Argumentative Indian|argumentative indian;amartya sen
Chandalika|chandalika;prakriti;ananda;tagore
A Tiger for Malgudi|tiger for malgudi;raja;captain;master
The Financial Expert|financial expert;margayya;balu
Historical Literature Topics|devoted son;anita desai
''')
}


def slug(text):
    return re.sub(r'[^a-z0-9]+', '-', text.lower()).strip('-')


SUBJECTS = []
for subject_id, (name, source, code, filename, raw) in RAW.items():
    chapters = []
    for line in raw.strip().splitlines():
        title, keywords = line.split('|', 1)
        chapters.append(dict(id=slug(title), title=title, keywords=keywords.split(';'), historical='historical topic' in title))
    SUBJECTS.append(dict(id=subject_id, name=name, sourceSubject=source, code=code,
                         syllabus=SYLLABUS_ROOT + filename + '_SecP2_2026-27.pdf', chapters=chapters))

EXTRA_KEYWORDS = {
 'physics': {
  'electric-charges-and-fields':'electric field;electric force;quantisation;quantization;protons are needed;microcoulomb;nanocoulomb',
  'electrostatic-potential-and-capacitance':'potential difference;potential energy of;parallel plate;parallel-plate;charge sharing',
  'current-electricity':'electric current;current density;ohm;drift;internal resistance;terminal voltage;terminal potential;conducting wire;electrical power',
  'moving-charges-and-magnetism':'magnetic field;magnetic force;charged particle;current loop;current carrying;current-carrying;magnetic moment of the loop',
  'magnetism-and-matter':'curie;hysteresis;coercivity;retentivity;magnetic permeability;permanent magnet',
  'electromagnetic-induction':'eddy current;motional emf;emf induced;self-induction;mutual induction;change in flux',
  'alternating-current':'a.c.;ac circuit;peak voltage;peak current;phasor;resonant frequency;resonance in',
  'electromagnetic-waves':'ultraviolet;gamma ray;x-ray;electromagnetic radiation',
  'ray-optics-and-optical-instruments':'total internal reflection;critical angle;optical fibre;optical fiber;apparent depth;magnification;minimum deviation',
  'wave-optics':'coherent source;path difference;optical path;wave front;polarised;polarized;polaroid;malus',
  'dual-nature-of-radiation-and-matter':'photoelectron;photoemission;cut-off potential;cutoff potential;einstein photoelectric',
  'atoms':'spectral line;lyman;balmer;paschen;stationary orbit;excitation energy',
  'nuclei':'mass number;isotope;isobar;isotone;radioactivity;decay;uranium;nucleon',
  'semiconductor-electronics':'acceptor;donor;p-type;n-type;depletion;zener;conduction band;valence band;p n junction',
 },
 'chemistry': {
  'solutions':"van't hoff;vant hoff;dissociation;association;mole fraction;molar mass;depression;elevation of;ideal solution;non-ideal solution",
  'electrochemistry':'daniell;electrolytic;electrochemical cell;standard cell;cell emf;cell voltage;anode;cathode',
  'chemical-kinetics':'rate of reaction;rate of a reaction;molecularity;pseudo;collision theory;half life;zero order;second order',
  'the-d-and-f-block-elements':'3d series;first transition;coloured ion;oxidation states;kmno4;k2cr2o7',
  'coordination-compounds':'primary valency;secondary valency;primary valencies;secondary valencies;complex;[co;[pt;[ni;[cr;[fe;[cu;[ag;[zn;[mn;[pd',
  'haloalkanes-and-haloarenes':'chloroform;trichloromethane;dichloromethane;alkyl halide;aryl halide;nucleophilic substitution;inversion of configuration;bromopropane;chloropropane;sn 1;sn 2',
  'alcohols-phenols-and-ethers':'methoxy;propanol;butanol;anisole;hydroxyl;phenolic;dehydration of alcohol',
  'aldehydes-ketones-and-carboxylic-acids':'ethanoic;acetic acid;benzaldehyde;acetone;carboxyl;acyl;benzoic;carbonyl;oxime;semicarbazone;cyanohydrin;dinitrophenylhydrazine;nahso3',
  'amines':'methylamine;ethylamine;ammonolysis;hofmann;basicity of amine',
  'biomolecules':'starch;cellulose;glycosidic;maltose;galactose;denaturation;zwitterion',
  'the-solid-state-historical-topic':'bcc;fcc;hcp;void;packing;cubic',
  'surface-chemistry-historical-topic':'tyndall;micelle;brownian;heterogeneous catalysis',
  'the-p-block-elements-historical-topic':'xef2;xef4;xef6;pcl5;h3po3;h3po2;group 15;group 16;group 17;group 18;interhalogen',
  'polymers-historical-topic':'monomer;polythene;pmma;pvc',
  'chemistry-in-everyday-life-historical-topic':'sweetener;saccharin;aspirin;paracetamol;sucralose',
 },
 'mathematics': {
  'relations-and-functions':'invertible;inversion of a function;bijection;one to one;one - one',
  'determinants':'area of a triangle;collinear;non-singular;nonsingular',
  'continuity-and-differentiability':'with respect to;w.r.t.;parametric;dy;d2y',
  'applications-of-derivatives':'extrema;monotonic;stationary point;local maximum;local minimum',
  'vector-algebra':'parallelogram;coplanar vector;perpendicular vector',
  'three-dimensional-geometry':'image of the point;distance between the lines;parallel lines;parallel planes;perpendicular lines',
  'probability':'events;throw a die;throws a die;p(a|b);p(a/b);p(a)',
 },
 'applied-mathematics': {
  'numbers-quantification-and-numerical-applications':'inequality;real x for which;congruence;partnership',
  'algebra':'adjoint;transpose;ab = a;ba = b;non-singular;inverse of a',
  'calculus':'rate of change;with respect to;increasing;decreasing;d2y;dy',
  'probability-distributions':'expected value;expectation;variance;events',
  'financial-mathematics':'present value;future value;effective rate;nominal rate;reducing balance;capital cost',
 },
 'english-core': {
  'reading-comprehension':'case study;unseen passage;read the following poem;read the poem',
  'keeping-quiet':'neruda',
  'article-and-report-writing':'write a speech;write an essay;write a blog',
 },
 'english-elective': {
  'reading-comprehension':'read the following poem;read the poem;case study;unseen poetry',
  'grammar-and-writing':'transform the following sentences;combine using;fill in the blank;rearrange the following',
 },
}
for subject in SUBJECTS:
    for chapter in subject['chapters']:
        chapter['keywords'].extend(EXTRA_KEYWORDS.get(subject['id'],{}).get(chapter['id'],'').split(';') if EXTRA_KEYWORDS.get(subject['id'],{}).get(chapter['id']) else [])


def normalize(value):
    value=value.lower().replace('–','-').replace('−','-').replace('’',"'").replace('‘',"'")
    value=re.sub(r'\b(?:a|an|the)\s+(?=[a-z]{2,}\b)','',value)
    value=re.sub(r'\s*-\s*','-',value)
    return re.sub(r'\s+',' ',value).strip()


def classify(subject, text):
    normalized = normalize(text)
    if subject['id'] in ('mathematics','applied-mathematics'):
        if re.search('[\uf0f2-\uf0f5]',text):
            normalized+=' integral'
        if re.search(r'\b(?:sin|cos|tan|cot|sec|cosec)\s*-\s*1\b',normalized):
            normalized+=' inverse trigonometric'
        if re.search('[\uf0e9\uf0eb\uf0f9\uf0fb]',text) and re.search(r'\b(?:a|b|ab)\s*(?:=|and|is)',normalized):
            normalized+=' matrix'
        if re.search(r'\b(?:ab|ba)\s*=|\ba\s*(?:2|\^2)\s*[+=]',normalized):
            normalized+=' matrix'
        if re.search(r'\b(?:evaluate|find)\b',normalized) and re.search(r'\bdx\b',normalized) and not re.search(r'\b(?:dy|derivative|differential)\b',normalized):
            normalized+=' integral'
        if re.search(r'\br\s*[→®]|\br\s*=.*[ijk]',normalized):
            normalized+=' direction ratio'
    if 'integration' in normalized and re.search(r'area.*triangle',normalized):
        normalized+=' area bounded'
    scored = []
    for chapter in subject['chapters']:
        hits = [word for word in chapter['keywords'] if re.search(r'(?<![a-z])' + re.escape(normalize(word)) + r'(?:s|es)?(?![a-z])', normalized)]
        if hits:
            score = sum(1 + min(len(word.split()), 4) * .4 for word in hits)
            scored.append((score, chapter['id'], hits))
    if 'integration' in normalized and 'area bounded' in normalized:
        scored=[row for row in scored if row[1]!='determinants']
    scored.sort(reverse=True)
    if not scored:
        return dict(chapters=[], classification='unassigned', evidence=[])
    # A keyword suggestion is never represented as a human-reviewed classification.
    if subject['id'].startswith('english'):
        selected = scored
    else:
        selected = [r for r in scored if r[0] >= max(1.4, scored[0][0] * .55)][:4]
    return dict(chapters=[r[1] for r in selected], classification='suggested', evidence=[word for r in selected for word in r[2]])
