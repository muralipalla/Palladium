"""Source-backed question extraction. Output stays a review draft until checked.

No OCR output is labelled an exact transcription. Images retain the source
question, and every crop records its PDF page and rectangle in PDF points.
"""
import argparse
import concurrent.futures
import hashlib
import json
import os
import re
import statistics
from pathlib import Path

import pymupdf as fitz
from curriculum import SUBJECTS, SOURCE, classify

COMMON = set('the of a an is are in on to for from with and or at this that which what when where how be as by its it if find determine calculate evaluate prove write read given following answer question questions'.split())


def english_score(text):
    words = re.findall(r'[A-Za-z]{2,}', text.lower())
    common = sum(w in COMMON for w in words)
    private = sum('\ue000' <= c <= '\uefff' or '\u0900' <= c <= '\u097f' for c in text)
    latin = sum(c.isascii() and c.isalpha() for c in text)
    return len(words), common, private / max(1, private + latin)


def native_lines(page):
    return [dict(text=''.join(s['text'] for s in line['spans']).strip(), box=list(line['bbox']))
            for block in page.get_text('dict')['blocks'] if 'lines' in block for line in block['lines']]


def starts(lines, width, height):
    candidates = []
    instruction_lines = [l for l in lines if re.search(r'general\s+instructions', l['text'], re.I)]
    section_lines = [l for l in lines if re.match(r'^\s*SECTION\s*[-–:]?\s*[A-E]\s*$', l['text'], re.I)]
    body_top = min((l['box'][1] for l in section_lines), default=0) if instruction_lines else 0
    if instruction_lines and not section_lines:
        return []
    for line in lines:
        match = re.match(r'^\s*([0-9IlO]{1,2})\s*[.)](?!\d)', line['text'])
        x0, y0, x1, y1 = line['box']
        if match and width*.02 < x0 < width * .19 and max(height * .035, body_top) < y0 < height * .90:
            number = int(match[1].translate(str.maketrans({'I':'1','l':'1','O':'0'})))
            if 1 <= number <= 40:
                candidates.append(dict(number=number, y=y0, x=x0))
    return sorted(candidates, key=lambda r: (r['y'], r['x']))


def questionize(pages, subject, expected):
    current = None
    questions = []
    warnings = []
    eligible = []
    for page in pages:
        if page['language']!='english':
            continue
        if 'englishRegions' in page:
            for lo,hi in page['englishRegions']:
                region=dict(page,regionTop=lo,regionBottom=hi,
                            lines=[line for line in page['lines'] if lo<=line['box'][1]<hi])
                eligible.append(region)
        else:
            eligible.append(page)
    lefts = [s['x'] for p in eligible for s in starts(p['lines'], p['width'], p['height'])]
    from collections import Counter
    clusters = Counter(round(x/5)*5 for x in lefts)
    left = max(clusters,key=lambda x:(clusters[x],-x)) if clusters else 0
    for page in eligible:
        raw_markers = starts(page['lines'], page['width'], page['height'])
        if 'ocrEngine' in page and raw_markers:
            page_left = min(s['x'] for s in raw_markers)
            markers = [s for s in raw_markers if s['x'] <= page_left + page['width']*.022
                       and abs(s['x']-left) <= page['width']*.06]
        else:
            markers = [s for s in raw_markers if abs(s['x']-left) <= page['width'] * .022]
        markers.extend(page.get('boundaryOverrides',[]))
        markers.sort(key=lambda m:(m['y'],m['x']))
        accepted = []
        for marker in markers:
            previous = accepted[-1]['number'] if accepted else current['number'] if current else 0
            if marker['number'] > previous and marker['number'] <= (expected or 40) and (previous or marker['number'] <= 3):
                accepted.append(marker)
        top, bottom = page.get('regionTop',page['height']*.035),page.get('regionBottom',page['height']*.97)
        footers = [l['box'][1] for l in page['lines'] if l['box'][1] > page['height']*.8
                   and re.search(r'^\s*P\.?\s*T\.?\s*O\.?\s*$|^\s*Page\s+\d+|^\s*\d+\s+of\s+\d+|^\s*\d{1,3}/\d{1,3}/\d{1,3}',l['text'],re.I)]
        if footers:
            bottom = min(bottom,min(footers)-3)
        if not accepted:
            if current is not None and page['commonWords'] >= 4:
                current['parts'].append(dict(page=page['number'], rect=[page['width'] * .055, top, page['width'] * .955, bottom]))
            continue
        if current is not None and accepted[0]['y'] > top + 35:
            prelude = [l for l in page['lines'] if top < l['box'][1] < accepted[0]['y'] - 5]
            if sum(len(re.findall(r'[A-Za-z]{3,}', l['text'])) for l in prelude) >= 6:
                current['parts'].append(dict(page=page['number'], rect=[page['width'] * .055, top, page['width'] * .955, accepted[0]['y'] - 3]))
        for i, marker in enumerate(accepted):
            if current:
                questions.append(current)
            end = accepted[i + 1]['y'] - 3 if i + 1 < len(accepted) else bottom
            current = dict(number=marker['number'], parts=[dict(page=page['number'], rect=[max(0, min(left,marker['x']) - 4), max(top, marker['y'] - 14), page['width'] * .955, end])])
    if current:
        questions.append(current)
    if expected:
        missing = sorted(set(range(1,expected+1)) - {q['number'] for q in questions})
        if missing:
            warnings.append(f'Question sequence incomplete: missing question numbers {missing}; printed expected count {expected}.')
    if not questions:
        warnings.append('No complete question sequence detected. Source requires OCR or boundary review.')
    by_page = {p['number']: p for p in pages}
    for question in questions:
        texts = []
        for part in question['parts']:
            page = by_page[part['page']]
            x0, y0, x1, y1 = part['rect']
            selected = [l for l in page['lines'] if x0 <= l['box'][0] < x1 and y0 <= l['box'][1] < y1]
            selected.sort(key=lambda l: (round(l['box'][1] / 4), l['box'][0]))
            texts.extend(l['text'] for l in selected if l['text'])
        question['extractedText'] = '\n'.join(texts)
        question.update(classify(subject, question['extractedText']))
        question['status'] = 'draft'
        question['reviewNote'] = 'Question boundaries, chapter suggestions, equations, qualifiers, options and shared instructions require comparison with the source.'
    return questions, warnings


def paper_id(record):
    return f"{record['year']}-{record['exam'].lower()}-{record['subject_code']}-{record['sha256'][:12]}"


def process(record, source_root, work, force=False):
    identifier = paper_id(record)
    cache = work / 'papers' / (identifier + '.json')
    if cache.exists() and not force:
        cached = json.loads(cache.read_text(encoding='utf-8'))
        return dict(id=identifier, subject=cached['subject'], questions=len(cached['questions']), ocrPages=sum(p['language']=='ocr-needed' for p in cached['pages']), cached=True)
    subject = next(s for s in SUBJECTS if s['sourceSubject'] == record['subject'])
    pdf_path = source_root / record['file']
    doc = fitz.open(pdf_path)
    pages = []
    header = ''
    for number, page in enumerate(doc, 1):
        lines = native_lines(page)
        text = '\n'.join(l['text'] for l in lines)
        if number <= 3:
            header += '\n' + text
        word_count, common, private_fraction = english_score(text)
        if word_count >= 14 and common >= 4 and private_fraction < .15:
            language = 'english'
        elif private_fraction >= .15 and len(text) > 100:
            language = 'other-language'
        elif word_count < 14 or common < 4:
            language = 'ocr-needed' if len(page.get_images()) > 0 else 'blank-or-no-english'
        else:
            language = 'language-review'
        pages.append(dict(number=number, width=page.rect.width, height=page.rect.height, language=language,
                          commonWords=common, nativeWordCount=word_count, privateFraction=round(private_fraction, 3), lines=lines))
    expected_match = re.search(r'(?:contains|comprises)\s+(\d+)\s+(?:questions|printed questions)', header, re.I)
    expected = int(expected_match[1]) if expected_match else None
    questions, warnings = questionize(pages, subject, expected)
    code_match = re.search(r'(?:Q\.?\s*P\.?\s*(?:Code|CODE)|Code No\.?)[^\n]*\n?\s*([0-9][0-9A-Za-z()/_ -]{0,30})', header)
    result = dict(id=identifier, subject=subject['id'], subjectName=subject['name'], subjectCode=subject['code'],
                  year=record['year'], exam=record['exam'], sourceFile=record['file'], sourceMember=record['original_archive_member'],
                  sourceUrl=record['source_url'], sha256=record['sha256'], pageCount=len(doc), expectedQuestionCount=expected,
                  printedCode=code_match[1].strip() if code_match else Path(record['original_archive_member']).stem,
                  pages=pages, questions=questions, warnings=warnings, extractionStatus='draft')
    cache.parent.mkdir(parents=True, exist_ok=True)
    cache.write_text(json.dumps(result, ensure_ascii=False), encoding='utf-8')
    return dict(id=identifier, subject=subject['id'], questions=len(questions), ocrPages=sum(p['language']=='ocr-needed' for p in pages), warnings=warnings)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--source-root', type=Path, required=True)
    parser.add_argument('--work', type=Path, required=True)
    parser.add_argument('--limit', type=int)
    parser.add_argument('--workers', type=int, default=4)
    args = parser.parse_args()
    records = json.loads((args.source_root / '_Records' / 'download_manifest.json').read_text(encoding='utf-8'))
    if args.limit:
        records = records[:args.limit]
    args.work.mkdir(parents=True, exist_ok=True)
    (args.work / 'curriculum.json').write_text(json.dumps(dict(source=SOURCE, subjects=SUBJECTS), ensure_ascii=False, indent=2), encoding='utf-8')
    summaries = []
    with concurrent.futures.ProcessPoolExecutor(max_workers=args.workers) as pool:
        futures = [pool.submit(process, record, args.source_root, args.work) for record in records]
        for index, future in enumerate(concurrent.futures.as_completed(futures), 1):
            try:
                summaries.append(future.result())
            except Exception as error:
                summaries.append(dict(error=str(error)))
            if index % 25 == 0 or index == len(records):
                print(json.dumps(dict(completed=index, total=len(records), questions=sum(r.get('questions',0) for r in summaries), ocrPages=sum(r.get('ocrPages',0) for r in summaries))), flush=True)
    (args.work / 'extraction-summary.json').write_text(json.dumps(summaries, indent=2), encoding='utf-8')


if __name__ == '__main__':
    main()
