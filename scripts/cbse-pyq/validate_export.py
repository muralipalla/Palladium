"""Audit completeness, provenance, language selection and exported source assets.

These checks do not establish mathematical or linguistic correctness of OCR.
"""
import argparse
import csv
import json
import re
from collections import Counter
from pathlib import Path

from PIL import Image, ImageStat


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--site',type=Path,required=True)
    parser.add_argument('--work',type=Path,required=True)
    args=parser.parse_args()
    manifest=json.loads((args.site/'data/manifest.json').read_text(encoding='utf-8'))
    questions=[]
    for subject in manifest['subjects']:
        questions.extend(json.loads((args.site/'data'/(subject['id']+'.json')).read_text(encoding='utf-8'))['questions'])
    errors=[];flags=[];seen=set();images=set();chapter_ids={s['id']:{c['id'] for c in s['chapters']} for s in manifest['subjects']}
    source_papers={p.stem:json.loads(p.read_text(encoding='utf-8')) for p in (args.work/'papers').glob('*.json')}
    by_paper=Counter()
    for q in questions:
        if q['id'] in seen:errors.append('Duplicate question ID: '+q['id'])
        seen.add(q['id']);pid=q['id'].rsplit('-q',1)[0];p=source_papers[pid];by_paper[pid]+=1
        if not q['paperCode'] or not 2022<=q['year']<=2026 or q['number']<1:errors.append('Missing reference: '+q['id'])
        if not set(q['chapters'])<=chapter_ids[q['subject']]:errors.append('Invalid chapter: '+q['id'])
        if re.search('[\u0900-\u097f\ue000-\uf8ff]',q['displayText']):errors.append('Non-English/unmapped text: '+q['id'])
        if q['status']=='draft':flags.append((q['id'],'transcription-and-technical-review',q['year'],q['paperCode'],q['number']))
        if not q['chapters']:flags.append((q['id'],'chapter-review',q['year'],q['paperCode'],q['number']))
        if not (args.site/'latex/questions'/(q['id']+'.tex')).is_file():errors.append('Missing LaTeX: '+q['id'])
        for part in q['parts']+q.get('contextParts',[]):
            page=p['pages'][part['page']-1];rect=part['rect']
            if rect[2]<=rect[0] or rect[3]<=rect[1]:errors.append('Empty crop: '+q['id'])
            if page['language']!='english':errors.append('Non-English page: '+q['id'])
            if not part.get('replacementFile'):
                if 'englishRegions' in page and not any(lo-.1<=rect[1] and rect[3]<=hi+.1 for lo,hi in page['englishRegions']):errors.append('Outside English region: '+q['id'])
                intrusions=[line for line in page['lines'] if (re.search('[\u0900-\u097f]',line['text']) or len(re.findall('[\ue000-\uefff]',line['text']))>=3) and line['box'][0]<rect[2] and line['box'][2]>rect[0] and line['box'][1]<rect[3] and line['box'][3]>rect[1]]
                if intrusions:flags.append((q['id'],'source-language-boundary-review',q['year'],q['paperCode'],q['number']))
            images.add(part['image'])
        images.update(q['figures'])
    for p in manifest['papers']:
        if by_paper[p['id']]!=p['expectedQuestionCount']:errors.append('Question sequence mismatch: '+p['id'])
    low_ink=[]
    for n,path in enumerate(sorted(images),1):
        try:
            with Image.open(args.site/path) as im:
                im.load()
                if min(im.size)<8:errors.append('Tiny image: '+path)
                if ImageStat.Stat(im.convert('L')).stddev[0]<2:low_ink.append(path)
        except Exception as e:errors.append('Image error: '+path+' '+str(e))
        if n%2000==0:print(f'Validated {n}/{len(images)} snapshots',flush=True)
    report=dict(questionCount=len(questions),uniquePaperCount=len(by_paper),allExpectedQuestionNumbersPresent=not any('sequence' in e.lower() for e in errors),checkedTranscriptions=sum(q['status']=='checked' for q in questions),reviewDrafts=sum(q['status']=='draft' for q in questions),chapterReviewNeeded=sum(not q['chapters'] for q in questions),sourceSnapshots=len(images),blankOrLowInkImages=low_ink,errors=errors,flagCounts=dict(Counter(row[1] for row in flags)),scope='Automated structural audit. Individually checked transcriptions have source and subject-specific review notes; the remaining drafts have not had a complete grammar or scientific review.')
    (args.site/'data/validation.json').write_text(json.dumps(report,indent=2),encoding='utf-8')
    with (args.site/'review-queue.csv').open('w',encoding='utf-8-sig',newline='') as stream:
        writer=csv.writer(stream);writer.writerow(['question_id','review_needed','year','paper_code','question_number']);writer.writerows(flags)
    print(json.dumps(report,indent=2),flush=True)
    if errors or low_ink:raise SystemExit(1)


if __name__=='__main__':
    main()
