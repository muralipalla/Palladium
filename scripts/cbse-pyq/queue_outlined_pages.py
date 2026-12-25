"""Find English pages drawn as vector outlines instead of PDF text/images."""
import argparse
import json
from pathlib import Path
import pymupdf as fitz

parser=argparse.ArgumentParser()
parser.add_argument('--work',type=Path,required=True)
parser.add_argument('--source-root',type=Path,required=True)
args=parser.parse_args()
queued=[]
for path in (args.work/'papers').glob('*.json'):
    paper=json.loads(path.read_text(encoding='utf-8'))
    unknown=[p for p in paper['pages'] if p['language'] in ['blank-or-no-english','language-review']]
    if not unknown:
        continue
    doc=fitz.open(args.source_root/paper['sourceFile'])
    changed=False
    for page in unknown:
        if len(doc[page['number']-1].get_drawings())>10:
            page['language']='ocr-needed'
            page['ocrReason']='Page content is vector outlines without a usable text layer.'
            queued.append((paper['id'],page['number']))
            changed=True
    if changed:
        path.write_text(json.dumps(paper,ensure_ascii=False),encoding='utf-8')
print(json.dumps(dict(queuedPages=len(queued),pages=queued)),flush=True)
