"""Recognize isolated printed number labels that paragraph OCR ignores."""
import argparse
import json
import re
from pathlib import Path
import cv2
import numpy as np
from PIL import Image
from rapidocr_onnxruntime import RapidOCR

parser=argparse.ArgumentParser()
parser.add_argument('--work',type=Path,required=True)
parser.add_argument('--models',type=Path,required=True)
args=parser.parse_args()
queue=json.loads((args.work/'number-recovery-queue.json').read_text(encoding='utf-8'))
engine=RapidOCR(rec_model_path=str(args.models/'en_PP-OCRv3_rec_infer.onnx'),intra_op_num_threads=1,inter_op_num_threads=1,use_cls=False)
recovered=[]
for item in queue:
    image=Image.open(item['image']).convert('RGB')
    gray=np.array(image.convert('L'))
    mask=(gray<175).astype(np.uint8)*255
    grouped=cv2.dilate(mask,np.ones((5,12),np.uint8))
    count,labels,stats,centroids=cv2.connectedComponentsWithStats(grouped)
    crops=[];boxes=[]
    for x,y,w,h,area in stats[1:]:
        if h<8 or w<6 or y<8 or area<35:
            continue
        box=[max(0,int(x)-6),max(0,int(y)-6),min(image.width,int(x+w)+6),min(image.height,int(y+h)+6)]
        crops.append(np.array(image.crop(box)))
        boxes.append(box)
    if not crops:
        continue
    recognized,elapsed=engine.text_rec(crops)
    extra=[]
    for (value,score),box in zip(recognized,boxes):
        if not re.match(r'^\s*[0-9IlO]{1,2}[.,):]?\s*$',value) or float(score)<.45:
            continue
        x0,y0,x1,y1=box
        rect=[x0/item['scale']+item.get('originX',0),y0/item['scale']+item.get('originY',0),
              x1/item['scale']+item.get('originX',0),y1/item['scale']+item.get('originY',0)]
        extra.append(dict(text=value,box=rect,score=float(score)))
    output=Path(item['output'])
    data=json.loads(output.read_text(encoding='utf-8-sig')) if output.exists() else dict(lines=[])
    data['lines'].extend(extra)
    output.write_text(json.dumps(data),encoding='utf-8')
    recovered.append(dict(image=Path(item['image']).name,labels=extra))
(args.work/'isolated-number-ocr.json').write_text(json.dumps(recovered,indent=2),encoding='utf-8')
print(json.dumps(dict(strips=len(recovered),examples=recovered[:6]),indent=2),flush=True)
