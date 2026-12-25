"""Normalize an inspected PDF font's blank separator, retaining raw extraction."""
import argparse
import json
from pathlib import Path
from curriculum import SUBJECTS,classify

PAPERS=['2024-main-041-8468493316ce','2024-main-041-a818920f688f','2024-main-041-c6330bd1c028']


def main():
    parser=argparse.ArgumentParser();parser.add_argument('--work',type=Path,required=True);args=parser.parse_args();total=0
    for identifier in PAPERS:
        path=args.work/'papers'/(identifier+'.json');paper=json.loads(path.read_text(encoding='utf-8'))
        subject=next(s for s in SUBJECTS if s['id']==paper['subject'])
        for page in paper['pages']:
            for line in page['lines']:
                if '\x01' in line['text']:
                    line.setdefault('rawText',line['text']);line['text']=line['text'].replace('\x01',' ')
        for q in paper['questions']:
            if '\x01' in q['extractedText']:
                total+=q['extractedText'].count('\x01');q.setdefault('rawExtractedText',q['extractedText']);q['extractedText']=q['extractedText'].replace('\x01',' ')
            q.update(classify(subject,q['extractedText']))
        paper['encodingRepairs']=[dict(codepoint='U+0001',replacement='space',note='The embedded font uses this narrow blank separator between words and mathematical tokens. Raw glyph boxes and the rendered English source were inspected, including paper c6330bd1c028 Q7. Raw text is retained; original PDFs are untouched.')]
        path.write_text(json.dumps(paper,ensure_ascii=False),encoding='utf-8')
    print(json.dumps(dict(blankFontSeparatorsNormalized=total)),flush=True)


if __name__=='__main__':main()
