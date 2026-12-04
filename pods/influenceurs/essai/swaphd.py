"""Échange de visage en haute définition (prototype).

  python3 swaphd.py <photo> <persona> <sortie> [--passe refsd|sd|nano|ref|zimage|seedvr|aucune]

1. vision : cadre du visage principal (box_2d, 0-1000) ;
2. recadrage carré autour de la tête (2,2 × le visage), mis à 1024 px ;
3. fal-ai/face-swap sur ce recadrage (le visage y est grand, donc net) ;
4. passe de détail sur le recadrage seulement ;
5. recollage avec un masque elliptique adouci.
"""
import sys, os, io, json, base64, urllib.request; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import falkit as f
from PIL import Image, ImageDraw, ImageFilter
RACINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def b64(im):
    b = io.BytesIO(); im.save(b, "JPEG", quality=94); return "data:image/jpeg;base64," + base64.b64encode(b.getvalue()).decode()
def charger(url): return Image.open(io.BytesIO(urllib.request.urlopen(url, timeout=120).read())).convert("RGB")

def cadre_visage(im):
    r = f.vision([b64(im.copy().resize((im.width * 1024 // max(im.size), im.height * 1024 // max(im.size))))],
                 'Detect the face of the main young woman. Return JSON {"box_2d": [ymin, xmin, ymax, xmax] normalised 0-1000, "visible": true|false}. '
                 'visible is false when no face, or when eyes AND mouth are hidden (by a phone, hands, hair) or she faces away. If not visible, box_2d null.')
    b = r.get("box_2d")
    if not b or not r.get("visible", True): return None
    y0, x0, y1, x1 = b; W, H = im.size
    return (x0 * W / 1000, y0 * H / 1000, x1 * W / 1000, y1 * H / 1000)

def passe(crop, nom, mode, face_url):
    if mode == "aucune": return crop
    if mode == "nano":
        r = f.run("fal-ai/nano-banana/edit", {"prompt": "Keep this photo exactly the same: same person, same identity, same expression, same hair, same light and colours. Only make the skin look like an unedited iPhone photo: fine natural pores, subtle texture, a hint of natural redness, no smoothing, no beauty filter. Do not change the face shape.", "image_urls": [b64(crop)], "num_images": 1, "output_format": "png"})
    elif mode in ("ref", "refsd"):
        p = ("Image 1 is a candid phone photo. Image 2 shows the face of one woman. Make the woman in image 1 be exactly the woman of image 2: "
             "same face shape, eyes and eye colour, eyebrows, nose, lips, jawline. Keep everything else of image 1 identical: pose, head angle, "
             "expression, hair, clothes, background, light, colours, grain and sharpness. Real unedited iPhone skin with fine pores, no smoothing, no makeup change.")
        if mode == "ref":
            r = f.run("fal-ai/nano-banana/edit", {"prompt": p, "image_urls": [b64(crop), face_url], "num_images": 1, "output_format": "png"})
        else:
            r = f.run("fal-ai/bytedance/seedream/v4.5/edit", {"prompt": p, "image_urls": [b64(crop), face_url], "num_images": 1, "image_size": {"width": crop.width, "height": crop.height}})
    elif mode == "zimage":
        r = f.run("fal-ai/z-image/turbo/image-to-image", {"prompt": "close-up unedited iPhone photo of a young woman, natural skin texture with fine pores, subtle freckles, natural light, sharp eyes, real hair strands", "image_url": b64(crop), "strength": 0.3, "image_size": {"width": crop.width, "height": crop.height}, "output_format": "png"})
    elif mode == "seedvr":
        r = f.run("fal-ai/seedvr/upscale/image", {"image_url": b64(crop.resize((crop.width // 2, crop.height // 2))), "upscale_factor": 2})
    imgs = r.get("images") or ([r["image"]] if "image" in r else [])
    if not imgs: print("passe échouée", mode, str(r)[:200]); return crop
    return charger(imgs[0]["url"]).resize(crop.size, Image.LANCZOS)

def swaphd(src, nom, sortie, mode="sd"):
    fi = json.load(open(f"{RACINE}/personas/{nom}/fiche.json"))
    face_url = f.uri(f"{RACINE}/personas/{nom}/{fi['visage']}", 1024)
    im = Image.open(src).convert("RGB"); W, H = im.size
    c = cadre_visage(im)
    if not c: print("pas de visage visible : photo gardée telle quelle"); im.save(sortie, quality=94); return sortie
    x0, y0, x1, y1 = c; cx, cy = (x0 + x1) / 2, (y0 + y1) / 2; s = max(x1 - x0, y1 - y0) * 2.2
    bx = [int(max(0, cx - s / 2)), int(max(0, cy - s / 2)), int(min(W, cx + s / 2)), int(min(H, cy + s / 2))]
    crop = im.crop(bx); taille = crop.size; up = crop.resize((1024, int(1024 * taille[1] / taille[0])), Image.LANCZOS)
    if mode == "sd":  # Seedream seul, sans échange préalable
        sw, mode = up, "refsd"
    else:
        r = f._req("https://fal.run/fal-ai/face-swap", {"base_image_url": b64(up), "swap_image_url": face_url}, timeout=300)
        sw = charger(r["image"]["url"]).resize(up.size, Image.LANCZOS)
    sw = passe(sw, nom, mode, face_url)
    sw = sw.resize(taille, Image.LANCZOS)
    m = Image.new("L", taille, 0); w, h = taille
    ImageDraw.Draw(m).ellipse((int(w * .12), int(h * .08), int(w * .88), int(h * .95)), fill=255); m = m.filter(ImageFilter.GaussianBlur(max(4, w // 18)))
    im.paste(sw, bx[:2], m); im.save(sortie, quality=94)
    return sortie

if __name__ == "__main__":
    mode = sys.argv[sys.argv.index("--passe") + 1] if "--passe" in sys.argv else "sd"
    swaphd(sys.argv[1], sys.argv[2], sys.argv[3], mode)
