"""Die 14 Filme fuer die Woche 28.12. bis 3.1. (Nummern 8 bis 21). Rueckgabe je Film: Film-Objekt mit bpm/Grundton/Stil fuer den Ton."""
from film import *
from texte import T
F = {}
def film(n):
    def w(f): F[n] = f; return f
    return w
def reihe(f, von, bis, **k):
    for i in range(von, bis): f.unter(i, T[f.n][i], **k)

@film(8)
def tanken():
    f = Film(8, pausen={7: .1, 12: .15}); c = f.c; f.bpm, f.gr = 140, 33
    f.shot(0, 1, .45, .22, 1.25, 1.45); f.shot(c[1][0], 2, .3, .4, 1.1, 1.35); f.shot(c[2][0], "a9", .55, .75, 1.7, 1.9, ruck=.12, ton="hit")
    f.shot(c[3][0], 1, .55, .2, 1.8, 2.1); f.shot(c[5][0], 1, .25, .65, 1.7, 1.9); f.shot(c[6][0], 1, .3, .62, 2.2, 2.5)
    f.shot(c[7][0], "a8", .5, .25, 1.4, 1.7); f.shot(c[8][0], 1, .55, .18, 2.3, 2.5, ruck=.2, ton="hit"); f.shot(c[9][0], 1, .5, .3, 1.2, 1.5)
    f.shot(c[10][0], 3, .5, .75, 1.0, 1.1); f.shot(c[11][0], 3, .5, .78, 1.25, 1.6); f.shot(c[13][0], "a10", .5, .3, 1.3, 1.6)
    M, E = dict(farbe=WE, aktiv="#8ee7ff"), dict(farbe=WE, aktiv=Y)
    for i, s in enumerate("M M E M M E E M E E M M M E E".split()): f.unter(i, T[8][i], y=1270 if s == "M" else 1200, **(M if s == "M" else E))
    f.t(0, c[2][0], "Diebstahl?", y=330, g=120, farbe=I, grund=Y, art="schlag", dreh=4); f.t(c[2][0], c[3][0], "FALSCH", y=270, g=170, farbe=WE, grund=R, art="schlag", dreh=-6)
    f.t(c[6][0], c[7][0], "Wegnahme", y=380, g=110, farbe=I, grund=WE, dreh=-3)
    f.t(c[8][0], c[10][0], "§ 263 StGB", y=270, g=130, farbe=WE, grund=G, art="schlag", dreh=-4); f.t(c[12][0], f.D, "Kassierer hat nichts gesehen.\nImmer noch Betrug?", y=360, g=62, farbe=I, grund=WE, ton="pop")
    return f

@film(9)
def wein():
    f = Film(9, pausen={7: 1.6}); c = f.c; f.bpm, f.gr = 132, 31
    f.shot(0, 4, .45, .18, 1.35, 1.55); f.shot(c[1][0], 6, .5, .3, 1.2, 1.5, ruck=.1); f.shot(c[2][0], 4, .7, .55, 1.05, 1.2); f.shot(c[3][0], 4, .45, .3, 1.3, 1.6)
    f.shot(c[4][0], 5, .5, .4, 1.05, 1.15); f.shot(c[5][0], 5, .5, .15, 1.6, 2.1, ruck=.25, ton="hit"); f.shot(c[6][0], 6, .5, .35, 1.1, 1.4)
    f.shot(c[7][0], 5, .5, .2, 1.3, 1.5, ton="hit"); f.shot(c[9][0], 4, .4, .15, 1.8, 2.1); f.shot(c[10][0], 6, .5, .3, 1.7, 1.9); f.shot(c[12][0], 6, .3, .7, 1.4, 1.7); f.shot(c[13][0], 4, .45, .2, 1.2, 1.6)
    reihe(f, 0, 15, y=1290)
    f.t(0, c[2][0], "1x winken = Wein gekauft?", y=300, g=76, farbe=I, grund=Y, dreh=-2, art="da")
    f.t(c[2][0], c[3][0], "Der berühmteste Wink\nim Jurastudium", y=330, g=64, farbe=I, grund=WE, dreh=2)
    f.t(c[5][0], c[6][0], "VERKAUFT!", y=380, g=150, farbe=WE, grund=R, art="schlag", dreh=-7)
    a, b = c[6][1] + .1, c[7][0]; f.t(a, b, "Ja", x=300, y=900, g=130, farbe=WE, grund=G, ton="pop"); f.t(a + .15, b, "Nein", x=690, y=900, g=130, farbe=WE, grund=R, ton="pop"); f.balken(a + .2, b, y=1080)
    f.t(c[8][0], c[10][0], "Vertrag: erst mal ja", y=330, g=80, farbe=WE, grund=G, dreh=-2); f.t(c[11][0], c[12][0], "§ 119 I BGB", y=330, g=110, farbe=WE, grund=A, dreh=3, art="schlag")
    f.t(c[12][0], c[13][0], "§ 122 BGB", y=330, g=110, farbe=WE, grund=A, dreh=-3); f.t(c[14][0], f.D, "Vertrag oder kein Vertrag?", y=330, g=70, farbe=I, grund=WE, ton="pop")
    return f

@film(10)
def woerter():
    f = Film(10, dunkel=.35, nach=1.6); c = f.c; f.bpm, f.gr = 144, 35
    f.shot(0, "a3", .5, .25, 1.15, 1.4, dunkel=.1); f.shot(c[1][0], "a3", .6, .6, 1.7, 2.0, dunkel=.1, ruck=.15)
    for q, (i, w, b, x, y) in enumerate(((2, "offensichtlich", "a7", .5, .3), (4, "zweifellos", "a8", .5, .2), (6, "laut\nSachverhalt", 9, .5, .4))):
        j = i + (2 if q < 2 else 3); f.shot(c[i][0], b, x, y, 1.1, 1.5, ton="hit"); e = c[j][0]; m = c[i + 1][0]
        f.t(c[i][0], e, str(q + 1), x=170, y=300, g=150, farbe=I, grund=Y, radius=60, px=52, art="schlag")
        f.t(c[i][0] + .25, e, w, y=760, g=128 if q == 0 else 146, farbe=I, grund=WE, breite=900, dreh=-3, ton="pop")
        def strich(o, t, a=m, l=(410 if q == 0 else 380), h=(0,) if q < 2 else (-78, 78)):
            for r, dy in enumerate(h):
                p = aus((t - a - r * .12) / .22)
                if p > 0: ImageDraw.Draw(o).line((MX - l, 780 + dy, MX - l + 2 * l * p, 780 + dy - 42 * p), fill=R, width=26)
        f.ding(m, e, strich); f.klang(m, "strich")
    reihe(f, 0, 3, y=1270); reihe(f, 3, 4, y=1270); reihe(f, 4, 12, y=1270)
    f.t(c[8][0], c[9][0], "besser: die Folgerung", y=1040, g=66, farbe=WE, grund=G, ton="pop")
    f.shot(c[9][0], "a10", .5, .3, 1.2, 1.5, dunkel=.15)
    for r, w in enumerate(("1  offensichtlich", "2  zweifellos", "3  laut Sachverhalt")): f.t(c[9][0] + .1 + r * .13, c[11][0], w, y=300 + r * 135, g=72, farbe=I, grund=WE, ton="pop")
    f.shot(c[11][0], "a7", .5, .28, 1.2, 1.5, dunkel=.1); f.pfeil(c[11][0] + .15, f.D); return f

@film(11)
def heimlich():
    f = Film(11, tempo=1.06, nach=1.3); c = f.c; f.bpm, f.gr, f.stil = 0, 33, "leise"
    f.shot(0, 7, .6, .45, 1.0, 1.25); f.shot(c[1][0], 7, .4, .75, 1.7, 1.85, ton="kick"); f.shot(c[3][0], 7, .3, .72, 2.2, 2.3, ton="kick"); f.shot(c[4][0], 7, .7, .5, 1.6, 1.7, ton="kick")
    f.shot(c[5][0], 9, .5, .5, 1.05, 1.5, ton="kick"); f.shot(c[6][0], 8, .6, .15, 1.1, 1.2, ton="hit"); f.shot(c[7][0], 8, .65, .2, 1.4, 1.9)
    f.shot(c[8][0], "a2", .42, .62, 1.4, 1.6); f.shot(c[9][0], 7, .6, .5, 1.1, 1.3)
    reihe(f, 0, 11, y=1280, g=80, aktiv=WE)
    k = lambda a, b, s: f.t(a, b, s, y=330, g=96, farbe=I, grund=WE, ton="tick")
    k(c[1][0], c[3][0], "Tag 1"); k(c[3][0], c[4][0], "Tag 2"); k(c[4][0], c[5][0], "Tag 3")
    a, b = c[5]
    def zahl(o, t):
        v = int(4 + 96 * cl((t - a) / (b - a - .35)) ** 1.6); m = text(f"Tag {v}", 96 if v < 100 else 130, I, grund=WE if v < 100 else Y); o.paste(m.convert("RGB"), (MX - m.width // 2, 330 - m.height // 2), m.getchannel("A"))
    f.ding(a, c[6][0], zahl)
    for i in range(14): f.klang(a + (b - a - .35) * (i / 14) ** .6, "tick", .5 + i / 28)
    f.t(c[8][0], f.D, "1. Februar", y=300, g=110, farbe=WE, grund=A, art="schlag"); f.t(c[9][0], f.D, "Warteliste: 31. Januar", y=450, g=64, farbe=I, grund=WE, ton="pop"); f.t(c[10][0], f.D, "gutachten-trainer.de", y=580, g=58, farbe=WE, st="Bold"); return f

@film(12)
def wechselgeld():
    f = Film(12, pausen={4: 1.3, 11: .1}); c = f.c; f.bpm, f.gr = 142, 33
    f.shot(0, 10, .55, .3, 1.15, 1.35); f.shot(c[1][0], 11, .5, .2, 1.4, 1.9, ruck=.15); f.shot(c[2][0], 11, .5, .3, 1.1, 1.25); f.shot(c[4][0], 11, .5, .18, 2.0, 2.2, ruck=.2, ton="hit")
    f.shot(c[5][0], 11, .4, .4, 1.3, 1.5); f.shot(c[6][0], 10, .5, .2, 1.5, 1.8); f.shot(c[7][0], 12, .5, .12, 1.3, 1.45, ruck=.2, ton="hit"); f.shot(c[9][0], 10, .6, .45, 1.8, 2.1, ruck=.1)
    f.shot(c[11][0], 12, .5, .1, 1.15, 1.25); f.shot(c[14][0], 11, .5, .2, 1.5, 1.7); f.shot(c[15][0], 11, .5, .17, 2.1, 2.4, ruck=.15, ton="hit"); f.shot(c[16][0], 12, .5, .12, 1.2, 1.5)
    reihe(f, 0, 18, y=1290)
    f.t(0, c[2][0], "+50 €", y=350, g=190, farbe=WE, grund=G, art="da", dreh=-5)
    a, b = c[2][0], c[4][0]; f.t(a, b, "Strafbar", x=290, y=360, g=88, farbe=WE, grund=R, ton="pop"); f.t(a + .3, b, "Straflos", x=715, y=360, g=88, farbe=WE, grund=G, ton="pop"); f.balken(c[3][1] + .05, b, y=500)
    f.t(c[4][0], c[7][0], "Straflos", y=350, g=130, farbe=WE, grund=G, art="schlag", dreh=-4); f.t(c[9][0], c[11][0], "§ 812 BGB", y=350, g=140, farbe=WE, grund=A, art="schlag", dreh=4)
    f.t(c[13][0], c[14][0], "„Stimmt das so?“", y=350, g=84, farbe=I, grund=WE, ton="pop"); f.t(c[15][0], c[16][0], "„Ja, passt!“", y=350, g=110, farbe=I, grund=Y, art="schlag", dreh=-3); f.t(c[16][0], f.D, "Immer noch straflos?", y=350, g=78, farbe=I, grund=WE, ton="pop"); return f

@film(13)
def krankenwagen():
    f = Film(13, pausen={10: 1.2}, dunkel=.12); c = f.c; f.bpm, f.gr, f.stil = 0, 29, "krimi"
    f.shot(0, 13, .45, .25, 1.4, 1.5, ruck=.3); f.klang(0, "hit"); f.shot(c[1][0], 15, .5, .5, 1.1, 1.3, ton="hit"); f.shot(c[2][0], 13, .5, .25, 1.6, 1.9); f.shot(c[3][0], 13, .3, .3, 1.5, 1.6); f.shot(c[4][0], 14, .55, .5, 1.0, 1.35)
    f.shot(c[5][0], 14, .55, .55, 1.6, 2.2); f.shot(c[6][0], 15, .5, .5, 1.5, 1.4, ruck=.4, ton="krach"); f.shot(c[7][0], 15, .55, .5, 1.05, 1.1, dunkel=.4, ton="kick"); f.shot(c[8][0], 13, .7, .25, 1.5, 1.8)
    f.shot(c[10][0], 13, .5, .3, 1.1, 1.3); f.shot(c[11][0], 14, .55, .55, 1.3, 1.5); f.shot(c[12][0], 15, .5, .5, 1.3, 1.5, ruck=.2, ton="hit"); f.shot(c[13][0], 15, .5, .55, 1.6, 1.9); f.shot(c[14][0], 13, .5, .25, 1.3, 1.5, dunkel=.35); f.shot(c[15][0], 16, .45, .27, 1.8, 2.2)
    reihe(f, 0, 17, y=1300, aktiv="#ff6a55")
    f.t(0, c[3][0], "1 Schlag. 1 Toter.\nKein Totschlag?", y=330, g=80, farbe=WE, grund="#a51d14", art="da")
    a, b = c[9][1] + .05, c[10][0]; f.t(c[8][0], b, "Ja", x=310, y=360, g=110, farbe=WE, grund=G, ton="pop"); f.t(c[8][0] + .2, b, "Nein", x=690, y=360, g=110, farbe=WE, grund=R, ton="pop"); f.balken(a, b, y=500)
    f.t(c[11][0], c[12][0], "kausal", y=340, g=110, farbe=WE, grund=G, ton="pop"); f.t(c[12][0], c[14][0], "nicht zurechenbar", y=340, g=90, farbe=WE, grund=R, art="schlag", dreh=-3)
    f.t(c[14][0], c[15][0], "Objektive\nZurechnung", y=380, g=120, farbe=I, grund=WE, art="schlag"); f.t(c[15][0], f.D, "Und jetzt?", y=330, g=110, farbe=I, grund=Y, dreh=-3, ton="pop"); return f

@film(14)
def schwarz():
    f = Film(14, nach=1.2); c = f.c; f.bpm, f.gr = 140, 35
    f.shot(0, 18, .5, .3, 1.35, 1.5); f.shot(c[1][0], 17, .55, .25, 1.3, 1.5, ruck=.15, ton="hit"); f.shot(c[3][0], "a10", .5, .75, 1.6, 1.9); f.shot(c[4][0], 18, .5, .22, 1.6, 1.9); f.shot(c[6][0], 17, .55, .25, 1.6, 1.8, ruck=.2, ton="hit")
    f.shot(c[7][0], 17, .5, .5, 1.05, 1.3); f.shot(c[9][0], 18, .5, .5, 1.0, 1.0); f.shot(c[11][0], 17, .58, .22, 1.9, 2.3); f.shot(c[12][0], 18, .5, .4, 1.0, 1.0)
    for i, s in enumerate("M E E E M M E E E M M E M M".split()):
        if i not in (10, 12): f.unter(i, T[14][i], y=1560 if i == 13 else 1270, farbe=WE, aktiv="#8ee7ff" if s == "M" else Y)
    f.t(0, c[1][0], "Schwarzfahren = Betrug?", y=300, g=78, farbe=I, grund=Y, art="da"); f.t(c[2][0], c[4][0], "Wer irrt sich hier?", y=300, g=84, farbe=I, grund=WE, ton="pop")
    f.t(c[7][0], c[9][0], "§ 265a StGB", y=300, g=120, farbe=WE, grund=R, art="schlag", dreh=-3)
    shirt = text("ICH FAHRE\nSCHWARZ", 92, "#14151c", rand=False, st="Black")
    f.bild(c[10][0], c[11][0], shirt, x=540, y=1235, art="schlag"); f.bild(c[12][0], f.D, shirt, x=540, y=1235, art="da"); f.klang(c[10][0], "hit")
    f.t(c[12][0], f.D, "Team Ja", x=235, y=300, g=78, farbe=WE, grund=G, ton="pop"); f.t(c[12][0] + .4, f.D, "Team Nein", x=715, y=300, g=78, farbe=WE, grund=R, ton="pop"); return f

@film(15)
def wahrfalsch():
    f = Film(15, 25.4); f.bpm, f.gr = 136, 33
    f.shot(0, 20, .55, .55, 1.15, 1.4); f.t(0, 2.0, "Schaffst du\nalle 3?", y=420, g=130, farbe=I, grund=Y, art="da", dreh=-3); f.t(.7, 2.0, "Die letzte ist fies.", y=1200, g=110, ton="hit", art="schlag")
    l = ((19, .5, .5, "Ein Vertrag braucht eine Unterschrift.", 0, "Ein Handschlag reicht meistens. Sogar „ok“ per Nachricht."), (20, .6, .5, "Wer schläft, hat keinen Gewahrsam.", 0, "Klaust du ihm den Rucksack, ist das trotzdem Diebstahl."), (21, .5, .35, "Ein 7-Jähriger darf ein Geschenk ohne Eltern annehmen.", 1, "Wenn es ihm nur Vorteile bringt: § 107 BGB."))
    for i, (b, x, y, s, w, g) in enumerate(l):
        a = 2.0 + i * 7.0; r = a + 4.2; e = a + 7.0
        f.shot(a, b, x, y, 1.05, 1.25, ton="wisch"); f.shot(r, b, x, y, 1.45, 1.6, dunkel=.35, ruck=.15, ton="hit")
        f.t(a, e, f"{i + 1}/3", x=140, y=230, g=60, farbe=I, grund=Y); f.t(a + .05, r, s, y=540, g=80, farbe=I, grund=WE, breite=780)
        f.t(a + 1.0, r, "Wahr", x=290, y=1130, g=110, farbe=WE, grund=G, ton="pop"); f.t(a + 1.15, r, "Falsch", x=710, y=1130, g=110, farbe=WE, grund=R, ton="pop"); f.balken(a + 1.4, r - .02, y=1270)
        f.t(r, e, "WAHR" if w else "FALSCH", y=560, g=190, farbe=WE, grund=G if w else R, art="schlag", dreh=-6); f.t(r + .35, e, g, y=980, g=76, farbe=WE, breite=800, ton="pop")
    f.shot(23.0, 20, .55, .55, 1.6, 1.8, ton="hit"); f.t(23.0, f.D, "0, 1, 2 oder 3?", y=480, g=112, farbe=I, grund=Y, dreh=-3); f.t(23.3, f.D, "Schreib deine Punktzahl in die Kommentare", y=1200, g=84, ton="pop"); return f

@film(16)
def chat():
    f = Film(16, 21.2); f.bpm, f.gr = 128, 31; f.shot(0, "#eceef4")
    l = [(0, 0, "du studierst doch jura"), (.9, 1, "leider ja"), (2.1, 0, "mein nachbar parkt auf MEINEM platz"), (3.5, 0, "darf ich den abschleppen lassen??"), (5.6, 1, "kommt drauf an"), (6.8, 0, "auf was"), (8.6, 1, "kommt drauf an"), (9.8, 0, "ja oder nein"), (11.3, 1, "grundsätzlich ja"), (12.6, 0, "DANKE"), (13.8, 1, "es sei denn"), (15.0, 0, "ich frag die KI"), (16.6, 0, "die sagt auch kommt drauf an")]
    bl = [(t, w, text(s, 56, WE if w else I, 640, grund=A if w else WE, st="Medium", links=True, radius=40, px=38, py=22)) for t, w, s in l]
    ys = []; y = 0
    for t, w, b in bl: ys.append(y); y += b.height + 26
    def male(o, t):
        n = [i for i, q in enumerate(bl) if q[0] <= t]; unten = lambda i: ys[i] + bl[i][2].height
        ziel = lambda i: max(0, unten(i) - 1010); i = n[-1]; v = ziel(i - 1) if i else 0; sc = v + (ziel(i) - v) * aus((t - bl[i][0]) / .3)
        for j in n:
            b = bl[j][2]; p = max(.3, feder(t - bl[j][0] + .06, 20, .7)); q = b if abs(p - 1) < .01 else b.resize((round(b.width * p), round(b.height * p)), Image.BILINEAR)
            x = (930 - q.width) if bl[j][1] else 60; yy = 420 + ys[j] - sc + (b.height - q.height); o.paste(q.convert("RGB"), (round(x), round(yy)), q.getchannel("A"))
        tipp = [q for q in bl if q[1] and q[0] - 1.0 < t < q[0]]
        if tipp and t > 5:
            for r in range(3): ImageDraw.Draw(o).ellipse((790 + r * 44, 1450 - 12 * max(0, math.sin(t * 9 - r)), 816 + r * 44, 1476 - 12 * max(0, math.sin(t * 9 - r))), fill="#8d93a8")
        d = ImageDraw.Draw(o); d.rectangle((0, 0, W, 385), fill="#ffffff"); d.line((0, 385, W, 385), fill="#d5d8e2", width=3); d.ellipse((60, 215, 180, 335), fill="#f2a65a"); d.text((120, 275), "O", font=schrift(64), fill=WE, anchor="mm")
        d.text((210, 250), "Onkel Olaf", font=schrift(54, "Bold"), fill=I, anchor="lm"); d.text((210, 312), "schreibt nur bei Rechtsfragen", font=schrift(36, "Medium"), fill="#7a8096", anchor="lm")
    f.ding(0, 18.6, male)
    for t, w, s in l[1:]: f.klang(t, "blip" if w else "pop")
    f.shot(18.6, "a11", .5, .42, 1.4, 1.8, ton="hit"); f.t(18.6, f.D, "Jura im Familienchat", y=360, g=80, farbe=I, grund=Y, dreh=-2); f.t(18.9, f.D, "Was fragen dich deine immer?", y=1230, g=96, ton="pop"); return f

@film(17)
def luecke():
    f = Film(17, 20.6); f.bpm, f.gr = 138, 35; f.shot(0, "#14162a")
    f.t(0, 8.6, "Hier fehlt was.", y=300, g=112, art="da", farbe=Y, rand=False); f.t(.6, 8.6, "Betrug, § 263 I StGB", y=420, g=54, rand=False, st="SemiBold", ton="pop")
    p = ["Täuschung über Tatsachen", "Irrtum", None, "Vermögensschaden", "Vorsatz", "Bereicherungsabsicht"]
    for i, s in enumerate(p):
        a = 1.0 + i * .28; y = 580 + i * 140
        if s: f.bild(a, 13.2, text(f"{i + 1}  {s}", 58, I, 860, grund=WE, st="Bold", links=True), x=500, y=y, art="steig"); f.klang(a, "pop", .7)
        else:
            f.bild(a, 9.0, text("3  ? ? ?", 58, WE, 860, grund=R, st="Bold", links=True), x=500, y=y, art="pop"); f.bild(9.0, 13.2, text("3  Vermögensverfügung", 64, WE, 860, grund=G, st="ExtraBold", links=True), x=500, y=y, art="schlag"); f.klang(a, "pop")
    f.t(3.0, 8.95, "Du hast 5 Sekunden", y=1440, g=60, rand=False, farbe=Y); f.balken(3.4, 8.95, y=1500); f.klang(9.0, "hit")
    f.t(9.0, 13.2, "Das Opfer gibt es selbst her.", y=350, g=80, farbe=WE, rand=False, breite=800); f.t(10.8, 13.2, "Genau das unterscheidet Betrug vom Diebstahl.", y=1500, g=54, farbe=Y, rand=False, ton="pop")
    f.shot(13.2, "a8", .5, .2, 1.3, 1.6, dunkel=.25, ton="hit"); f.t(13.2, 16.8, "Steht das Wort im § 263?", y=420, g=96, farbe=I, grund=WE); f.t(14.8, 16.8, "Nein.", y=1150, g=200, art="schlag", ton="hit")
    f.shot(16.8, "a7", .5, .28, 1.3, 1.6, dunkel=.15); f.t(16.8, f.D, "Warum prüfst du es dann trotzdem?", y=420, g=92, farbe=I, grund=Y, breite=760); f.t(17.8, f.D, "Schreib's in die Kommentare", y=1240, g=84, ton="pop"); return f

@film(18)
def pov():
    f = Film(18, 17.0); f.bpm, f.gr, f.stil = 0, 33, "drop"
    f.shot(0, "a7", .5, .28, 1.1, 1.35); f.t(0, 3.2, "POV: Zivilrecht lief RICHTIG gut", y=1200, g=92, art="da"); f.shot(3.2, "a10", .5, .4, 1.05, 1.1); f.t(3.2, 5.0, "in der Bahn nach Hause", y=1250, g=80)
    f.t(5.0, 6.8, "Moment.", y=1250, g=130); f.shot(5.0, "a10", .5, .3, 1.35, 1.6, ton="kick"); f.shot(6.8, "a10", .5, .27, 1.9, 2.3, ton="kick"); f.t(6.8, 9.0, "war A nicht erst SIEBZEHN?", y=1380, g=104)
    for i in range(5): f.klang(5.2 + i * .8, "herz")
    f.shot(9.0, "a11", .5, .42, 1.5, 2.2, ruck=.35, ton="krach"); f.t(9.0, 11.4, "§§ 106 ff. BGB", y=380, g=130, farbe=WE, grund=R, art="schlag", dreh=-5); f.t(9.4, 11.4, "KOMPLETT vergessen", y=1250, g=100, art="schlag", ton="hit")
    f.shot(11.4, "a8", .5, .2, 1.2, 1.4, ton="hit"); f.t(11.4, 13.6, "und die Hälfte der Punkte lag genau da", y=1230, g=88)
    f.shot(13.6, "a5", .33, .6, 1.4, 1.6); f.t(13.6, f.D, "Kennst du das Gefühl?\nDann folg uns.", y=1250, g=92); f.pfeil(14.2, f.D); return f

@film(19)
def frist():
    f = Film(19, 18.6); f.bpm, f.gr = 144, 33; f.shot(0, A)
    f.t(0, 8.6, "STOPP!", y=290, g=150, farbe=WE, grund=R, art="da", dreh=-4); f.t(.5, 8.6, "Du hast dich im Vertrag geirrt.", y=520, g=84, rand=False, art="steig", ton="pop", breite=820); f.t(1.7, 8.6, "Wie lange kannst du anfechten?", y=730, g=84, farbe=Y, rand=False, art="steig", ton="pop", breite=820)
    for i, (b, s) in enumerate((("A", "14 Tage"), ("B", "1 Jahr"), ("C", "unverzüglich"))):
        y = 920 + i * 155; k = lambda gr, fa: text(f"{b}   {s}", 72, fa, 860, grund=gr, st="Bold", links=True, px=44)
        f.bild(2.8 + i * .3, 8.6, k(WE, I), x=500, y=y, art="steig"); f.klang(2.8 + i * .3, "pop")
        f.bild(8.6, 12.6, k(G if b == "C" else "#6f68ee", WE if b == "C" else "#c9c6ff"), x=500, y=y, art="schlag" if b == "C" else "da")
    f.balken(4.0, 8.58, y=1400); f.klang(8.6, "hit")
    f.t(8.6, 12.6, "C!", y=330, g=230, farbe=Y, rand=False, art="schlag"); f.t(9.0, 12.6, "Ohne schuldhaftes Zögern: § 121 I BGB", y=640, g=76, rand=False, breite=800, ton="pop")
    f.shot(12.6, 12, .5, .12, 1.2, 1.5, dunkel=.15, ton="hit"); f.t(12.6, f.D, "Und wenn dich jemand zum Vertrag gezwungen hat?", y=400, g=80, farbe=I, grund=WE, breite=780)
    f.t(14.6, f.D, "Gleiche Frist oder mehr?", y=1200, g=96, art="schlag", ton="hit"); f.t(15.6, f.D, "Schreib's in die Kommentare", y=1390, g=64, farbe=Y, ton="pop"); return f

@film(20)
def zwei():
    f = Film(20, 19.6); f.bpm, f.gr, f.stil = 0, 33, "leise"
    def haelften(o, t):
        for i, (n, cx, cy) in enumerate(((8, .62, .2), (7, .62, .45))):
            b = foto(n); z = 1.15 + .012 * t; k = max(W / b.width, 960 / b.height) * z; bw, bh = W / k, 960 / k; x = cl(cx * b.width - bw / 2, 0, b.width - bw); y = cl(cy * b.height - bh / 2, 0, b.height - bh)
            o.paste(b.resize((W, 960), Image.BICUBIC, (x, y, x + bw, y + bh)), (0, i * 960))
        ImageDraw.Draw(o).rectangle((0, 954, W, 966), fill=WE)
    f.shot(0, I); f.ding(0, 14.4, haelften)
    f.t(0, 3.2, "Zwei Studierende. Gleiche Klausur.", y=960, g=74, farbe=I, grund=Y, art="da", breite=760)
    for i, (a, o_, u) in enumerate(((3.2, "liest die Lösung", "schreibt selbst"), (6.0, "„kann ich“", "streicht die Hälfte"), (8.8, "liest noch eine Lösung", "schreibt nochmal"))):
        e = a + 2.8; f.t(a, e, f"Woche {i + 1}", y=960, g=64, farbe=I, grund=WE, ton="kick"); f.t(a + .3, e, o_, y=700, g=78, ton="pop"); f.t(a + 1.1, e, u, y=1330, g=78, ton="pop")
    f.t(11.6, 14.4, "Wer sitzt ruhiger in der Klausur?", y=960, g=74, farbe=I, grund=Y, breite=760, ton="hit")
    f.shot(14.4, 7, .6, .45, 1.1, 1.3, dunkel=.2, ton="hit"); f.t(14.4, f.D, "Ab 1. Februar üben wir das Schreiben.", y=420, g=88, breite=800); f.t(15.8, f.D, "Warteliste: Start schon am 31. Januar", y=1090, g=62, farbe=WE, grund=A, breite=760, ton="pop"); f.t(16.8, f.D, "Link in der Bio", y=1290, g=80, ton="pop"); return f

@film(21)
def emojis():
    f = Film(21, 23.4); f.bpm, f.gr = 140, 31; f.shot(0, "#ffd84a")
    def zeichen(a, b, z, y=760):
        for i, q in enumerate(z): gr = 270 if len(z) < 4 else 215; f.bild(a + .12 * i, b, emo(q, gr), x=MX + (i - (len(z) - 1) / 2) * (gr + 22), y=y); f.klang(a + .12 * i, "pop")
    f.t(0, 1.9, "Errate das Delikt", y=480, g=140, farbe=I, rand=False, art="da"); zeichen(.0, 1.9, "🕵⚖❓", 960)
    for i, (z, s, p, bg) in enumerate((("🔥🏠", "Brandstiftung", "§ 306 StGB", "#ff9f6b"), ("🤥📄✍", "Urkundenfälschung", "§ 267 StGB", "#8fd3ff"), ("🚗💥🏃💨", "Unfallflucht", "§ 142 StGB", "#b9f08c"))):
        a = 1.9 + i * 5.6; r = a + 3.7; e = a + 5.6; f.shot(a, bg); f.t(a, r, ("Leicht", "Mittel", "Schwer")[i], y=320, g=110, farbe=WE, grund=I); zeichen(a + .1, e, z); f.balken(a + .9, r - .02, y=1080, farbe=WE); f.klang(r, "hit")
        f.t(r, e, s, y=1090, g=112 if i != 1 else 92, farbe=WE, grund=G, art="schlag", dreh=-3); f.t(r + .25, e, p, y=1270, g=72, farbe=I, rand=False)
    a = 18.7; f.shot(a, "#ff8fb1", ton="hit"); f.t(a, f.D, "Endgegner", y=320, g=120, farbe=WE, grund=R, art="schlag", dreh=-4); zeichen(a + .2, f.D, "📸🤫💰"); f.t(a + 1.4, f.D, "Keine Auflösung. Schreib's in die Kommentare.", y=1160, g=84, farbe=I, rand=False, ton="hit"); return f
