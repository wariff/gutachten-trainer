"""Entfernt den Fantasietext, den der Bildgenerator in die Fotos gemalt hat, und schneidet sie zu. Quelle: Ordner mit den Originalen, Ziel: bilder/"""
import sys, numpy as np
from PIL import Image, ImageFilter
Q = sys.argv[1]
# Bild: ([Textfelder als Anteile x0,y0,x1,y1], Zuschnitt)
R = {1:([(.05,.36,.95,.43)],None), 2:([(.10,.52,.95,.59)],(.10,.24,.99,.90)), 3:([],(.0,.0,.99,.70)), 4:([(0,0,1,.065)],(0,.06,1,1)),
 5:([(.02,.39,.98,.55)],None), 6:([],(0,.045,1,1)), 7:([],None), 8:([],None), 9:([],None), 10:([],(.20,.27,.80,.87)), 11:([(.12,.47,.88,.60)],None),
 12:([],None), 13:([(.15,.45,.85,.51)],(0,.04,1,.97)), 14:([(.22,.48,.78,.53)],None), 15:([],None), 16:([(.10,.53,.95,.63),(.08,.74,.92,.80)],None),
 17:([(.2,.46,.8,.53)],None), 18:([(.40,.525,.65,.56),(0,.76,1,1)],(0,0,1,.80)), 19:([(.0,.04,1,.10)],(.0,.045,1,.81)), 20:([],None), 21:([(.33,.53,.70,.61)],(0,.09,1,1))}
def weich(q, r):  # Mittelwert im Quadrat mit Radius r ueber Summentabelle
    p = np.pad(q.astype(np.float64), ((r + 1, r), (r + 1, r), (0, 0))).cumsum(0).cumsum(1); k = 2 * r + 1
    return (p[k:, k:] - p[:-k, k:] - p[k:, :-k] + p[:-k, :-k]) / k ** 2
for n, (felder, schnitt) in R.items():
    if len(sys.argv) > 2 and str(n) not in sys.argv[2:]: continue
    b = Image.open(f"{Q}/{n}.png").convert("RGB"); W, H = b.size; a = np.asarray(b).astype(np.float32); M = np.zeros((H, W), bool)
    for x0, y0, x1, y1 in felder:
        s = slice(int(y0 * H), int(y1 * H)), slice(int(x0 * W), int(x1 * W)); g = a[s].min(2); dunkel = n == 18 and y0 < .6
        um = np.asarray(Image.fromarray(a[s].mean(2).astype(np.uint8)).filter(ImageFilter.MedianFilter(61 if n in (5, 12) else 31))).astype(float)
        m = (a[s].mean(2) < um - 25) if dunkel else (g > um + 38)
        k = 13 if n in (5, 12, 11, 16) else 9
        M[s] |= np.asarray(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(k))) > 0
    if M.any():  # Loch von grob nach fein aus der Umgebung fuellen
        ys, xs = np.where(M); y0, y1, x0, x1 = max(0, ys.min() - 20), min(H, ys.max() + 20), max(0, xs.min() - 20), min(W, xs.max() + 20)
        c = a[y0:y1, x0:x1].copy(); m = M[y0:y1, x0:x1]; w = (~m).astype(np.float32)[..., None]; z = np.zeros_like(c); fertig = np.zeros(m.shape, bool)
        for r in (3, 6, 12, 24, 48):
            f = lambda q: weich(q, r)
            gew = f(w)[..., 0]; neu = (gew > .12) & ~fertig; z[neu] = (f(c * w) / np.maximum(gew, 1e-3)[..., None])[neu]; fertig |= neu
        c[m] = z[m]
        for _ in range(250):  # glaetten
            l = (np.roll(c, 1, 0) + np.roll(c, -1, 0) + np.roll(c, 1, 1) + np.roll(c, -1, 1)) / 4; c[m] = l[m]
        c[m] += np.random.default_rng(1).normal(0, 3, c.shape)[m]; a[y0:y1, x0:x1] = c
    b = Image.fromarray(a.clip(0, 255).astype(np.uint8))
    if schnitt: b = b.crop((int(schnitt[0] * W), int(schnitt[1] * H), int(schnitt[2] * W), int(schnitt[3] * H)))
    b.save(f"bilder/{n}.jpg", quality=92)
