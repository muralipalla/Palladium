"""Resumeable local OCR for pages without a usable English text layer."""
import argparse
import concurrent.futures
import json
import time
from pathlib import Path

import numpy as np
import pymupdf as fitz
from PIL import Image
from rapidocr_onnxruntime import RapidOCR

from curriculum import SUBJECTS
from extract import english_score, questionize

ENGINE = None


def engine():
    global ENGINE
    if ENGINE is None:
        ENGINE = RapidOCR(intra_op_num_threads=1, inter_op_num_threads=1, use_cls=False, text_score=.45)
    return ENGINE


def process(path, source_root, work):
    paper = json.loads(path.read_text(encoding='utf-8'))
    queue = [p for p in paper['pages'] if p['language'] == 'ocr-needed']
    if not queue:
        return dict(id=paper['id'], pages=0, questions=len(paper['questions']))
    document = fitz.open(source_root / paper['sourceFile'])
    cache_dir = work / 'ocr-pages' / paper['id']
    cache_dir.mkdir(parents=True, exist_ok=True)
    recognized = 0
    for page in queue:
        cache = cache_dir / f"{page['number']:03}.json"
        if cache.exists():
            result = json.loads(cache.read_text(encoding='utf-8'))
        else:
            source_page = document[page['number'] - 1]
            scale = 130 / 72
            pix = source_page.get_pixmap(matrix=fitz.Matrix(scale, scale), alpha=False)
            image = Image.frombytes('RGB', (pix.width, pix.height), pix.samples)
            thumb = np.asarray(image.resize((64, 64)).convert('L'))
            if np.mean(thumb < 200) < .001:
                lines = []
            else:
                raw, elapsed = engine()(np.asarray(image), use_cls=False)
                lines = [dict(text=text, box=[min(p[0] for p in box) / scale, min(p[1] for p in box) / scale,
                                              max(p[0] for p in box) / scale, max(p[1] for p in box) / scale], score=float(score))
                         for box, text, score in (raw or [])]
            text = '\n'.join(l['text'] for l in lines)
            words, common, private = english_score(text)
            result = dict(lines=lines, commonWords=common, ocrWordCount=words,
                          language='english' if words >= 14 and common >= 5 else 'other-language-or-blank',
                          ocrEngine='RapidOCR ONNX local; equation text is not reliable LaTeX')
            cache.write_text(json.dumps(result, ensure_ascii=False), encoding='utf-8')
            recognized += 1
        page.update(result)
    subject = next(s for s in SUBJECTS if s['id'] == paper['subject'])
    paper['questions'], paper['warnings'] = questionize(paper['pages'], subject, paper['expectedQuestionCount'])
    paper['ocrStatus'] = 'local-text-ocr-completed-equations-require-math-ocr'
    path.write_text(json.dumps(paper, ensure_ascii=False), encoding='utf-8')
    return dict(id=paper['id'], pages=recognized, questions=len(paper['questions']))


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--source-root', type=Path, required=True)
    parser.add_argument('--work', type=Path, required=True)
    parser.add_argument('--workers', type=int, default=4)
    parser.add_argument('--limit', type=int)
    args = parser.parse_args()
    paths = sorted((args.work / 'papers').glob('*.json'))
    paths.sort(key=lambda p: sum(r['language']=='ocr-needed' for r in json.loads(p.read_text(encoding='utf-8'))['pages']), reverse=True)
    if args.limit:
        paths = paths[:args.limit]
    began = time.time()
    summaries = []
    with concurrent.futures.ProcessPoolExecutor(max_workers=args.workers) as pool:
        futures = {pool.submit(process, path, args.source_root, args.work): path for path in paths}
        for n, future in enumerate(concurrent.futures.as_completed(futures), 1):
            try:
                item = future.result()
            except Exception as error:
                item = dict(id=futures[future].stem, error=str(error))
            summaries.append(item)
            print(json.dumps(dict(done=n, total=len(paths), elapsedSeconds=round(time.time()-began), **item)), flush=True)
    (args.work / 'ocr-summary.json').write_text(json.dumps(summaries, indent=2), encoding='utf-8')


if __name__ == '__main__':
    main()
