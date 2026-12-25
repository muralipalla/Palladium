import argparse
import json
import re
from collections import Counter
from pathlib import Path
from curriculum import SUBJECTS
from extract import questionize,english_score
from metadata import paper_code
from english_regions import apply_selection

parser=argparse.ArgumentParser()
parser.add_argument('--work',type=Path,required=True)
args=parser.parse_args()
stats=[]
for path in sorted((args.work/'papers').glob('*.json')):
    paper=json.loads(path.read_text(encoding='utf-8'))
    subject=next(s for s in SUBJECTS if s['id']==paper['subject'])
    header='\n'.join(l['text'] for page in paper['pages'][:3] for l in page['lines'])
    total=re.search(r'(?:contains|comprises|has)\s*(\d+)\s*questions',header,re.I)
    if total:
        paper['expectedQuestionCount']=int(total[1])
    for page in paper['pages']:
        value='\n'.join(l['text'] for l in page['lines'])
        words,common,private=english_score(value)
        page['privateFraction']=round(private,3)
        english = (words>=15 and common>=8 and private<.4) or (words>=10 and common>=4 and private<.15)
        page['language'] = 'english' if english else 'other-language' if private>=.15 else 'other-language-or-blank'
    apply_selection(paper)
    paper['questions'],paper['warnings']=questionize(paper['pages'],subject,paper['expectedQuestionCount'])
    paper['paperCode'],paper['codeStatus']=paper_code(paper)
    path.write_text(json.dumps(paper,ensure_ascii=False),encoding='utf-8')
    stats.append(dict(id=paper['id'],paperCode=paper['paperCode'],codeStatus=paper['codeStatus'],questions=len(paper['questions']),
                      expected=paper['expectedQuestionCount'],warnings=paper['warnings']))
(args.work/'boundary-review.json').write_text(json.dumps(stats,indent=2),encoding='utf-8')
print(json.dumps(dict(papers=len(stats),questions=sum(p['questions'] for p in stats),complete=sum(p['expected']==p['questions'] for p in stats),
                      noQuestions=[p for p in stats if not p['questions']],codeStatus=dict(Counter(p['codeStatus'] for p in stats)),
                      remaining=[p for p in stats if p['warnings']][:12]),indent=2),flush=True)
