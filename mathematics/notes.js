(() => {
  "use strict";

  const tracks = Object.values(window.CalculusTracks);
  const trackFor = id => tracks.find(track => id?.startsWith(track.prefix));
  const sections = new Map(Object.entries(window.CalculusTracks).map(([key, track]) => ["calculus-" + key, track.title]));
  const quiz = path => [["Try the related quiz", "../quizzes/" + path]];
  const links = {
    trigonometry: [["Related quizzes", "../quizzes/trigonometry_skill_builder.html"]],
    algebra: [["Related quizzes", "../quizzes/maths_skill_builders.html#algebra"]],
    "standard-angles": quiz("trig_angles_quiz_v1.html"),
    "related-angles": quiz("trig_angles_quiz_v1.html"),
    "pythagorean-identities": quiz("pythagorean_identities_quiz.html"),
    "sum-difference": quiz("sum_difference_identities_quiz.html"),
    "multiple-angles": quiz("double_triple_identities_quiz.html"),
    indices: quiz("exponents_quiz.html"),
    logarithms: quiz("logarithms_quiz.html"),
    progressions: quiz("geometric_progressions_quiz.html"),
    "standard-limits": quiz("calculus_evaluation_of_limits.html")
  };

  const notes = window.MathematicsNotes.map(group => {
    if (group.id !== "calculus") return group;
    const topics = group.topics.map(topic => {
      const track = topic.id === "implicit-parametric" ? window.CalculusTracks.derivatives : trackFor(topic.grades?.[0]);
      if (topic.grades?.length) {
        links[topic.id] = topic.grades.map(grade => [
          `${trackFor(grade).title} · Grade ${grade.slice(1)}`, "../quizzes/calculus_practice.html#" + grade
        ]);
      }
      return { ...topic, section: track?.title || "Foundations", keywords: track?.keywords };
    });
    return { ...group, topics };
  });
  showFormulaNotes(notes, { sections, links });
})();
