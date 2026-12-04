"""Outils fal du prototype « pods influenceurs » (étape 1).

Prototype en Python, à porter en TypeScript dans l'atelier du podz s'il est retenu.
- run(model, body) : file d'attente fal (soumettre, attendre, rendre le JSON).
- uri(path) : image locale en data URI (JPEG).
- solde() : solde du compte fal, pour mesurer le coût réel (avant / après).
"""
import base64, io, json, os, time, urllib.request, urllib.error
from PIL import Image

KEY = os.environ["FAL_KEY"]
H = {"Authorization": f"Key {KEY}", "Content-Type": "application/json"}
ICI = os.path.dirname(os.path.abspath(__file__))
JOURNAL = os.path.join(ICI, "depenses.json")

def _req(url, body=None, timeout=120):
    r = urllib.request.Request(url, data=json.dumps(body).encode() if body is not None else None,
                               headers=H, method="POST" if body is not None else "GET")
    return json.load(urllib.request.urlopen(r, timeout=timeout))

def solde():
    r = urllib.request.Request("https://rest.alpha.fal.ai/billing/user_balance", headers=H)
    return float(urllib.request.urlopen(r, timeout=30).read())

def uri(path, max_side=2048, quality=93):
    im = Image.open(path).convert("RGB")
    im.thumbnail((max_side, max_side))
    b = io.BytesIO(); im.save(b, "JPEG", quality=quality)
    return "data:image/jpeg;base64," + base64.b64encode(b.getvalue()).decode()

def soumettre(model, body):
    return _req(f"https://queue.fal.run/{model}", body)

def attendre(q, budget=900):
    t = time.time()
    while time.time() - t < budget:
        st = _req(q["status_url"])["status"]
        if st == "COMPLETED":
            try:
                return _req(q["response_url"])
            except urllib.error.HTTPError as e:
                return {"erreur": e.read().decode()[:400]}
        if st in ("FAILED", "CANCELLED"):
            return {"erreur": st}
        time.sleep(4)
    return {"erreur": "délai"}

def run(model, body, budget=900):
    return attendre(soumettre(model, body), budget)

def run_many(jobs, budget=900):
    """jobs: {nom: (model, body)} -> {nom: résultat}, en parallèle sur la file."""
    qs = {n: soumettre(m, b) for n, (m, b) in jobs.items()}
    return {n: attendre(q, budget) for n, q in qs.items()}

def telecharger(url, path):
    urllib.request.urlretrieve(url, path); return path

def noter(etape, avant, apres, n, detail=""):
    j = json.load(open(JOURNAL)) if os.path.exists(JOURNAL) else []
    j.append({"le": time.strftime("%Y-%m-%dT%H:%M:%S"), "etape": etape, "usd": round(avant - apres, 4), "images": n, "detail": detail})
    json.dump(j, open(JOURNAL, "w"), indent=1, ensure_ascii=False)

VISION = "openrouter/router/vision"

def vision(image_urls, prompt, model="google/gemini-3-flash-preview", system="Reply with valid JSON only, no markdown."):
    r = _req(f"https://fal.run/{VISION}", {"image_urls": image_urls, "prompt": prompt, "system_prompt": system,
                                           "model": model, "temperature": 0, "reasoning": False}, timeout=180)
    txt = r.get("output") or r.get("text") or ""
    txt = txt.strip().removeprefix("```json").removeprefix("```").removesuffix("```").strip()
    try:
        return json.loads(txt)
    except Exception:
        return {"brut": txt}

def jpeg_propre(src, dst, quality=93):
    """Réécrit l'image en JPEG sans aucune métadonnée (ni EXIF, ni XMP, ni ICC, ni C2PA), puis vérifie."""
    im = Image.open(src).convert("RGB")
    im.save(dst, "JPEG", quality=quality, optimize=True)   # Pillow n'écrit ni EXIF ni ICC si on ne les lui donne pas
    data = open(dst, "rb").read(); i = 2; restes = []
    while i + 4 <= len(data) and data[i] == 0xFF:
        m = data[i + 1]
        if m == 0xDA: break
        n = (data[i + 2] << 8) | data[i + 3]
        if (0xE1 <= m <= 0xEF) or m == 0xFE: restes.append(hex(m))
        i += 2 + n
    if restes: raise RuntimeError(f"métadonnées restantes dans {dst}: {restes}")
    return dst
