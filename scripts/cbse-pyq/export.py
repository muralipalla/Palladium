"""Export source-linked English question drafts to the static site and LaTeX."""
import argparse
import concurrent.futures
import csv
import hashlib
import json
import re
import shutil
from collections import Counter
from pathlib import Path

import pymupdf as fitz
from PIL import Image
from curriculum import SUBJECTS, SOURCE
from metadata import paper_code

PREAMBLE = r'''\documentclass[11pt,a4paper]{article}
\usepackage[margin=18mm]{geometry}
\usepackage{fontspec}
\setmainfont{TeX Gyre Termes}
\usepackage{amsmath,amssymb,graphicx,textcomp,hyperref,needspace}
\hypersetup{colorlinks=true,urlcolor=blue}
\setlength{\parindent}{0pt}
\setlength{\parskip}{6pt}
\setlength{\emergencystretch}{3em}
'''


def clean(text):
    text=re.sub(r'[\x00-\x08\x0b\x0c\x0e-\x1f\x7f-\x9f]',lambda m:f'[unclear glyph U+{ord(m[0]):04X}]',text)
    return re.sub(r'[\u0900-\u097F\uE000-\uF8FF]', '[unclear glyph]', text).replace('\ufffd','[unclear glyph]')


def tex_escape(text):
    replacements={'\\':r'\textbackslash{}','{':r'\{','}':r'\}','$':r'\$','&':r'\&','#':r'\#','_':r'\_','%':r'\%','~':r'\textasciitilde{}','^':r'\textasciicircum{}',
                  '∫':r'\ensuremath{\int}','μ':r'\ensuremath{\mu}','µ':r'\ensuremath{\mu}','π':r'\ensuremath{\pi}','ε':r'\ensuremath{\epsilon}','θ':r'\ensuremath{\theta}',
                  'Ω':r'\ensuremath{\Omega}','λ':r'\ensuremath{\lambda}','α':r'\ensuremath{\alpha}','β':r'\ensuremath{\beta}','γ':r'\ensuremath{\gamma}','Δ':r'\ensuremath{\Delta}',
                  '∈':r'\ensuremath{\in}','∉':r'\ensuremath{\notin}','∑':r'\ensuremath{\sum}','√':r'\ensuremath{\surd}','∞':r'\ensuremath{\infty}','≤':r'\ensuremath{\leq}','≥':r'\ensuremath{\geq}','≠':r'\ensuremath{\neq}','→':r'\ensuremath{\rightarrow}','×':r'\ensuremath{\times}','−':'-','–':'--','—':'---'}
    replacements.update({'‘':'`','’':"'",'“':'``','”':"''",'…':r'\ldots{}','∪':r'\ensuremath{\cup}','∩':r'\ensuremath{\cap}','⊂':r'\ensuremath{\subset}','⊆':r'\ensuremath{\subseteq}', '∂':r'\ensuremath{\partial}','φ':r'\ensuremath{\phi}','ϕ':r'\ensuremath{\varphi}','δ':r'\ensuremath{\delta}','σ':r'\ensuremath{\sigma}','ρ':r'\ensuremath{\rho}','ω':r'\ensuremath{\omega}','ψ':r'\ensuremath{\psi}','τ':r'\ensuremath{\tau}','ν':r'\ensuremath{\nu}','ℝ':r'\ensuremath{\mathbb{R}}','ℤ':r'\ensuremath{\mathbb{Z}}','ℕ':r'\ensuremath{\mathbb{N}}'})
    for i,c in enumerate('₀₁₂₃₄₅₆₇₈₉'):
        replacements[c]=r'\textsubscript{'+str(i)+'}'
    # Unmapped OCR symbols are explicit review tokens, never silent missing glyphs.
    return ''.join(replacements.get(c,c if ord(c)<0x250 else r'\texttt{[U+'+f'{ord(c):04X}'+r']}\allowbreak{}') for c in clean(text))


def snapshot(page, rect, destination):
    if destination.exists():
        return
    clip=fitz.Rect(rect)&page.rect
    if clip.is_empty:
        raise ValueError(f'Empty snapshot rectangle {rect}')
    pix=page.get_pixmap(dpi=150,clip=clip,alpha=False)
    image=Image.frombytes('RGB',(pix.width,pix.height),pix.samples)
    # Indexed PNG retains the spatial information and gives compact source snapshots.
    image.quantize(colors=256).save(destination,optimize=True)


def export_paper(path, source_root, work, site, reviewed):
    paper=json.loads(path.read_text(encoding='utf-8'))
    doc=fitz.open(source_root/paper['sourceFile'])
    asset_dir=site/'assets'/paper['id']
    asset_dir.mkdir(parents=True,exist_ok=True)
    tex_dir=site/'latex'/'questions'
    tex_dir.mkdir(parents=True,exist_ok=True)
    questions=[]
    for draft in paper['questions']:
        identifier=f"{paper['id']}-q{draft['number']:02}"
        review=reviewed.get(identifier)
        parts=[]
        for i,part in enumerate(review.get('parts',draft['parts']) if review else draft['parts'],1):
            page=paper['pages'][part['page']-1]
            if page['language']!='english':
                raise ValueError(f'Non-English page in question {identifier}')
            geometry=hashlib.sha256(json.dumps(part,sort_keys=True).encode()).hexdigest()[:8]
            filename=f"q{draft['number']:02}-{i}-{geometry}.png"
            if part.get('replacementFile'):
                replacement=fitz.open(work/part['replacementFile'])
                snapshot(replacement[part['replacementPage']-1],part['rect'],asset_dir/filename)
                replacement.close()
            else:
                snapshot(doc[part['page']-1],part['rect'],asset_dir/filename)
            parts.append(dict(part,image=(Path('assets')/paper['id']/filename).as_posix()))
        figures=[]
        contexts=[]
        for part in draft.get('contextParts',[]):
            geometry=hashlib.sha256(json.dumps(part,sort_keys=True).encode()).hexdigest()[:8]
            filename=f"context-page{part['page']}-{geometry}.png"
            snapshot(doc[part['page']-1],part['rect'],asset_dir/filename)
            contexts.append(dict(part,image=(Path('assets')/paper['id']/filename).as_posix()))
        if review:
            for i,figure in enumerate(review.get('figures',[]),1):
                name=f"q{draft['number']:02}-figure-{i}.png"
                if figure.get('replacementFile'):
                    replacement=fitz.open(work/figure['replacementFile'])
                    snapshot(replacement[figure['replacementPage']-1],figure['rect'],asset_dir/name)
                    replacement.close()
                else:
                    snapshot(doc[figure['page']-1],figure['rect'],asset_dir/name)
                figures.append((Path('assets')/paper['id']/name).as_posix())
        body=review['bodyLatex'] if review else tex_escape(draft['extractedText'])
        if not review and paper['subject']=='chemistry':
            body=r'{\small\raggedright '+body+r'\par}'
        for i,figure in enumerate(figures,1):
            body=body.replace(f'FIGURE_{i}',figure)
        title=f"Year {paper['year']} | Paper {paper['paperCode']} | Question {draft['number']}"
        latex='\n% '+title+'\n'+r'\Needspace{12\baselineskip}\subsection*{'+tex_escape(title)+'}\n'
        latex+=r'\textit{'+tex_escape(paper['subjectName']+'; '+paper['exam']+'; English source pages '+', '.join(str(p['page']) for p in parts))+r'}\par'+'\n'
        if not review:
            latex+=r'\textbf{Review draft.} OCR text, equations, options, chapter placement and shared instructions require comparison with the English source snapshot.\par'+'\n'
        latex+=r'\textbf{'+('Original question transcription:' if review else 'OCR transcription draft (unverified):')+r'}\par'+'\n'+body+'\n\n'
        corrected=dict(review['corrected']) if review and review.get('corrected') else None
        if corrected:
            for i,figure in enumerate(figures,1):
                corrected['bodyLatex']=corrected['bodyLatex'].replace(f'FIGURE_{i}',figure)
        if corrected:
            latex+=r'\textbf{Edited version (adaptation):}\par'+'\n'+corrected['bodyLatex']+'\n\n'
            latex+=r'\textit{Editorial changes: }'+tex_escape(corrected['changes'])+'\n\n'
        if review:
            latex+=r'\textit{Review: }'+tex_escape(review['verification'])+'\n\n'
        for part in parts:
            if part.get('replacementUrl'):
                latex+=r'\textit{Source exception: damaged official page; English scan from }\url{'+part['replacementUrl']+r'}, PDF page '+str(part['replacementPage'])+r'.\par'+'\n'
        if contexts:
            latex+=r'\textit{Shared source instructions (context crop may include the preceding question):}\par'+'\n'
            for part in contexts:
                latex+=r'\begin{center}\includegraphics[width=\linewidth,height=0.6\textheight,keepaspectratio]{'+part['image']+r'}\end{center}'+'\n'
        latex+=r'\textit{English source snapshot:}\par'+'\n'
        for part in parts:
            latex+=r'\begin{center}\includegraphics[width=\linewidth,height=0.72\textheight,keepaspectratio]{'+part['image']+r'}\end{center}'+'\n'
        latex+=r'\par\smallskip\hrule\bigskip'+'\n'
        latex='\n'.join(line.rstrip() for line in latex.splitlines())+'\n'
        (tex_dir/(identifier+'.tex')).write_text(latex,encoding='utf-8')
        display=review['displayText'] if review else clean(draft['extractedText'])
        question=dict(id=identifier,subject=paper['subject'],year=paper['year'],exam=paper['exam'],paperCode=paper['paperCode'],codeStatus=paper['codeStatus'],number=draft['number'],
                      chapters=review['chapters'] if review else draft['chapters'],classification='checked' if review else draft['classification'],status='checked' if review else 'draft',
                      sourceUrl=paper['sourceUrl'],sourceMember=paper['sourceMember'],sourceSha256=paper['sha256'],parts=parts,figures=figures,
                      preview=re.sub(r'\s+',' ',display)[:370],displayText=display,latex=latex,
                      corrected=corrected,ocrDraftText=clean(draft['extractedText']) if review else None,contextParts=contexts,contextNote=draft.get('contextNote'),reviewNote=review['verification'] if review else draft['reviewNote'])
        questions.append(question)
    public=dict(id=paper['id'],subject=paper['subject'],year=paper['year'],exam=paper['exam'],paperCode=paper['paperCode'],codeStatus=paper['codeStatus'],
                questionCount=len(questions),expectedQuestionCount=paper['expectedQuestionCount'],sequenceComplete=paper['expectedQuestionCount']==len(questions),
                sourceUrl=paper['sourceUrl'],sourceMember=paper['sourceMember'],sourceFile=paper['sourceFile'],sha256=paper['sha256'],warnings=paper['warnings'])
    return public,questions


def write_book(path,title,questions,site):
    # Source references resolve when a document is compiled from the cbse-pyqs root.
    body=PREAMBLE+'\n\\begin{document}\n\\section*{'+tex_escape(title)+'}\n'
    body+=r'English questions only. Every question is labelled with year, paper code and question number. Drafts are unverified; the source snapshots remain the reference.\par'+'\n'
    body+='\n'.join(r'\input{latex/questions/'+q['id']+'.tex}' for q in questions)
    body+='\n\\end{document}\n'
    path.write_text(body,encoding='utf-8')


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--source-root',type=Path,required=True)
    parser.add_argument('--work',type=Path,required=True)
    parser.add_argument('--site',type=Path,required=True)
    parser.add_argument('--workers',type=int,default=4)
    args=parser.parse_args()
    reviewed=json.loads(Path(__file__).with_name('reviewed.json').read_text(encoding='utf-8'))
    paths=sorted((args.work/'papers').glob('*.json'))
    papers,questions=[],[]
    args.site.mkdir(parents=True,exist_ok=True)
    (args.site/'data').mkdir(exist_ok=True)
    (args.site/'latex').mkdir(exist_ok=True)
    with concurrent.futures.ProcessPoolExecutor(max_workers=args.workers) as pool:
        futures=[pool.submit(export_paper,p,args.source_root,args.work,args.site,reviewed) for p in paths]
        for n,future in enumerate(concurrent.futures.as_completed(futures),1):
            paper,items=future.result();papers.append(paper);questions.extend(items)
            if n%25==0 or n==len(paths):
                print(json.dumps(dict(papers=n,total=len(paths),questionSources=len(questions))),flush=True)
    questions.sort(key=lambda q:(q['subject'],-q['year'],q['exam']!='Main',q['paperCode'],q['number']))
    source_records=json.loads((args.source_root/'_Records/download_manifest.json').read_text(encoding='utf-8'))
    for subject in SUBJECTS:
        items=[q for q in questions if q['subject']==subject['id']]
        (args.site/'data'/(subject['id']+'.json')).write_text(json.dumps(dict(questions=items),ensure_ascii=False,separators=(',',':')),encoding='utf-8')
        write_book(args.site/'latex'/(subject['id']+'.tex'),f"CBSE Class XII {subject['name']} PYQs 2022-2026",items,args.site)
        chapter_dir=args.site/'latex'/subject['id'];chapter_dir.mkdir(exist_ok=True)
        for chapter in subject['chapters']:
            selected=[q for q in items if chapter['id'] in q['chapters']]
            if selected:
                write_book(chapter_dir/(chapter['id']+'.tex'),subject['name']+' - '+chapter['title'],selected,args.site)
        unassigned=[q for q in items if not q['chapters']]
        if unassigned:
            write_book(chapter_dir/'chapter-review-needed.tex',subject['name']+' - Chapter review needed',unassigned,args.site)
    manifest=dict(version=1,generated='2026-12-25',sourceFileCount=len(source_records),uniquePaperCount=len(papers),questionCount=len(questions),
                  checkedCount=sum(q['status']=='checked' for q in questions),draftCount=sum(q['status']=='draft' for q in questions),
                  unassignedCount=sum(not q['chapters'] for q in questions),latexPreamble=PREAMBLE,curriculumSource=SOURCE,
                  subjects=[{k:v for k,v in s.items() if k!='sourceSubject'} for s in SUBJECTS],papers=sorted(papers,key=lambda p:(p['subject'],-p['year'],p['paperCode'])))
    (args.site/'data/manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2),encoding='utf-8')
    (args.work/'export-summary.json').write_text(json.dumps({k:v for k,v in manifest.items() if k not in ['subjects','papers','latexPreamble']},indent=2),encoding='utf-8')
    write_book(args.site/'latex/reviewed-examples.tex','Checked CBSE question transcriptions',[q for q in questions if q['status']=='checked'],args.site)
    print(json.dumps({k:v for k,v in manifest.items() if k not in ['subjects','papers','latexPreamble']},indent=2),flush=True)


if __name__=='__main__':
    main()
