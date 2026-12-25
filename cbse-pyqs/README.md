# CBSE Class XII previous-year questions, 2022–2026

The library contains the English portions of the available official CBSE main and compartment paper bundles for Mathematics, Physics, Chemistry and English Core, with the available Applied Mathematics and English Elective papers as extra collections. All supplied sets are retained. The archive does not consistently identify Delhi, Outside Delhi / All India and Foreign regions, so no region is inferred from a paper code.

Every question carries its year, printed paper code, question number and source PDF page. Three identical source files are retained in the downloaded paper library but collapsed in the question bank by SHA-256.

## Review status

The bank is a **source-backed draft collection**, not a fully proofread mathematical transcription. Source snapshots preserve the printed equations and illustrations. Most editable OCR text, equations, chemical structures, boundaries and chapter suggestions still require review. A matching number sequence proves coverage of numbered entries; it does not prove that every subquestion, option or shared instruction was captured correctly.

Individually checked transcriptions are labelled separately. Where an edited question is available, the original transcription and snapshot remain alongside the adaptation and its change note. No corrected wording is fabricated for an unreviewed draft. No answers are graded.

See [the structural audit](data/validation.json) and [review queue](review-queue.csv) for current counts and remaining work. The audit covers references, number sequences, language selection, files and image readability. It does not certify grammar or scientific correctness of the drafts.

## Sources and exceptions

- Official archive: <https://www.cbse.gov.in/cbsenew/question-paper.html>. Every question links its actual CBSE bundle and records the original member name and file hash.
- In 2023 Mathematics paper 65/2/2, the official English page 23 is damaged. Question 38 uses PDF page 11 of [the inspected BYJU'S scan](https://cdn1.byjus.com/wp-content/uploads/2023/03/CBSE-Class-12-Question-Paper-Mathematics-2023.pdf). The footer code and page number were inspected; questions 1 and 37 were compared against the official file. The replacement SHA-256 is `46bd238c8f9abd3643c1196a95097b2c8f18b15d61b07919a2db95afa4088863`.
- The 2025 main English Elective ZIP is truncated in the official archive; no usable PDF was recovered. The 2022 compartment English Elective bundle was not listed. These extra-subject limitations do not affect the four primary collections.
- Regular bilingual papers use the odd English pages; even Hindi pages are excluded. Ten 2026 Mathematics R reprints mix languages within pages, so English regions are cropped separately.
- Chapter names use the linked CBSE curriculum as an editorial reference. Historical topics remain labelled. Questions without a reliable automatic match are in **Chapter review needed**.

## LaTeX

The `latex/questions` folder contains one referenced fragment per question. The subject documents and chapter documents include those fragments; `latex/reviewed-examples.tex` contains the individually checked examples.

Compile from this directory, using XeLaTeX:

```text
xelatex -output-directory=pdf latex/reviewed-examples.tex
xelatex -output-directory=pdf latex/physics.tex
```

Create the `pdf` directory first. The `assets` directory must remain beside `latex`. Draft documents contain escaped OCR text and original source snapshots; their equations are not all editable or verified. The website's **Download LaTeX set** creates a portable ZIP with `main.tex`, the selected question fragments and all required snapshots. Limit a selection to 350 questions per download.

## Website

Open the deployed CBSE PYQs page, or serve the local website directory over HTTP. Direct `file:` URLs cannot load the JSON question data. Filters select subject, chapter, year, examination and review status. The original paper inventory is available below the question list.

Original questions and illustrations belong to CBSE and their respective rights holders. Source attribution is retained.
