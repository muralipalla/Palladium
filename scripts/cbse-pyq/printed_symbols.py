"""Readings of the embedded printing glyphs, compared with rendered source specimens.
The same private code can print completely different symbols in different typefaces.
Fragment characters describe printed pieces; their arrangement must be read from the source.
"""

SYMBOL = {
    "20": " ",
    "22": "∀",
    "2A": "∗",
    "2B": "+",
    "2C": ",",
    "2D": "−",
    "2E": ".",
    "30": "0",
    "3C": "<",
    "3D": "=",
    "3E": ">",
    "44": "Δ",
    "49": "Ι",
    "4C": "Λ",
    "57": "Ω",
    "5B": "[",
    "5D": "]",
    "61": "α",
    "62": "β",
    "63": "χ",
    "64": "δ",
    "65": "ε",
    "66": "φ",
    "67": "γ",
    "6C": "λ",
    "6D": "μ",
    "6E": "ν",
    "70": "π",
    "71": "θ",
    "72": "ρ",
    "73": "σ",
    "74": "τ",
    "77": "ω",
    "78": "ξ",
    "79": "ψ",
    "7B": "{",
    "7C": "|",
    "7D": "}",
    "A2": "′",
    "A3": "≤",
    "A4": "/",
    "A5": "∞",
    "AE": "→",
    "B0": "°",
    "B1": "±",
    "B3": "≥",
    "B4": "×",
    "B5": "∝",
    "B7": "•",
    "B9": "≠",
    "BA": "≡",
    "BE": "─",
    "C5": "⊕",
    "C7": "∩",
    "C8": "∪",
    "CC": "⊂",
    "CE": "∈",
    "D0": "∠",
    "D7": "⋅",
    "DB": "⇔",
    "DE": "⇒",
    "E5": "∑",
    "E6": "⎛",
    "E7": "⎜",
    "E8": "⎝",
    "E9": "⎡",
    "EA": "⎢",
    "EB": "⎣",
    "EC": "⎧",
    "ED": "⎨",
    "EE": "⎩",
    "EF": "⎪",
    "F2": "∫",
    "F3": "⌠",
    "F4": "⎮",
    "F5": "⌡",
    "F6": "⎞",
    "F7": "⎟",
    "F8": "⎠",
    "F9": "⎤",
    "FA": "⎥",
    "FB": "⎦",
    "FC": "⎫",
    "FD": "⎬",
    "FE": "⎭",
}


# The FEF families are outlined/subset Symbol fonts checked in the specimen sheets.
def reading(family, code):
    if not (0xF000 <= code <= 0xF0FF):
        return None
    key = f"{code & 255:02X}"
    if family.startswith("FEF") or family in (
        "Symbol",
        "SymbolPS",
        "SymbolProportionalBT-Reg",
        "Symbol Tiger Expert",
    ):
        return SYMBOL.get(key)
    if family == "Math B":
        return {
            "25": "×",
            "2E": "Λ",
            "33": "∩",
            "34": "∪",
            "56": "⦵",
            "5F": "⊂",
            "67": "≠",
            "78": "|",
            "79": "‖",
        }.get(key)
    if family == "Calibri":
        return {"2E": "Λ", "49": "∩", "56": "⦵", "E6": "⎛"}.get(key)
    if family == "Wingdings" and key == "9F":
        return "•"
    return None
