# Cookie (Ania Kruk, OFL, nom réservé « Cookie ») étendue aux lettres de nos langues qui lui manquent (ő, š, ž, ș, ț, ă, ş, ğ, İ…),
# sous un autre nom (« Biscuit Script », comme l'OFL l'exige pour une version modifiée) : ses propres accents (aigu, caron,
# point du i, virgule) posés comme dans ses lettres accentuées (é, á, ó, É), sa brève dessinée à sa graisse.
# python3 outils/cookie-etendu.py → polices/BiscuitScript-400.ttf
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import RecordingPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen
f = TTFont("polices/Cookie-400.ttf"); gs = f.getGlyphSet(); glyf = f["glyf"]; cm = f.getBestCmap()
def contours(name):
    r = RecordingPen(); gs[name].draw(r); out, cur = [], []
    for op, a in r.value:
        cur.append((op, a))
        if op in ("closePath", "endPath"): out.append(cur); cur = []
    return out
def bbox(cs):
    b = BoundsPen(gs); [getattr(b, op)(*a) for c in cs for op, a in c]; return b.bounds
def dessine(pen, cs, dx=0, dy=0):
    t = TransformPen(pen, (1, 0, 0, 1, dx, dy))
    for c in cs:
        for op, a in c: getattr(t, op)(*a)
def centre(cs, y0=-10, y1=10000):
    pts = [p for c in cs for op, a in c for p in a if y0 <= p[1] <= y1]
    return (min(p[0] for p in pts) + max(p[0] for p in pts)) / 2
nom = lambda ch: f.getBestCmap()[ord(ch)]
# ses accents
haut = lambda g, y: [c for c in contours(g) if bbox([c])[1] > y]
bas = lambda g, y: [c for c in contours(g) if bbox([c])[3] < y]
AIGU = contours("acute"); CARON = contours("caron"); POINT = haut(nom("i"), 300); VIRG = contours("comma")
# son décalage (penché) : l'aigu de é, á, ó par rapport au centre de sa lettre ; de É par rapport à E
dec_min = sum(centre(haut(nom(a), 380)) - centre(contours(nom(b)), 0, 365) for a, b in (("é", "e"), ("á", "a"), ("ó", "o"))) / 3
gap_min = sum(bbox(haut(nom(a), 380))[1] for a in "éáó") / 3 - 365
dec_maj = centre(haut(nom("É"), 600)) - centre(contours(nom("E")), 0, 600); hE = bbox(contours(nom("E")))[3]
gap_maj = bbox(haut(nom("É"), 600))[1] - hE
def breve():
    """Sa brève : un croissant à la graisse de son caron."""
    p = RecordingPen(); import math
    R, r_ = 75, 52; cx, cy = 0, 0
    pts_o = [(cx + R * math.cos(math.radians(a)), cy - R * 0.75 * math.sin(math.radians(a))) for a in range(0, 181, 15)]
    pts_i = [(cx + r_ * math.cos(math.radians(a)), cy - r_ * 0.6 * math.sin(math.radians(a))) for a in range(180, -1, -15)]
    c = [("moveTo", (pts_o[0],))] + [("lineTo", (q,)) for q in pts_o[1:]] + [("lineTo", (q,)) for q in pts_i] + [("closePath", ())]
    return [c]
BREVE = breve()
def place(acc, x, ybas):
    b = bbox(acc); return acc, x - (b[0] + b[2]) / 2, ybas - b[1]
def double_aigu():
    b = bbox(AIGU); w = b[2] - b[0]
    return [[(op, tuple((p[0] - w * 0.42, p[1]) for p in a)) for op, a in c] for c in AIGU] + [[(op, tuple((p[0] + w * 0.42, p[1]) for p in a)) for op, a in c] for c in AIGU]
AJOUTS = {}
def ajoute(ch, base, acc, maj=False, dessous=False, dx_extra=0):
    cs = contours(nom(base))
    if dessous:
        x = centre(cs, -10, 200) + dx_extra; b = bbox(acc)
        dy = -40 - b[3]; dx = x - (b[0] + b[2]) / 2
    else:
        if maj: x = centre(cs, 0, 600) + dec_maj; yb = bbox(cs)[3] + gap_maj
        else: x = centre(cs, 0, 365) + dec_min; yb = max(365, bbox(cs)[3]) + gap_min
        x += dx_extra; b = bbox(acc); dx = x - (b[0] + b[2]) / 2; dy = yb - b[1]
    pen = TTGlyphPen(gs); dessine(pen, cs); dessine(pen, acc, dx, dy)
    AJOUTS[ch] = (pen.glyph(), f["hmtx"][nom(base)])
ajoute("š", "s", CARON); ajoute("ž", "z", CARON); ajoute("č", "c", CARON); ajoute("Š", "S", CARON, maj=True); ajoute("Ž", "Z", CARON, maj=True); ajoute("Č", "C", CARON, maj=True)
ajoute("ő", "o", double_aigu()); ajoute("ű", "u", double_aigu()); ajoute("Ő", "O", double_aigu(), maj=True); ajoute("Ű", "U", double_aigu(), maj=True)
ajoute("ă", "a", BREVE); ajoute("ğ", "g", BREVE); ajoute("Ă", "A", BREVE, maj=True); ajoute("Ğ", "G", BREVE, maj=True)
ajoute("ș", "s", VIRG, dessous=True); ajoute("ț", "t", VIRG, dessous=True); ajoute("Ș", "S", VIRG, dessous=True); ajoute("Ț", "T", VIRG, dessous=True)
ajoute("ş", "s", VIRG, dessous=True); ajoute("Ş", "S", VIRG, dessous=True); ajoute("ţ", "t", VIRG, dessous=True)   # sa cédille fait corps avec son ç : sa virgule
ajoute("İ", "I", POINT, maj=True)
order = f.getGlyphOrder()
for ch, (g, mtx) in AJOUTS.items():
    n = "uni%04X" % ord(ch)
    order.append(n); glyf.glyphs[n] = g; f["hmtx"][n] = mtx
f.setGlyphOrder(order); glyf.glyphOrder = order
for t in f["cmap"].tables:
    if t.isUnicode():
        for ch in AJOUTS: t.cmap[ord(ch)] = "uni%04X" % ord(ch)
f["maxp"].numGlyphs = len(order)
if "post" in f: f["post"].formatType = 3.0
for r in f["name"].names:
    s = r.toUnicode()
    if "Cookie" in s: r.string = s.replace("Cookie", "Biscuit Script")
f.save("polices/BiscuitScript-400.ttf")
print("ajoutées :", "".join(AJOUTS))
