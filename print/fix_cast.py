"""사진 자체에 분홍(마젠타) 기가 낀 컷의 색만 바로잡는다. grade_images.py 다음에 실행.
python print/fix_cast.py"""
import os, cv2, numpy as np
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'images', 'print', 'articles')
SHIFT = {"farm-6.jpg": (-4.5, 2.5)}   # LAB a*, b* 이동량 (음수 a* = 분홍기 빼기)
for name, (da, db) in SHIFT.items():
    p = os.path.join(R, name)
    im = cv2.imread(p)
    lab = cv2.cvtColor(im, cv2.COLOR_BGR2LAB).astype(np.float32)
    lab[..., 1] += da; lab[..., 2] += db
    out = cv2.cvtColor(np.clip(lab, 0, 255).astype(np.uint8), cv2.COLOR_LAB2BGR)
    cv2.imwrite(p, out, [cv2.IMWRITE_JPEG_QUALITY, 92])
    print(name, "fixed")
