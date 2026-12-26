"""Compile the annual sets and the deduplicated chapter shelf with XeLaTeX."""

import argparse
import gzip
import json
import re
import shutil
import subprocess
from concurrent.futures import ThreadPoolExecutor
from functools import lru_cache
from pathlib import Path
import pymupdf as pdf
from compose_papers import base_preamble, fontmacro
from study_print import esc


def dump(path, obj):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(
        json.dumps(obj, ensure_ascii=False, separators=(",", ":")), encoding="utf8"
    )


def pdata(path):
    return json.loads(path.read_text(encoding="utf8"))


def subtitle(m):
    return f"{m} mark" if m == 1 else f"{m} marks"


def tag(q):
    s = f"{q['year']} {q['exam']} · Set {q['printedSet']} · Paper {q['paperCode']} · Q{q['number']} · {subtitle(q['marks'])}"
    return r"\href{" + q["sourceUrl"].replace("%", r"\%") + "}{" + esc(s) + "}"


def reference(rows):
    return (
        r"\Tag{" + r" \enspace\textbullet\enspace ".join(tag(q) for q in rows) + "}\n"
    )


def compile_file(stage, name, source, dest):
    jobs = stage / "jobs"
    te = jobs / (name + ".tex")
    te.write_text(source, encoding="utf8")
    log = jobs / (name + ".out.txt")
    with log.open("wb") as stream:
        cp = subprocess.run(
            [
                "xelatex",
                "-no-shell-escape",
                "-interaction=nonstopmode",
                "-halt-on-error",
                "-output-directory=jobs",
                "jobs/" + te.name,
            ],
            cwd=stage,
            stdout=stream,
            stderr=stream,
            creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
        )
    if cp.returncode:
        raise ValueError(
            name + " " + log.read_text(encoding="utf8", errors="replace")[-1700:]
        )
    out = jobs / (name + ".pdf")
    with pdf.open(out) as doc:
        if not len(doc):
            raise ValueError(name + " produced no pages")
        pages = len(doc)
    dest.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(out, dest)
    return pages


class Edition:
    def __init__(self, root, site, work, prior):
        self.root = root
        self.site = site
        self.work = work
        self.stage = work / "print"
        self.prior = prior
        m = pdata(site / "data/manifest.json")
        self.man = m
        self.papers = {p["id"]: p for p in m["papers"]}
        self.subjects = {s["id"]: s for s in m["subjects"]}
        self.qs = {
            q["id"]: q
            for s in m["subjects"]
            for q in pdata(site / "data" / (s["id"] + ".json"))["questions"]
        }
        self.annual = pdata(self.stage / "annual-selection.json")
        self.plan = pdata(prior / "edition-plan.json")
        self.catalog = pdata(prior / "catalog-final.json")
        self.readings = pdata(Path(__file__).with_name("draft_readings.json"))
        self.review = pdata(Path(__file__).with_name("reviewed.json"))
        import sys

        sys.path.insert(0, str(prior / "lib"))
        sys.path.insert(0, str(prior))
        import compilebooks as old

        self.old = old
        self.prepare_ip()
        rendered = {
            s["id"]: {c["id"]: c["title"] for c in s["chapters"]} for s in m["subjects"]
        }
        rendered["english-core"].update(
            {
                "mixed-literature": "Literature across chapters",
                "writing-across-formats": "Writing across formats",
            }
        )
        self.names = rendered
        for name in ("fonts", "graphics", "reviewfig", "scanfig"):
            dest = self.stage / "legacy" / name
            if not dest.exists():
                shutil.copytree(prior / "typeset" / name, dest)

    def prepare_ip(self):
        # Merge only complete exact text with the same choices and marks. Never
        # normalise SQL/Python literals, identifiers, indentation or operators.
        qs = [q for q in self.qs.values() if q["subject"] == "informatics-practices"]
        groups = {}
        rows = []
        for q in sorted(qs, key=lambda q: (q["year"], q["exam"], q["number"])):
            text = re.sub(r"^\s*\d+[.)]+\s*", "", q["displayText"], count=1)
            key = (q["marks"], text.strip())
            if key in groups:
                groups[key]["members"].append(q["id"])
                continue
            row = {
                "id": "IP-" + str(len(rows) + 1).zfill(4),
                "rep": q["id"],
                "members": [q["id"]],
                "primary": q["chapters"][0],
                "also": q["chapters"][1:],
                "year": q["year"],
            }
            groups[key] = row
            rows.append(row)
        self.plan["informatics-practices"] = rows

    @lru_cache(maxsize=12)
    def pieces(self, pid):
        file = self.stage / "pieces" / (pid + ".json.gz")
        return (
            json.load(gzip.open(file, "rt", encoding="utf8")) if file.exists() else {}
        )

    def fonts(self, pids):
        s = ""
        for pid in sorted(set(pids)):
            if (self.stage / "fonts" / (pid + ".otf")).exists():
                s += (
                    r"\font"
                    + chr(92)
                    + fontmacro(pid)
                    + '="[fonts/'
                    + pid
                    + '.otf]" at 10bp\n'
                )
            if (self.stage / "legacy/fonts" / (pid + ".otf")).exists():
                s += (
                    r"\font\Paper"
                    + self.old.fontnum(pid)
                    + '="[legacy/fonts/'
                    + pid
                    + '.otf]" at 10bp\n'
                    if hasattr(self.old, "fontnum")
                    else r"\font\Paper"
                    + fontmacro(pid)[1:]
                    + '="[legacy/fonts/'
                    + pid
                    + '.otf]" at 10bp\n'
                )
        return s

    def document(self, title, pids):
        return (
            base_preamble()
            + r"\def\BookName{"
            + esc(title)
            + "}\n"
            + self.fonts(pids)
            + r"\hypersetup{pdftitle={"
            + esc(title)
            + r"},pdfauthor={Palladium}}"
            + "\n"
            + r"\begin{document}"
            + "\n"
        )

    def paper(self, pid):
        p = self.papers[pid]
        name = self.subjects[p["subject"]]["name"]
        title = f"{name} · {p['year']}"
        stage = self.stage
        qs = sorted(
            (q for q in self.qs.values() if q["id"].startswith(pid + "-q")),
            key=lambda x: x["number"],
        )
        source = self.pieces(pid).get("whole")
        if not source:
            raise ValueError("No full paper for " + pid)
        numbers = [v for k, v in source if k == "heading"]
        if numbers != list(range(1, len(qs) + 1)):
            raise ValueError((pid, "Number sequence", numbers))
        tex = (
            self.document(title, [pid])
            + r"\Banner{"
            + esc(name)
            + "}{"
            + esc(
                f"CBSE Class XII · {p['year']} {p['exam']} · Set {p['printedSet']} · Paper {p['paperCode']}"
            )
            + "}\n"
        )
        maximum = sum(q["marks"] for q in qs)
        duration = 2 if p["year"] == 2022 else 3
        tex += (
            r"\textbf{Time allowed}\enspace "
            + str(duration)
            + r" hours\hfill\textbf{Maximum marks}\enspace "
            + str(maximum)
            + r"\par"
            + "\n"
        )
        tex += (
            r"{\small English study edition. The original numbered questions, internal choices and English instructions follow. \href{"
            + p["sourceUrl"].replace("%", r"\%")
            + r"}{CBSE source paper}.}\par\medskip"
            + "\n"
        )
        for k, v in source:
            if k == "heading":
                tex += (
                    r"\Entry{Question "
                    + str(v)
                    + "}{"
                    + subtitle(qs[v - 1]["marks"])
                    + "}\n"
                )
            else:
                tex += v
        stem = p["subject"] + "-" + str(p["year"])
        dest = self.site / "annual" / (stem + ".pdf")
        pages = compile_file(stage, stem, tex + r"\end{document}", dest)
        return {
            "year": p["year"],
            "subject": p["subject"],
            "title": name,
            "paperCode": p["paperCode"],
            "set": p["printedSet"],
            "session": p["exam"],
            "count": len(qs),
            "marks": maximum,
            "pages": pages,
            "file": dest.name,
            "pid": pid,
            "source": p["sourceUrl"],
        }

    def legacy(self, r, q):
        txt = self.old.question(r)
        txt = txt.split("\n", 1)[1].rsplit(r"\SourceTag{", 1)[0]
        for name in ("graphics", "scanfig", "reviewfig"):
            txt = txt.replace("{" + name + "/", "{legacy/" + name + "/")
        return txt

    def qbody(self, r):
        q = self.qs[r["rep"]]
        pid = q["id"].rsplit("-q", 1)[0]
        using_old = q["subject"] != "informatics-practices"
        rv = self.review.get(q["id"]) or self.readings.get(q["id"], {})
        if rv.get("bodyLatex"):
            body = rv["bodyLatex"]
            for i, path in enumerate(q.get("figures", []), 1):
                body = body.replace("FIGURE_" + str(i), (self.site / path).as_posix())
            if rv.get("corrected"):
                v = rv["corrected"]
                body += (
                    r"\par\smallskip{\sffamily\bfseries Editorial version}\par "
                    + v["bodyLatex"]
                    + r"\par{\small "
                    + esc(v["changes"])
                    + "}\n"
                )
            for i, path in enumerate(q.get("figures", []), 1):
                body = body.replace("FIGURE_" + str(i), (self.site / path).as_posix())
            return body + "\n\\par\n"
        if using_old and (
            r["id"] in self.old.SCANS
            or r["id"] in ("MAT-1918", "PHY-0881", "MAT-1690", "ENG-0311", "CHM-1360")
            or r["id"] in self.old.HIDDEN
        ):
            return self.legacy(r, q)
        native = self.pieces(pid).get("bodies", {}).get(str(q["number"]))
        if native:
            return (self.old.directions(r, q) if using_old else "") + native
        if not using_old:
            raise ValueError("Missing IP body " + q["id"])
        return self.legacy(r, q)

    def book(self, sub, chapter, rows):
        title = self.names[sub][chapter]
        name = self.subjects[sub]["name"]
        pids = [r["rep"].rsplit("-q", 1)[0] for r in rows]
        tex = (
            self.document(name, pids)
            + r"\Banner{"
            + esc(title)
            + "}{"
            + esc(name + " · CBSE Class XII · 2022–2026")
            + "}\n"
        )
        for r in sorted(rows, key=lambda v: (-v["year"], v["id"])):
            q = self.qs[r["rep"]]
            tex += (
                r"\Entry{"
                + r["id"]
                + "}{"
                + subtitle(q["marks"])
                + "}\n"
                + self.qbody(r)
                + reference(
                    [
                        self.qs[k]
                        for k in [r["rep"], *(k for k in r["members"] if k != r["rep"])]
                    ]
                )
            )
        dest = self.site / "chapter-pdfs" / sub / (chapter + ".pdf")
        pages = compile_file(
            self.stage, sub + "--" + chapter, tex + r"\end{document}", dest
        )
        return (sub, chapter, pages)

    def chapter_tasks(self):
        tasks = []
        for sub, rows in self.plan.items():
            for chapter in self.names[sub]:
                selected = [r for r in rows if r["primary"] == chapter]
                if selected:
                    tasks.append((sub, chapter, selected))
        return sorted(tasks, key=lambda v: len(v[-1]))


def main():
    p = argparse.ArgumentParser()
    for n in ("root", "site", "work", "prior"):
        p.add_argument("--" + n, type=Path, required=True)
    p.add_argument("--kind", choices=["annual", "chapters"], required=True)
    p.add_argument("--workers", type=int, default=3)
    p.add_argument("--only")
    args = p.parse_args()
    ed = Edition(args.root, args.site, args.work, args.prior)
    jobs = ed.annual if args.kind == "annual" else ed.chapter_tasks()
    if args.only:
        jobs = [
            v
            for v in jobs
            if args.only in str(v[0:2]) or (isinstance(v, str) and args.only in v)
        ]

    def execute(job):
        return ed.paper(job) if args.kind == "annual" else ed.book(*job)

    res = []
    errors = []
    from concurrent.futures import as_completed

    with ThreadPoolExecutor(max_workers=args.workers) as pool:
        fs = {pool.submit(execute, v): v for v in jobs}
        for f in as_completed(fs):
            try:
                value = f.result()
                res.append(value)
                print("compiled", len(res), len(jobs), str(value)[:100], flush=True)
            except Exception as exc:
                errors.append(str(exc))
                print("FAILED", str(exc)[:1500], flush=True)
    dump(
        ed.stage / (args.kind + ("-partial" if args.only else "") + "-results.json"),
        res,
    )
    if errors:
        raise SystemExit(str(errors[:2]))


if __name__ == "__main__":
    main()
