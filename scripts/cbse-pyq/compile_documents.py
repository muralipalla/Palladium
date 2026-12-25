"""Compile the six subject books for structural LaTeX validation."""
import argparse
import concurrent.futures
import json
import subprocess
from pathlib import Path


def compile_one(site, output, subject):
    log=output/(subject+'.console.txt')
    with log.open('w',encoding='utf-8') as stream:
        result=subprocess.run(['xelatex','-interaction=nonstopmode','-halt-on-error','-output-directory='+output.as_posix(),(Path('latex')/(subject+'.tex')).as_posix()],cwd=site,stdout=stream,stderr=subprocess.STDOUT,creationflags=subprocess.CREATE_NO_WINDOW)
    content=log.read_text(encoding='utf-8',errors='replace')
    return dict(subject=subject,exitCode=result.returncode,pdfExists=(output/(subject+'.pdf')).is_file(),missingCharacters=content.count('Missing character:'),overfullBoxes=content.count('Overfull \\hbox'),console=str(log))


def main():
    p=argparse.ArgumentParser();p.add_argument('--site',type=Path,required=True);p.add_argument('--output',type=Path,required=True);p.add_argument('--subjects',nargs='+');args=p.parse_args();args.site=args.site.resolve();args.output=args.output.resolve();args.output.mkdir(parents=True,exist_ok=True)
    manifest=json.loads((args.site/'data/manifest.json').read_text(encoding='utf-8'))
    with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:
        results=list(pool.map(lambda s:compile_one(args.site,args.output,s['id']),[s for s in manifest['subjects'] if not args.subjects or s['id'] in args.subjects]))
    previous=args.output/'compilation-results.json'
    if args.subjects and previous.exists():
        by_subject={r['subject']:r for r in json.loads(previous.read_text(encoding='utf-8'))}
        by_subject.update({r['subject']:r for r in results});results=list(by_subject.values())
    (args.output/'compilation-results.json').write_text(json.dumps(results,indent=2),encoding='utf-8');print(json.dumps(results,indent=2),flush=True)
    if any(r['exitCode'] for r in results):raise SystemExit(1)


if __name__=='__main__':main()
