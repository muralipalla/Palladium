"""Copy only active deliverables; optional complete subject ZIPs for local use."""
import argparse
import csv
import json
import re
import shutil
import zipfile
from pathlib import Path


def copy_library(site,destination,*,include_latex=True):
    site=site.resolve();destination=destination.resolve();destination.mkdir(parents=True,exist_ok=True)
    manifest=json.loads((site/'data/manifest.json').read_text(encoding='utf-8'));questions=[];paths=set()
    for subject in manifest['subjects']:
        questions.extend(json.loads((site/'data'/(subject['id']+'.json')).read_text(encoding='utf-8'))['questions'])
    for q in questions:
        if include_latex:paths.add('latex/questions/'+q['id']+'.tex')
        paths.update(part['image'] for part in q['parts']+q.get('contextParts',[]));paths.update(q['figures'])
    if include_latex:
        paths.update(p.relative_to(site).as_posix() for p in (site/'latex').rglob('*.tex') if p.parent.name!='questions')
    source_has_chapters=(site/'chapter-pdfs/index.html').is_file()
    keep_existing_chapters=not source_has_chapters and (destination/'chapter-pdfs/index.html').is_file()
    if source_has_chapters:
        paths.update(p.relative_to(site).as_posix() for p in (site/'chapter-pdfs').rglob('*') if p.is_file())
        paths.update(p.relative_to(site).as_posix() for p in (site/'assets').glob('*/q*-english-boundary-*.png'))
        paths.update(['paper-archive.html','data/edition-source-corrections.js'])
        if (site/'sitemap.xml').is_file():paths.add('sitemap.xml')
    paths.update(p.relative_to(site).as_posix() for p in (site/'data').glob('*.json'))
    paths.update(['index.html','pyqs.js','pyqs.css','README.md','review-queue.csv','.gitignore'])
    if (site/'pdf/reviewed-examples.pdf').exists():paths.add('pdf/reviewed-examples.pdf')
    for relative in sorted(paths):
        source=site/relative;target=destination/relative
        if relative=='index.html' and keep_existing_chapters:target=destination/'paper-archive.html'
        if not source.is_file():raise FileNotFoundError(source)
        if not target.is_relative_to(destination):raise ValueError('Destination traversal')
        target.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(source,target)
    with (destination/'question-inventory.csv').open('w',encoding='utf-8-sig',newline='') as stream:
        writer=csv.writer(stream);writer.writerow(['question_id','subject','year','exam','paper_code','question_number','review_status','chapters','source_url','source_member','source_sha256'])
        for q in questions:writer.writerow([q['id'],q['subject'],q['year'],q['exam'],q['paperCode'],q['number'],q['status'],'; '.join(q['chapters']),q['sourceUrl'],q['sourceMember'],q['sourceSha256']])
    return manifest,questions


def zip_subjects(site,destination,manifest,questions):
    destination.mkdir(parents=True,exist_ok=True)
    for subject in manifest['subjects']:
        selected=[q for q in questions if q['subject']==subject['id']];paths=set()
        for q in selected:
            paths.add('latex/questions/'+q['id']+'.tex');paths.update(part['image'] for part in q['parts']+q.get('contextParts',[]));paths.update(q['figures'])
        paths.update(p.relative_to(site).as_posix() for p in (site/'latex'/subject['id']).glob('*.tex'))
        path=destination/('CBSE_XII_2022-2026_'+subject['id']+'.zip')
        with zipfile.ZipFile(path,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=1) as archive:
            archive.writestr('main.tex',(site/'latex'/(subject['id']+'.tex')).read_bytes())
            for relative in sorted(paths):archive.write(site/relative,relative)
            archive.writestr('README.txt','Compile main.tex with XeLaTeX from the extracted folder. Chapter documents are under latex/'+subject['id']+'. Source snapshots and question references are included. Most OCR transcriptions and chapter tags remain unverified drafts. See the website review status.\n')
        with zipfile.ZipFile(path,'r') as check:
            if check.testzip() is not None:raise ValueError('ZIP verification failed: '+str(path))
        print(json.dumps(dict(package=path.name,questions=len(selected),bytes=path.stat().st_size)),flush=True)


def prepare_site_links(repository,publish):
    source=(repository/'index.html').read_text(encoding='utf-8');home=(publish/'index.html').read_text(encoding='utf-8')
    for subject,card in [('physics','physics'),('chemistry','chemistry'),('mathematics','mathematics'),('english-core','english')]:
        link=re.search(r'          <a class="app-link" data-collection="pyqs" href="cbse-pyqs/\?subject='+subject+r'">.*?</a>',source,re.S)[0]
        pattern=r'(<article[^>]*\bid="'+card+r'"[^>]*>)(.*?)(</article>)'
        def insert(match):
            body=match[2];closing='        </nav>' if card!='english' else '        </div>'
            if 'data-collection="pyqs"' not in body:body=body.rsplit(closing,1)[0]+link+'\n'+closing+body.rsplit(closing,1)[1]
            return match[1]+body+match[3]
        home,count=re.subn(pattern,insert,home,flags=re.S);assert count==1
    (publish/'index.html').write_text(home,encoding='utf-8')
    source=(repository/'js/concept-catalog.js').read_text(encoding='utf-8');script=(publish/'js/concept-catalog.js').read_text(encoding='utf-8')
    helper=source[source.index('async function readPYQs(subject)'):source.index('export async function loadCatalog()')]
    if 'async function readPYQs' not in script:
        script=script.replace('export async function loadCatalog()',helper+'export async function loadCatalog()',1)
        anchor='collections.push(readCurriculum(entry.href, subject));'
        assert script.count(anchor)==1
        script=script.replace(anchor,anchor+'\n      } else if (role === "pyqs") {\n        collections.push(readPYQs(subject));',1)
    (publish/'js/concept-catalog.js').write_text(script,encoding='utf-8')
    path=publish/'sitemap.xml';sitemap=path.read_text(encoding='utf-8')
    if '/cbse-pyqs/' not in sitemap:sitemap=sitemap.replace('</urlset>','  <url>\n    <loc>https://muralipalla.github.io/Palladium/cbse-pyqs/</loc>\n  </url>\n</urlset>')
    path.write_text(sitemap,encoding='utf-8')
    if (publish/'cbse-pyqs/chapter-pdfs/catalog-data.js').is_file():
        from chapter_search_pages import build
        build(publish)
    page=publish/'cbse-pyqs/index.html'
    if (publish/'js/site-analytics.js').is_file():
        html=page.read_text(encoding='utf-8')
        if 'site-analytics.js' not in html:page.write_text(html.replace('</head>','  <script defer src="../js/site-analytics.js"></script>\n</head>'),encoding='utf-8')
    source_dir=repository/'scripts/cbse-pyq';target=publish/'scripts/cbse-pyq';target.mkdir(parents=True,exist_ok=True)
    for path in source_dir.iterdir():
        if path.is_file() and (path.suffix in ['.py','.ps1','.json','.md'] or path.name=='.gitignore'):shutil.copy2(path,target/path.name)


def main():
    p=argparse.ArgumentParser();p.add_argument('--site',type=Path,required=True);p.add_argument('--destination',type=Path,required=True);p.add_argument('--zip-directory',type=Path);p.add_argument('--publish-root',type=Path);p.add_argument('--repository',type=Path);args=p.parse_args();args.site=args.site.resolve()
    manifest,questions=copy_library(args.site,args.destination)
    if args.zip_directory:zip_subjects(args.site,args.zip_directory,manifest,questions)
    if args.publish_root:prepare_site_links(args.repository,args.publish_root)
    print(json.dumps(dict(destination=str(args.destination),questions=len(questions))),flush=True)


if __name__=='__main__':main()
