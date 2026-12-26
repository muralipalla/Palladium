"""Source-letter and mathematical typesetting helpers for the English study editions."""

import io
from collections import Counter
import re
import cv2
import numpy as np
import pymupdf as pdf
from fontTools.ttLib import TTFont
from printed_symbols import reading

ESC = {
    "\\": r"\textbackslash{}",
    "&": r"\&",
    "%": r"\%",
    "#": r"\#",
    "_": r"\_",
    "{": r"\{",
    "}": r"\}",
    "$": r"\$",
    "^": r"\textasciicircum{}",
    "~": r"\textasciitilde{}",
}
MATH = dict(
    zip(
        "×÷±∓≤≥≠≡→←↔⇒⇔∈∉∩∪⊂⊆⊕∝∞∫∑√⋅∠∗",
        r"\times \div \pm \mp \leq \geq \ne \equiv \rightarrow \leftarrow \leftrightarrow \Rightarrow \Leftrightarrow \in \notin \cap \cup \subset \subseteq \oplus \propto \infty \int \sum \surd \cdot \angle \ast".split(),
    )
)
MATH.update(
    dict(
        zip(
            "αβγδεζηθικλμνξπρστφχψωΓΔΘΛΞΠΣΦΨΩ",
            [
                chr(92) + n
                for n in "alpha beta gamma delta epsilon zeta eta theta iota kappa lambda mu nu xi pi rho sigma tau phi chi psi omega Gamma Delta Theta Lambda Xi Pi Sigma Phi Psi Omega".split()
            ],
        )
    )
)
MATH.update(
    {
        "−": "-",
        "µ": r"\mu",
        "ϕ": r"\varphi",
        "°": r"{}^\circ",
        "′": r"{}^\prime",
        "⦵": r"\ominus",
        "‖": r"\parallel",
        "∀": r"\forall",
        "ℝ": r"\mathbb{R}",
        "ℤ": r"\mathbb{Z}",
        "ℕ": r"\mathbb{N}",
    }
)


def esc(s):
    return "".join(ESC.get(c, c) for c in str(s))


def textext(text):
    return "".join(
        r"\ensuremath{" + MATH[c] + "}" if c in MATH else ESC.get(c, c) for c in text
    )


def font_info(doc, pg):
    out = {}
    for xref, ext, kind, base, *rest in pg.get_fonts():
        alias = re.sub(r"^[A-Z]{6}\+", "", base)
        name = alias
        try:
            f = TTFont(io.BytesIO(doc.extract_font(xref)[-1]), lazy=True)
            name = f["name"].getDebugName(1) or alias
        except Exception:
            pass
        out[base] = out[alias] = name
    return out


def printable(c):
    return c in MATH or 32 <= ord(c) < 127 or c in " £€₹©®–—‘’“”…•·ºªéèàçöâêïôü²³¹"


def rows_for_page(doc, pg):
    """Keep the original baseline and measures; scripts use the source size and displacement."""
    fonts = font_info(doc, pg)
    rows = []
    sizes = Counter()
    positions = set()
    for span in pg.get_texttrace():
        if (
            span["opacity"] < 0.1
            or span["type"] not in (0, 1)
            or tuple(span["dir"]) != (1.0, 0.0)
        ):
            continue
        rgb = span["color"]
        if isinstance(rgb, (list, tuple)) and min(rgb) > 0.86:
            continue
        font = fonts.get(span["font"], span["font"])
        size = span["size"]
        flags = span["flags"]
        run = []

        def flush():
            if not run:
                return
            s = "".join(c[0] for c in run)
            first = run[0]
            last = run[-1]
            face = "mono" if "courier" in font.lower() or flags & 8 else "serif"
            rows.append(
                [
                    first[1],
                    first[2],
                    max(0.2, last[3] - first[1]),
                    size,
                    face,
                    bool(flags & 16),
                    bool(flags & 2),
                    s,
                ]
            )
            run.clear()

        for n, gid, (x, y), box in span["chars"]:
            c = chr(n)
            value = reading(font, n) or c
            if c.isspace() or not printable(value):
                flush()
                continue
            if run and (
                abs(y - run[-1][2]) > 0.12 or abs(x - run[-1][3]) > size * 0.20
            ):
                flush()
            run.append((value, x, y, box[2]))
            positions.add((round(x, 1), round(y, 1), c))
            if c.isascii() and c.isalpha() and size > 8 and not flags & 2:
                sizes[round(size * 2) / 2] += 1
        flush()
    return rows, positions, sizes


def is_printer_image(img):
    """Recognise QR finder patterns and one-dimensional bars independent of the printed payload."""
    if img is None or min(img.shape) < 9:
        return False
    if img.ndim == 3:
        img = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    black = (img < 160).astype("uint8")
    yy, xx = black.nonzero()
    if len(xx) < 30:
        return False
    crop = black[min(yy) : max(yy) + 1, min(xx) : max(xx) + 1]
    h, w = crop.shape
    if 0.72 < w / h < 1.35:
        pic = cv2.copyMakeBorder(
            (1 - crop) * 255, 12, 12, 12, 12, cv2.BORDER_CONSTANT, value=255
        )
        pic = cv2.resize(pic, (200, 200), interpolation=cv2.INTER_NEAREST)
        contours, hier = cv2.findContours(
            255 - pic, cv2.RETR_TREE, cv2.CHAIN_APPROX_SIMPLE
        )
        finders = []
        if hier is not None:
            for i, c in enumerate(contours):
                child = hier[0][i][2]
                if child < 0 or hier[0][child][2] < 0:
                    continue
                x, y, cw, ch = cv2.boundingRect(c)
                if 0.78 < cw / ch < 1.28 and 12 < cw < 90:
                    finders.append((x + cw / 2, y + ch / 2))
        if len(finders) >= 3:
            return True
        return cv2.QRCodeDetector().detect(pic)[0]
    if w / h > 2.3:
        strips = crop[h // 4 : 3 * h // 4 + 1]
        profile = strips.mean(axis=0)
        return (
            np.count_nonzero(np.diff(profile > 0.5)) >= 19
            and np.mean((profile < 0.12) | (profile > 0.88)) > 0.84
        )
    return False


def printer_boxes(doc, page, cache):
    result = []
    for info in page.get_image_info(xrefs=True):
        xref = info["xref"]
        box = pdf.Rect(info["bbox"])
        ht = page.rect.height
        if not xref or box.height > ht * 0.13 or box.width > page.rect.width * 0.44:
            continue
        if xref not in cache:
            try:
                obj = doc.extract_image(xref)
                img = cv2.imdecode(
                    np.frombuffer(obj["image"], np.uint8), cv2.IMREAD_GRAYSCALE
                )
                cache[xref] = bool(is_printer_image(img))
            except Exception:
                cache[xref] = False
        if cache[xref]:
            result.append(list(box))
    return result


def clear_printer_marks(doc, boxes):
    if not boxes:
        return
    for box in boxes:
        doc[0].add_redact_annot(
            pdf.Rect(box) + (-0.25, -0.25, 0.25, 0.25), fill=(1, 1, 1)
        )
    doc[0].apply_redactions(images=2, graphics=1, text=0)
