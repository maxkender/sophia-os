import sys, os, io, json, zipfile, urllib.request; sys.path.insert(0, "."); import falkit as f
from jeu import SHOTS, P
TOK = {"lily": "lilyhx", "mia": "miarv"}
def zipper(nom):
    b = io.BytesIO(); z = zipfile.ZipFile(b, "w")
    d = f"../personas/{nom}"
    imgs = [(f"{d}/visage.jpg", "close-up portrait facing the camera, plain background")] + [(f"{d}/jeu/{k:02d}.jpg", s) for k, s in enumerate(SHOTS)]
    for i, (p, s) in enumerate(imgs):
        z.write(p, f"{i:02d}.jpg"); z.writestr(f"{i:02d}.txt", f"photo of {TOK[nom]}, {P[nom]}, {s}")
    z.close(); return b.getvalue()
def upload(data, name):
    r = urllib.request.Request("https://rest.alpha.fal.ai/storage/upload/initiate?storage_type=fal-cdn-v3",
        data=json.dumps({"content_type": "application/zip", "file_name": name}).encode(), headers=f.H, method="POST")
    j = json.load(urllib.request.urlopen(r, timeout=60))
    urllib.request.urlopen(urllib.request.Request(j["upload_url"], data=data, headers={"Content-Type": "application/zip"}, method="PUT"), timeout=300)
    return j["file_url"]
if __name__ == "__main__":
    a = f.solde(); qs = {}
    for nom in sys.argv[1:]:
        url = upload(zipper(nom), f"{nom}.zip"); print(nom, "zip", url)
        qs[nom] = f.soumettre("fal-ai/z-image-trainer", {"image_data_url": url, "training_type": "content", "default_caption": f"photo of {TOK[nom]}"})
        print(nom, "soumis", qs[nom].get("request_id"))
    for nom, q in qs.items():
        r = f.attendre(q, budget=3600); json.dump(r, open(f"../personas/{nom}/lora.json", "w"), indent=1); print(nom, json.dumps(r)[:400])
    f.noter("entrainement", a, f.solde(), 0, "z-image-trainer " + " ".join(sys.argv[1:]))
