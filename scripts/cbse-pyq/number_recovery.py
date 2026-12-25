"""Second OCR pass over only the question-number margin, with source geometry."""
import argparse
import hashlib
import json
import re
import statistics
from pathlib import Path
import pymupdf as fitz
from curriculum import SUBJECTS
from extract import questionize

parser=argparse.ArgumentParser()
parser.add_argument('--work',type=Path,required=True)
parser.add_argument('--source-root',type=Path,required=True)
parser.add_argument('--merge',action='store_true')
args=parser.parse_args()
folder=args.work/'number-recovery';folder.mkdir(exist_ok=True)
queue=[];recovered=[]
for path in sorted((args.work/'papers').glob('*.json')):
    paper=json.loads(path.read_text(encoding='utf-8'))
    expected=paper['expectedQuestionCount']
    if not expected or len(paper['questions'])==expected:
        continue
    missing=sorted(set(range(1,expected+1))-{q['number'] for q in paper['questions']})
    left=statistics.median(q['parts'][0]['rect'][0]+4 for q in paper['questions'])
    document=None
    changed=False
    for n in missing:
        previous=[q for q in paper['questions'] if q['number']<n]
        following=[q for q in paper['questions'] if q['number']>n]
        first=previous[-1]['parts'][0] if previous else dict(page=1,rect=[0,0,0,0])
        last=following[0]['parts'][0] if following else dict(page=len(paper['pages']),rect=[0,paper['pages'][-1]['height'],0,0])
        choices=[]
        for page in paper['pages']:
            if page['language']!='english' or not first['page']<=page['number']<=last['page']:
                continue
            top=first['rect'][1]+18 if page['number']==first['page'] else page['height']*.04
            bottom=last['rect'][1]-1 if page['number']==last['page'] else page['height']*.90
            if bottom-top<10:
                continue
            geometry=hashlib.sha256(f'{top:.3f}:{bottom:.3f}:{left:.3f}'.encode()).hexdigest()[:7]
            token=f"{paper['id']}-q{n:02}-p{page['number']:02}-{geometry}"
            output=folder/(token+'.json')
            image=folder/(token+'.png')
            scale=2.7
            if not args.merge:
                if document is None:
                    document=fitz.open(args.source_root/paper['sourceFile'])
                if not image.exists():
                    document[page['number']-1].get_pixmap(matrix=fitz.Matrix(scale,scale),clip=fitz.Rect(0,top,left+19,bottom),alpha=False).save(image)
                queue.append(dict(image=str(image),output=str(output),page=page['number'],scale=scale,originX=0,originY=top))
            elif output.exists():
                data=json.loads(output.read_text(encoding='utf-8-sig'))
                for line in data['lines']:
                    label=re.match(r'^\s*([0-9IlO]{1,2})[.,):]?\s*$',line['text'])
                    if label and int(label[1].translate(str.maketrans({'I':'1','l':'1','O':'0'})))==n:
                        choices.append((abs(line['box'][0]-left),page['number'],line))
        if args.merge and choices:
            _,page_number,line=min(choices,key=lambda x:x[0])
            paper['pages'][page_number-1].setdefault('boundaryOverrides',[]).append(dict(number=n,x=line['box'][0],y=line['box'][1]))
            recovered.append(dict(paper=paper['id'],number=n,page=page_number,text=line['text'],box=line['box']))
            changed=True
    if changed:
        subject=next(s for s in SUBJECTS if s['id']==paper['subject'])
        paper['questions'],paper['warnings']=questionize(paper['pages'],subject,expected)
        path.write_text(json.dumps(paper,ensure_ascii=False),encoding='utf-8')
if args.merge:
    (args.work/'number-recovery-results.json').write_text(json.dumps(recovered,indent=2),encoding='utf-8')
    print(json.dumps(dict(recovered=len(recovered),results=recovered),indent=2),flush=True)
else:
    (args.work/'number-recovery-queue.json').write_text(json.dumps(queue),encoding='utf-8')
    print(json.dumps(dict(strips=len(queue))),flush=True)
