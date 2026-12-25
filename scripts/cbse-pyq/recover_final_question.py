"""Record the inspected English replacement for a damaged official source page."""
import argparse
import hashlib
import json
from pathlib import Path

URL = 'https://cdn1.byjus.com/wp-content/uploads/2023/03/CBSE-Class-12-Question-Paper-Mathematics-2023.pdf'
SHA = '46bd238c8f9abd3643c1196a95097b2c8f18b15d61b07919a2db95afa4088863'
TEXT = '''The use of electric vehicles will curb air pollution in the long run.
The use of electric vehicles is increasing every year and estimated electric vehicles in use at any time t is given by the function V :
V(t) = (1/5)t^3 - (5/2)t^2 + 25t - 2
where t represents the time and t = 1, 2, 3.... corresponds to year 2001, 2002, 2003, ........ respectively.
Based on the above information, answer the following questions :
(i) Can the above function be used to estimate number of vehicles in the year 2000 ? Justify. [2]
(ii) Prove that the function V(t) is an increasing function. [2]'''


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--work', type=Path, required=True)
    args = parser.parse_args()
    replacement = args.work/'source-replacements/math-2023-65-2-2-byjus.pdf'
    assert hashlib.sha256(replacement.read_bytes()).hexdigest() == SHA
    path = args.work/'papers/2023-main-041-96a77975282e.json'
    paper = json.loads(path.read_text(encoding='utf-8'))
    paper['questions'] = [q for q in paper['questions'] if q['number'] != 38]
    paper['questions'].append(dict(number=38, parts=[dict(page=23, rect=[20, 37, 574, 571], replacementFile='source-replacements/math-2023-65-2-2-byjus.pdf', replacementPage=11, replacementUrl=URL, replacementSha256=SHA)], extractedText=TEXT, chapters=['applications-of-derivatives'], classification='checked', evidence=['English page visually inspected'], status='draft', reviewNote='Secondary English scan replaces a blank/corrupt official page. Footer 65/2/2 and printed page 23 inspected; Q1 and Q37 compared with official source.'))
    paper['warnings'] = ['Official PDF page 23 is damaged; Q38 uses an attributed secondary English scan with matching paper code.']
    path.write_text(json.dumps(paper, ensure_ascii=False), encoding='utf-8')
    print('Recorded Q38; all 38 question numbers now present.')


if __name__ == '__main__':
    main()
