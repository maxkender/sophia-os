"""Remake d'un post gagnant sur un autre persona (prototype, étape 1).

  python3 remake.py <dossier_source> <persona> <id_post>

Pour chaque image du dossier source (dans l'ordre des noms) :
 1. description par vision (pose, cadrage, tenue, décor, objets, lumière) ;
 2. génération Z-Image Turbo : slide « persona » = modèle entraîné du persona + contrôle de pose
    + décor et palette de sa fiche ; slide « objet » = contrôle de profondeur, sans modèle entraîné ;
 3. contrôle par vision (même personne, texte ou logo, personne en trop) : un seul nouvel essai ;
 4. JPEG 1080 × 1440 sans métadonnées dans posts/<id_post>/<persona>/, et manifeste avec le coût.
"""
import sys, os, json, glob, random; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import falkit as f
from decrire import decrire
from PIL import Image

RACINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REAL = "Realistic unedited iPhone photo, natural skin texture with fine pores, slight grain, true-to-life colours, no text, no logos, no brand names."

def lora_url(nom):
    s = json.dumps(json.load(open(f"{RACINE}/personas/{nom}/lora.json")))
    import re
    return re.findall(r'https://[^"]+\.safetensors', s)[0]

def prompt_persona(fi, d, k):
    couleurs = fi["palette"]; c1, c2 = couleurs[k % len(couleurs)], couleurs[(k + 2) % len(couleurs)]
    decor = fi["decors"].get(d.get("decor"), "") or "a place that fits her life in " + fi["ville"]
    amies = ""
    if int(d.get("autres_personnes") or 0) > 0:
        a = fi["amies"][0]; amies = f" Next to her, her friend {a['prenom']}: {a['description']}; the friend looks clearly different from her."
    return (f"photo of {fi['token']}, {fi['physique']}. {d.get('cadrage','')}. {d.get('pose','')}. "
            f"Her outfit: {d.get('tenue','')}, in {c1} and {c2}, {fi['style'].split(':')[0]} style. "
            f"Setting: {decor}. Objects: {d.get('objets','')}. Light: {d.get('lumiere','')}.{amies} {REAL}")

def prompt_objet(fi, d):
    return (f"{d.get('cadrage','')} photo of {d.get('objets','')}, homemade, styled with {fi['palette'][0]} and {fi['palette'][1]} tableware, "
            f"in {fi['decors'].get('cuisine','a bright kitchen')}. Light: {d.get('lumiere','')}. {REAL}")

QC = ('Image 1 is the reference face of our model. Image 2 is a new photo. Return JSON: {"meme_personne": true/false (is the main woman in image 2 the same person as image 1? '
      'true if her face is hidden by a phone but hair and body match), "texte_ou_logo": true/false (any readable text, brand or logo), '
      '"personnes_en_trop": number of other people than expected, "defauts": short list of visible AI defects (hands, limbs, faces), "ok": true/false overall}')
QC_OBJ = 'Return JSON: {"texte_ou_logo": true/false, "defauts": "short list of visible AI defects", "ok": true/false overall}'

def generer(fi, d, src, k, seed):
    if d.get("type") == "persona":
        model = "fal-ai/z-image/turbo/controlnet/lora"
        body = {"prompt": prompt_persona(fi, d, k), "image_url": f.uri(src, 1536), "preprocess": "pose", "control_scale": 0.75,
                "loras": [{"path": lora_url(fi["slug"]), "scale": 1.0}]}
    else:
        model = "fal-ai/z-image/turbo/controlnet"
        body = {"prompt": prompt_objet(fi, d), "image_url": f.uri(src, 1536), "preprocess": "depth", "control_scale": 0.6}
    body.update({"image_size": {"width": 1080, "height": 1440}, "seed": seed, "output_format": "png", "enable_safety_checker": True})
    return model, body

def main(src_dir, nom, post_id):
    fi = json.load(open(f"{RACINE}/personas/{nom}/fiche.json"))
    out = f"{RACINE}/posts/{post_id}/{nom}"; os.makedirs(f"{out}/brut", exist_ok=True)
    srcs = sorted(glob.glob(f"{src_dir}/*.jpg")) + sorted(glob.glob(f"{src_dir}/*.png"))
    avant = f.solde(); manifeste = {"persona": nom, "source": src_dir, "slides": [], "appels": {"generation": 0, "vision": 0}}
    descs = [decrire(s) for s in srcs]; manifeste["appels"]["vision"] += len(srcs)
    # première passe en parallèle
    seeds = [random.randint(1, 10**9) for _ in srcs]
    jobs = {k: generer(fi, d, s, k, seeds[k]) for k, (d, s) in enumerate(zip(descs, srcs))}
    res = f.run_many({k: v for k, v in jobs.items()}); manifeste["appels"]["generation"] += len(jobs)
    face = f.uri(f"{RACINE}/personas/{nom}/{fi['visage']}", 768, 85)
    for k, (d, s) in enumerate(zip(descs, srcs)):
        essais = []
        for essai in range(2):
            r = res[k] if essai == 0 else f.run(*generer(fi, d, s, k, random.randint(1, 10**9)))
            if essai == 1: manifeste["appels"]["generation"] += 1
            if "images" not in r: essais.append({"erreur": str(r)[:200]}); continue
            p = f.telecharger(r["images"][0]["url"], f"{out}/brut/slide_{k+1}_{essai}.png")
            if d.get("type") == "persona":
                qc = f.vision([face, f.uri(p, 768, 85)], QC)
            else:
                qc = f.vision([f.uri(p, 768, 85)], QC_OBJ)
            manifeste["appels"]["vision"] += 1
            essais.append({"image": p, "qc": qc})
            if qc.get("ok") is True: break
        meilleur = next((e for e in reversed(essais) if e.get("qc", {}).get("ok")), None) or next((e for e in essais if "image" in e), None)
        final = None
        if meilleur:
            im = Image.open(meilleur["image"]).convert("RGB").resize((1080, 1440), Image.LANCZOS)
            tmp = f"{out}/brut/slide_{k+1}_final.png"; im.save(tmp)
            final = f.jpeg_propre(tmp, f"{out}/slide_{k+1}.jpg")
        manifeste["slides"].append({"source": s, "description": d, "prompt": jobs[k][1]["prompt"], "essais": essais, "final": final})
    apres = f.solde()
    manifeste["solde_avant"], manifeste["solde_apres"] = avant, apres
    json.dump(manifeste, open(f"{out}/manifeste.json", "w"), indent=1, ensure_ascii=False)
    f.noter(f"remake {post_id} {nom}", avant, apres, manifeste["appels"]["generation"], json.dumps(manifeste["appels"]))
    print(json.dumps({"slides": [x["final"] for x in manifeste["slides"]], "appels": manifeste["appels"],
                      "qc": [[e.get("qc") for e in x["essais"]] for x in manifeste["slides"]]}, ensure_ascii=False, indent=1))

if __name__ == "__main__":
    main(*sys.argv[1:4])
