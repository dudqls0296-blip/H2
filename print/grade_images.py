# -*- coding: utf-8 -*-
"""연말호 편집본용 사진 보정 — H2 폴더에서 실행:  python print/grade_images.py
   images/ 의 원본은 건드리지 않고, 보정본을 images/print/ 에 만든다.
   · 컬러: 색상은 틀지 않고(하늘이 분홍으로 변하지 않게) 채도만 살짝 낮추고, 매트한 대비와 미세한 필름 그레인
   · 흑백(images/print/bw/): 파트 표지용. 깊은 검정과 부드러운 밝은 부분, 아주 옅은 따뜻한 톤
   · 긴 변 2600px로 제한해 PDF 용량을 줄임 (B5 높이 기준 약 255dpi)
   필요 패키지: pip install opencv-python numpy pillow"""
import os, glob
import numpy as np, cv2
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
SRC = os.path.join(ROOT, "images")
OUT = os.path.join(SRC, "print")
MAXPX = 2600
BW_LIST = ["articles/president-3.jpg", "articles/moon-3.jpg", "articles/hair-2.jpg", "articles/farm-6.jpg"]
rng = np.random.default_rng(2026)

def curve(L, contrast, black, white):
    x = L / 255.0
    x = 0.5 + (x - 0.5) * contrast                       # 대비
    x = np.clip(x, 0, 1)
    x = x * x * (3 - 2 * x) * 0.35 + x * 0.65             # 부드러운 S커브
    return black + x * (white - black)                    # 매트(검정 살짝 띄움)

def grain(shape, amount):
    n = rng.normal(0, amount, shape[:2]).astype(np.float32)
    return cv2.GaussianBlur(n, (0, 0), 0.6)

def resize(bgr):
    h, w = bgr.shape[:2]
    if max(h, w) > MAXPX:
        s = MAXPX / max(h, w)
        bgr = cv2.resize(bgr, (int(w * s), int(h * s)), interpolation=cv2.INTER_AREA)
    return bgr

def grade_color(bgr):
    lab = cv2.cvtColor(bgr, cv2.COLOR_BGR2LAB).astype(np.float32)
    L, a, b = lab[..., 0], lab[..., 1] - 128, lab[..., 2] - 128
    L = curve(L, 1.04, 10, 247) + grain(bgr.shape, 3.0)
    a, b = a * 0.84, b * 0.84 + 1.5                        # 채도만 낮추고, 아주 약간 따뜻하게(노랑 쪽) — 마젠타 이동 없음
    out = np.dstack([np.clip(L, 0, 255), np.clip(a + 128, 0, 255), np.clip(b + 128, 0, 255)]).astype(np.uint8)
    return cv2.cvtColor(out, cv2.COLOR_LAB2BGR)

def grade_bw(bgr):
    f = bgr.astype(np.float32)
    L = 0.25 * f[..., 0] + 0.60 * f[..., 1] + 0.15 * f[..., 2]   # 녹색 비중을 높인 흑백 변환(피부·잔디가 깨끗하게)
    L = curve(L, 1.16, 14, 244) + grain(bgr.shape, 3.4)
    L = np.clip(L, 0, 255)
    return np.dstack([L - 3, L, L + 3]).clip(0, 255).astype(np.uint8)  # BGR: 아주 옅은 웜톤

def save_jpg(path, bgr):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    cv2.imwrite(path, bgr, [cv2.IMWRITE_JPEG_QUALITY, 88, cv2.IMWRITE_JPEG_OPTIMIZE, 1])

def main():
    files = [p for p in glob.glob(os.path.join(SRC, "**", "*.*"), recursive=True)
             if os.sep + "print" + os.sep not in p and p.lower().endswith((".jpg", ".jpeg", ".png"))]
    n = 0
    for p in files:
        rel = os.path.relpath(p, SRC).replace(os.sep, "/")
        if p.lower().endswith(".png"):                    # 배구공 컷아웃 등 투명 PNG
            im = Image.open(p).convert("RGBA")
            rgb = cv2.cvtColor(np.array(im)[..., :3], cv2.COLOR_RGB2BGR)
            g = cv2.cvtColor(grade_color(rgb), cv2.COLOR_BGR2RGB)
            out = Image.fromarray(np.dstack([g, np.array(im)[..., 3]]))
            dst = os.path.join(OUT, rel); os.makedirs(os.path.dirname(dst), exist_ok=True)
            out.save(dst); n += 1
            continue
        bgr = cv2.imread(p)
        if bgr is None: continue
        bgr = resize(bgr)
        save_jpg(os.path.join(OUT, rel), grade_color(bgr)); n += 1
        if rel in BW_LIST:
            save_jpg(os.path.join(OUT, "bw", rel), grade_bw(bgr)); n += 1
    print("보정본", n, "장 →", OUT)

if __name__ == "__main__":
    main()
