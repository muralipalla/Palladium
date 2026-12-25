"""Retain shared assertion/reason instructions with each dependent question."""
import argparse
import json
import re
from pathlib import Path


def main():
    parser=argparse.ArgumentParser();parser.add_argument('--work',type=Path,required=True);args=parser.parse_args()
    count=0
    for path in (args.work/'papers').glob('*.json'):
        paper=json.loads(path.read_text(encoding='utf-8'))
        # Visually inspected white prelude before Q13; not a continuation of Q12.
        if paper['id']=='2024-compartment-042-c502afa1f474':
            q=next(q for q in paper['questions'] if q['number']==12)
            q['parts']=[part for part in q['parts'] if part['page']!=11]
            q['extractedText']=q['extractedText'].split('Assertion (A) : The current density')[0].rstrip()
            q['omittedBlankPrelude']='PDF page 11 crop above Q13 was visually checked as blank and omitted.'
        prior=[]
        for q in paper['questions']:
            q.pop('contextParts',None);q.pop('contextNote',None)
            value=q['extractedText']
            if re.search(r'assertion',value,re.I) and re.search(r'reason',value,re.I):
                own_instructions=bool(re.search(r'both.{0,60}(?:assertion|\(A\)).{0,100}(?:true|correct explanation)',value,re.I|re.S))
                if not own_instructions:
                    candidates=[p for p in prior[-8:] if re.search(r'both.{0,60}(?:assertion|\(A\)).{0,100}(?:true|correct explanation)',p['extractedText'],re.I|re.S)]
                    if candidates:
                        source=candidates[-1];parts=[];found=False
                        for part in source['parts']:
                            page=paper['pages'][part['page']-1]
                            lines=[line for line in page['lines'] if part['rect'][1]<=line['box'][1]<part['rect'][3]]
                            starts=[line['box'][1] for line in lines if re.search(r'questions?.*(?:assertion|reason)|two statements|statements are given|(?:following|these) questions|(?:for|in) questions?\s*(?:no|number|\d)',line['text'],re.I)]
                            if starts:found=True
                            if found:
                                new=dict(part,rect=list(part['rect']))
                                if starts:new['rect'][1]=max(part['rect'][1],min(starts)-4)
                                parts.append(new)
                        if not parts:parts=[dict(part,rect=list(part['rect'])) for part in source['parts']]
                        q['contextParts']=parts;q['contextNote']='Shared assertion/reason instructions from the preceding source block. The snapshot may also include the preceding question. Context boundaries remain a review draft.';count+=1
            prior.append(q)
        path.write_text(json.dumps(paper,ensure_ascii=False),encoding='utf-8')
    print(json.dumps(dict(questionsWithSharedInstructions=count)),flush=True)


if __name__=='__main__':main()
