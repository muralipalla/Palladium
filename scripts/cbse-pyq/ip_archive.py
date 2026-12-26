"""Build Informatics Practices question entries from the official papers and local page readings."""

import argparse
import json
import re
from pathlib import Path
import pymupdf as pdf
from printed_marks import allocations

SUB = "informatics-practices"
TITLES = {
    "pandas": "Data Handling using Pandas",
    "data-visualization": "Data Visualization",
    "database-query-using-sql": "Database Query using SQL",
    "computer-networks": "Introduction to Computer Networks",
    "societal-impacts": "Societal Impacts",
}
WORDS = {
    "pandas": r"\bpandas\b|data\s*frame|\bseries\b|\bcsv\b|\.loc\b|\biloc\b|\bndarray\b|\bindexing\b|pd\.|\baxis\b|\.drop\b|python librar|\.tail\b",
    "data-visualization": r"matplotlib|\bplot\b|\.plot\b|histogram|\blegend\b|bar graph|axis label|pyplot|bar chart|line graph|\bchart\b|x-axis|y-axis",
    "database-query-using-sql": r"\bSQL\b|mysql|relational|database|\btable\b|\bselect\b.{0,25}\bfrom\b|group by|order by|aggregate|round\(|instr\(|mod\(|substring|equi.join|cardinality|degree of|foreign key|primary key|count\(|where clause|length\(|lower\(|truncate\(|monthname",
    "computer-networks": r"network|topolog|switch|router|gateway|modem|website|web[ -]?(?:browser|server|page|hosting)|\bURL\b|bandwidth|protocol|\bLAN\b|\bWAN\b|repeater|ethernet|cable|internet|\bHTTP\b",
    "societal-impacts": r"cyber|plagiar|copyright|license|patent|trademark|intellectual property|digital footprint|e.waste|privacy|netiquette|disab|phishing|bullying|ethic|eavesdrop|open.source|digital divide|IT Act|cookies|electronic waste|online safety|licen[cs]ing|social media",
}
CHAPTER_READINGS = json.loads(
    Path(__file__).with_name("ip_chapter_readings.json").read_text(encoding="utf8")
)


def chapter(text):
    scores = {k: len(re.findall(p, text, re.I)) for k, p in WORDS.items()}
    return [
        k
        for k, n in sorted(scores.items(), key=lambda item: -item[1])
        if n and n >= max(scores.values()) * 0.55
    ]


def page_lines(pg, record, cache):
    lines = [
        dict(
            text="".join(span["text"] for span in line["spans"]).strip(),
            box=line["bbox"],
        )
        for block in pg.get_text("dict", flags=0)["blocks"]
        for line in block.get("lines", [])
    ]
    if not any(l["text"] for l in lines):
        file = cache / (
            str(record["year"]) + record["exam"] + "-" + str(pg.number + 1) + ".json"
        )
        lines = json.loads(file.read_text(encoding="utf8"))["lines"]
    return [l for l in lines if l["text"].strip()]


def line_text(lines):
    rows = []
    for l in sorted(lines, key=lambda z: (z["box"][1], z["box"][0])):
        y = (l["box"][1] + l["box"][3]) / 2
        if not rows or abs(y - rows[-1][0]) > 4.5:
            rows.append([y, []])
        rows[-1][1].append(l)
    return "\n".join(
        "    ".join(l["text"] for l in sorted(row, key=lambda z: z["box"][0]))
        for _, row in rows
    )


def build(record, root, cache, site, private):
    year = record["year"]
    session = record["exam"]
    count = 13 if year == 2022 else 35 if year < 2025 else 37
    marks = allocations(SUB, year, count)
    doc = pdf.open(root / record["file"])
    pid = f"{year}-{session.lower()}-065-{record['sha256'][:12]}"
    code = (
        "90/7"
        if year == 2026 and session == "Compartment"
        else "90/S"
        if year in (2024, 2025) and session == "Compartment"
        else "90"
    )
    out = site / "assets" / pid
    out.mkdir(parents=True, exist_ok=True)
    pages = {}
    starts = {}
    center = None
    for pg in doc:
        num = pg.number + 1
        if num == 1 or (year >= 2025 and num % 2 == 0):
            continue
        if (
            not pg.get_text().strip()
            and not (cache / (str(year) + session + "-" + str(num) + ".json")).exists()
        ):
            continue
        lines = page_lines(pg, record, cache)
        wid, ht = pg.rect.width, pg.rect.height
        foot = [
            l["box"][1]
            for l in lines
            if l["box"][1] > ht * 0.73
            and (
                re.search(
                    r"P\s*\.?\s*T\s*\.\s*O|\bPage\s+\d+\s+of\b|\d+\s*\*\s*P\s*a\s*g\s*e\s*$",
                    l["text"],
                    re.I,
                )
                or l["box"][0] < wid * 0.22
                and re.fullmatch(r"\W*90(?:/[S7])?\W*", l["text"])
            )
        ]
        end = min(foot, default=ht * 0.949) - 3
        candidates = []
        for l in lines:
            match = re.match(r"^\s*(\d{1,2})\s*[.)]+(?:\s|$)", l["text"])
            if not match or l["box"][0] > wid * 0.21 or l["box"][1] >= end:
                continue
            n = int(match[1])
            if not 1 <= n <= count:
                continue
            candidates.append((n, l["box"][0], l["box"][1]))
        for n, x, y in sorted(candidates, key=lambda z: z[2]):
            if n == 1 and not starts:
                center = x
            if n == len(starts) + 1 and center is not None and abs(x - center) < 8:
                starts[n] = (num, max(0, y - 3))
        # Pages with only printer material at the end contain no question body.
        pages[num] = dict(
            number=num, width=wid, height=ht, language="english", lines=lines, end=end
        )
    if set(starts) != set(range(1, count + 1)):
        raise ValueError((pid, starts))
    items = []
    for n in range(1, count + 1):
        first = starts[n]
        stop = starts.get(n + 1, (len(doc) + 1, 0))
        pieces = []
        paragraphs = []
        for num, pg in pages.items():
            if not first[0] <= num <= stop[0]:
                continue
            top = first[1] if num == first[0] else pg["height"] * 0.045
            bot = min(pg["end"], stop[1] if num == stop[0] else pg["end"])
            lines = [
                l for l in pg["lines"] if top <= (l["box"][1] + l["box"][3]) / 2 < bot
            ]
            if not lines or bot - top < 3:
                continue
            useful = [
                l
                for l in lines
                if re.search(r"[a-z]{2,}|\d{2,}|\([a-zA-Z]\)", l["text"], re.I)
            ]
            if not useful and num != first[0]:
                continue
            if num != first[0]:
                top = max(top, min(l["box"][1] for l in lines) - 4)
            left = max(0, min(l["box"][0] for l in lines) - 3)
            right = min(pg["width"] - 1, max(l["box"][2] for l in lines) + 4)
            # Reserve the text column through the bottom for figures alongside or below the wording.
            rect = [
                min(left, pg["width"] * 0.04),
                top,
                max(right, pg["width"] * 0.96),
                bot,
            ]
            path = out / f"q{n:02}-p{num:02}.png"
            pix = doc[num - 1].get_pixmap(
                clip=pdf.Rect(rect),
                matrix=pdf.Matrix(1.65, 1.65),
                colorspace=pdf.csGRAY,
            )
            pix.save(path)
            pieces.append(
                {"page": num, "rect": rect, "image": path.relative_to(site).as_posix()}
            )
            paragraphs.append(line_text(lines))
        content = "\n".join(paragraphs)
        tags = CHAPTER_READINGS.get(pid + f"-q{n:02}", chapter(content))
        items.append(
            dict(
                id=pid + f"-q{n:02}",
                subject=SUB,
                year=year,
                exam=session,
                paperCode=code,
                printedSet="4",
                codeStatus="source-page",
                number=n,
                marks=marks[n - 1],
                chapters=tags,
                classification="suggested",
                status="draft",
                sourceUrl=record["source_url"],
                sourceMember=record["original_archive_member"],
                sourceSha256=record["sha256"],
                parts=pieces,
                figures=[],
                preview=" ".join(content.split())[:370],
                displayText=content,
                corrected=None,
                contextParts=[],
                reviewNote="Compare the code, indentation, tables and answer choices with the printed source.",
            )
        )
    data = dict(
        id=pid,
        subject=SUB,
        year=year,
        exam=session,
        paperCode=code,
        printedSet="4",
        codeStatus="source-page",
        questionCount=count,
        expectedQuestionCount=count,
        sequenceComplete=True,
        sourceUrl=record["source_url"],
        sourceFile=record["file"],
        sourceMember=record["original_archive_member"],
        sha256=record["sha256"],
        maxMarks=sum(marks),
        warnings=[],
    )
    private.mkdir(exist_ok=True)
    (private / (pid + ".json")).write_text(
        json.dumps(
            dict(**data, pages=list(pages.values()), starts=starts), ensure_ascii=False
        ),
        encoding="utf8",
    )
    doc.close()
    return data, items


def main():
    p = argparse.ArgumentParser()
    for name in ("root", "work", "site"):
        p.add_argument("--" + name, type=Path, required=True)
    args = p.parse_args()
    site = args.site
    wk = args.work
    data = []
    papers = []
    for source in json.loads((wk / "ip-sources.json").read_text()):
        paper, items = build(source, args.root, wk / "ip-ocr", site, wk / "ip-papers")
        data.extend(items)
        papers.append(paper)
    (site / "data" / f"{SUB}.json").write_text(
        json.dumps({"questions": data}, ensure_ascii=False, separators=(",", ":")),
        encoding="utf8",
    )
    mfile = site / "data/manifest.json"
    man = json.loads(mfile.read_text(encoding="utf8"))
    man["subjects"] = [s for s in man["subjects"] if s["id"] != SUB] + [
        dict(
            id=SUB,
            name="Informatics Practices",
            code="065",
            syllabus="https://cbseacademic.nic.in/web_material/CurriculumMain27/SecPart2/Informatics_Practices_SecP2_2026-27.pdf",
            chapters=[
                dict(
                    id=k,
                    title=v,
                    keywords=re.findall("[a-zA-Z]{3,}", WORDS[k]),
                    historical=False,
                )
                for k, v in TITLES.items()
            ],
        )
    ]
    old = sum(p["subject"] == SUB for p in man["papers"])
    man["papers"] = [p for p in man["papers"] if p["subject"] != SUB] + papers
    man["sourceFileCount"] += len(papers) - old
    man["uniquePaperCount"] = len(man["papers"])
    man["questionCount"] = sum(p["questionCount"] for p in man["papers"])
    man["draftCount"] = man["questionCount"] - man["checkedCount"]
    mfile.write_text(
        json.dumps(man, ensure_ascii=False, separators=(",", ":")), encoding="utf8"
    )
    print(
        len(papers),
        "papers",
        len(data),
        "questions, unassigned",
        [(q["id"], q["preview"][:80]) for q in data if not q["chapters"]],
    )


if __name__ == "__main__":
    main()
