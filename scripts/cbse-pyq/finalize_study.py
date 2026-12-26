"""Resolve the printed page of each study ID and build the cross-references and index."""

import argparse
import json
import re
from collections import defaultdict
from pathlib import Path

import pymupdf as pdf

from study_books import Edition, compile_file, esc, reference, subtitle

STUDY_ID = r"(?:MAT|CHM|PHY|ENG|IP)-\d{4}"


def locate_questions(edition):
    pages = {}
    bookmarks = {}
    for subject, chapter, rows in edition.chapter_tasks():
        printed = edition.stage / "jobs" / f"{subject}--{chapter}.pdf"
        expected = {row["id"] for row in rows}
        found = {}
        with pdf.open(printed) as doc:
            for page in doc:
                for ident in re.findall(
                    r"(?m)^\s*(" + STUDY_ID + r")\s*$", page.get_text()
                ):
                    if ident in expected:
                        if ident in found:
                            raise ValueError(f"Duplicate {ident} in {printed}")
                        found[ident] = page.number + 1
        if set(found) != expected:
            raise ValueError(f"{printed}: missing {sorted(expected - found.keys())}")
        pages.update({ident: (chapter, number) for ident, number in found.items()})
        bookmarks[subject, chapter] = [
            [2, ident, number] for ident, number in found.items()
        ]
    return pages, bookmarks


def source_rows(edition, row):
    order = [row["rep"], *(key for key in row["members"] if key != row["rep"])]
    return [edition.qs[key] for key in order]


def add_crosslinks(edition, master, subject, chapter, related, pages):
    title = edition.names[subject][chapter]
    tex = (
        edition.document(title, [])
        + r"\Banner{"
        + esc(title)
        + r"}{Questions in other chapters}"
        + "\n"
    )
    tex += (
        r"Each entry links to the complete question, including its other parts and internal choices.\par\medskip"
        + "\n"
    )
    targets = {}
    for row in sorted(related, key=lambda r: (-r["year"], r["id"])):
        ident = row["id"]
        other, number = pages[ident]
        targets[ident] = (other + ".pdf", number - 1)
        tex += r"\Needspace{3\baselineskip}{\sffamily\bfseries " + ident + r"}\quad "
        tex += esc(edition.names[subject][other]) + f", p. {number}" + r"\par" + "\n"
        tex += reference(source_rows(edition, row))
    filename = f"{subject}--links--{chapter}"
    appendix = edition.stage / (filename + ".pdf")
    compile_file(edition.stage, filename, tex + r"\end{document}", appendix)
    start = len(master)
    with pdf.open(appendix) as doc:
        master.insert_pdf(doc)
    seen = set()
    for num in range(start, len(master)):
        page = master[num]
        for ident in re.findall(STUDY_ID, page.get_text()):
            if ident in targets:
                target, dest = targets[ident]
                for rect in page.search_for(ident):
                    page.insert_link(
                        {
                            "kind": pdf.LINK_GOTOR,
                            "from": rect,
                            "file": target,
                            "page": dest,
                            "to": pdf.Point(0, 0),
                        }
                    )
                    seen.add(ident)
    if seen != targets.keys():
        raise ValueError(f"Unlinked references in {title}: {targets.keys() - seen}")
    return start + 1


def make_chapters(ed, pages, bookmarks):
    subjects = []
    chapter_indices = {}
    for subject, rows in ed.plan.items():
        primary = defaultdict(list)
        related = defaultdict(list)
        for row in rows:
            primary[row["primary"]].append(row)
            for name in dict.fromkeys(row["also"]):
                if name != row["primary"]:
                    related[name].append(row)
        previous = next((s for s in ed.catalog["subjects"] if s["id"] == subject), {})
        order = [c["id"] for c in previous.get("chapters", [])]
        order.extend(
            n
            for n in ed.names[subject]
            if n not in order and (primary[n] or related[n])
        )
        chapters = []
        for name in order:
            title = ed.names[subject][name]
            relfile = f"{subject}/{name}.pdf"
            dest = ed.site / "chapter-pdfs" / relfile
            native = ed.stage / "jobs" / f"{subject}--{name}.pdf"
            document = pdf.open(native) if primary[name] else pdf.open()
            with document as master:
                toc = [[1, title, 1], *bookmarks.get((subject, name), [])]
                if related[name]:
                    start = add_crosslinks(
                        ed, master, subject, name, related[name], pages
                    )
                    if primary[name]:
                        toc.append([2, "Questions in other chapters", start])
                if not len(master):
                    raise ValueError(f"Empty book: {relfile}")
                master.set_toc(toc)
                master.set_metadata(
                    dict(master.metadata, title=title, author="Palladium")
                )
                dest.parent.mkdir(parents=True, exist_ok=True)
                master.save(dest, garbage=3, deflate=True)
                chapters.append(
                    dict(
                        id=name,
                        title=title,
                        file=relfile,
                        pages=len(master),
                        unique=len(primary[name]),
                        also=len(related[name]),
                        refs=sum(len(r["members"]) for r in primary[name]),
                    )
                )
            chapter_indices[subject, name] = len(chapters) - 1
        subjects.append(
            dict(
                id=subject,
                title=ed.subjects[subject]["name"],
                unique=len(rows),
                appearances=sum(len(r["members"]) for r in rows),
                chapters=chapters,
            )
        )
        print(
            subject, len(chapters), "books", len(rows), "distinct questions", flush=True
        )
    return subjects, chapter_indices


def make_catalog(ed, subjects, indices, pages):
    papers = []
    numbers = {}
    questions = []
    seen = set()
    for p in ed.man["papers"]:
        if p["subject"] not in ed.plan:
            continue
        numbers[p["id"]] = len(papers)
        papers.append(
            [
                p["subject"],
                p["year"],
                p["exam"],
                p["paperCode"],
                str(p["printedSet"]),
                p["sourceFile"],
                p["sourceUrl"],
                p["id"],
            ]
        )
    for subject, rows in ed.plan.items():
        for r in rows:
            other = [
                indices[subject, c]
                for c in dict.fromkeys(r["also"])
                if c != r["primary"]
            ]
            refs = []
            for q in source_rows(ed, r):
                if q["id"] in seen:
                    raise ValueError("Repeated appearance: " + q["id"])
                seen.add(q["id"])
                pid = q["id"].rsplit("-q", 1)[0]
                refs.append(
                    [numbers[pid], q["number"], q["parts"][0]["page"], q["marks"]]
                )
            questions.append(
                [
                    r["id"],
                    subject,
                    indices[subject, r["primary"]],
                    pages[r["id"]][1],
                    other,
                    refs,
                    ed.qs[r["rep"]]["preview"],
                ]
            )
    if seen != {q["id"] for q in ed.qs.values() if q["subject"] in ed.plan}:
        raise ValueError("Chapter catalogue does not cover the selected examinations")
    catalog = dict(subjects=subjects, papers=papers, questions=questions)
    js = (
        "window.CBSE_BOOKS="
        + json.dumps(catalog, separators=(",", ":"), ensure_ascii=False)
        + ";\n"
    )
    (ed.site / "chapter-pdfs/catalog-data.js").write_text(js, encoding="utf8")
    return catalog


def make_pdf_index(ed, subjects):
    title = "Class XII previous year questions"
    tex = (
        ed.document(title, [])
        + r"\Banner{Chapter index}{CBSE Class XII · English medium · 2022–2026}"
    )
    tex += (
        r"Open a chapter to study its distinct questions and source references. Each entry records the year, session, printed set, paper code, question number and marks.\par\medskip"
        + "\n"
    )
    for subject in subjects:
        tex += r"\Needspace{6\baselineskip}\section*{" + esc(subject["title"]) + "}\n"
        tex += "Complete main papers: "
        tex += r" \quad ".join(
            r"\href{../annual/" + subject["id"] + f"-{y}.pdf" + "}{" + str(y) + "}"
            for y in range(2022, 2027)
        )
        tex += r"\par\smallskip" + "\n"
        for ch in subject["chapters"]:
            tex += r"\href{" + ch["file"] + "}{" + esc(ch["title"]) + r"}\hfill "
            counts = []
            if ch["unique"]:
                counts.append(
                    f"{ch['unique']} question" + ("" if ch["unique"] == 1 else "s")
                )
            if ch["also"]:
                counts.append(
                    f"{ch['also']} cross-reference" + ("" if ch["also"] == 1 else "s")
                )
            tex += ", ".join(counts) + r"\par" + "\n"
    compile_file(
        ed.stage,
        "study-index",
        tex + r"\end{document}",
        ed.site / "chapter-pdfs/Index.pdf",
    )


def make_review_book(ed):
    title = "Source-checked questions"
    tex = (
        ed.document(title, [])
        + r"\Banner{"
        + title
        + "}{CBSE Class XII · English medium}\n"
    )
    for key in sorted(ed.review, key=lambda k: (ed.qs[k]["subject"], k)):
        q = ed.qs[key]
        tex += (
            r"\Entry{"
            + esc(ed.subjects[q["subject"]]["name"] + " · Q" + str(q["number"]))
            + "}{"
            + subtitle(q["marks"])
            + "}\n"
        )
        body = ed.qbody(dict(rep=key))
        for i, path in enumerate(q.get("figures", []), 1):
            body = body.replace("FIGURE_" + str(i), (ed.site / path).as_posix())
        tex += body + reference([q])
    compile_file(
        ed.stage,
        "checked-questions",
        tex + r"\end{document}",
        ed.site / "pdf/reviewed-examples.pdf",
    )


def main():
    parser = argparse.ArgumentParser()
    for name in ("root", "site", "work", "prior"):
        parser.add_argument("--" + name, type=Path, required=True)
    args = parser.parse_args()
    edition = Edition(args.root, args.site, args.work, args.prior)
    pages, bookmarks = locate_questions(edition)
    subjects, indices = make_chapters(edition, pages, bookmarks)
    make_catalog(edition, subjects, indices, pages)
    make_pdf_index(edition, subjects)
    make_review_book(edition)


if __name__ == "__main__":
    main()
