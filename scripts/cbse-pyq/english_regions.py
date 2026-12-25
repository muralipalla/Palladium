"""English-only source selection, including mixed-language R reprints."""
import re
from extract import COMMON


def mixed_regions(page):
    if page['number']==1:
        return []
    anchors=[]
    for line in page['lines']:
        value=line['text']
        y=line['box'][1]
        if y>page['height']*.84:
            continue
        hindi=sum('\ue000'<=c<='\uefff' or '\u0900'<=c<='\u097f' for c in value)
        latin=sum(c.isascii() and c.isalpha() for c in value)
        words=re.findall(r'[A-Za-z]{2,}',value.lower())
        common=sum(word in COMMON for word in words)
        if hindi>=3 and hindi/max(1,hindi+latin)>.12:
            anchors.append((y,'hindi'))
        elif hindi==0 and (common>=1 or len(words)>=3 or re.match(r'^\s*(?:SECTION|OR|Evaluate|Find|Prove|Show|Solve|Let|If)\b',value,re.I)):
            anchors.append((y,'english'))
    grouped={}
    for y,language in anchors:
        band=round(y/5)*5
        if language=='hindi' or band not in grouped:
            grouped[band]=language
    regions=[];state=None;start=None
    for y,language in sorted(grouped.items()):
        if language==state:
            continue
        boundary=max(page['height']*.035,y-12)
        if state=='english' and start is not None and boundary-start>8:
            regions.append([start,boundary])
        if language=='english':
            start=page['height']*.035 if state is None and y<100 else boundary
        else:
            start=None
        state=language
    if state=='english' and start is not None:
        regions.append([start,page['height']*.97])
    # Native font boxes can extend below a Hindi baseline. Keep those tails
    # outside the English snapshot rather than relying on a fixed top margin.
    for region in regions:
        crossing=[line['box'][3] for line in page['lines']
                  if re.search('[\u0900-\u097f\ue000-\uefff]',line['text'])
                  and line['box'][1]<region[0]<line['box'][3]]
        if crossing:
            region[0]=max(crossing)+1
    return [region for region in regions if region[1]-region[0]>8]


def apply_selection(paper):
    english_subject=paper['subject'].startswith('english')
    reprint=bool(re.search(r'\bR\b',paper['sourceMember']))
    for page in paper['pages']:
        if english_subject:
            page['language']='english'
            page.pop('englishRegions',None)
        elif reprint:
            regions=mixed_regions(page)
            page['language']='english' if regions else 'other-language'
            page['englishRegions']=regions
            page['languageSelection']='English regions in mixed-language R reprint; page parity alone does not apply.'
        else:
            page['language']='english' if page['number']%2==1 else 'other-language'
            page.pop('englishRegions',None)
            page['languageSelection']='Odd English pages retained; even Hindi pages excluded, as requested.'
