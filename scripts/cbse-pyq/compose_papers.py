"""Compose English paper sections and question bodies from saved source/print coordinates."""

import argparse
import gzip
import json
import re
import sys
from collections import defaultdict
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import numpy as np
import pymupdf as pdf
from study_print import textext, MATH


def coords(n):
    return f"{n:.3f}".rstrip("0").rstrip(".") or "0"


def base_preamble():
    return r"""\documentclass[12pt,a4paper]{article}
\usepackage[margin=17mm,top=18mm,bottom=18mm,headheight=16pt]{geometry}
\usepackage{fontspec,amsmath,amssymb,graphicx,xcolor,fancyhdr,needspace,enumitem,accsupp,hyperref}
\setmainfont{TeX Gyre Schola}\setsansfont{TeX Gyre Heros}\setmonofont{Latin Modern Mono}
\definecolor{ink}{HTML}{163D50}\definecolor{sea}{HTML}{1A635E}
\hypersetup{colorlinks=true,urlcolor=sea,linkcolor=ink,filecolor=ink}
\pagestyle{fancy}\fancyhf{}\fancyhead[L]{\sffamily\small CBSE Class XII}\fancyhead[R]{\sffamily\small\BookName}
\fancyfoot[L]{\sffamily\footnotesize Palladium}\fancyfoot[R]{\thepage}
\setlength\parindent{0pt}\setlength\parskip{1pt}\setlength\unitlength{1bp}\raggedbottom
\setlist{nosep,leftmargin=2em}\setlength\emergencystretch{2em}
\newcommand{\Or}{\par\smallskip\textbf{OR}\par}
\newcommand{\Figure}[1]{\par\includegraphics[width=.6\linewidth,height=.25\textheight,keepaspectratio]{#1}\par}
\newcommand{\G}[3]{\put(#1,#2){\char"#3\relax}}
\newcommand{\W}[6]{\put(#1,#2){\fontsize{#4bp}{#4bp}\selectfont#5\resizebox{#3bp}{\height}{\strut#6}}}
\newcommand{\Entry}[2]{\par\Needspace{5\baselineskip}\medskip{\sffamily\bfseries\color{sea}#1\hfill #2}\par\nobreak\smallskip}
\newcommand{\Tag}[1]{\par\nobreak\smallskip{\sffamily\fontsize{9.5}{12}\selectfont\color{ink}#1\par}\medskip}
\newcommand{\Banner}[2]{{\sffamily\bfseries\color{ink}\LARGE #1\par}\smallskip{\sffamily #2\par}\medskip\hrule\medskip}
"""


def mathpart(s):
    return "".join(
        "{" + MATH[c] + "}" if c in MATH else ("\\" + c if c in "{}%#&_" else c)
        for c in s
    )


def word_groups(rows):
    # Join consecutive words on their original baseline; column and code spacing are kept.
    ordered = sorted(rows, key=lambda v: (round(v[1] * 3), v[0]))
    result = []
    for x, y, width, size, face, bold, italic, st in ordered:
        if result:
            last = result[-1]
            gap = x - last[0] - last[2]
            if (
                abs(y - last[1]) < 0.18
                and abs(size - last[3]) < 0.13
                and [face, bold, italic] == last[4:7]
                and -0.18 < gap < size * 0.06
            ):
                # Keep code tokens separated only where the printed advance includes a space.
                last[7] += (" " if gap > size * 0.16 else "") + st
                last[2] = (x + width) - last[0]
                continue
        result.append([x, y, width, size, face, bold, italic, st])
    return result


def display_runs(words, rules):
    """Recover simple stacked fractions only when both sides fit the source bar."""
    expressions = []
    used = set()
    masked = []
    scalar = re.compile(r"^[\w\s.,+\-−×/πθαβΔμρελΩ()±]+$", re.UNICODE)
    for x0, y, x1 in rules:
        width = x1 - x0
        if not 3.2 < width < 115:
            continue
        upper = []
        lower = []
        for i, (x, base, ww, sz, _, _, _, s) in enumerate(words):
            if (
                i in used
                or x < x0 - 1.7
                or x + ww > x1 + 1.7
                or not scalar.fullmatch(s)
            ):
                continue
            if y - 1.15 * sz < base < y + 0.35:
                upper.append(i)
            elif y + 0.43 * sz < base < y + 1.55 * sz:
                lower.append(i)
        if not upper or not lower:
            continue
        if any(
            max(words[i][1] for i in ids) - min(words[i][1] for i in ids) > 1.5
            for ids in (upper, lower)
        ):
            continue

        def expr(ids):
            ids.sort(key=lambda i: words[i][0])
            left = words[ids[0]][0]
            right = max(words[i][0] + words[i][2] for i in ids)
            val = "".join(words[i][7] for i in ids).strip()
            if len(val) > 22 or abs((left + right - x0 - x1) / 2) > max(
                1.8, width * 0.10
            ):
                return None
            if re.search(r"[A-Za-z]{4,}", val):
                return None
            return mathpart(val)

        num, den = expr(upper), expr(lower)
        if num is None or den is None:
            continue
        lowerline = max(words[i][1] for i in lower)
        upperline = min(words[i][1] - 0.74 * words[i][3] for i in upper)
        expressions.append(
            (
                x0,
                lowerline,
                width,
                lowerline - upperline,
                r"\frac{" + num + "}{" + den + "}",
            )
        )
        masked.append((x0 - 0.3, y - 0.85, width + 0.6, 1.7))
        used.update(upper + lower)
    # Combine scripts with their bases when the baseline shift and size agree.
    prepared = []
    for i, word in enumerate(words):
        if i in used:
            continue
        x, y, ww, sz, face, bold, italic, st = word
        scripts = []
        for j, small in enumerate(words):
            if j in used or j == i:
                continue
            sx, sy, sw, ss, _, _, _, sv = small
            if not (
                0.48 * sz <= ss <= 0.86 * sz
                and -0.4 <= sx - x - ww <= 1.55
                and 0.13 * sz <= abs(sy - y) <= 0.64 * sz
                and re.fullmatch(r"[+\-−0-9A-Za-z]{1,4}", sv)
            ):
                continue
            scripts.append((j, small))
        content = textext(st)
        if len(scripts) == 1 and not any(c.isspace() for c in st) and len(st) < 18:
            j, small = scripts[0]
            used.add(j)
            content += (
                r"\ensuremath{{}"
                + ("^" if small[1] < y else "_")
                + "{"
                + mathpart(small[7])
                + "}}"
            )
            ww = small[0] + small[2] - x
        style = (
            (r"\ttfamily " if face == "mono" else "")
            + (r"\bfseries " if bold else "")
            + (r"\itshape " if italic else "")
        )
        prepared.append((i, x, y, ww, sz, style, content))
    return [z for z in prepared if z[0] not in used], expressions, masked


def thin_rules(pg):
    result = []
    for path in pg.get_drawings():
        r = path["rect"]
        if r.height < 1.15 and 3 < r.width < 116:
            result.append((r.x0, (r.y0 + r.y1) / 2, r.x1))
    return result


def fontmacro(pid):
    return "F" + "".join(chr(65 + int(x, 16)) for x in pid.rsplit("-", 1)[-1])


def visual_bands(gray, scale, top, bottom):
    lo = max(0, round(top * scale))
    hi = min(len(gray), round(bottom * scale))
    if hi <= lo:
        return []
    rows = np.count_nonzero(gray[lo:hi] < 192, axis=1)
    ink = np.flatnonzero(rows > 1)
    if not len(ink):
        return []
    first = max(top, (lo + ink[0]) / scale - 1.8)
    end = min(bottom, (lo + ink[-1] + 1) / scale + 1.8)
    clear = np.flatnonzero(rows <= 1)
    gaps = np.split(clear, np.where(np.diff(clear) > 1)[0] + 1) if len(clear) else []
    seams = [(lo + (v[0] + v[-1]) / 2) / scale for v in gaps if len(v) > 4]
    out = []
    while end - first > 164:
        choices = [y for y in seams if first + 65 < y < first + 158]
        if not choices:
            choices = [y for y in seams if first + 50 < y < first + 215]
        if not choices:
            break
        y = max(choices)
        out.append((first, y))
        first = y
    out.append((first, end))
    return out


def canvas(pid, pn, pg, top, bot, typical, rules, stage):
    width, height = pg["width"], pg["height"]
    left = width * 0.021
    right = width * 0.979
    ww = right - left
    hh = bot - top
    sy = 12 / (1.00375 * typical)
    sx = min(sy, 494 / ww)
    ops = []
    if pg["art"]:
        viewport = " ".join(
            coords(v) + "bp" for v in (left, height - bot, right, height - top)
        )
        ops.append(
            r"\put(0,0){\includegraphics[viewport="
            + viewport
            + ",clip,width="
            + coords(ww)
            + "bp,height="
            + coords(hh)
            + "bp]{graphics/"
            + pg["art"]
            + "}}"
        )
    raw = [
        v
        for v in pg["native"]
        if top <= v[1] - 0.27 * v[3] < bot and left - 1 < v[0] < right
    ]
    groups = word_groups(raw)
    ready, expr, masks = display_runs(groups, [r for r in rules if top < r[1] < bot])
    for x, y, tw, th in masks:
        ops.append(
            r"\put("
            + coords(x - left)
            + ","
            + coords(bot - y - th)
            + r"){\color{white}\rule{"
            + coords(tw)
            + "bp}{"
            + coords(th)
            + "bp}}"
        )
    for i, x, y, tw, size, style, val in ready:
        ops.append(
            r"\W{"
            + coords(x - left)
            + "}{"
            + coords(bot - y)
            + "}{"
            + coords(tw)
            + "}{"
            + coords(size)
            + "}{"
            + style
            + "}{"
            + val
            + "}"
        )
    for x, y, tw, th, val in expr:
        ops.append(
            r"\put("
            + coords(x - left)
            + ","
            + coords(bot - y)
            + r"){\raisebox{\depth}{\resizebox*{"
            + coords(tw)
            + "bp}{"
            + coords(th)
            + r"bp}{$\displaystyle "
            + val
            + "$}}}"
        )
    chars = [g for g in pg["glyphs"] if top <= g[2] - g[4] * 0.5 < bot]
    if hh < 7 and not raw and not chars:
        return "", 0
    if chars:
        ops.append("\\" + fontmacro(pid))
        for u, x, y, _w, _h in chars:
            ops.append(
                r"\G{"
                + coords(x - left)
                + "}{"
                + coords(bot - y)
                + "}{"
                + format(u, "X")
                + "}"
            )
    return r"\noindent\scalebox{" + coords(sx) + "}[" + coords(
        sy
    ) + r"]{\begin{picture}(" + coords(ww) + "," + coords(hh) + ")%\n" + "%\n".join(
        ops
    ) + r"%" + "\n" + r"\end{picture}}\par" + "\n", len(expr)


def make(job):
    paper, root, work, prior, annual = job
    sys.path.insert(0, str(prior / "lib"))
    sys.path.insert(0, str(prior))
    from typebank import body_seams, question_geometry

    stage = work / "print"
    pid = paper["id"]
    out = stage / "pieces" / (pid + ".json.gz")
    if out.exists():
        with gzip.open(out, "rt", encoding="utf8") as old:
            if json.load(old).get("version") == 3:
                return pid, "cached"
    source = stage / "pages" / (pid + ".json.gz")
    if not source.exists():
        return pid, "pending"
    layout = json.load(gzip.open(source, "rt", encoding="utf8"))
    isip = paper["subject"] == "informatics-practices"
    meta = json.loads(
        (
            (
                work / "ip-papers"
                if isip
                else root / "_Records/QuestionConversion/papers"
            )
            / (pid + ".json")
        ).read_text(encoding="utf8")
    )
    doc = pdf.open(root / paper["sourceFile"])
    bodies = defaultdict(str)
    whole = []
    prev = 0
    fractions = 0
    for page in meta["pages"]:
        pn = page["number"]
        pg = layout["pages"].get(str(pn))
        if not pg:
            continue
        orig = doc[pn - 1]
        if isip:
            starts = {int(n): y for n, (p, y) in meta["starts"].items() if p == pn}
            scale = 1.5
            pix = orig.get_pixmap(
                matrix=pdf.Matrix(scale, scale), colorspace=pdf.csGRAY, alpha=False
            )
            gray = (
                np.frombuffer(pix.samples, np.uint8)
                .reshape(pix.height, pix.width)
                .copy()
            )
            ranged = []
            active = prev
            old = pg["top"]
            for n, y in sorted(starts.items(), key=lambda entry: entry[1]):
                if active:
                    ranged.append((active, old, y))
                old = y
                active = n
            if active:
                ranged.append((active, old, pg["end"]))
            prev = active
        else:
            starts, gray, scale = body_seams(orig, page, meta["questions"])
            ranged, prev = question_geometry(meta, None, orig, page, starts, prev)
        if not gray.flags.writeable:
            gray = gray.copy()
        for bx in pg["printer"]:
            x0, y0, x1, y1 = bx
            gray[
                max(0, int(y0 * scale) - 1) : int(y1 * scale) + 2,
                max(0, int(x0 * scale) - 1) : int(x1 * scale) + 2,
            ] = 255
        gray[:, : round(0.022 * gray.shape[1])] = 255
        gray[:, round(0.978 * gray.shape[1]) :] = 255
        rules = thin_rules(orig) if pg["native"] else []

        def section(st, end):
            nonlocal fractions
            chunks = []
            for y1, y2 in visual_bands(gray, scale, st, end):
                code, num = canvas(
                    pid, pn, pg, y1, y2, layout["bodySize"], rules, stage
                )
                chunks.append(code)
                fractions += num
            return "".join(chunks)

        for n, st, end in ranged:
            st = max(st, pg["top"])
            end = min(end, pg["end"])
            if end > st:
                bodies[n] += section(st, end)
        if annual:
            cuts = sorted(
                (min(max(y, pg["top"]), pg["end"]), n) for n, y in starts.items()
            )
            pts = [(pg["top"], None), *cuts, (pg["end"], None)]
            for (st, n), (end, _) in zip(pts, pts[1:]):
                if n is not None:
                    whole.append(["heading", n])
                if end > st:
                    whole.append(["body", section(st, end)])
    doc.close()
    with gzip.open(out, "wt", encoding="utf8", compresslevel=4) as f:
        json.dump(
            dict(version=3, bodies=bodies, whole=whole, fractions=fractions),
            f,
            separators=(",", ":"),
        )
    return pid, (len(bodies), fractions)


def main():
    p = argparse.ArgumentParser()
    for n in ("root", "site", "work", "prior"):
        p.add_argument("--" + n, type=Path, required=True)
    p.add_argument("--workers", type=int, default=3)
    args = p.parse_args()
    stage = args.work / "print"
    (stage / "pieces").mkdir(exist_ok=True)
    chosen = set(json.loads((stage / "annual-selection.json").read_text()))
    source = json.loads((args.site / "data/manifest.json").read_text(encoding="utf8"))[
        "papers"
    ]
    jobs = [
        (p, args.root, args.work, args.prior, p["id"] in chosen)
        for p in source
        if (stage / "pages" / (p["id"] + ".json.gz")).exists()
    ]
    jobs.sort(key=lambda x: (not x[-1], x[0]["subject"] != "informatics-practices"))
    with ProcessPoolExecutor(max_workers=args.workers) as pool:
        for i, item in enumerate(pool.map(make, jobs)):
            if i % 16 == 0 or i + 1 == len(jobs):
                print(i + 1, len(jobs), item, flush=True)


if __name__ == "__main__":
    main()
