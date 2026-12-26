# v13_look.py FOLDER : where the red (elbow) and blue (hand) dots of each picture really are, against where the rig says they should be
import sys, cv2, numpy as np
bad = n = 0; D = sys.argv[1]
for l in open(D + '/list.txt', encoding='utf-8').read().split('\n'):
    if not l: continue
    f, ex, ey, hx, hy, noend, why = l.split('\t'); im = cv2.imread(f'{D}/{f}.png', cv2.IMREAD_UNCHANGED).astype(int)
    if im.shape[2] == 4: im = im * (im[..., 3:] > 200)
    B, G, R = im[..., 0], im[..., 1], im[..., 2]; r = []
    for m, x, y in ((R > 200) & (G < 60) & (B < 60), float(ex), float(ey)), ((B > 200) & (G < 60) & (R < 60), float(hx), float(hy)):
        q = np.argwhere(m); r.append(999 if len(q) < 30 else float(np.hypot(q[:, 1].mean() + .5 - x, q[:, 0].mean() + .5 - y)))
    good = r[0] < 6 and (noend == '1' or r[1] < 6); n += 1; bad += not good; print('PASS' if good else 'FAIL', f'{why}: elbow off by {r[0]:.1f} px, hand by {r[1]:.1f} px')
print(f'{n - bad} of {n} pictures right')
