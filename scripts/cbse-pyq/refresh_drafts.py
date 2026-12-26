"""Apply source-supported symbol readings and per-paper marks to the existing draft archive."""

import argparse
import csv
import json
import re
from collections import Counter
from pathlib import Path
from printed_marks import allocations
from printed_symbols import reading
from export import clean


def save(path, data):
    path.write_text(
        json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf8"
    )


def main():
    p = argparse.ArgumentParser()
    for name in ("site", "cache", "evidence", "printed", "report"):
        p.add_argument("--" + name, type=Path, required=True)
    args = p.parse_args()
    data = args.site / "data"
    manifest = json.loads((data / "manifest.json").read_text(encoding="utf8"))
    evidence = json.loads(args.evidence.read_text(encoding="utf8"))
    covers = json.loads(args.printed.read_text(encoding="utf8"))
    reviewed = json.loads(
        Path(__file__).with_name("reviewed.json").read_text(encoding="utf8")
    )
    draft_readings = json.loads(
        Path(__file__).with_name("draft_readings.json").read_text(encoding="utf8")
    )
    index = {p["id"]: p for p in manifest["papers"]}
    stats = Counter()
    flags = []
    for s in manifest["subjects"]:
        file = data / (s["id"] + ".json")
        bank = json.loads(file.read_text(encoding="utf8"))
        groups = {}
        for q in bank["questions"]:
            pid = q["id"].rsplit("-q", 1)[0]
            groups.setdefault(pid, []).append(q)
        for pid, qs in groups.items():
            paper = index[pid]
            subject = s["id"]
            count = paper["questionCount"]
            info = covers.get(pid, {})
            if info:
                paper.update(paperCode=info["code"], printedSet=info["set"])
            marks = allocations(subject, paper["year"], count)
            rawfile = args.cache / (pid + ".json")
            raw = (
                json.loads(rawfile.read_text(encoding="utf8"))
                if rawfile.exists()
                else {}
            )
            original = {z["number"]: z for z in raw.get("questions", [])}
            if "printedSet" not in paper:
                header = " ".join(
                    l["text"] for pg in raw.get("pages", [])[:1] for l in pg["lines"]
                )
                m = re.search(r"\bset[\s:~\-–—]*([1-9])\b", header, re.I)
                if m:
                    paper["printedSet"] = m[1]
            paper["maxMarks"] = sum(marks)
            for q in qs:
                ident = q["id"]
                q["marks"] = marks[q["number"] - 1]
                q["printedSet"] = paper.get("printedSet")
                q["paperCode"] = paper["paperCode"]
                stats["entries"] += 1
                if ident in reviewed:
                    rv = reviewed[ident]
                    q.update(
                        chapters=rv["chapters"],
                        classification="checked",
                        status="checked",
                        displayText=rv["displayText"],
                        reviewNote=rv["verification"],
                        corrected=rv.get("corrected"),
                    )
                    q["printLatex"] = rv["bodyLatex"]
                    for i, path in enumerate(q.get("figures", []), 1):
                        q["printLatex"] = q["printLatex"].replace(
                            "FIGURE_" + str(i), path
                        )
                elif ident in evidence and q["number"] in original:
                    source = original[q["number"]]["extractedText"]
                    mapping = {}
                    for code, families in evidence[ident].items():
                        u = int(code, 16)
                        decoded = {reading(v.rsplit("|", 1)[0], u) for v in families}
                        if len(decoded) == 1 and None not in decoded:
                            mapping[u] = decoded.pop()
                    if mapping:
                        updated = clean(source.translate(mapping))
                        updated = re.sub("─+(?=→)", "", updated)
                        if q["displayText"] == clean(source) or q.get("glyphReview"):
                            q["displayText"] = updated
                            n = sum(source.count(chr(k)) for k in mapping)
                            q["glyphReview"] = (
                                f"{n} printed symbol"
                                + ("s" if n != 1 else "")
                                + " recovered from the source font. Equation layout and remaining draft text can be compared with the image."
                            )
                            stats["recoveredSymbols"] += n
                            stats["repairedDrafts"] += 1
                if ident in draft_readings:
                    manual = draft_readings[ident]
                    q["displayText"] = manual["displayText"]
                    q["glyphReview"] = manual["verification"]
                    if "corrected" in manual:
                        q["corrected"] = manual["corrected"]
                    if "chapters" in manual:
                        q["chapters"] = manual["chapters"]
                if not q["chapters"]:
                    stats["unassignedCount"] += 1
                q["preview"] = " ".join(q["displayText"].split())[:370]
                if "[unclear glyph" in q["displayText"]:
                    stats["entriesWithUnresolvedGlyphs"] += 1
                if q["status"] == "checked":
                    stats["checked"] += 1
                else:
                    flags.append(
                        [
                            ident,
                            paper["year"],
                            s["name"],
                            q["paperCode"],
                            q["number"],
                            q["marks"],
                            ",".join(
                                map(str, dict.fromkeys(x["page"] for x in q["parts"]))
                            ),
                            "Transcription and technical review",
                        ]
                    )
        save(file, bank)
    manifest.update(
        unassignedCount=stats["unassignedCount"],
        questionCount=stats["entries"],
        checkedCount=stats["checked"],
        draftCount=len(flags),
    )
    save(data / "manifest.json", manifest)
    with (args.site / "review-queue.csv").open(
        "w", encoding="utf-8-sig", newline=""
    ) as stream:
        writer = csv.writer(stream)
        writer.writerow(
            [
                "Question ID",
                "Year",
                "Subject",
                "Paper code",
                "Question",
                "Marks",
                "Source pages",
                "Review",
            ]
        )
        writer.writerows(flags)
    args.report.write_text(json.dumps(stats, indent=2), encoding="utf8")
    print(dict(stats))


if __name__ == "__main__":
    main()
