"""Install the draft library, portable LaTeX sets and rebuild records locally."""
import argparse
import json
import shutil
from pathlib import Path
from package import copy_library,zip_subjects


def main():
    p=argparse.ArgumentParser();p.add_argument('--site',type=Path,required=True);p.add_argument('--source-root',type=Path,required=True);p.add_argument('--work',type=Path,required=True);p.add_argument('--python',type=Path,required=True);args=p.parse_args();args.site=args.site.resolve();args.source_root=args.source_root.resolve()
    audit=json.loads((args.site/'data/validation.json').read_text(encoding='utf-8'));manifest=json.loads((args.site/'data/manifest.json').read_text(encoding='utf-8'))
    assert not audit['errors'] and not audit['blankOrLowInkImages']
    assert audit['checkedTranscriptions']==manifest['checkedCount'] and audit['chapterReviewNeeded']==manifest['unassignedCount']
    destination=args.source_root/'CBSE_PYQs';manifest,questions=copy_library(args.site,destination)
    html=(destination/'index.html').read_text(encoding='utf-8');html=html.replace('  <link rel="stylesheet" href="../css/style.css?v=midnight-1">\n','').replace('href="../index.html"','href="../START_HERE.html"').replace('href="../search.html"','href="https://muralipalla.github.io/Palladium/search.html"')
    (destination/'index.html').write_text(html,encoding='utf-8')
    zip_subjects(args.site,args.source_root/'_LaTeX_Packages',manifest,questions)
    records=args.source_root/'_Records/QuestionConversion';records.mkdir(parents=True,exist_ok=True)
    shutil.copytree(args.work/'papers',records/'papers',dirs_exist_ok=True)
    for name in ['validation.json','manifest.json']:
        shutil.copy2(destination/'data'/name,records/name)
    scripts=Path(__file__).parent;target=records/'scripts';target.mkdir(exist_ok=True)
    for path in scripts.iterdir():
        if path.is_file() and (path.suffix in ['.py','.ps1','.json','.md'] or path.name=='.gitignore'):shutil.copy2(path,target/path.name)
    repair=args.source_root/'_Records/SourceRepairs';repair.mkdir(parents=True,exist_ok=True)
    shutil.copy2(args.work/'source-replacements/math-2023-65-2-2-byjus.pdf',repair/'2023_Mathematics_65-2-2_English_replacement.pdf')
    launcher=r'''$ErrorActionPreference = 'Stop'
$pyqRoot = $PSScriptRoot
$pyqPython = 'PYTHON_PATH'
if (-not (Test-Path -LiteralPath $pyqPython)) { throw 'The local Python runtime is unavailable. Use another installed Python to run: python -m http.server 8766 --bind 127.0.0.1 from this folder.' }
$pyqListener = [Net.Sockets.TcpListener]::new([Net.IPAddress]::Loopback, 0)
$pyqListener.Start()
$pyqPort = $pyqListener.LocalEndpoint.Port
$pyqListener.Stop()
$pyqArgs = @('-m', 'http.server', [string]$pyqPort, '--bind', '127.0.0.1', '--directory', ('"' + $pyqRoot + '"'))
$pyqProcess = Start-Process -FilePath $pyqPython -ArgumentList $pyqArgs -WindowStyle Hidden -PassThru
$pyqProcess.Id | Set-Content -LiteralPath (Join-Path $pyqRoot '_Records\pyq-server-pid.txt')
$pyqUrl = 'http://127.0.0.1:' + $pyqPort + '/CBSE_PYQs/'
$pyqUrl | Set-Content -LiteralPath (Join-Path $pyqRoot '_Records\pyq-local-url.txt')
Start-Sleep -Milliseconds 800
Start-Process $pyqUrl
'''.replace('PYTHON_PATH',str(args.python).replace("'","''"))
    (args.source_root/'Start-CBSE-PYQs.ps1').write_text(launcher,encoding='utf-8-sig')
    (args.source_root/'Start-CBSE-PYQs.cmd').write_text('@echo off\r\npowershell.exe -NoProfile -File "%~dp0Start-CBSE-PYQs.ps1"\r\nif errorlevel 1 pause\r\n',encoding='utf-8')
    start=args.source_root/'START_HERE.html'
    html=start.read_text(encoding='utf-8')
    if 'id="converted-pyqs"' not in html:
        box='''<section id="converted-pyqs" style="margin:24px;padding:24px;border:1px solid #498b9f;border-radius:12px;background:#eaf8fb;color:#142b36"><h2>Chapterwise CBSE PYQs and LaTeX</h2><p>Run <strong>Start-CBSE-PYQs.cmd</strong> in this folder to open the local question bank. It contains source snapshots, paper references, review labels and LaTeX downloads.</p><p><a href="_LaTeX_Packages/">Complete subject LaTeX ZIP packages</a> · <a href="CBSE_PYQs/pdf/reviewed-examples.pdf">Individually checked examples PDF</a> · <a href="CBSE_PYQs/review-queue.csv">Review queue CSV</a></p><p>The collection is a draft bank. Most editable OCR text and chapter tags still require review. Original source questions remain available.</p></section>'''
        import re
        html=re.sub(r'(<body\b[^>]*>)',lambda m:m[1]+box,html,count=1,flags=re.I)
        start.write_text(html,encoding='utf-8')
    print(json.dumps(dict(installed=str(destination),questionCount=len(questions),checked=manifest['checkedCount'],drafts=manifest['draftCount'])),flush=True)


if __name__=='__main__':main()
