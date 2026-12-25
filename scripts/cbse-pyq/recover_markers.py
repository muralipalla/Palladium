"""Recover printed number labels that OCR omitted a full stop from.

Only labels between adjacent known questions, close to the question-number
margin, are considered. These remain boundary-review drafts.
"""
import argparse
import json
import re
import statistics
from pathlib import Path
from curriculum import SUBJECTS
from extract import questionize

parser=argparse.ArgumentParser()
parser.add_argument('--work',type=Path,required=True)
args=parser.parse_args()
recoveries=[]
for path in sorted((args.work/'papers').glob('*.json')):
    paper=json.loads(path.read_text(encoding='utf-8'))
    expected=paper['expectedQuestionCount']
    if not expected or len(paper['questions'])==expected:
        continue
    by_number={q['number']:q for q in paper['questions']}
    left=statistics.median(part['rect'][0]+4 for q in paper['questions'] for part in q['parts'][:1])
    changed=False
    for n in sorted(set(range(1,expected+1))-set(by_number)):
        earlier=[q for q in paper['questions'] if q['number']<n]
        later=[q for q in paper['questions'] if q['number']>n]
        begin=earlier[-1]['parts'][0] if earlier else dict(page=1,rect=[0,0,0,0])
        end=later[0]['parts'][0] if later else dict(page=len(paper['pages'])+1,rect=[0,0,0,0])
        found=[]
        for page in paper['pages']:
            if page['language']!='english' or not begin['page']<=page['number']<=end['page']:
                continue
            for line in page['lines']:
                x,y,x1,y1=line['box']
                if abs(x-left)>page['width']*.035:
                    continue
                if page['number']==begin['page'] and y<=begin['rect'][1]+5:
                    continue
                if page['number']==end['page'] and y>=end['rect'][1]+5:
                    continue
                token=re.match(r'^\s*([0-9IlO]{1,2})(?:\s*[,.)]?\s*$|\s+[A-Z(])',line['text'])
                if token and int(token[1].translate(str.maketrans({'I':'1','l':'1','O':'0'})))==n:
                    found.append((abs(x-left),page['number'],x,y,line['text']))
        if found:
            _,page_number,x,y,original=min(found)
            paper['pages'][page_number-1].setdefault('boundaryOverrides',[]).append(dict(number=n,x=x,y=y))
            recoveries.append(dict(paper=paper['id'],number=n,page=page_number,text=original,method='Printed number label, punctuation omitted by OCR; boundary remains a review draft'))
            changed=True
    if changed:
        subject=next(s for s in SUBJECTS if s['id']==paper['subject'])
        paper['questions'],paper['warnings']=questionize(paper['pages'],subject,expected)
        path.write_text(json.dumps(paper,ensure_ascii=False),encoding='utf-8')
(args.work/'recovered-boundaries.json').write_text(json.dumps(recoveries,indent=2),encoding='utf-8')
print(json.dumps(dict(recovered=len(recoveries),examples=recoveries[:12]),indent=2),flush=True)
