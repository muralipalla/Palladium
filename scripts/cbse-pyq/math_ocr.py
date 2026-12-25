"""Local math-aware OCR adapter. Outputs are drafts, never auto-reviewed."""
from pathlib import Path
import time
import numpy as np
import onnxruntime as ort
from PIL import Image
from rapidocr_onnxruntime import RapidOCR


class RapidBridge:
    name = 'rapidocr'
    languages = ('en',)

    def __init__(self, model_path):
        self.engine = RapidOCR(rec_model_path=str(model_path), intra_op_num_threads=1,
                               inter_op_num_threads=1, use_cls=False, det_limit_type='max', det_limit_side_len=900)

    def detect_only(self, image, **kwargs):
        boxes, elapsed = self.engine(image, use_cls=False, use_rec=False)
        return {'detected_texts': [dict(position=np.asarray(box)) for box in (boxes or [])]}

    def recognize_only(self, image, **kwargs):
        results, elapsed = self.engine(image, use_det=False, use_cls=False)
        return dict(text=results[0][0], score=results[0][1]) if results else dict(text='', score=0)


def create_engine(models):
    import torch
    torch.set_num_threads(2)
    from pix2text.text_formula_ocr import TextFormulaOCR
    from pix2text.formula_detector import MathFormulaDetector
    from pix2text.latex_ocr import LatexOCR
    options = ort.SessionOptions()
    options.intra_op_num_threads = 2
    options.inter_op_num_threads = 1
    detector_path = next((models/'mfd').rglob('*.onnx'))
    detector = MathFormulaDetector(model_path=detector_path, device='cpu')
    recognizer = LatexOCR(model_dir=models/'mfr', model_backend='onnx', device='cpu',
                          more_model_configs={'provider': 'CPUExecutionProvider', 'session_options': options})
    return TextFormulaOCR(text_ocr=RapidBridge(models/'en_PP-OCRv3_rec_infer.onnx'), mfd=detector,
                           latex_ocr=recognizer, spellchecker=None)


if __name__ == '__main__':
    import argparse
    import json
    parser = argparse.ArgumentParser()
    parser.add_argument('--models', type=Path, required=True)
    parser.add_argument('--image', type=Path, required=True)
    parser.add_argument('--output', type=Path, required=True)
    args = parser.parse_args()
    print('Loading local formula models...', flush=True)
    engine = create_engine(args.models)
    began = time.time()
    data = engine.recognize(str(args.image), return_text=False, mfr_batch_size=4,
                            formula_rec_kwargs={'rec_config': {'num_beams': 1, 'max_new_tokens': 256}})
    for item in data:
        item['position'] = item['position'].tolist()
        item['score'] = float(item.get('score', 0))
    args.output.write_text(json.dumps(dict(seconds=time.time()-began, elements=data), indent=2, ensure_ascii=False), encoding='utf-8')
    print(json.dumps(dict(seconds=time.time()-began, elements=len(data), sample=[r['text'] for r in data[:8]])), flush=True)
