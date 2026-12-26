"""Install the Class XII library with the Palladium theme and local Home links."""
import argparse
import json
import os
from html import escape
from pathlib import Path
import re
import shutil
from urllib.parse import quote

from package import copy_library, zip_subjects


def install_navigation(destination, repository):
    theme = destination / 'site-theme'
    theme.mkdir(exist_ok=True)
    remote = 'https://muralipalla.github.io/Palladium/'
    local_css = (repository / 'css/style.css').is_file() and (repository / 'css/midnight.css').is_file()
    for name in ['style.css', 'midnight.css']:
        if local_css:
            shutil.copy2(repository / 'css' / name, theme / name)
    (theme / 'file-links.js').write_text(
        "if (location.protocol === 'file:') {\n"
        "  for (const link of document.querySelectorAll('a[data-file-href]')) {\n"
        "    link.href = link.dataset.fileHref;\n  }\n}\n", encoding='utf-8')
    subject_indexes = sorted((destination / 'chapter-pdfs').glob('*/index.html'))
    pages = [destination / name for name in ['index.html', 'chapter-pdfs/index.html', 'paper-archive.html', 'annual/index.html']]
    for page in pages + subject_indexes:
        if not page.exists():
            continue
        depth = len(page.parent.relative_to(destination).parts)
        prefix = '../' * (depth + 1)
        assets = '../' * depth + 'site-theme/'
        html = page.read_text(encoding='utf-8')
        if page.name == 'paper-archive.html':
            html = html.replace('<html lang="en">', '<html lang="en" data-local-suggestions="yes">')
        for subject_page in [*subject_indexes, destination/'annual/index.html']:
            route = Path(os.path.relpath(subject_page.parent, page.parent)).as_posix() + '/'
            html = html.replace('href="' + route + '"', 'href="' + route + 'index.html"')
        html = html.replace('data-originals="no"', 'data-originals="yes"')
        style_base = assets if (theme/'style.css').is_file() else remote+'css/'
        html = html.replace('href="' + prefix + 'css/style.css', 'href="' + style_base + 'style.css')
        html = html.replace('>CBSE archive</a>', '>Original papers</a>').replace(
            'href="https://www.cbse.gov.in/cbsenew/question-paper.html">Original papers',
            'href="' + prefix + 'START_HERE.html">Original papers')
        html = re.sub(r'\s*<script\b[^>]*src="[^"]*site-analytics\.js"[^>]*>\s*</script>', '', html)
        for filename in ['index.html', 'search.html', 'exam-preparation/index.html']:
            if filename.startswith('exam-preparation/'):
                html = html.replace('href="' + prefix + 'exam-preparation/"', 'href="' + prefix + filename + '"')
            target = repository / filename
            try:
                relative = Path(os.path.relpath(target, page.parent)).as_posix()
                offline = quote(relative, safe='/.')
            except ValueError:
                offline = target.as_uri()
            if not target.is_file():
                offline = remote + filename
            html = html.replace('href="' + prefix + filename + '"',
                                'href="' + prefix + 'Palladium/' + filename +
                                '" data-file-href="' + escape(offline, quote=True) + '"')
        if 'file-links.js' not in html:
            html = html.replace('</head>', '<script defer src="' + assets + 'file-links.js"></script>\n</head>')
        page.write_text(html, encoding='utf-8')


def main():
    parser = argparse.ArgumentParser()
    for option in ['site', 'source-root', 'work', 'python']:
        parser.add_argument('--' + option, type=Path, required=True)
    parser.add_argument('--repository', type=Path, help='Palladium website checkout')
    args = parser.parse_args()
    site = args.site.resolve()
    source_root = args.source_root.resolve()
    repository = (args.repository or (site.parent if (site.parent/'css/style.css').is_file()
                                      else Path(__file__).resolve().parents[2])).resolve()
    audit = json.loads((site / 'data/validation.json').read_text(encoding='utf-8'))
    manifest = json.loads((site / 'data/manifest.json').read_text(encoding='utf-8'))
    assert not audit['errors'] and not audit['blankOrLowInkImages']
    assert audit['checkedTranscriptions'] == manifest['checkedCount']
    assert audit['chapterReviewNeeded'] == manifest['unassignedCount']

    destination = source_root / 'CBSE_PYQs'
    chapter_edition = any((folder / 'chapter-pdfs/index.html').is_file() for folder in (site, destination))
    manifest, questions = copy_library(site, destination, include_latex=not chapter_edition)
    install_navigation(destination, repository)
    if not chapter_edition:
        zip_subjects(site, source_root / '_LaTeX_Packages', manifest, questions)

    records = source_root / '_Records/QuestionConversion'
    records.mkdir(parents=True, exist_ok=True)
    shutil.copytree(args.work / 'papers', records / 'papers', dirs_exist_ok=True)
    for name in ['validation.json', 'manifest.json']:
        shutil.copy2(destination / 'data' / name, records / name)
    scripts = Path(__file__).parent
    target = records / 'scripts'
    target.mkdir(exist_ok=True)
    for path in scripts.iterdir():
        if path.is_file() and (path.suffix in ['.py', '.ps1', '.json', '.md'] or path.name == '.gitignore'):
            shutil.copy2(path, target / path.name)
    repair = source_root / '_Records/SourceRepairs'
    repair.mkdir(parents=True, exist_ok=True)
    shutil.copy2(args.work / 'source-replacements/math-2023-65-2-2-byjus.pdf',
                 repair / '2023_Mathematics_65-2-2_English_replacement.pdf')

    shutil.copy2(scripts / 'serve_library.py', source_root / '_Records/serve-library.py')
    (source_root / '_Records/palladium-site.txt').write_text(str(repository), encoding='utf-8')
    launcher = (scripts / 'start-library.ps1').read_text(encoding='utf-8-sig')
    launcher = launcher.replace('PYTHON_PATH', str(args.python).replace("'", "''"))
    if not chapter_edition:
        launcher = launcher.replace('/CBSE_PYQs/chapter-pdfs/', '/CBSE_PYQs/')
        launcher = launcher.replace(r'CBSE_PYQs\chapter-pdfs\index.html', r'CBSE_PYQs\index.html')
    (source_root / 'Start-CBSE-PYQs.ps1').write_text(launcher, encoding='utf-8-sig')
    (source_root / 'Start-CBSE-PYQs.cmd').write_text(
        '@echo off\npowershell.exe -NoProfile -File "%~dp0Start-CBSE-PYQs.ps1"\nif errorlevel 1 pause\n',
        encoding='utf-8')
    start = source_root / 'START_HERE.html'
    html = start.read_text(encoding='utf-8')
    if chapter_edition:
        box = ('<section id="converted-pyqs"><h2>Chapter-wise CBSE question PDFs</h2>'
               '<p><a href="CBSE_PYQs/chapter-pdfs/index.html">Open the chapter library</a> · '
               '<a href="CBSE_PYQs/chapter-pdfs/Index.pdf">Open the printable PDF index</a></p></section>')
    else:
        box = ('<section id="converted-pyqs"><h2>CBSE question papers</h2>'
               '<p><a href="CBSE_PYQs/index.html">Open the paper archive</a> · '
               '<a href="_LaTeX_Packages/">Subject packages</a> · '
               '<a href="CBSE_PYQs/pdf/reviewed-examples.pdf">Checked examples PDF</a> · '
               '<a href="CBSE_PYQs/review-queue.csv">Review queue</a></p></section>')
    if 'id="converted-pyqs"' in html:
        html = re.sub(r'<section id="converted-pyqs"[^>]*>.*?</section>', lambda _: box, html, count=1, flags=re.S)
    else:
        html = re.sub(r'(<body\b[^>]*>)', lambda m: m[1] + box, html, count=1, flags=re.I)
    start.write_text(html, encoding='utf-8')
    print(json.dumps(dict(installed=str(destination), questionCount=len(questions),
                          checked=manifest['checkedCount'], drafts=manifest['draftCount'])), flush=True)


if __name__ == '__main__':
    main()
