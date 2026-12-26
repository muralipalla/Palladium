"""Install the PDF study edition beside the retained original CBSE paper downloads."""

import argparse
from collections import Counter
from filecmp import cmp
from html import escape
import json
from pathlib import Path
import re
import shutil
from urllib.parse import quote

import pymupdf as pdf
from local_delivery import install_navigation


def add_originals(root, manifest):
    path = root / "START_HERE.html"
    page = path.read_text(encoding="utf8")
    records = json.loads(
        (root / "_Records/download_manifest.json").read_text(encoding="utf-8-sig")
    )
    archives = json.loads(
        (root / "_Records/archive_manifest.json").read_text(encoding="utf-8-sig")
    )
    annual = Counter(row["year"] for row in records)
    extra = sum(
        row["subject"] in ("English_Elective", "Applied_Mathematics") for row in records
    )
    page = re.sub(
        r"<p><strong>\d+ PDFs</strong> from .*?</p>",
        f"<p><strong>{len(records)} PDFs</strong> from {len(archives)} official downloads. Includes {len(records) - extra} papers in the five study subjects and {extra} Applied Mathematics and English Elective papers.</p>",
        page,
        count=1,
    )
    page = re.sub(
        r"(<b>(202[2-6])</b><span>)\d+ PDFs",
        lambda m: m[1] + str(annual[int(m[2])]) + " PDFs",
        page,
    )
    page = re.sub(
        r'(<p id="count" aria-live="polite">)\d+ papers',
        lambda m: m[1] + str(len(records)) + " papers",
        page,
    )
    page = page.replace(
        "2022-2026 · Mathematics, Physics, Chemistry and English</p>",
        "2022–2026 · Mathematics, Physics, Chemistry, English and Informatics Practices</p>",
    )
    page = re.sub(r'<option value="Informatics_Practices">[^<]*</option>', "", page)
    page = page.replace(
        '<option value="Applied_Mathematics">',
        '<option value="Informatics_Practices">Informatics Practices</option><option value="Applied_Mathematics">',
        1,
    )
    page = re.sub(
        r'<tr data-year="[^"]+" data-exam="[^"]+" data-subject="Informatics_Practices">.*?</tr>\s*',
        "",
        page,
    )
    rows = []
    for paper in sorted(
        (p for p in manifest["papers"] if p["subject"] == "informatics-practices"),
        key=lambda p: (-p["year"], p["exam"] != "Main"),
    ):
        filename = quote(paper["sourceFile"])
        with pdf.open(root / paper["sourceFile"]) as document:
            count = len(document)
        rows.append(
            f'<tr data-year="{paper["year"]}" data-exam="{paper["exam"]}" data-subject="Informatics_Practices"><td>{paper["year"]}</td><td>{paper["exam"]}</td>'
            "<td>Informatics Practices <small>(065)</small></td>"
            f'<td><a href="{filename}" target="_blank">{escape(paper["sourceMember"])}</a></td><td>{count}</td>'
            f'<td><a href="{escape(paper["sourceUrl"], quote=True)}" target="_blank">CBSE source</a></td></tr>'
        )
    page = page.replace(
        '<tbody id="papers">', '<tbody id="papers">' + "\n".join(rows) + "\n", 1
    )
    page = re.sub(
        r'(<section id="converted-pyqs"[^>]*>).*?</section>',
        lambda m: (
            m[1]
            + '<h2>CBSE Class XII study PDFs</h2><p><a href="CBSE_PYQs/index.html">Chapterwise questions</a> · <a href="CBSE_PYQs/annual/index.html">Complete question papers</a> · <a href="CBSE_PYQs/chapter-pdfs/Index.pdf">Printable index</a> · <a href="CBSE_PYQs/paper-archive.html?review=draft">Questions for review</a></p></section>'
        ),
        page,
        count=1,
        flags=re.S,
    )
    path.write_text(page, encoding="utf8")


def install(repository, root):
    site = repository / "cbse-pyqs"
    dest = root / "CBSE_PYQs"
    for folder in ("assets", "chapter-pdfs", "annual", "data", "pdf"):
        for file in (site / folder).rglob("*"):
            if not file.is_file():
                continue
            output = dest / file.relative_to(site)
            if output.is_file() and cmp(file, output, shallow=False):
                continue
            output.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(file, output)
    for name in (
        "index.html",
        "paper-archive.html",
        "pyqs.css",
        "pyqs.js",
        "suggestions.js",
        "question-inventory.csv",
        "review-queue.csv",
        "sitemap.xml",
        "README.md",
    ):
        shutil.copy2(site / name, dest / name)
    install_navigation(dest, repository)
    records = root / "_Records"
    manifest = json.loads((site / "data/manifest.json").read_text(encoding="utf8"))
    add_originals(root, manifest)
    for name in ("manifest.json", "validation.json"):
        shutil.copy2(site / "data" / name, records / "QuestionConversion" / name)
    (records / "GlyphSuggestions").mkdir(exist_ok=True)
    shutil.copy2(
        Path(__file__).with_name("serve_library.py"), records / "serve-library.py"
    )
    (records / "palladium-site.txt").write_text(str(repository), encoding="utf8")
    print(dest, manifest["questionCount"], "question appearances")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--repository", type=Path, required=True)
    parser.add_argument("--root", type=Path, required=True)
    args = parser.parse_args()
    install(args.repository.resolve(), args.root.resolve())
