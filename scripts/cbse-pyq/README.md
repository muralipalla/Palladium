# CBSE PYQ processing

The published collection is a draft source bank. Its source records and OCR caches are kept outside the website repository. Original downloaded papers are never modified.

Typical rebuild after the source cache exists:

```text
python scripts/cbse-pyq/resequence.py --work WORK
python scripts/cbse-pyq/recover_final_question.py --work WORK
python scripts/cbse-pyq/add_contexts.py --work WORK
python scripts/cbse-pyq/repair_spaces.py --work WORK
python scripts/cbse-pyq/retag.py --work WORK
python scripts/cbse-pyq/export.py --source-root PAPERS --work WORK --site cbse-pyqs --workers 4
python scripts/cbse-pyq/validate_export.py --work WORK --site cbse-pyqs
```

`extract.py` reads the downloaded `_Records/download_manifest.json` and caches native text and geometry. `windows_ocr_runner.py` uses the English Windows OCR model for scanned pages; `windows-ocr.ps1` supplies the WinRT bridge. `number_recovery.py` and `recover_number_images.py` recover isolated number labels, retaining their geometry. `math_ocr.py` supports optional locally installed Pix2Text models; it was benchmarked, but a complete formula-OCR pass has **not** been run across the collection.

English page selection and mixed-language R reprint regions are in `english_regions.py`. `curriculum.py` provides suggested chapter tags. `reviewed.json` is a small explicit allowlist of individually inspected transcriptions, with verification notes and separately labelled adaptations. The exporter never promotes an OCR draft automatically.

`recover_final_question.py` records the inspected secondary English scan used for the damaged 2023 Mathematics 65/2/2 page 23. Run it after resequencing so the repair is retained. `add_contexts.py` includes shared assertion/reason instructions and removes one visually inspected blank prelude. `repair_spaces.py` normalizes an inspected embedded font's U+0001 blank separator in three specific papers, retaining raw extraction text. `retag.py` refreshes suggested chapter tags without changing the source geometry or repairs.

`validate_export.py` checks number sequences, provenance, geometry, language selection, question and image files, and low-ink images. This is structural validation, not a grammar or scientific certification. `compile_documents.py` compiles all six subject books with XeLaTeX to an external output directory. Do not equate successful compilation with correct OCR equations.

Runtime dependencies for extraction/export: Python 3.12, PyMuPDF, Pillow. Windows OCR requires the installed English OCR capability and Windows PowerShell 5.1. The optional mathematical OCR stage additionally requires the Pix2Text, RapidOCR and ONNX model environment described in `math_ocr.py`.
