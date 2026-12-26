"""Reconcile printed references with the source index and verify the rebuilt print edition."""

import argparse
import csv
import json
import re
from collections import Counter, defaultdict
from pathlib import Path

import pymupdf as pdf
from PIL import Image, ImageStat

from study_books import Edition, dump, pdata


def reconcile(ed):
    site = ed.site
    file = site / "data/edition-source-corrections.js"
    fixes = json.loads(
        file.read_text(encoding="utf8").split("=", 1)[1].strip().rstrip(";")
    )
    crops = pdata(Path(__file__).with_name("source_crop_readings.json"))
    owners = {}
    for group in ed.plan.values():
        for r in group:
            for member in r["members"]:
                owners[member] = [r["primary"], *r["also"]]
    for subject in ed.man["subjects"]:
        names = {c["id"] for c in subject["chapters"]}
        if subject["id"] == "english-core":
            for slug in ("mixed-literature", "writing-across-formats"):
                if slug not in names:
                    subject["chapters"].append(
                        dict(
                            id=slug,
                            title=ed.names["english-core"][slug],
                            keywords=[],
                            historical=False,
                        )
                    )
        datafile = site / "data" / (subject["id"] + ".json")
        data = pdata(datafile)
        for q in data["questions"]:
            key = q["id"]
            if key in fixes["questions"]:
                q.update(fixes["questions"][key])
            if key in crops:
                q["parts"][0] = crops[key]
            if not q["chapters"] and key in owners:
                q["chapters"] = list(dict.fromkeys(owners[key]))
                q["classification"] = "suggested"
            if key in owners and not q["chapters"]:
                raise ValueError("Missing chapter: " + key)
            ed.qs[key] = q
        dump(datafile, data)
    ed.man["unassignedCount"] = sum(not q["chapters"] for q in ed.qs.values())
    dump(site / "data/manifest.json", ed.man)
    return fixes


def verify_papers(ed):
    images = set()
    occurrences = defaultdict(list)
    allowed_topics = {
        s["id"]: {c["id"] for c in s["chapters"]} for s in ed.man["subjects"]
    }
    for q in ed.qs.values():
        pid = q["id"].rsplit("-q", 1)[0]
        p = ed.papers[pid]
        if (q["paperCode"], str(q["printedSet"]), q["sourceSha256"]) != (
            p["paperCode"],
            str(p["printedSet"]),
            p["sha256"],
        ):
            raise ValueError(q["id"] + ": source mismatch")
        if (
            not q["marks"]
            or q["marks"] < 0
            or not q["parts"]
            or not set(q["chapters"]) <= allowed_topics[q["subject"]]
        ):
            raise ValueError(q["id"] + ": marks, source crops or topics")
        if (
            re.search(r"[\u0900-\u097f\ue000-\uf8ff]", q["displayText"])
            or "[unclear glyph" in q["displayText"]
        ):
            raise ValueError(q["id"] + ": unresolved print character in display text")
        occurrences[pid].append(q)
        images.update(
            part["image"] for part in [*q["parts"], *q.get("contextParts", [])]
        )
        images.update(q.get("figures", []))
    for pid, qs in occurrences.items():
        p = ed.papers[pid]
        if sorted(q["number"] for q in qs) != list(
            range(1, p["expectedQuestionCount"] + 1)
        ):
            raise ValueError("Number sequence: " + pid)
        if sum(q["marks"] for q in qs) != p["maxMarks"]:
            raise ValueError("Marks total: " + pid)
        cache = (
            ed.work / "ip-papers"
            if p["subject"] == "informatics-practices"
            else ed.root / "_Records/QuestionConversion/papers"
        )
        pages = {v["number"]: v for v in pdata(cache / (pid + ".json"))["pages"]}
        with pdf.open(ed.root / p["sourceFile"]) as source:
            for q in qs:
                for crop in [*q["parts"], *q.get("contextParts", [])]:
                    page = pages[crop["page"]]
                    if (
                        not 1 <= crop["page"] <= len(source)
                        or page.get("language") != "english"
                    ):
                        raise ValueError(q["id"] + ": source page language")
                    if pdf.Rect(crop["rect"]).is_empty:
                        raise ValueError(q["id"] + ": empty source region")
    for image in images:
        with Image.open(ed.site / image) as im:
            if min(im.size) < 8 or ImageStat.Stat(im.convert("L")).stddev[0] < 2:
                raise ValueError("Blank source crop: " + image)
    return len(images)


def write_catalogue_csv(ed):
    columns = dict(
        question_id="id",
        subject="subject",
        year="year",
        exam="exam",
        paper_code="paperCode",
        printed_set="printedSet",
        question_number="number",
        marks="marks",
        review_status="status",
        chapters="chapters",
        source_url="sourceUrl",
        source_member="sourceMember",
        source_sha256="sourceSha256",
    )
    with (ed.site / "question-inventory.csv").open(
        "w", encoding="utf-8-sig", newline=""
    ) as stream:
        writer = csv.writer(stream)
        writer.writerow(columns)
        for q in ed.qs.values():
            writer.writerow(
                [",".join(q[k]) if k == "chapters" else q[k] for k in columns.values()]
            )


def audit_books(ed):
    shelf = ed.site / "chapter-pdfs"
    data = json.loads(
        (shelf / "catalog-data.js")
        .read_text(encoding="utf8")
        .strip()
        .removeprefix("window.CBSE_BOOKS=")
        .removesuffix(";")
    )
    pages = {}
    for subject in data["subjects"]:
        for ch in subject["chapters"]:
            with pdf.open(shelf / ch["file"]) as doc:
                if len(doc) != ch["pages"]:
                    raise ValueError(ch["file"])
                for level, title, p in doc.get_toc():
                    if level == 2:
                        pages[subject["id"], ch["id"], title] = p
    for ident, sub, idx, page, also, refs, *_ in data["questions"]:
        chapter = next(s for s in data["subjects"] if s["id"] == sub)["chapters"][idx]
        if pages[sub, chapter["id"], ident] != page:
            raise ValueError(ident + ": incorrect PDF page")
        for pp, n, p, marks in refs:
            q = ed.qs[data["papers"][pp][7] + f"-q{n:02}"]
            if q["marks"] != marks or q["parts"][0]["page"] != p:
                raise ValueError(ident + ": incorrect source tag")
    annual = pdata(ed.stage / "annual-results.json")
    if {(p["subject"], p["year"]) for p in annual} != {
        (s["id"], y) for s in data["subjects"] for y in range(2022, 2027)
    }:
        raise ValueError("Annual coverage")
    for p in annual:
        with pdf.open(ed.site / "annual" / p["file"]) as doc:
            txt = "\n".join(pg.get_text() for pg in doc)
            labels = list(map(int, re.findall(r"(?m)^Question (\d+)\s*$", txt)))
            if labels != list(range(1, p["count"] + 1)):
                raise ValueError(p["file"] + ": incomplete print sequence")
    return data, annual


def main():
    parser = argparse.ArgumentParser()
    for name in ("site", "root", "work", "prior"):
        parser.add_argument("--" + name, type=Path, required=True)
    parser.add_argument("--reconcile-only", action="store_true")
    args = parser.parse_args()
    ed = Edition(args.root, args.site, args.work, args.prior)
    reconcile(ed)
    write_catalogue_csv(ed)
    if args.reconcile_only:
        return
    images = verify_papers(ed)
    data, annual = audit_books(ed)
    groups = Counter(q["status"] for q in ed.qs.values())
    report = dict(
        questionCount=len(ed.qs),
        uniquePaperCount=len(ed.papers),
        allExpectedQuestionNumbersPresent=True,
        checkedTranscriptions=groups["checked"],
        reviewDrafts=groups["draft"],
        chapterReviewNeeded=ed.man["unassignedCount"],
        sourceSnapshots=images,
        chapterStudyQuestions=len(data["questions"]),
        chapterStudyAppearances=sum(len(q[5]) for q in data["questions"]),
        chapterPDFs=sum(len(s["chapters"]) for s in data["subjects"]),
        annualPDFs=len(annual),
        unresolvedGlyphPlaceholders=0,
        blankOrLowInkImages=[],
        errors=[],
        scope="Question numbering, mark totals, English source crops, chapter references and PDF destinations were checked across the collection. Individual grammar and subject checks are recorded on the reviewed questions.",
    )
    (ed.site / "data/validation.json").write_text(
        json.dumps(report, indent=2) + "\n", encoding="utf8"
    )
    print(report, flush=True)


if __name__ == "__main__":
    main()
