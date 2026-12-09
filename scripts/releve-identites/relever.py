"""Relevé Apify des comptes ordinaires (commentateurs) par langue. Garde le brut dans brut/ (scratchpad, effacé après)."""
import json, sys, time, random, urllib.request, concurrent.futures as cf
from pathlib import Path

ICI = Path(__file__).parent
BRUT = ICI / "brut"
BRUT.mkdir(exist_ok=True)
API = "https://api.apify.com/v2"
SANS = {"shouldDownloadVideos": False, "shouldDownloadCovers": False, "shouldDownloadSlideshowImages": False}

LANGUES = {
    "en": ("US", ["college life", "gym routine", "easy dinner recipe", "dating advice"]),
    "hu": ("HU", ["egyetem", "edzés", "vacsora recept", "párkapcsolat"]),
    "sr": ("RS", ["fakultet", "teretana", "recept za ručak", "veza saveti"]),
    "it": ("IT", ["università", "palestra", "ricetta facile", "relazioni"]),
    "pt-BR": ("BR", ["faculdade", "treino academia", "receita fácil", "namoro"]),
    "tr": ("TR", ["üniversite", "spor salonu", "kolay tarif", "ilişkiler"]),
    "el": ("GR", ["πανεπιστήμιο", "γυμναστήριο", "συνταγή", "σχέσεις"]),
    "ro": ("RO", ["facultate", "sala fitness", "rețetă ușoară", "relații"]),
    "de": ("DE", ["studium", "gym routine", "rezept einfach", "beziehung"]),
}
VIDEOS_PAR_LANGUE = 20
COMMENTAIRES_PAR_VIDEO = 30
PROFILS_PAR_LANGUE = 150


def appel(methode, url, corps=None):
    req = urllib.request.Request(url, method=methode, headers={"content-type": "application/json"},
                                 data=json.dumps(corps).encode() if corps is not None else None)
    for essai in range(4):
        try:
            with urllib.request.urlopen(req, timeout=120) as r:
                return json.loads(r.read())
        except Exception as e:  # réseau : on réessaie avec un délai
            if essai == 3:
                raise
            time.sleep(5 * (essai + 1))


def lancer(acteur, entree, max_items):
    run = appel("POST", f"{API}/acts/{acteur}/runs?maxItems={max_items}", entree)["data"]
    rid = run["id"]
    while True:
        r = appel("GET", f"{API}/actor-runs/{rid}?waitForFinish=60")["data"]
        if r["status"] not in ("READY", "RUNNING"):
            break
    items = appel("GET", f"{API}/datasets/{r['defaultDatasetId']}/items?clean=true&format=json")
    cout = r.get("usageTotalUsd") or 0
    return items, cout, r["status"]


def une_langue(langue):
    pays, requetes = LANGUES[langue]
    journal = {"langue": langue, "pays": pays}
    videos, c1, s1 = lancer("clockworks~tiktok-scraper",
                            {"searchQueries": requetes, "resultsPerPage": 12, "proxyCountryCode": pays, **SANS}, 12 * len(requetes))
    (BRUT / f"{langue}_videos.json").write_text(json.dumps(videos))
    vus, choisies = set(), []
    for v in sorted(videos, key=lambda v: -(v.get("commentCount") or 0)):
        u = v.get("webVideoUrl")
        auteur = (v.get("authorMeta") or {}).get("name")
        if not u or u in vus or (v.get("commentCount") or 0) < 15 or auteur in {c[1] for c in choisies}:
            continue
        vus.add(u)
        choisies.append((u, auteur))
        if len(choisies) == VIDEOS_PAR_LANGUE:
            break
    journal.update(videos_trouvees=len(videos), videos_choisies=len(choisies), cout_recherche=c1)
    comms, c2, s2 = lancer("clockworks~tiktok-comments-scraper",
                           {"postURLs": [u for u, _ in choisies], "commentsPerPost": COMMENTAIRES_PAR_VIDEO, "maxRepliesPerComment": 0},
                           COMMENTAIRES_PAR_VIDEO * len(choisies))
    (BRUT / f"{langue}_commentaires.json").write_text(json.dumps(comms))
    auteurs_videos = {a for _, a in choisies}
    handles = sorted({c["uniqueId"].lower() for c in comms if c.get("uniqueId") and c["uniqueId"].lower() not in auteurs_videos})
    journal.update(commentaires=len(comms), commentateurs=len(handles), cout_commentaires=c2)
    random.seed(langue)
    echantillon = random.sample(handles, min(PROFILS_PAR_LANGUE, len(handles)))
    profils, c3, s3 = lancer("clockworks~tiktok-scraper",
                             {"profiles": echantillon, "resultsPerPage": 1, **SANS}, len(echantillon))
    (BRUT / f"{langue}_profils.json").write_text(json.dumps(profils))
    journal.update(profils_demandes=len(echantillon), profils_lus=sum(1 for p in profils if (p.get("authorMeta") or {}).get("nickName") is not None),
                   cout_profils=c3, statuts=[s1, s2, s3])
    journal["cout_total"] = round(c1 + c2 + c3, 3)
    print("JOURNAL", json.dumps(journal, ensure_ascii=False), flush=True)
    return journal


if __name__ == "__main__":
    langues = sys.argv[1:] or list(LANGUES)
    with cf.ThreadPoolExecutor(max_workers=3) as ex:
        res = list(ex.map(une_langue, langues))
    print("COUT TOTAL USD", round(sum(r["cout_total"] for r in res), 2))
    (ICI / "journal.json").write_text(json.dumps(res, ensure_ascii=False, indent=1))
