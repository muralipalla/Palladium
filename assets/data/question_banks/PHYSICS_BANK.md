# Physics quiz banks

## Kinematics

Kinematics reads its banks from `questionbank_index.json`.
Add questions to `physics_motion.json`, or add another JSON bank and register it
in the index with `"subject": "Physics"`. The quiz discovers the available
topics and question counts from the bank; no page changes are needed.

Each question needs a unique `id`, `subject`, `chapterId`, `chapterName`,
`topicId`, `topic`, `difficulty`, `questionType`, `promptLatex`,
`optionsLatex`, `answerLatex`, `explanationLatex`, and `hintsLatex`. Use the
same chapter, topic, and difficulty values for questions that should appear
together in one selection row. `answerLatex` must match one of the option
strings exactly. The text fields accept plain text or MathJax/LaTeX, as in
the Chemistry Custom Quiz.

A bank can optionally specify `selectionGroup` in the index with `id`, `title`
and `difficulty`. This combines its questions into one selection row without
changing their individual topic IDs or difficulty levels.

Kinematics initially selects up to 10 questions, distributed across the
available topic rows. Learners can change each count or use the quick-selection
buttons before starting. Account scores show Kinematics for both past and
new attempts under the existing ID `physics-daily-practice-v1`.

## Motion graphs

`physics_motion_graphs.json` adds 20 MCQs: ten displacement–time questions and
ten velocity–time questions. Each type has five Level 1 and five Level 2
questions. The graph image is part of `promptLatex`, so it also appears in the
existing question review. Alternative text provides the plotted coordinates.
All 20 questions appear together in the **Graphical questions** selection row,
labelled **Levels 1–2**. Learners can select any count up to 20 from that row.
An **Enlarge graph** button in each question and its review opens the SVG at
full size, with horizontal scrolling on small screens.

The `graph` field stores the exact SI coordinates and axis scales used to draw
the SVG in `assets/graphs/physics_motion/`. The curved x–t question uses an exact
quadratic curve with a marked tangent. Regenerate the images after changing any
graph data:

```text
node scripts/generate-physics-motion-graphs.cjs
node scripts/validate-physics-motion-graphs.cjs
```

The validator independently calculates gradients, signed areas and interval
averages, checks each distractor, and calibrates the SVG coordinates against
its displayed axis ticks. New banks retain the existing Kinematics grading.

## Motion in a plane

The Kinematics selector includes **Projectile motion**, **Circular motion**
and **Relative motion**.
Each row has 20 questions, ten per level. **Only this topic** sets that row to
its maximum and clears the other counts. Students can still adjust any count.

Each question in `physics_projectile_motion.json` and `physics_circular_motion.json`
has a `figure` with alternative text, labels and geometry. Projectile paths use SI
units, constant downward gravity of 10 m/s² and no drag. Marks are times after
launch in seconds. Circular angles start on the positive horizontal axis and
increase anticlockwise. A sweep of zero marks a position and uses `sense` for
the direction of travel. The quiz and review both offer full-size figures.

`physics_relative_motion.json` includes seven river crossings, six rain and
umbrella problems and seven two-dimensional velocity problems. In plan views
east is right and north is up. Rain schematics use a side view and label the
frame of the drops separately from the observer's ground motion. Unknown
headings and umbrella tilts are left for the learner to determine.

After changing a diagram, regenerate and check it with these commands.

```text
node scripts/generate-kinematics-figures.cjs
node scripts/generate-kinematics-figures.cjs --check
node scripts/validate-kinematics-figures.cjs
node scripts/validate-relative-motion.cjs
```

## Newton’s Laws of Motion

The illustrated question bank is embedded in `quizzes/newtons-laws.html`.
The four concept keys are `contact`, `systems`, `planes` and `friction`. Each
includes 20 questions. **Mixed 20** selects five from each. Students can
change each count, select just one concept or practise all 80.

Friction includes seven questions on level surfaces, six on slopes and seven
on stacked blocks. The model allows static friction up to and including its
limiting value. Each coefficient refers to the stated contact. The dashed
velocity arrow on a sliding block can describe motion relative to the block
below it, as indicated in the diagram.

Run `node scripts/generate-newton-figures.cjs` after editing drawings or
alternative text. Verify with `node scripts/generate-newton-figures.cjs --check`
and `node scripts/validate-newtons-laws.cjs`.
