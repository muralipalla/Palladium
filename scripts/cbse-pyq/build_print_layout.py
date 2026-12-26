"""Prepare print geometry for annual papers and new IP papers from the existing source inventory."""

import argparse
import gzip
import json
import re
import sys
from collections import Counter
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import pymupdf as pdf
from study_print import rows_for_page, printer_boxes, clear_printer_marks


def select(sources, information):
    result = []
    for subject in (
        "mathematics",
        "physics",
        "chemistry",
        "english-core",
        "informatics-practices",
    ):
        for year in range(2022, 2027):
            papers = [
                p
                for p in sources
                if p["subject"] == subject and p["year"] == year and p["exam"] == "Main"
            ]

            def rank(p):
                code = p["paperCode"]
                modes = information.get(p["id"], {}).get("pages", {})
                regular = (
                    bool(re.match(r"^[0-9]+/[0-9]+/1(?:/|$)", code))
                    or subject == "informatics-practices"
                )
                return (
                    not regular,
                    "(B)" in code,
                    not any(v["mode"] == "type" for v in modes.values()),
                    code,
                )

            result.append(min(papers, key=rank)["id"])
    return result


def body_end(lines, width, height):
    candidates = []
    for line in lines:
        text = line["text"].strip()
        x, y = line["box"][:2]
        if y < height * 0.74:
            continue
        if re.fullmatch(
            r"[\s\W]*(?:P\.?\s*T\.?\s*O\.?|Page\s+\d+(?:\s+of\s+\d+)?|\d+\s*[\W_]+\s*P\s*a\s*g\s*e)[\W\s]*",
            text,
            re.I,
        ) or (
            x < width * 0.29
            and re.fullmatch(
                r"[\W~]*(?:\d+(?:\([A-Z]\))?(?:[/–-][\dA-Z]+){1,4}|\d+\(B\))[\W~]*",
                text,
            )
        ):
            candidates.append(y)
    return min(candidates, default=height * 0.956) - 2


def native_graph(pg, positions, boxes, outfile):
    from lxml import etree as et
    from typebank import transform_of

    root = et.fromstring(
        pg.get_svg_image(text_as_path=True).encode("utf8"),
        et.XMLParser(recover=True, huge_tree=True),
    )
    for use in root.xpath('//*[local-name()="use" and @data-text]'):
        c = use.get("data-text")
        m = transform_of(use)
        if c.isspace() or (round(m[4], 1), round(m[5], 1), c) in positions:
            use.getparent().remove(use)
    remaining = {
        n.get("{http://www.w3.org/1999/xlink}href", "")[1:]
        for n in root.xpath('//*[local-name()="use"]')
    }
    for elem in root.xpath('//*[starts-with(@id,"font_")]'):
        if elem.get("id") not in remaining:
            elem.getparent().remove(elem)
    with (
        pdf.open("svg", et.tostring(root)) as svg,
        pdf.open("pdf", svg.convert_to_pdf()) as doc,
    ):
        clear_printer_marks(doc, boxes)
        # Preserve actual illustrations, table rules, fraction bars and any still undeciphered source glyph.
        if doc[0].get_bboxlog():
            doc.save(outfile, garbage=3, deflate=True)
            return outfile.name
    return None


def geometry(input):
    paper, root, stage, prior, annual, legacy = input
    sys.path.insert(0, str(prior / "lib"))
    sys.path.insert(0, str(prior))
    import typebank

    typebank.GRAPH = stage / "graphics"
    pid = paper["id"]
    result = stage / "pages" / (pid + ".json.gz")
    if result.exists():
        return pid, "cached"
    if paper["subject"] == "informatics-practices":
        meta = json.loads(
            (stage.parent / "ip-papers" / (pid + ".json")).read_text(encoding="utf8")
        )
    else:
        meta = json.loads(
            (root / "_Records/QuestionConversion/papers" / (pid + ".json")).read_text(
                encoding="utf8"
            )
        )
    doc = pdf.open(root / paper["sourceFile"])
    font = typebank.PaperFont("Exam" + pid.split("-")[-1])
    pages = {}
    sizes = Counter()
    image_cache = {}
    pdf.TOOLS.mupdf_display_warnings(False)
    pdf.TOOLS.mupdf_display_errors(False)
    for source in meta["pages"]:
        if source.get("language") != "english":
            continue
        pn = source["number"]
        if pn == 1:
            continue
        pg = doc[pn - 1]
        width, height = pg.rect.width, pg.rect.height
        native, positions, counts = rows_for_page(doc, pg)
        sizes.update(counts)
        boxes = printer_boxes(doc, pg, image_cache)
        lines = source["lines"]
        top = height * 0.035
        bot = source.get("end") or body_end(lines, width, height)
        valid = [
            l
            for l in lines
            if top < l["box"][1] < bot and re.search(r"[A-Za-z]{2}", l["text"])
        ]
        if not valid:
            continue
        graphical = None
        glyphs = []
        kind = "type"
        if len(positions) > 28:
            graphical = native_graph(
                pg, positions, boxes, stage / "graphics" / (pid + f"-p{pn}.pdf")
            )
        else:
            kind = "outline"
            commands, forms, gfn = typebank.vector_page(
                pg, "outline", font, pid + f"-p{pn}"
            )
            for u, x, y, gw, gh, ch in commands:
                if not any(
                    pdf.Rect(bb).contains(pdf.Point(x + gw / 2, y - gh / 2))
                    for bb in boxes
                ):
                    glyphs.append(
                        [u, round(x, 3), round(y, 3), round(gw, 3), round(gh, 3)]
                    )
            gfile = stage / "graphics" / gfn
            if gfile.exists():
                graphical = gfn
                if boxes:
                    with pdf.open(gfile) as art:
                        clear_printer_marks(art, boxes)
                        tmp = gfile.with_suffix(".new")
                        art.save(tmp, deflate=True, garbage=3)
                    tmp.replace(gfile)
            native = []
        # Retain the original page measure. Separate sections flow at their original baselines.
        pages[pn] = dict(
            width=width,
            height=height,
            top=top,
            end=bot,
            native=native,
            glyphs=glyphs,
            art=graphical,
            mode=kind,
            printer=boxes,
        )
    if len(font.order) > 1:
        font.save(stage / "fonts" / (pid + ".otf"))
    typical = sizes.most_common(1)[0][0] if sizes else None
    if not typical:
        # English body face for outlined papers, measured from the height of the
        # printed capital and lower-case letters; the modal sizes are 12 and 14 bp.
        heights = [
            row[4] for pg in pages.values() for row in pg["glyphs"] if 4.8 < row[4] < 12
        ]
        from statistics import median

        typical = min(
            [11, 12, 13, 14, 15, 16],
            key=lambda size: abs(size - (median(heights) / 0.59 if heights else 14)),
        )
    with gzip.open(result, "wt", encoding="utf8", compresslevel=4) as out:
        json.dump(
            dict(bodySize=typical, pages=pages),
            out,
            separators=(",", ":"),
            ensure_ascii=False,
        )
    doc.close()
    return pid, len(pages)


def main():
    p = argparse.ArgumentParser()
    for n in ("root", "site", "work", "prior"):
        p.add_argument("--" + n, type=Path, required=True)
    p.add_argument("--all-native", action="store_true")
    p.add_argument("--workers", type=int, default=3)
    args = p.parse_args()
    stage = args.work / "print"
    stage.mkdir(exist_ok=True)
    for sd in ("graphics", "pages", "fonts", "jobs"):
        (stage / sd).mkdir(exist_ok=True)
    source = json.loads((args.site / "data/manifest.json").read_text(encoding="utf8"))[
        "papers"
    ]
    info = json.loads(
        (args.prior / "paperinfo-verified.json").read_text(encoding="utf8")
    )
    chosen = select(source, info)
    (stage / "annual-selection.json").write_text(
        json.dumps(chosen, indent=2), encoding="utf8"
    )
    jobs = [
        (s, args.root, stage, args.prior, s["id"] in chosen, info.get(s["id"], {}))
        for s in source
        if s["id"] in chosen
        or s["subject"] == "informatics-practices"
        or (
            args.all_native
            and any(
                v["mode"] == "type"
                for v in info.get(s["id"], {}).get("pages", {}).values()
            )
        )
    ]
    with ProcessPoolExecutor(max_workers=args.workers) as pool:
        for i, (pid, n) in enumerate(pool.map(geometry, jobs)):
            if i % 10 == 0 or i + 1 == len(jobs):
                print(i + 1, len(jobs), pid, n, flush=True)


if __name__ == "__main__":
    main()
