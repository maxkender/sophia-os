# fg-010 : efface une fois ses textes des slides 2 à 6 (ses cartes lavande) par inpainting classique (OpenCV Telea,
# sans IA) : dans chaque boîte, les pixels proches de la couleur de son texte (et leur bord adouci), dilatés de 11 px, puis lissés (ses fonds sont unis).
# Le `masque` du rendu laissait une plaque claire là où une légende touche le bas d'une carte blanche.
# Usage : python3 outils/fg010-effacer.py (depuis pods/fitgirl ; une seule fois, sur ses slides reprises).
import cv2, numpy as np, json, importlib.util
SRC = "7716627232281742623"
spec = importlib.util.spec_from_file_location("fg010", "outils/fg010.py")
def boites():
    src = open("outils/fg010.py").read().split("# ---------- slide 7")[0]
    ns = {"__name__": "x"}; exec(src.replace("json.dump", "#"), ns); return ns
ns = boites()
def effacer(n, regions):
    f = f"images/siennes/{SRC}/{n}.jpg"; im = cv2.imread(f); rgb = im[..., ::-1].astype(int)
    m = np.zeros(im.shape[:2], np.uint8)
    for (x, y, l, h, hexa, tol) in regions:
        c = np.array([int(hexa[i:i + 2], 16) for i in (1, 3, 5)])
        sub = rgb[y:y + h, x:x + l]
        fond = np.median(sub.reshape(-1, 3), axis=0)
        # un pixel de son texte : plus proche de sa couleur que du fond (bords adoucis compris)
        dt = np.abs(sub - c).sum(axis=2); df = np.abs(sub - fond).sum(axis=2)
        m[y:y + h, x:x + l] |= ((dt < tol) | ((dt < df) & (df > 30))).astype(np.uint8) * 255
    m = cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3)), iterations=11)
    out = cv2.inpaint(im, m, 6, cv2.INPAINT_TELEA)
    # Ses fonds sont unis : dans la zone effacée, un lissage efface les marbrures du JPEG autour de ses lettres
    # (fondu sur 6 px au bord de la zone).
    lisse = cv2.GaussianBlur(out, (0, 0), 7)
    a = cv2.GaussianBlur((m > 0).astype(np.float32), (0, 0), 2)[..., None]
    out = (lisse * a + out * (1 - a)).astype(np.uint8)
    cv2.imwrite(f, out, [cv2.IMWRITE_JPEG_QUALITY, 95])
    print(f, int((m > 0).sum()), "px")
# slide 2 : ses 4 blocs (titre + description), dans sa colonne de texte
effacer(2, [(522, yt - 10, 446, yd - yt + 140, "#331B33", 160) for (yt, yd) in ns["s2rows"]])
for n in (3, 4, 5, 6):
    r = []
    for (t, s, _) in ns["CAP"][n]:
        r.append((t[0] - 5, t[1] - 5, t[2] - t[0] + 10, t[3] - t[1] + 10, ns["TIT"], 150))
        r.append((s[0] - 5, s[1] - 5, s[2] - s[0] + 10, s[3] - s[1] + 10, ns["SUB"], 120))
    pt = ns["PILL"][n][1]
    r.append((pt[0] - 6, pt[1] - 6, pt[2] - pt[0] + 12, pt[3] - pt[1] + 12, ns["PIL_"], 120))
    effacer(n, r)
