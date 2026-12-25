"""Refresh suggested tags without changing source boundaries or repairs."""
import argparse
import json
from collections import Counter
from pathlib import Path
from curriculum import SUBJECTS,classify


def main():
    p=argparse.ArgumentParser();p.add_argument('--work',type=Path,required=True);args=p.parse_args();counts=Counter()
    for file in (args.work/'papers').glob('*.json'):
        paper=json.loads(file.read_text(encoding='utf-8'));subject=next(s for s in SUBJECTS if s['id']==paper['subject'])
        for q in paper['questions']:
            q.update(classify(subject,q['extractedText']));counts['questions']+=1;counts['unassigned']+=not q['chapters']
        file.write_text(json.dumps(paper,ensure_ascii=False),encoding='utf-8')
    print(json.dumps(dict(counts)),flush=True)


if __name__=='__main__':main()
