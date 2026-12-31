"""Build the subject indexes and their sitemap from the published chapter catalogue."""
from collections import Counter
from html import escape
import json
from pathlib import Path
import re
from urllib.parse import urlencode
from xml.etree import ElementTree as ET

BASE = "https://muralipalla.github.io/Palladium/cbse-pyqs/"
NS = "http://www.sitemaps.org/schemas/sitemap/0.9"
NOTES = {
    "informatics-practices": "Practise Pandas, plotting, SQL, computer networks and societal impacts. Source references identify the paper containing each code listing or table.",
    "mathematics": "Use the calculus chapters for differentiation and integration, or go directly to a topic such as matrices, vectors or probability.",
    "physics": "Find questions on electric circuits, optics, modern physics and semiconductor electronics. The PDFs retain the figures and alternatives that belong to each question.",
    "chemistry": "Browse physical, inorganic and organic chemistry by chapter. Historical topics are labelled so you can distinguish older examination material.",
    "english-core": "Browse reading comprehension, writing skills and literature from Flamingo and Vistas. When a printed question covers several texts, the chapter guide links to the complete question.",
}


def subject_page(subject, papers, questions, header):
    key = subject["id"]
    label = subject["title"]
    short = "Maths" if key == "mathematics" else label
    title = f"CBSE Class 12 {short} Chapterwise PYQs | Palladium"
    number = subject["unique"]
    chapters = subject["chapters"]
    by_year = Counter(p[1] for p in papers if p[0] == key)
    appearances = Counter()
    distinct = Counter()
    for item in questions:
        if item[1] == key:
            years = [papers[ref[0]][1] for ref in item[5]]
            appearances.update(years)
            distinct.update(set(years))
    canonical = BASE + "chapter-pdfs/" + key + "/"
    desc = (f"Download CBSE Class 12 {label} previous year questions for 2022–2026. "
            f"Browse {number:,} distinct questions in {len(chapters)} chapter and topic PDFs with year, set and paper codes.")
    crumbs = {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": 1, "name": "Palladium", "item": BASE.rsplit("cbse-pyqs/", 1)[0]},
        {"@type": "ListItem", "position": 2, "name": "Class 12 chapterwise PYQs", "item": BASE},
        {"@type": "ListItem", "position": 3, "name": label, "item": canonical},
    ]}
    def finder(**filters):
        return "../../index.html?" + escape(urlencode({"subject": key, **filters}), quote=True)
    entries = []
    for chapter in chapters:
        name = escape(chapter["title"])
        pdf = escape(Path(chapter["file"]).name, quote=True)
        counts = []
        for count, noun in [(chapter["unique"], "question"), (chapter["also"], "cross-reference")]:
            if count:
                counts.append(f"{count:,} {noun}" + ("s" if count != 1 else ""))
        qty = " · ".join(counts)
        entries.append(f'<div class="chapter"><div><a href="{pdf}">{name}</a><p class="counts">{qty} · '
                       f'<a href="{finder(chapter=chapter["id"])}">Find by source</a></p></div>'
                       f'<a class="pdf" href="{pdf}" aria-label="Open {name} PDF">PDF</a></div>')
    rows = [f'<tr><th scope="row"><a href="{finder(year=y)}">{y}</a></th><td>{by_year[y]}</td>'
            f'<td>{appearances[y]:,}</td><td>{distinct[y]:,}</td><td><a href="../../annual/{key}-{y}.pdf">Download PDF</a></td></tr>' for y in sorted(by_year, reverse=True)]
    cards = "\n".join(entries)
    year_rows = "\n".join(rows)
    return f'''<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="theme-color" content="#06162f">
<link rel="icon" type="image/svg+xml" href="../../../favicon.svg">
<title>{title}</title><meta name="description" content="{escape(desc, quote=True)}">
<link rel="canonical" href="{canonical}">
<link rel="stylesheet" href="../../../css/style.css?v=midnight-1"><link rel="stylesheet" href="../../pyqs.css?v=20261225-2"><link rel="stylesheet" href="../library.css?v=chapter-index-1">
<script type="application/ld+json">{json.dumps(crumbs, ensure_ascii=False)}</script>
</head><body class="midnight-theme pyq-page cbse-library">{header}
<main class="pyq-shell">
<nav class="book-crumbs" aria-label="Breadcrumb"><a href="../../../index.html">Palladium</a> / <a href="../../index.html">Class 12 chapterwise PYQs</a> / <span aria-current="page">{label}</span></nav>
<header class="pyq-hero"><div><p class="eyebrow">CBSE CLASS XII · ENGLISH MEDIUM · 2022–2026</p>
<h1>{short} <span>Chapterwise PYQs</span></h1><p class="intro">Download CBSE Class 12 {label} previous year questions, organised by chapter. Repeated questions appear once with every year, set, paper code and printed question number.</p></div>
<aside class="library-card"><p>DISTINCT QUESTIONS</p><strong>{number:,}</strong><span>{subject["appearances"]:,} appearances across {sum(by_year.values())} main and compartment papers</span><a href="{finder()}#lookup">Find a question by paper code or number</a></aside></header>
<section aria-labelledby="chapters"><div class="section-title"><h2 id="chapters">Chapter PDFs</h2></div><p>{NOTES[key]}</p><div class="chapters">
{cards}
</div></section>
<section class="year-index" aria-labelledby="years"><h2 id="years">Questions by examination year</h2>
<table><thead><tr><th scope="col">Year</th><th scope="col">Papers</th><th scope="col">Question appearances</th><th scope="col">Distinct within the year</th><th scope="col">Complete main paper</th></tr></thead><tbody>
{year_rows}
</tbody></table></section>
<footer class="pyq-footer"><p>Original question papers are credited to CBSE. Internal choices stay with the printed question. Editorial corrections are labelled in the PDFs.</p>
<a href="../../index.html">All CBSE Class 12 previous year questions</a></footer></main></body></html>
'''


def build(repo):
    library = repo / "cbse-pyqs"
    shelf = library / "chapter-pdfs"
    js = (shelf / "catalog-data.js").read_text(encoding="utf-8").strip()
    data = json.loads(js.removeprefix("window.CBSE_BOOKS=").removesuffix(";"))
    hub = (library / "index.html").read_text(encoding="utf-8")
    header = re.search(r'<header class="site-header">.*?</header>', hub, re.S).group()
    header = header.replace('href="../index.html"', 'href="../../../index.html"').replace(
        'href="../search.html"', 'href="../../../search.html"')
    header = header.replace('href="../exam-preparation/', 'href="../../../exam-preparation/')
    urls = [BASE, BASE + "annual/", BASE + "paper-archive.html", BASE + "chapter-pdfs/Index.pdf", BASE + "pdf/reviewed-examples.pdf"]
    urls.extend(BASE + "annual/" + p.name for p in sorted((library / "annual").glob("*.pdf")))
    for subject in data["subjects"]:
        folder = shelf / subject["id"]
        (folder / "index.html").write_text(subject_page(subject, data["papers"], data["questions"], header), encoding="utf-8")
        urls.append(BASE + "chapter-pdfs/" + subject["id"] + "/")
        for chapter in subject["chapters"]:
            if not (shelf / chapter["file"]).is_file():
                raise FileNotFoundError(chapter["file"])
            urls.append(BASE + "chapter-pdfs/" + chapter["file"])
    if len(urls) != len(set(urls)):
        raise ValueError("Duplicate chapter catalogue URLs")
    def write_map(path, locations):
        root = ET.Element("urlset", xmlns=NS)
        for location in locations:
            ET.SubElement(ET.SubElement(root, "url"), "loc").text = location
        ET.indent(root, space="  ")
        xml = '<?xml version="1.0" encoding="UTF-8"?>\n' + ET.tostring(root, encoding="unicode") + "\n"
        path.write_text(xml, encoding="utf-8")
    write_map(library / "sitemap.xml", urls)
    site_map = repo / "sitemap.xml"
    # Only this collection's block is regenerated on later catalogue builds.
    content = site_map.read_text(encoding="utf-8")
    first, last = "<!-- CBSE chapter library -->", "<!-- End CBSE chapter library -->"
    content = re.sub(r"  " + re.escape(first) + ".*?" + re.escape(last) + r"\s*\n", "", content, flags=re.S)
    existing = {e.text for e in ET.fromstring(content).iter(f"{{{NS}}}loc")}
    urls = [BASE.rsplit("cbse-pyqs/", 1)[0] + "exam-preparation/", *urls]
    additions = [f"  <url>\n    <loc>{escape(url)}</loc>\n  </url>\n" for url in urls if url not in existing]
    block = "  " + first + "\n" + "".join(additions) + "  " + last + "\n"
    site_map.write_text(content.replace("</urlset>", block + "</urlset>"), encoding="utf-8")


if __name__ == "__main__":
    build(Path(__file__).resolve().parents[2])
