"""Batch Windows OCR locally, retaining page-level checkpoints for resumption."""
import argparse
import concurrent.futures
import json
import os
import re
import subprocess
import time
from pathlib import Path

import pymupdf as fitz
from PIL import Image
from curriculum import SUBJECTS
from extract import english_score, questionize


def prepare(path, source_root, work):
    paper = json.loads(path.read_text(encoding='utf-8'))
    pending = [p for p in paper['pages'] if p['language']=='ocr-needed']
    if not pending:
        return []
    source = fitz.open(source_root/paper['sourceFile'])
    image_dir = work/'ocr-input'/paper['id']
    output_dir = work/'windows-ocr-pages'/paper['id']
    image_dir.mkdir(parents=True, exist_ok=True)
    output_dir.mkdir(parents=True, exist_ok=True)
    queue = []
    for page in pending:
        image_path = image_dir/f"{page['number']:03}.jpg"
        output_path = output_dir/f"{page['number']:03}.json"
        if not image_path.exists() and not output_path.exists():
            pix = source[page['number']-1].get_pixmap(dpi=130, alpha=False)
            image = Image.frombytes('RGB', (pix.width,pix.height),pix.samples).convert('L')
            image.save(image_path, quality=90)
        queue.append(dict(image=str(image_path), output=str(output_path), page=page['number'], scale=130/72))
    return queue


def run_worker(queue_path, script):
    command = [r'C:\Windows\System32\WindowsPowerShell\v1.0\powershell.exe', '-NoProfile', '-File', str(script), '-QueuePath', str(queue_path)]
    with subprocess.Popen(command, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True,
                          creationflags=subprocess.CREATE_NO_WINDOW) as process:
        for line in process.stdout:
            print(f'{queue_path.stem}: {line.strip()}', flush=True)
        if process.wait():
            raise RuntimeError(f'OCR worker {queue_path.stem} failed with {process.returncode}')


def merge(path, work):
    paper = json.loads(path.read_text(encoding='utf-8'))
    changed = 0
    for page in paper['pages']:
        cache = work/'windows-ocr-pages'/paper['id']/f"{page['number']:03}.json"
        if cache.exists():
            result = json.loads(cache.read_text(encoding='utf-8-sig'))
            text = '\n'.join(l['text'] for l in result['lines'])
            words, common, private = english_score(text)
            result.update(commonWords=common, ocrWordCount=words,
                          language='english' if words>=14 and common>=5 else 'other-language-or-blank')
            page.update(result)
            changed += 1
    if changed:
        header = '\n'.join(l['text'] for p in paper['pages'][:3] for l in p['lines'])
        match = re.search(r'(?:contains|comprises)\s+(\d+)\s+(?:questions|printed questions)', header, re.I)
        if match:
            paper['expectedQuestionCount'] = int(match[1])
        subject = next(s for s in SUBJECTS if s['id']==paper['subject'])
        paper['questions'], paper['warnings'] = questionize(paper['pages'],subject,paper['expectedQuestionCount'])
        paper['ocrStatus']='local-text-ocr-completed-equations-require-math-ocr'
        path.write_text(json.dumps(paper,ensure_ascii=False),encoding='utf-8')
    return dict(id=paper['id'], recognizedPages=changed, questions=len(paper['questions']), expected=paper['expectedQuestionCount'], warnings=paper['warnings'])


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--source-root',type=Path,required=True)
    parser.add_argument('--work',type=Path,required=True)
    parser.add_argument('--workers',type=int,default=4)
    parser.add_argument('--merge-only',action='store_true')
    args=parser.parse_args()
    paths=sorted((args.work/'papers').glob('*.json'))
    if not args.merge_only:
        queue=[]
        with concurrent.futures.ProcessPoolExecutor(max_workers=4) as pool:
            futures=[pool.submit(prepare,p,args.source_root,args.work) for p in paths]
            for n,future in enumerate(concurrent.futures.as_completed(futures),1):
                queue.extend(future.result())
                if n%50==0:
                    print(f'Prepared {n}/{len(paths)} papers; {len(queue)} OCR pages',flush=True)
        print(f'Starting built-in English OCR for {len(queue)} pages.',flush=True)
        queue_paths=[]
        for n in range(args.workers):
            path=args.work/f'windows-queue-{n+1}.json'
            path.write_text(json.dumps(queue[n::args.workers]),encoding='utf-8')
            queue_paths.append(path)
        script=Path(__file__).with_name('windows-ocr.ps1')
        with concurrent.futures.ThreadPoolExecutor(max_workers=args.workers) as pool:
            list(pool.map(lambda p:run_worker(p,script),queue_paths))
    summaries=[merge(path,args.work) for path in paths]
    (args.work/'windows-ocr-summary.json').write_text(json.dumps(summaries,indent=2),encoding='utf-8')
    print(json.dumps(dict(papers=len(summaries),questions=sum(r['questions'] for r in summaries),
                          recognizedPages=sum(r['recognizedPages'] for r in summaries),
                          completePrintedSequences=sum(r['expected']==r['questions'] for r in summaries))),flush=True)


if __name__=='__main__':
    main()
