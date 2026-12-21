"""표지용 보정: ① 잘려 있던 공 윗부분 복원 ② 하늘을 위로 E px 확장(아래는 같은 만큼 잘라 B5 비율 유지) ③ 사진 속 공을 지우고 하늘로 채움(공은 따로 얹음)
python print/cover_sky.py → images/print/articles/cover-2026-sky.jpg, cover-2026-ball-full.png"""
import os, numpy as np, cv2
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'images') + '/'
E = 300
# ① 공
b = cv2.imread(R + 'articles/cover-2026-ball.png', cv2.IMREAD_UNCHANGED)
a = b[:, :, 3]
cnts, _ = cv2.findContours((a > 128).astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
c = max(cnts, key=cv2.contourArea)[:, 0, :]
pts = c[c[:, 1] > 8].astype(np.float64)
A = np.c_[2 * pts[:, 0], 2 * pts[:, 1], np.ones(len(pts))]
cx, cy, k = np.linalg.lstsq(A, (pts ** 2).sum(1), rcond=None)[0]
r = np.sqrt(k + cx ** 2 + cy ** 2)
cap = int(np.ceil(r - cy)) + 2
H, W = a.shape
nb = np.zeros((H + cap, W, 4), np.uint8); nb[cap:] = b
yy, xx = np.mgrid[0:H + cap, 0:W]
dist = np.sqrt((xx - cx) ** 2 + (yy - (cy + cap)) ** 2)
src_row = cap + 4
ref = nb[src_row, :, :3].astype(np.float32)
# 기준 줄의 가장자리 어두워짐을 걷어 낸 '평평한' 색
dref = dist[src_row]
shade = lambda d: np.clip(1 - 0.55 * np.clip((d - 0.80 * r) / (0.20 * r), 0, 1) ** 1.6, 0, 1)
flat = ref / np.maximum(shade(dref), .35)[:, None]
fill = np.repeat(flat[None], cap + 6, 0) * shade(dist[:cap + 6])[..., None]
fill = cv2.GaussianBlur(fill, (0, 0), 2.2)
m = (dist[:cap + 6] <= r + 1) & (yy[:cap + 6] < src_row)
reg = nb[:cap + 6, :, :3]
reg[m] = np.clip(fill[m], 0, 255).astype(np.uint8)
alpha = np.clip((r + .8 - dist) * 255 / 1.6, 0, 255).astype(np.uint8)
nb[:, :, 3] = np.where(yy < src_row + 2, alpha, nb[:, :, 3])
al = nb[:, :, 3]
al = cv2.erode(al, np.ones((7, 7), np.uint8))
al = cv2.GaussianBlur(al, (0, 0), 1.0)
nb[:, :, 3] = al
cv2.imwrite(R + 'print/articles/cover-2026-ball-full.png', nb)
# ② 하늘 확장 + ③ 사진 속 공 지우기
im = cv2.imread(R + 'print/articles/cover-2026.jpg'); h, w = im.shape[:2]
f = im.astype(np.float32)
s = (0.35761 * w) / W
bx = 0.242297 * w
bm = cv2.resize((a > 20).astype(np.uint8), (int(round(W * s)), int(round(H * s))), interpolation=cv2.INTER_NEAREST)
mask = np.zeros((h, w), np.uint8)
x0 = int(round(bx)); mask[0:bm.shape[0], x0:x0 + bm.shape[1]] = bm[:, :w - x0]
mask = cv2.dilate(mask, np.ones((71, 71), np.uint8))
rng = np.random.default_rng(1)
top = f[0:160][:, mask[0] == 0]
noise_sd = float((top - cv2.GaussianBlur(top, (0, 0), 6)).std())
xs = np.arange(w)
for y in range(h):
    mm = mask[y] > 0
    if not mm.any(): continue
    for ch in range(3):
        f[y, mm, ch] = np.interp(xs[mm], xs[~mm], cv2.GaussianBlur(f[y:y+1, :, ch], (0, 0), 3)[0][~mm])
    f[y, mm] += rng.normal(0, noise_sd, (mm.sum(), 3))
cv2.imwrite(R + 'print/articles/cover-2026-noball.jpg', np.clip(f, 0, 255).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 92])  # 공을 지운 원본 비율 사진(에디토리얼 표지용)
rowmean = f[0:160].mean(1)
slope = (rowmean[:40].mean(0) - rowmean[80:120].mean(0)) / (20 - 100)
colprof = f[0:60].mean(0)
okc = mask[0:60].max(0) == 0
for ch in range(3):
    colprof[~okc, ch] = np.interp(xs[~okc], xs[okc], colprof[okc, ch])
colprof = cv2.GaussianBlur(colprof[None], (0, 0), 25)[0]
base = colprof - colprof.mean(0) + rowmean[:30].mean(0)
ext = np.stack([base + slope * (-(E - i)) * 0.6 for i in range(E)])
ext += rng.normal(0, noise_sd, ext.shape)
out = np.vstack([ext, f])[:h]
cv2.imwrite(R + 'print/articles/cover-2026-sky.jpg', np.clip(out, 0, 255).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 92])
print('ball top % =', (E - cap * s) / h * 100)
