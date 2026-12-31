"""Render the chapter shelf and the annual paper landing page from the PDF catalogues."""

import argparse
import json
import re
from html import escape
from pathlib import Path

from chapter_search_pages import build

BASE = "https://muralipalla.github.io/Palladium/"


def quantity(n, label):
    return f"{n:,} {label}" + ("" if n == 1 else "s")


def shelf_section(subject, prefix):
    items = []
    for ch in subject["chapters"]:
        href = prefix + ch["file"]
        title = escape(ch["title"])
        counts = [
            quantity(n, name)
            for n, name in [(ch["unique"], "question"), (ch["also"], "cross-reference")]
            if n
        ]
        counts.append(quantity(ch["pages"], "page"))
        items.append(
            f'<div class="chapter"><div><a href="{href}">{title}</a><p class="counts">{" · ".join(counts)}</p></div>'
            f'<a class="pdf" href="{href}" aria-label="Open {title} PDF">PDF</a></div>'
        )
    return (
        f'<section class="subject-group" id="{subject["id"]}"><div class="section-title"><h2>{escape(subject["title"])}</h2>'
        f"<p>{subject['unique']:,} distinct questions · {subject['appearances']:,} paper appearances</p></div>"
        f'<div class="chapters">{"".join(items)}</div></section>'
    )


def make_shelf(path, catalog, root):
    old = path.read_text(encoding="utf8")
    shelf = "chapter-pdfs/" if root else ""
    base = "" if root else "../"
    palladium = base + "../"
    subjects = catalog["subjects"]
    count = sum(s["unique"] for s in subjects)
    total = sum(len(s["chapters"]) for s in subjects)
    indexes = ", ".join(
        f'<a href="{shelf}{s["id"]}/">{escape(s["title"])}</a>' for s in subjects
    )
    desc = "Find CBSE Class 12 previous year questions for Mathematics, Physics, Chemistry, English Core and Informatics Practices."
    old = re.sub(
        r'(<meta name="description" content=")[^"]*', lambda m: m[1] + desc, old
    )
    intro = f"{desc} Browse {count:,} distinct questions from {len(catalog['papers']):,} papers. Each source reference includes the year, set, paper code, question number and marks."
    old = re.sub(
        r'<p class="intro">.*?</p>',
        f'<p class="intro">{intro}</p>',
        old,
        count=1,
        flags=re.S,
    )
    hub = f'<p><a href="{base}annual/">Download complete main papers</a> · <a href="{base}paper-archive.html?review=draft">Review questions and suggest corrections</a></p>'
    old = (
        old.replace(
            '</p></div>\n<aside class="library-card"',
            "</p>" + hub + '</div>\n<aside class="library-card"',
            1,
        )
        if "Download complete main papers" not in old
        else old
    )
    card = (
        f'<aside class="library-card" aria-label="Chapter library"><p>CHAPTER AND TOPIC PDFs</p><strong>{total}</strong>'
        f'<span>Subject indexes by chapter and year<br>{indexes}</span><a href="{shelf}Index.pdf">Open the PDF index →</a></aside>'
    )
    old = re.sub(
        r'<aside class="library-card".*?</aside>',
        lambda m: card,
        old,
        count=1,
        flags=re.S,
    )
    tabs = "".join(
        f'<a href="#{s["id"]}" data-id="{s["id"]}">{escape(s["title"])} <small>{s["unique"]:,}</small></a>'
        for s in subjects
    )
    old = re.sub(
        r'(<nav class="subject-nav"[^>]*>).*?</nav>',
        lambda m: m[1] + tabs + "</nav>",
        old,
        count=1,
        flags=re.S,
    )
    sections = "\n".join(shelf_section(s, shelf) for s in subjects)
    old = re.sub(
        r'<section class="subject-group".*?(?=<footer class="pyq-footer">)',
        lambda m: sections + "\n",
        old,
        count=1,
        flags=re.S,
    )
    if ">Exam Preparation</a>" not in old:
        old = old.replace(
            '<div class="nav-links">',
            f'<div class="nav-links"><a href="{palladium}exam-preparation/">Exam Preparation</a>',
            1,
        )
    old = re.sub(
        r'(src="[^"]*(?:catalog-data|library)\.js)(?:\?[^"]*)?"', r'\1?v=study-3"', old
    )
    path.write_text(old, encoding="utf8")


def annual_page(site, papers, catalog):
    groups = {s["id"]: [] for s in catalog["subjects"]}
    for p in papers:
        groups[p["subject"]].append(p)
    sections = []
    for s in catalog["subjects"]:
        key = s["id"]
        items = []
        for p in sorted(groups[key], key=lambda p: -p["year"]):
            href = escape(p["file"])
            items.append(
                f'<div class="chapter"><div><a href="{href}">{p["year"]} main paper</a>'
                f'<p class="counts">Paper {escape(p["paperCode"])} · Set {escape(str(p["set"]))} · '
                f"{p['count']} questions · {p['marks']} marks · {p['pages']} pages</p>"
                f'<a href="{escape(p["source"], quote=True)}">Official CBSE source</a></div>'
                f'<a class="pdf" aria-label="Download {s["title"]} {p["year"]} PDF" href="{href}">PDF</a></div>'
            )
        sections.append(
            f'<section id="{key}"><div class="section-title"><h2>{s["title"]}</h2>'
            f'<a href="../chapter-pdfs/{key}/">Chapterwise questions</a></div><div class="chapters">{"".join(items)}</div></section>'
        )
    page = (site / "index.html").read_text(encoding="utf8")
    header = (
        re.search(r'<header class="site-header">.*?</header>', page, re.S)
        .group()
        .replace('href="../', 'href="../../')
    )
    html = f'''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#06162f"><title>CBSE Class 12 complete question papers, 2022–2026 | Palladium</title>
<link rel="icon" type="image/svg+xml" href="../../favicon.svg">
<meta name="description" content="Download one English-medium main examination paper for each year in five CBSE Class 12 subjects. Includes the printed set, paper code and marks.">
<link rel="canonical" href="{BASE}cbse-pyqs/annual/"><link rel="stylesheet" href="../../css/style.css?v=midnight-1"><link rel="stylesheet" href="../pyqs.css"><link rel="stylesheet" href="../chapter-pdfs/library.css"></head>
<body class="midnight-theme pyq-page cbse-library">{header}<main class="pyq-shell">
<nav class="book-crumbs" aria-label="Breadcrumb"><a href="../../exam-preparation/">Exam Preparation</a> / <a href="../index.html">CBSE PYQs</a> / Complete papers</nav>
<header class="pyq-hero"><div><p class="eyebrow">CBSE CLASS XII · ENGLISH MEDIUM · 2022–2026</p><h1>Complete <span>question papers</span></h1>
<p class="intro">Practise one main examination set per subject and year. Each PDF includes the English instructions, internal choices, figures and marks. The 2022 papers are Term II examinations.</p></div></header>
{"".join(sections)}
<footer class="pyq-footer"><a href="../paper-archive.html?review=draft">Compare source images or suggest a correction</a></footer>
</main></body></html>'''
    (site / "annual/index.html").write_text(html + "\n", encoding="utf8")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--site", type=Path, required=True)
    parser.add_argument("--annual", type=Path, required=True)
    args = parser.parse_args()
    shelf = args.site / "chapter-pdfs"
    catalog = json.loads(
        (shelf / "catalog-data.js")
        .read_text(encoding="utf8")
        .strip()
        .removeprefix("window.CBSE_BOOKS=")
        .removesuffix(";")
    )
    make_shelf(args.site / "index.html", catalog, True)
    make_shelf(shelf / "index.html", catalog, False)
    annual_page(args.site, json.loads(args.annual.read_text(encoding="utf8")), catalog)
    build(args.site.parent)


if __name__ == "__main__":
    main()
