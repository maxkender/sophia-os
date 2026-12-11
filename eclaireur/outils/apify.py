#!/usr/bin/env python3
"""Les outils TikTok de l'agent éclaireur (acteurs Apify deepmine~tiktok-video-search
pour la recherche, clockworks~tiktok-scraper pour les profils).

Trois commandes, à lancer depuis la racine du dépôt :

  python3 -I eclaireur/outils/apify.py chercher --pays DE --reste 12.5 "Lernmethoden" "Abi Tipps"
      Recherche par mots-clés, slideshows compris, sur les 3 derniers mois
      (deepmine, 08/12 : 10 fois moins cher que clockworks et plus de
      slideshows, avec toutes leurs images). Rend les COMPTES qui publient des
      slideshows, pas les posts : un compte trouvé dix fois compte une fois.
      `--acteur clockworks` : l'ancienne recherche (section Top, sans date).

  python3 -I eclaireur/outils/apify.py profils --pays DE --reste 12.5 --posts 12 compte1 compte2
      Relève les derniers posts de chaque compte : part de slideshows, vues,
      taille du catalogue, date du dernier slideshow.

  python3 -I eclaireur/outils/apify.py planche compte1 compte2 compte3
      Gratuit. Assemble les 5 premières slides du meilleur slideshow de chaque
      compte (déjà relevé) en une image à lire. `--rang 2` prend le deuxième.

  python3 -I eclaireur/outils/apify.py x --reste 0.80 --depuis 2 "tiktok slideshow" @meetshukla_
      La piste Twitter (X), acteur kaitoeasyapi. Une cible avec @ (ou from:)
      est un compte suivi : ses tweets, réponses comprises ; sinon c'est une
      recherche (réponses exclues, `--reponses` pour les garder). Rend les
      tweets UTILES (un lien TikTok, un lien Google Sheets ou des images),
      puis les lignes PSEUDOS (comptes TikTok), SHEETS et AUTEURS (comptes X à
      suivre peut-être). `--planche` assemble aussi leurs images en JPEG.

  python3 -I eclaireur/outils/apify.py xplanche
      Gratuit. Refait la planche des images du dernier relevé X (`--fichier`
      pour un autre).

`--reste` est obligatoire pour les commandes payantes : c'est ce qu'il reste
du budget du jour (`select public.sources_eclaireur_budget();`). La commande
estime son coût et refuse de partir s'il dépasse le reste.

Le brut est gardé dans eclaireur/sortie/ (hors git). Chaque commande payante
finit par une ligne « JOURNAL » : c'est ce qu'il faut écrire dans
`sources_recherches`.

Le jeton Apify est injecté par le proxy de la session : rien à fournir.
"""

import argparse
import concurrent.futures as cf
import datetime as dt
import io
import json
import pathlib
import re
import statistics
import sys
import time
import urllib.error
import urllib.request

ACTEUR = "clockworks~tiktok-scraper"
# 08/12 (veille 0a) : la recherche passe par deepmine~tiktok-video-search. Mesuré le 08/12 sur
# 4 mots-clés × 15 : 16 slideshows sur 60 (clockworks : 11), toutes les images des slides
# (`photos`), 0,0102 $ les 60 (clockworks : 0,103 $). Facturé au résultat : 0,00017 à
# 0,00025 $ selon le palier ; on estime au plus haut.
ACTEUR_RECHERCHE = "deepmine~tiktok-video-search"
USD_PAR_RESULTAT_RECHERCHE = 0.00025
# 08/12 (piste Twitter, plan 2b) : kaitoeasyapi, le moins cher du store qui fasse à la fois la
# recherche (syntaxe X : since:, from:, tri Latest) et les comptes (from:), avec les médias et les
# liens dépliés. 0,0001 $ le tweet au palier GOLD (le nôtre), 0,00014 $ en dessous ; apidojo~tweet-
# scraper : 0,0004 $. Au moins 20 tweets par requête, parfois un peu plus : on estime à 0,00014 $
# et 25 % de marge. Plafond X : 30 $ par mois (AGENT.md, « La piste Twitter (X) »).
ACTEUR_X = "kaitoeasyapi~twitter-x-data-tweet-scraper-pay-per-result-cheapest"
USD_PAR_TWEET = 0.00014
API = "https://api.apify.com/v2"
SORTIE = pathlib.Path(__file__).resolve().parents[1] / "sortie"
# Mesuré le 12/11 sur 3 465 posts : 0,0031 $ le post. On estime un peu au-dessus.
USD_PAR_POST = 0.0035
SANS_TELECHARGEMENT = {
    "shouldDownloadVideos": False,
    "shouldDownloadCovers": False,
    "shouldDownloadSlideshowImages": False,
}
# 08/12 : le réseau des sessions refuse les hôtes tiktokcdn. Pour `profils`, Apify garde les images des slideshows
# et les couvertures dans le stockage du run (`downloadLink` sur api.apify.com, autorisé) ; `planche` les lit là.
# Mesuré le 08/12 : aucun événement facturé en plus (≈ 0,03 $ le compte à 12 posts, comme avant). Jamais les vidéos.
IMAGES_CHEZ_APIFY = {
    "shouldDownloadVideos": False,
    "shouldDownloadCovers": True,
    "shouldDownloadSlideshowImages": True,
}


def appel(url: str, corps: dict | None = None):
    requete = urllib.request.Request(
        url,
        data=json.dumps(corps).encode() if corps is not None else None,
        headers={"content-type": "application/json"},
        method="POST" if corps is not None else "GET",
    )
    with urllib.request.urlopen(requete, timeout=120) as reponse:
        return json.load(reponse)


class RunEchoue(Exception):
    pass


def lancer(entree: dict, attendus: int, reste: float, acteur: str = ACTEUR, usd: float = USD_PAR_POST, plafond: float | None = None) -> tuple[list[dict], float]:
    """Lance un run, attend sa fin, rend (items, coût en $)."""
    try:
        return executer(entree, attendus, reste, acteur, usd, plafond)
    except RunEchoue as e:
        sys.exit(str(e))


def executer(entree: dict, attendus: int, reste: float, acteur: str, usd: float, plafond: float | None = None) -> tuple[list[dict], float]:
    estime = attendus * usd
    if estime > reste:
        sys.exit(f"REFUS : environ {estime:.2f} $ pour {attendus} posts, il reste {reste:.2f} $ aujourd'hui.")
    # `plafond` : Apify arrête lui-même le run à ce montant (acteurs facturés au résultat).
    options = f"?maxTotalChargeUsd={plafond:.4f}" if plafond else ""
    # Asynchrone : le proxy de la session coupe une requête au bout de ~30 s.
    run = appel(f"{API}/acts/{acteur}/runs{options}", entree)["data"]
    debut = time.time()
    while run["status"] in ("READY", "RUNNING"):
        if time.time() - debut > 1500:
            sys.exit(f"Le run Apify {run['id']} tourne encore après 25 min : relis-le plus tard, ne le relance pas.")
        time.sleep(10)
        run = appel(f"{API}/actor-runs/{run['id']}")["data"]
    if run["status"] != "SUCCEEDED":
        raise RunEchoue(f"Run Apify {run['id']} : {run['status']}")
    items, debut_lot = [], 0
    while True:
        lot = appel(f"{API}/datasets/{run['defaultDatasetId']}/items?clean=true&limit=1000&offset={debut_lot}")
        items += lot
        if len(lot) < 1000:
            break
        debut_lot += 1000
    # Apify chiffre un run quelques secondes après sa fin (vu le 12/11 : 0,00 $
    # pour 40 posts). On relit, et à défaut on compte au tarif mesuré, pour que
    # le budget du jour ne soit jamais sous-estimé.
    cout = float(run.get("usageTotalUsd") or 0)
    for _ in range(3):
        if cout > 0 or not items:
            break
        time.sleep(5)
        cout = float(appel(f"{API}/actor-runs/{run['id']}")["data"].get("usageTotalUsd") or 0)
    if cout == 0 and items:
        cout = len(items) * usd
    return items, cout


def depuis_deepmine(item: dict) -> dict:
    """Un résultat de deepmine~tiktok-video-search, aux noms de clockworks (le reste de l'outil,
    `planche` compris, ne connaît que ceux-là)."""
    photos = item.get("photos") or []
    return {
        "id": str(item.get("videoId") or ""),
        "authorMeta": {
            "name": item.get("authorUsername"),
            "fans": item.get("authorFollowers"),
            "signature": item.get("authorBio") or "",
            "video": item.get("authorVideos"),
        },
        "isSlideshow": bool(item.get("isPhotoPost")),
        "slideshowImageLinks": [{"downloadLink": u} for u in photos],
        "playCount": item.get("plays"),
        "diggCount": item.get("likes"),
        "shareCount": item.get("shares"),
        "collectCount": item.get("saves"),
        "commentCount": item.get("comments"),
        "createTimeISO": item.get("postedAt") or "",
        "text": item.get("caption") or "",
        "textLanguage": item.get("captionLanguage"),
        "searchQuery": item.get("keyword"),
        "webVideoUrl": item.get("videoUrl"),
        "musicMeta": {"musicName": item.get("soundTitle")},
        "source": ACTEUR_RECHERCHE,
    }


def rechercher(requetes: list[str], args) -> tuple[list[dict], float]:
    """La recherche par mots-clés : deepmine (slideshows compris, 3 derniers mois), ou clockworks."""
    if args.acteur == "clockworks":
        return lancer(
            {"searchQueries": requetes, "resultsPerPage": args.par, "proxyCountryCode": args.pays, **SANS_TELECHARGEMENT},
            len(requetes) * args.par,
            args.reste,
        )
    entree = {"keywords": requetes, "maxVideosPerKeyword": args.par, "datePosted": args.periode}
    attendus = len(requetes) * args.par
    # Proxy résidentiel du pays : les résultats locaux. S'il échoue, le proxy par défaut (résultats vus des États-Unis).
    local = {"proxyConfiguration": {"useApifyProxy": True, "apifyProxyGroups": ["RESIDENTIAL"], "apifyProxyCountry": args.pays.upper()}}
    try:
        items, cout = executer({**entree, **local}, attendus, args.reste, ACTEUR_RECHERCHE, USD_PAR_RESULTAT_RECHERCHE)
    except RunEchoue as e:
        print(f"{e} avec le proxy {args.pays.upper()} : relance avec le proxy par défaut.")
        items, cout = lancer(entree, attendus, args.reste, ACTEUR_RECHERCHE, USD_PAR_RESULTAT_RECHERCHE)
    return [depuis_deepmine(i) for i in items], cout


def garder(sorte: str, items: list[dict]) -> pathlib.Path:
    dossier = SORTIE / dt.date.today().isoformat()
    dossier.mkdir(parents=True, exist_ok=True)
    chemin = dossier / f"{dt.datetime.now():%H%M%S}_{sorte}.json"
    chemin.write_text(json.dumps(items))
    return chemin


def pseudo(item: dict) -> str | None:
    """Un profil introuvable revient sans `authorMeta` : on le saute."""
    auteur = item.get("authorMeta")
    return auteur["name"].lower() if auteur and auteur.get("name") else None


def vues(n: int | None) -> str:
    return "—" if n is None else f"{n:,}".replace(",", " ")


def legende(item: dict, longueur: int = 70) -> str:
    return (item.get("text") or "").replace("\n", " ")[:longueur]


def url_photo(compte: str, identifiant: str) -> str:
    # `webVideoUrl` dit toujours /video/, même pour un slideshow.
    return f"https://www.tiktok.com/@{compte}/photo/{identifiant}"


def journal(sorte: str, pays: str, requete: str | None, items: list[dict], cout: float, extra: dict) -> None:
    ligne = {
        "sorte": sorte,
        "pays": pays,
        "requete": requete,
        "posts": len(items),
        "slideshows": sum(1 for i in items if i.get("isSlideshow")),
        "cout_usd": round(cout, 2),
        **extra,
    }
    print("JOURNAL " + json.dumps(ligne, ensure_ascii=False))


def chercher(args) -> None:
    requetes = args.cibles
    items, cout = rechercher(requetes, args)
    chemin = garder("recherche", items)
    comptes: dict[str, dict] = {}
    for item in items:
        nom = pseudo(item)
        if not nom or not item.get("isSlideshow"):
            continue
        c = comptes.setdefault(
            nom,
            {"abonnes": item["authorMeta"].get("fans"), "bio": (item["authorMeta"].get("signature") or "").replace("\n", " ")[:60], "posts": [], "requetes": set()},
        )
        c["posts"].append(item)
        if item.get("searchQuery"):
            c["requetes"].add(item["searchQuery"])
    print(f"{len(items)} posts, {sum(len(c['posts']) for c in comptes.values())} slideshows, {len(comptes)} comptes · {cout:.2f} $ · {args.acteur} · {chemin}")
    for nom, c in sorted(comptes.items(), key=lambda kv: -max(p.get("playCount") or 0 for p in kv[1]["posts"])):
        meilleur = max(c["posts"], key=lambda p: p.get("playCount") or 0)
        print(
            f"@{nom} | {vues(c['abonnes'])} abonnés | {len(c['posts'])} slideshow(s) trouvé(s) | meilleur {vues(meilleur.get('playCount'))} vues"
            f" le {meilleur['createTimeISO'][:10]} | langue {meilleur.get('textLanguage')} | {' ; '.join(sorted(c['requetes']))}"
        )
        print(f"    {url_photo(nom, meilleur['id'])} · {legende(meilleur)} · bio : {c['bio']}")
    # À coller dans la requête des comptes déjà connus (AGENT.md, étape 3).
    print("PSEUDOS " + " ".join(sorted(comptes)))
    for requete in requetes:
        trouves = [i for i in items if i.get("searchQuery") == requete]
        if not trouves:
            # TikTok bloque une partie des recherches (« HTTP 200 with an empty body »,
            # vu le 12/11) : zéro post ne dit rien de la requête. À relancer une
            # fois plus tard, et à ne pas écrire dans le journal.
            print(f"BLOQUÉE {requete!r} : aucun post rendu, la requête n'a pas été servie.")
            continue
        journal(
            "recherche",
            args.pays,
            requete,
            trouves,
            cout * len(trouves) / max(len(items), 1),
            {"comptes": len({pseudo(i) for i in trouves if i.get("isSlideshow") and pseudo(i)})},
        )


def fiche(nom: str, posts: list[dict]) -> dict:
    auteur = posts[0]["authorMeta"]
    slideshows = [p for p in posts if p.get("isSlideshow")]
    v = sorted((p.get("playCount") or 0) for p in slideshows)
    return {
        "compte": nom,
        "abonnes": auteur.get("fans"),
        "posts_total": auteur.get("video"),
        "bio": (auteur.get("signature") or "").replace("\n", " ")[:80],
        "lien": auteur.get("bioLink"),
        "posts": len(posts),
        "slideshows": len(slideshows),
        "vues_mediane": int(statistics.median(v)) if v else None,
        "vues_max": v[-1] if v else None,
        "posts_10k": sum(x >= 10_000 for x in v),
        "posts_100k": sum(x >= 100_000 for x in v),
        "dernier_slideshow": max(p["createTimeISO"] for p in slideshows)[:10] if slideshows else None,
        "premier_slideshow": min(p["createTimeISO"] for p in slideshows)[:10] if slideshows else None,
        "langues": sorted({p.get("textLanguage") for p in slideshows if p.get("textLanguage")}),
        "top": [
            {"id": p["id"], "url": url_photo(nom, p["id"]), "vues": p.get("playCount"), "slides": len(p.get("slideshowImageLinks") or []), "legende": legende(p)}
            for p in sorted(slideshows, key=lambda p: -(p.get("playCount") or 0))[:3]
        ],
    }


# Hashtags trop larges pour trouver un compte (rendent des millions de posts de tout).
HASHTAGS_VIDES = {"fyp", "foryou", "foryoupage", "fy", "viral", "trending", "xyzbca", "fypシ", "tiktok", "slideshow",
                  "photomode", "carousel", "explore", "parati", "pourtoi", "fürdich", "keşfet"}


def pistes_modeles(items: list[dict], garder: int = 10) -> dict[str, list[tuple[str, int]]]:
    """09/12 : les hashtags, les sons et les comptes cités des slideshows d'un compte au-dessus de sa médiane, comptés.

    Ce sont les requêtes à lancer ensuite avec `chercher` (« #hashtag », le nom du son), et les comptes à relever."""
    par_compte: dict[str, list[dict]] = {}
    for item in items:
        nom = pseudo(item)
        if nom and item.get("isSlideshow"):
            par_compte.setdefault(nom, []).append(item)
    hashtags: dict[str, int] = {}
    sons: dict[str, int] = {}
    comptes: dict[str, int] = {}
    for nom, posts in par_compte.items():
        vues_ = sorted(p.get("playCount") or 0 for p in posts)
        mediane = vues_[len(vues_) // 2] if vues_ else 0
        for p in posts:
            if (p.get("playCount") or 0) < mediane:
                continue
            for h in p.get("hashtags") or []:
                t = str((h or {}).get("name") or "").strip().lower()
                if t and t not in HASHTAGS_VIDES:
                    hashtags[t] = hashtags.get(t, 0) + 1
            musique = p.get("musicMeta") or {}
            titre = str(musique.get("musicName") or "").strip()
            # Un son « original » porte le nom du compte : il ne mène qu'à lui.
            if titre and not musique.get("musicOriginal") and not titre.lower().startswith("original sound"):
                sons[titre] = sons.get(titre, 0) + 1
            for m in p.get("mentions") or []:
                c = str(m or "").lstrip("@").lower()
                if c and c != nom:
                    comptes[c] = comptes.get(c, 0) + 1
    tri = lambda d: sorted(d.items(), key=lambda x: (-x[1], x[0]))[:garder]  # noqa: E731
    return {"hashtags": tri(hashtags), "sons": tri(sons), "comptes": tri(comptes)}


def profils(args) -> None:
    comptes = [c.lstrip("@").lower() for c in args.cibles]
    items, cout = lancer(
        {"profiles": comptes, "resultsPerPage": args.posts, "profileSorting": "latest", "proxyCountryCode": args.pays, **IMAGES_CHEZ_APIFY},
        len(comptes) * args.posts,
        args.reste,
    )
    chemin = garder("profils", items)
    par_compte: dict[str, list[dict]] = {}
    for item in items:
        nom = pseudo(item)
        if nom:
            par_compte.setdefault(nom, []).append(item)
    introuvables = [c for c in comptes if c not in par_compte]
    print(f"{len(items)} posts, {len(par_compte)} comptes · {cout:.2f} $ · {chemin}")
    fiches = sorted((fiche(n, p) for n, p in par_compte.items()), key=lambda f: -(f["vues_mediane"] or 0))
    for f in fiches:
        print(
            f"@{f['compte']} | {vues(f['abonnes'])} abonnés | {f['posts_total']} posts en tout | {f['slideshows']} slideshows sur {f['posts']}"
            f" | médiane {vues(f['vues_mediane'])} | meilleur {vues(f['vues_max'])} | {f['posts_10k']} ≥ 10 000, {f['posts_100k']} ≥ 100 000"
            f" | du {f['premier_slideshow']} au {f['dernier_slideshow']} | {','.join(f['langues'])} | {f['bio']}"
        )
        for t in f["top"]:
            print(f"    {vues(t['vues'])} vues · {t['slides']} slides · {t['url']} · {t['legende']}")
    if introuvables:
        print("INTROUVABLES " + " ".join(introuvables))
    pistes = pistes_modeles(items)
    if pistes["hashtags"] or pistes["sons"] or pistes["comptes"]:
        # 09/12 (Max) : chercher à partir des modèles : leurs hashtags et leurs sons, les comptes qu'ils citent.
        print("PISTES (meilleurs slideshows) · hashtags : " + ", ".join(f"#{h} ({n})" for h, n in pistes["hashtags"]))
        print("PISTES · sons : " + " | ".join(f"{h} ({n})" for h, n in pistes["sons"]))
        print("PISTES · comptes cités : " + ", ".join(f"@{h} ({n})" for h, n in pistes["comptes"]))
    (chemin.with_suffix(".fiches.json")).write_text(json.dumps(fiches, ensure_ascii=False, indent=1))
    journal("profils", args.pays, None, items, cout, {"comptes": len(par_compte)})


def planche(args) -> None:
    from PIL import Image, ImageDraw  # seulement ici : les relevés n'en ont pas besoin

    largeur, hauteur, par_bande = 240, 427, 5
    posts: dict[str, dict[str, dict]] = {}
    for chemin in sorted(SORTIE.glob("*/*.json")):
        if chemin.name.endswith(".fiches.json"):
            continue
        for item in json.loads(chemin.read_text()):
            nom = pseudo(item)
            if nom and item.get("isSlideshow"):
                posts.setdefault(nom, {})[item["id"]] = item

    def image(liens: list[str]):
        # D'abord la copie chez Apify (api.apify.com), puis le lien TikTok (souvent refusé par le réseau).
        for lien in liens:
            try:
                requete = urllib.request.Request(lien, headers={"User-Agent": "Mozilla/5.0"})
                im = Image.open(io.BytesIO(urllib.request.urlopen(requete, timeout=40).read())).convert("RGB")
                im.thumbnail((largeur, hauteur))
                return im
            except Exception:  # un lien signé expire, un hôte refusé : on essaie le suivant, sinon la case reste blanche
                continue
        return None

    def chez_apify(post: dict) -> bool:
        return any(x.get("downloadLink") for x in (post.get("slideshowImageLinks") or []))

    bandes = []
    for cible in args.cibles:
        nom = cible.lstrip("@").lower()
        # Les posts dont les images sont chez Apify d'abord (ceux de la recherche n'en ont pas), puis par vues.
        classes = sorted(posts.get(nom, {}).values(), key=lambda p: (not chez_apify(p), -(p.get("playCount") or 0)))
        if len(classes) < args.rang:
            print(f"@{nom} : pas de slideshow relevé à ce rang (lance d'abord `profils`).")
            continue
        post = classes[args.rang - 1]
        liens = [[l for l in (x.get("downloadLink"), x.get("tiktokLink")) if l] for x in (post.get("slideshowImageLinks") or [])][:par_bande]
        with cf.ThreadPoolExecutor(par_bande) as ex:
            images = list(ex.map(image, liens))
        bande = Image.new("RGB", (largeur * par_bande, hauteur + 22), "white")
        ImageDraw.Draw(bande).text(
            (4, 4),
            f"@{nom}  {vues(post.get('playCount'))} vues  {len(post.get('slideshowImageLinks') or [])} slides  {post['createTimeISO'][:10]}  {post['id']}",
            fill="black",
        )
        for i, im in enumerate(images):
            if im:
                bande.paste(im, (i * largeur, 22))
        bandes.append(bande)
    if not bandes:
        sys.exit("Rien à assembler.")
    dossier = SORTIE / dt.date.today().isoformat()
    dossier.mkdir(parents=True, exist_ok=True)
    feuille = Image.new("RGB", (largeur * par_bande, sum(b.height for b in bandes)), "white")
    y = 0
    for bande in bandes:
        feuille.paste(bande, (0, y))
        y += bande.height
    chemin = dossier / f"planche_{dt.datetime.now():%H%M%S}.jpg"
    feuille.save(chemin, quality=82)
    print(chemin)


RE_TIKTOK = re.compile(r"(?:www\.|m\.)?tiktok\.com/@([A-Za-z0-9_.]+)", re.I)
RE_TIKTOK_COURT = re.compile(r"(?:https?://)?(?:vm|vt)\.tiktok\.com/[A-Za-z0-9]+/?|(?:https?://)?(?:www\.)?tiktok\.com/t/[A-Za-z0-9]+/?", re.I)
RE_SHEETS = re.compile(r"https?://docs\.google\.com/spreadsheets/d/[A-Za-z0-9_-]+[^\s\"'<>)]*", re.I)


def date_x(t: dict) -> str:
    try:
        return dt.datetime.strptime(t.get("createdAt") or "", "%a %b %d %H:%M:%S %z %Y").date().isoformat()
    except ValueError:
        return "?"


def emboites(t: dict) -> list[dict]:
    """Le tweet, plus celui qu'il cite ou repartage (leurs liens et images comptent aussi)."""
    tous = [t]
    for cle in ("quoted_tweet", "retweeted_tweet"):
        if isinstance(t.get(cle), dict):
            tous.append(t[cle])
    return tous


def textes_x(t: dict) -> list[str]:
    """Où chercher les liens : le texte, les liens dépliés et la carte d'aperçu, sans la bio de l'auteur."""
    morceaux = []
    for u in emboites(t):
        morceaux.append(u.get("text") or "")
        morceaux += [x.get("expanded_url") or "" for x in (u.get("entities") or {}).get("urls") or []]
        if u.get("card"):
            morceaux.append(json.dumps(u["card"]))
    return morceaux


def images_x(t: dict) -> list[str]:
    liens = []
    for u in emboites(t):
        for m in (u.get("extendedEntities") or {}).get("media") or []:
            if m.get("type") == "photo" and m.get("media_url_https") and m["media_url_https"] not in liens:
                liens.append(m["media_url_https"])
    return liens


def deplier(court: str) -> str | None:
    """Un lien court vm./vt.tiktok.com vers son compte, par la redirection. None si le lien ne répond
    pas (vu le 08/12 : le proxy des sessions bloque vm.tiktok.com) : on le garde brut."""

    class SansSuivre(urllib.request.HTTPRedirectHandler):
        def redirect_request(self, *a, **k):
            return None

    lien = court if court.startswith("http") else "https://" + court
    try:
        requete = urllib.request.Request(lien, method="HEAD", headers={"User-Agent": "Mozilla/5.0"})
        urllib.request.build_opener(SansSuivre).open(requete, timeout=10)
        return None
    except urllib.error.HTTPError as e:
        trouve = RE_TIKTOK.search(e.headers.get("Location") or "")
        return trouve.group(1).rstrip(".").lower() if trouve else None
    except Exception:
        return None


def cible_x(cible: str, depuis: str, reponses: bool) -> str:
    """Une cible de la ligne de commande vers une requête X."""
    nom = cible.strip()
    if nom.startswith("@") or nom.lower().startswith("from:"):
        return f"from:{nom.lstrip('@').split(':', 1)[-1].strip()} since:{depuis}"
    return f"{nom} since:{depuis}" + ("" if reponses else " -filter:replies")


def x(args) -> None:
    depuis = (dt.datetime.now(dt.timezone.utc) - dt.timedelta(days=args.depuis)).strftime("%Y-%m-%d_%H:%M:%S_UTC")
    requetes = [cible_x(c, depuis, args.reponses) for c in args.cibles]
    par = max(args.par, 20)  # l'acteur rend au moins 20 tweets par requête
    attendus = int(len(requetes) * par * 1.25)
    brut, cout = lancer(
        {"searchTerms": requetes, "maxItems": par, "queryType": "Top" if args.top else "Latest"},
        attendus,
        args.reste,
        ACTEUR_X,
        USD_PAR_TWEET,
        plafond=min(args.reste, attendus * USD_PAR_TWEET),
    )
    chemin = garder("twitter", brut)
    # Sans résultat, l'acteur rend une ligne factice (`type` autre que « tweet ») : on l'écarte.
    tweets: dict[str, dict] = {}
    for t in brut:
        if t.get("type") == "tweet" and t.get("id"):
            tweets.setdefault(t["id"], t)
    courts_vus: dict[str, str | None] = {}
    utiles = []
    for t in sorted(tweets.values(), key=lambda t: -(t.get("likeCount") or 0)):
        morceaux = textes_x(t)
        pseudos = sorted({h.rstrip(".").lower() for m in morceaux for h in RE_TIKTOK.findall(m)})
        courts = sorted({c.rstrip("/") for m in morceaux for c in RE_TIKTOK_COURT.findall(m)})
        sheets = sorted({s.rstrip(".,") for m in morceaux for s in RE_SHEETS.findall(m)})
        images = images_x(t)
        if pseudos or courts or sheets or images:
            utiles.append({"t": t, "pseudos": pseudos, "courts": courts, "sheets": sheets, "images": images})
            for c in courts:
                courts_vus.setdefault(c, None)
    with cf.ThreadPoolExecutor(8) as ex:
        for c, h in zip(list(courts_vus), ex.map(deplier, list(courts_vus))):
            courts_vus[c] = h
    tous_pseudos: set[str] = set()
    tous_sheets: set[str] = set()
    auteurs: dict[str, int] = {}
    print(f"{len(tweets)} tweets, {len(utiles)} utiles · {cout:.3f} $ · {ACTEUR_X} · {chemin}")
    for u in utiles:
        t = u["t"]
        auteur = ((t.get("author") or {}).get("userName") or "?").lower()
        deplies = [courts_vus[c] for c in u["courts"] if courts_vus[c]]
        bruts = [c for c in u["courts"] if not courts_vus[c]]
        tous_pseudos.update(u["pseudos"], deplies)
        tous_sheets.update(u["sheets"])
        for v in emboites(t):
            nom = ((v.get("author") or {}).get("userName") or "").lower()
            if nom:
                auteurs[nom] = auteurs.get(nom, 0) + 1
            for m in (v.get("entities") or {}).get("user_mentions") or []:
                if m.get("screen_name"):
                    auteurs[m["screen_name"].lower()] = auteurs.get(m["screen_name"].lower(), 0) + 1
        cite = " · cite @" + t["quoted_tweet"]["author"]["userName"] if (t.get("quoted_tweet") or {}).get("author") else ""
        print(f"@{auteur} | {date_x(t)} | {vues(t.get('likeCount'))} likes | {vues(t.get('viewCount'))} vues | {t.get('url')}{cite}")
        print(f"    {(t.get('text') or '').replace(chr(10), ' / ')[:400]}")
        if (t.get("quoted_tweet") or {}).get("text"):
            print(f"    > {t['quoted_tweet']['text'].replace(chr(10), ' / ')[:300]}")
        if u["pseudos"] or deplies or bruts:
            print("    TikTok : " + " ".join([f"@{p}" for p in sorted(set(u["pseudos"]) | set(deplies))] + [f"{c} (non déplié)" for c in bruts]))
        if u["sheets"]:
            print("    Sheets : " + " ".join(u["sheets"]))
        if u["images"]:
            print(f"    Images ({len(u['images'])}) : " + " ".join(u["images"]))
    bruts_restants = sorted(c for c, h in courts_vus.items() if not h)
    # À coller dans la requête des comptes déjà connus (AGENT.md, étape 3).
    print("PSEUDOS " + " ".join(sorted(tous_pseudos)))
    if bruts_restants:
        print("LIENS_COURTS " + " ".join(bruts_restants))
    print("SHEETS " + " ".join(sorted(tous_sheets)))
    print("AUTEURS " + " ".join(n for n, _ in sorted(auteurs.items(), key=lambda kv: (-kv[1], kv[0]))))
    ligne = {
        "sorte": "twitter",
        "pays": None,
        "requete": "x: " + " ; ".join(args.cibles),
        "posts": len(tweets),
        "slideshows": 0,
        "tweets_utiles": len(utiles),
        "comptes": len(tous_pseudos),
        "sheets": len(tous_sheets),
        "cout_usd": round(cout, 2),
        "cout_exact_usd": round(cout, 4),
    }
    print("JOURNAL " + json.dumps(ligne, ensure_ascii=False))
    if args.planche:
        planche_x(chemin, args.max)


def planche_x(chemin: pathlib.Path, maximum: int = 48) -> None:
    """Assemble les images des tweets utiles d'un relevé X, numérotées, en une ou plusieurs planches."""
    from PIL import Image, ImageDraw

    cote, par_ligne, par_feuille = 400, 4, 24
    cases = []
    vus = set()
    # Dans l'ordre de la liste de `x` (les plus aimés d'abord).
    for t in sorted(json.loads(chemin.read_text()), key=lambda t: -(t.get("likeCount") or 0)):
        if t.get("type") != "tweet" or t.get("id") in vus:
            continue
        vus.add(t.get("id"))
        for lien in images_x(t):
            cases.append((lien, f"@{(t.get('author') or {}).get('userName')} {date_x(t)} {vues(t.get('likeCount'))} likes", t.get("url")))
    cases = cases[:maximum]
    if not cases:
        sys.exit("Aucune image dans ce relevé.")

    def image(lien: str):
        try:
            requete = urllib.request.Request(lien + ("&" if "?" in lien else "?") + "name=medium", headers={"User-Agent": "Mozilla/5.0"})
            im = Image.open(io.BytesIO(urllib.request.urlopen(requete, timeout=40).read())).convert("RGB")
            im.thumbnail((cote, cote))
            return im
        except Exception:  # hôte bloqué ou image retirée : la case reste blanche
            return None

    with cf.ThreadPoolExecutor(8) as ex:
        images = list(ex.map(image, [c[0] for c in cases]))
    ratees = sum(im is None for im in images)
    dossier = SORTIE / dt.date.today().isoformat()
    dossier.mkdir(parents=True, exist_ok=True)
    for debut in range(0, len(cases), par_feuille):
        lot = list(enumerate(zip(cases, images)))[debut:debut + par_feuille]
        lignes = (len(lot) + par_ligne - 1) // par_ligne
        feuille = Image.new("RGB", (cote * par_ligne, (cote + 22) * lignes), "white")
        dessin = ImageDraw.Draw(feuille)
        for k, (n, ((lien, titre, url), im)) in enumerate(lot):
            x0, y0 = (k % par_ligne) * cote, (k // par_ligne) * (cote + 22)
            dessin.text((x0 + 4, y0 + 4), f"{n + 1}. {titre}", fill="black")
            if im:
                feuille.paste(im, (x0, y0 + 22))
            else:
                dessin.text((x0 + 4, y0 + 40), "(image non chargée)", fill="red")
            print(f"{n + 1}. {url} · {lien}")
        sortie = dossier / f"planche_x_{dt.datetime.now():%H%M%S}_{debut // par_feuille + 1}.jpg"
        feuille.save(sortie, quality=82)
        print(sortie)
    if ratees:
        print(f"{ratees} image(s) sur {len(cases)} non chargée(s) : pbs.twimg.com doit être autorisé dans le réseau de la session.")


def xplanche(args) -> None:
    if args.fichier:
        chemin = pathlib.Path(args.fichier)
    else:
        releves = sorted(SORTIE.glob("*/*_twitter.json"))
        if not releves:
            sys.exit("Aucun relevé X dans eclaireur/sortie/ (lance d'abord `x`).")
        chemin = releves[-1]
    planche_x(chemin, args.max)


def main() -> None:
    parseur = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sous = parseur.add_subparsers(dest="commande", required=True)
    for nom, fonction in (("chercher", chercher), ("profils", profils)):
        p = sous.add_parser(nom)
        p.add_argument("cibles", nargs="+")
        p.add_argument("--pays", required=True, help="pays du proxy, en deux lettres (DE, IT, TR, ES, MX, US…)")
        p.add_argument("--reste", type=float, required=True, help="ce qu'il reste du budget du jour, en $")
        p.set_defaults(fonction=fonction)
    sous.choices["chercher"].add_argument("--par", type=int, default=20, help="résultats par mot-clé (20 par défaut)")
    sous.choices["chercher"].add_argument("--acteur", choices=["deepmine", "clockworks"], default="deepmine", help="deepmine (défaut, 08/12) : slideshows compris, 3 derniers mois ; clockworks : l'ancienne recherche")
    sous.choices["chercher"].add_argument("--periode", default="3months", choices=["thisWeek", "thisMonth", "3months", "6months", "allTime"], help="deepmine : posts publiés sur cette période (3months par défaut)")
    sous.choices["profils"].add_argument("--posts", type=int, default=12, help="derniers posts par compte (12 par défaut, 40 pour un finaliste)")
    p = sous.add_parser("planche")
    p.add_argument("cibles", nargs="+")
    p.add_argument("--rang", type=int, default=1, help="1 = le meilleur slideshow du compte, 2 = le deuxième…")
    p.set_defaults(fonction=planche)
    p = sous.add_parser("x")
    p.add_argument("cibles", nargs="+", help="des recherches (« tiktok slideshow ») et des comptes (@meetshukla_)")
    p.add_argument("--reste", type=float, required=True, help="ce qu'il reste pour X aujourd'hui, en $ (1 $ au plus par jour)")
    p.add_argument("--depuis", type=int, default=2, help="les tweets des N derniers jours (2 par défaut)")
    p.add_argument("--par", type=int, default=40, help="tweets au plus par requête (40 par défaut, 20 au moins)")
    p.add_argument("--top", action="store_true", help="les tweets les plus vus au lieu des plus récents")
    p.add_argument("--reponses", action="store_true", help="garder les réponses dans les recherches")
    p.add_argument("--planche", action="store_true", help="assembler aussi les images des tweets utiles")
    p.add_argument("--max", type=int, default=48, help="images au plus sur les planches (48 par défaut)")
    p.set_defaults(fonction=x)
    p = sous.add_parser("xplanche")
    p.add_argument("--fichier", help="un relevé X précis (par défaut le dernier)")
    p.add_argument("--max", type=int, default=48, help="images au plus (48 par défaut)")
    p.set_defaults(fonction=xplanche)
    args = parseur.parse_args()
    args.fonction(args)


if __name__ == "__main__":
    main()
