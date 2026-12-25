"""Printed paper references. Filename-only fallbacks remain explicitly unverified."""
import re
from collections import Counter
from pathlib import Path

PREFIX = {'041':'65','042':'55','043':'56','301':'1','001':'28','241':'465'}


def candidates(text, prefix):
    text = text.replace('–','-').replace('−','-').replace('~',' ').replace('_','/')
    pattern = r'(?<!\d)' + re.escape(prefix) + r'(?:\s*\(\s*[A-C]\s*\))?(?:\s*[/\-]\s*(?:\(?[A-CSB]\)?|[1-9][0-9]?)){0,3}(?!\d)'
    results = []
    for match in re.finditer(pattern,text,re.I):
        value = re.sub(r'\s+','',match[0]).replace('-','/').upper()
        # The archive sometimes uses 65-B-6 for a printed 65/B/6.
        results.append(value)
    return results


def paper_code(paper):
    prefix = PREFIX[paper['subjectCode']]
    first = '\n'.join(line['text'] for line in paper['pages'][0]['lines'])
    alltext = '\n'.join(line['text'] for page in paper['pages'][:5] for line in page['lines'])
    found = candidates(first,prefix)
    meaningful = [c for c in found if '/' in c or '(' in c or prefix in ('28','465')]
    filename = candidates(Path(paper['sourceMember']).stem,prefix)
    if meaningful:
        counts = Counter(meaningful)
        code = max(counts,key=lambda c:(counts[c],c in filename,len(c)))
        return code, 'source-page'
    found = [c for c in candidates(alltext,prefix) if '/' in c or '(' in c]
    if found:
        counts = Counter(found)
        code = max(counts,key=lambda c:(counts[c],c in filename,len(c)))
        return code, 'source-pages'
    if filename:
        code = max(filename,key=len)
        return code, 'filename-needs-review'
    return 'Code needs review', 'unresolved'
