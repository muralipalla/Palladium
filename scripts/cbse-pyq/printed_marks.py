"""Numbered-question totals in the printed English sections, including internal choices."""


def allocations(subject, year, count):
    if subject in ("mathematics", "applied-mathematics"):
        sections = (
            [(6, 2), (4, 3), (4, 4)]
            if year == 2022
            else [(20, 1), (5, 2), (6, 3), (4, 5), (3, 4)]
        )
    elif subject in ("physics", "chemistry"):
        if year == 2022:
            sections = [(3, 2), (8, 3), (1, 5)]
        elif year == 2023:
            tail = [(3, 5), (2, 4)] if subject == "physics" else [(2, 4), (3, 5)]
            sections = [(18, 1), (7, 2), (5, 3), *tail]
        else:
            sections = [(16, 1), (5, 2), (7, 3), (2, 4), (3, 5)]
    elif subject == "informatics-practices":
        sections = {
            2022: [(7, 2), (3, 3), (3, 4)],
            2023: [(18, 1), (7, 2), (5, 3), (3, 5), (2, 4)],
            2024: [(18, 1), (7, 2), (5, 3), (2, 4), (3, 5)],
        }.get(year, [(21, 1), (7, 2), (4, 3), (2, 4), (3, 5)])
    elif subject == "english-core":
        fixed = (
            [8, 6, 3, 5, 10, 8]
            if year == 2022
            else [
                *([10, 10, 5, 5] if year == 2023 else [12, 10, 4, 4]),
                5,
                5,
                6,
                4,
                6,
                10,
                4,
                5,
                5,
            ]
        )
        sections = [(1, v) for v in fixed]
    elif subject == "english-elective":
        fixed = (
            [8, 6, 5, 5, 2, 6, 3, 5]
            if year == 2022
            else [12, 4, 4, 8, 15, 5, 12, 2, 3, 5, 2, 3, 5]
        )
        sections = [(1, v) for v in fixed]
    else:
        raise ValueError(subject)
    marks = [m for n, m in sections for _ in range(n)]
    if len(marks) != count:
        raise ValueError(
            f"{subject} {year}: expected {len(marks)} questions, received {count}"
        )
    return marks
