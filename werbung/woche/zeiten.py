"""Findet zu jedem Satz Anfang und Ende in der Aufnahme: Die Sprechpausen werden so auf die Satzgrenzen verteilt, dass die Satzlängen zur Silbenzahl passen."""
import re, subprocess, json, functools, os
from texte import T
AUS = {"50": "fünfzig", "§": "paragraf", "812": "achthundertzwölf", "265a": "zweihundertfünfundsechzig a", "BGB": "begebe"}
# von Hand nach Gehoerbild der Pausen gesetzt
HAND = {8: {2: [3.07, 4.71], 3: [5.12, 5.53], 4: [5.90, 7.62]}, 13: {12: [19.63, 20.89], 13: [21.30, 24.18]},
        14: {0: [0, 1.72], 1: [2.04, 3.41], 2: [3.59, 4.77], 3: [5.11, 5.89], 4: [6.21, 6.97], 5: [7.33, 8.38]}}
def silben(s):
    s = " ".join(AUS.get(re.sub(r"[!?.,:]", "", w), w) for w in s.split()).lower()
    return max(1, sum(max(1, len(re.findall(r"[aeiouyäöü]+", w))) for w in s.split())) + .35 * s.count(",") + .8
def suche(n):
    o = subprocess.run(["ffmpeg", "-hide_banner", "-i", f"stimme/{n}.mp3", "-af", "silencedetect=n=-34dB:d=0.09", "-f", "null", "-"], capture_output=True, text=True).stderr
    a = [float(x) for x in re.findall(r"silence_start: ([\d.]+)", o)]; e = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", o)]
    D = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f"stimme/{n}.mp3"], capture_output=True, text=True).stdout)
    if a[0] < .05: anf = e[0]; a, e = a[1:], e[1:]
    else: anf = 0
    if D - e[-1] < .4: end = a[-1]; a, e = a[:-1], e[:-1]
    else: end = D
    S = T[n]; w = [silben(s) for s in S]; still = sum(sorted((y - x for x, y in zip(a, e)), reverse=True)[:len(S) - 1]); r = (end - anf - still) / sum(w)
    @functools.lru_cache(None)
    def f(i, j):  # Satz i beginnt nach Pause j-1
        st = anf if j == 0 else e[j - 1]
        if i == len(S) - 1:
            d = (end - st) / r; return ((d - w[i]) ** 2 / w[i], ())
        b = (1e9, ())
        for k in range(j, len(a)):
            d = (a[k] - st) / r
            if d > w[i] * 3 + 4: break
            q, l = f(i + 1, k + 1); c = (d - w[i]) ** 2 / w[i] - 5 * min(.5, e[k] - a[k]) + q
            if c < b[0]: b = (c, (k,) + l)
        return b
    ks = f(0, 0)[1]; st = [anf] + [e[k] for k in ks]; en = [a[k] for k in ks] + [end]
    return [[round(x, 3), round(y, 3)] for x, y in zip(st, en)], r
if __name__ == "__main__":
    Z = {}
    for n in T:
        Z[n], r = suche(n); print(f"== {n}  {r:.3f} s je Silbe")
        for i, p in HAND.get(n, {}).items(): Z[n][i] = p
        for s, (x, y) in zip(T[n], Z[n]): print(f"{x:6.2f} {y:6.2f}  x{(y - x) / r / silben(s):.2f}  {s}")
    json.dump(Z, open("zeiten.json", "w"))
