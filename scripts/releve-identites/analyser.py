"""Analyse du relevé : uniquement des proportions et des mots génériques, jamais un @ ni un nom réel en sortie.

Compare les vrais comptes (commentateurs, profils) à nos comptes des mêmes langues.
Sortie : resultats.json (agrégats) et resume.md.
"""
import json, re, sys, unicodedata
from collections import Counter
from pathlib import Path

ICI = Path(__file__).parent
BRUT = ICI / "brut"
LANGUES = ["en", "hu", "sr", "it", "pt-BR", "tr", "el", "ro", "de"]
LISTES = json.loads((BRUT / "listes.json").read_text())
PRENOMS = {p for j in LISTES.values() for p in j["prenomsH"] + j["prenomsF"] if len(p) >= 3}
NOMS = {n for j in LISTES.values() for n in j["noms"] if len(n) >= 4}

EMOJI = re.compile("[\U0001F000-\U0001FAFF☀-➿⬀-⯿️‍←-⇿⌀-⏿■-◿✀-➿〰〽❤]")
DRAPEAU = re.compile("[\U0001F1E6-\U0001F1FF]{2}")
STOP_EN = {"the", "and", "you", "my", "is", "to", "of", "in", "for", "with", "just", "i'm", "im", "me", "love", "life", "your", "not", "a", "on", "be"}


def plier(s):
    return "".join(c for c in unicodedata.normalize("NFD", s) if unicodedata.category(c) != "Mn").lower()


def pct(n, total):
    return round(100 * n / total, 1) if total else None


# ---------------------------------------------------------------- @
def forme(h):
    """La silhouette d'un @ : mots → w, nombres → n<longueur>, séparateurs gardés (« emma.mrtn482 » → « w.wn3 »)."""
    s = re.sub(r"[a-z]+", "w", h)
    return re.sub(r"\d+", lambda m: f"n{len(m.group())}", s)


def mesures_handles(handles, annee=2026):
    n = len(handles)
    c = Counter()
    formes = Counter()
    for h in handles:
        formes[forme(h)] += 1
        fin = re.search(r"(\d+)(_*)$", h)
        chiffres_fin = len(fin.group(1)) if fin else 0
        c["sans_chiffre"] += not re.search(r"\d", h)
        c["chiffres_fin_1"] += chiffres_fin == 1
        c["chiffres_fin_2"] += chiffres_fin == 2
        c["chiffres_fin_3"] += chiffres_fin == 3
        c["chiffres_fin_4"] += chiffres_fin == 4
        c["chiffres_fin_5plus"] += chiffres_fin >= 5
        c["chiffres_au_milieu"] += bool(re.search(r"\d[a-z._]*[a-z]", h))
        if fin:
            v = int(fin.group(1))
            c["annee_4"] += chiffres_fin == 4 and 1985 <= v <= 2012
            c["annee_2"] += chiffres_fin == 2 and (v >= 85 or v <= 12)
        c["point"] += "." in h
        c["tiret_bas"] += "_" in h
        c["deux_separateurs_ou_plus"] += len(re.findall(r"[._]", h)) >= 2
        c["sans_separateur"] += not re.search(r"[._]", h)
        c["finit_par_tiret_bas"] += h.endswith("_")
        c["user_par_defaut"] += bool(re.fullmatch(r"user\d{5,}", h))
        c["lettre_doublee_fin"] += bool(re.search(r"([a-z])\1+[\d._]*$", h))
        c["suffixe_x_xo"] += bool(re.search(r"(x|xo|xx|xoxo)[\d._]*$", h)) and not re.search(r"(ex|ix|ax)$", re.sub(r"[\d._]+$", "", h))
        c["prefixe_its_im_the"] += bool(re.match(r"(its|it\.s|im|iam|the|just|real|official|not|hey|by)[._]?[a-z]", h))
        debut = re.match(r"[a-z]+", h)
        c["commence_par_prenom_connu"] += bool(debut and any(debut.group().startswith(p) for p in PRENOMS))
        c["contient_nom_famille_connu"] += any(nf in h for nf in NOMS)
        c["longueur_totale"] += len(h)
    res = {k: pct(v, n) for k, v in c.items() if k != "longueur_totale"}
    res["longueur_moyenne"] = round(c["longueur_totale"] / n, 1) if n else None
    res["formes_top"] = [(f, pct(k, n)) for f, k in formes.most_common(12)]
    res["formes_distinctes_pour_100"] = round(100 * len(formes) / n, 1) if n else None
    res["n"] = n
    return res


def mots_generiques(handles, seuil=4):
    """Les morceaux de @ (3 lettres et plus) vus chez au moins `seuil` comptes DIFFÉRENTS : des mots génériques."""
    compte = Counter()
    for h in set(handles):
        for m in set(re.findall(r"[a-z]{3,}", h)):
            compte[m] += 1
    return [(m, k, "prenom" if m in PRENOMS else "") for m, k in compte.most_common(80) if k >= seuil]


# ---------------------------------------------------------------- nom affiché
def mesures_noms(profils):
    lus = [(p["handle"], p["nick"]) for p in profils if p["nick"] is not None]
    n = len(lus)
    c = Counter()
    for h, nick in lus:
        t = nick.strip()
        sans_emoji = EMOJI.sub("", t).strip()
        mots = [m for m in re.split(r"\s+", sans_emoji) if m]
        c["vide"] += not t
        c["egal_au_handle"] += plier(t) == h or plier(t).replace(" ", "") == h.replace(".", "").replace("_", "")
        c["un_mot"] += len(mots) == 1
        c["deux_mots"] += len(mots) == 2
        c["trois_mots_plus"] += len(mots) >= 3
        c["tout_minuscules"] += bool(sans_emoji) and sans_emoji == sans_emoji.lower() and sans_emoji != sans_emoji.upper()
        c["tout_majuscules"] += bool(re.search(r"[A-Za-zÀ-ž]{2}", sans_emoji)) and sans_emoji == sans_emoji.upper()
        c["mots_capitalises"] += bool(mots) and all(m[:1].isupper() and m[1:] == m[1:].lower() for m in mots if m[:1].isalpha())
        c["avec_emoji"] += bool(EMOJI.search(t))
        c["avec_accent"] += plier(t) != t.lower()
        c["avec_chiffre"] += bool(re.search(r"\d", t))
        c["avec_ponctuation_deco"] += bool(re.search(r"[|•·✦♡♥⋆★☆~_.]", t))
        c["ecriture_non_latine"] += bool(re.search(r"[Ͱ-ϿЀ-ӿ]", t))
        premier = plier(mots[0]) if mots else ""
        c["premier_mot_prenom_connu"] += premier in PRENOMS
        c["prenom_nom_forme"] += len(mots) == 2 and all(m[:1].isupper() for m in mots) and premier in PRENOMS
        c["handle_commence_par_premier_mot"] += bool(premier) and len(premier) >= 3 and h.startswith(premier[:min(len(premier), 5)])
    res = {k: pct(v, n) for k, v in c.items()}
    res["n"] = n
    return res


# ---------------------------------------------------------------- bio
def mesures_bios(bios, prenoms_par_bio=None, langue="en"):
    n = len(bios)
    c = Counter()
    longueurs = []
    for i, b in enumerate(bios):
        t = (b or "").strip()
        c["vide"] += not t
        if not t:
            continue
        longueurs.append(len(t))
        sans_emoji = EMOJI.sub("", DRAPEAU.sub("", t)).strip()
        c["emojis_seulement"] += not re.search(r"\w", sans_emoji)
        c["avec_emoji"] += bool(EMOJI.search(t) or DRAPEAU.search(t))
        c["plusieurs_lignes"] += "\n" in t
        c["avec_age"] += bool(re.search(r"(?<![\d.,:/])(1[3-9]|2\d|3[0-5])(?![\d.,:/%])", t)) and not re.search(r"\d{3,}", t)
        c["avec_annee_naissance"] += bool(re.search(r"(?<!\d)'?(19[89]\d|200\d|201[0-2])(?!\d)|'\d{2}\b", t))
        c["avec_drapeau_ou_lieu"] += bool(DRAPEAU.search(t) or "📍" in t)
        c["avec_reseau_ou_contact"] += bool(re.search(r"\b(ig|insta|instagram|snap|sc|yt|youtube|twitch|dc|discord|business|collab|contact|mail)\b|@|📩|📧|✉", t, re.I))
        c["avec_lien"] += bool(re.search(r"https?://|\.com|\.link|linktr", t, re.I))
        c["avec_separateurs"] += bool(re.search(r"[|•·✦⋆/]", t))
        mots = re.findall(r"[a-z']+", plier(t))
        c["anglais"] += langue != "en" and len(mots) >= 2 and sum(m in STOP_EN for m in mots) / len(mots) >= 0.25
        if prenoms_par_bio and prenoms_par_bio[i]:
            c["repete_le_prenom"] += prenoms_par_bio[i] in plier(t)
        c["phrase_courte_sans_emoji"] += not EMOJI.search(t) and len(t) <= 40
    res = {k: pct(v, n) for k, v in c.items()}
    res["longueur_mediane_non_vide"] = sorted(longueurs)[len(longueurs) // 2] if longueurs else None
    res["n"] = n
    return res


# ---------------------------------------------------------------- chargement
def charger_reel(langue):
    comms = json.loads((BRUT / f"{langue}_commentaires.json").read_text())
    videos = json.loads((BRUT / f"{langue}_videos.json").read_text())
    auteurs = {((v.get("authorMeta") or {}).get("name") or "").lower() for v in videos}
    handles = sorted({c["uniqueId"].lower() for c in comms if c.get("uniqueId")} - auteurs)
    profils = []
    for p in json.loads((BRUT / f"{langue}_profils.json").read_text()):
        a = p.get("authorMeta") or {}
        if not a.get("name"):
            continue
        profils.append({
            "handle": a["name"].lower(), "nick": a.get("nickName"), "bio": a.get("signature") or "",
            "videos": a.get("video") or 0, "fans": a.get("fans") or 0, "prive": a.get("privateAccount"),
        })
    return handles, profils


def charger_nous(langue):
    rows = [r for r in json.loads((BRUT / "nos_comptes.json").read_text()) if r["langue"] == langue]
    handles = [r["h"].lower() for r in rows]
    profils = [{"handle": r["h"].lower(), "nick": r["n"] or "", "bio": r["b"] or ""} for r in rows]
    return handles, profils


def analyser(langue):
    handles, profils = charger_reel(langue)
    actifs = [p for p in profils if p["videos"] >= 3]
    nos_h, nos_p = charger_nous(langue)

    def prenoms(ps):
        out = []
        for p in ps:
            m = re.split(r"\s+", EMOJI.sub("", p["nick"] or "").strip())
            out.append(plier(m[0]) if m and m[0] else None)
        return out

    return {
        "langue": langue,
        "reel": {
            "handles": mesures_handles(handles),
            "handles_profils_actifs": mesures_handles([p["handle"] for p in actifs]),
            "noms_affiches_actifs": mesures_noms(actifs),
            "bios_actifs": mesures_bios([p["bio"] for p in actifs], prenoms(actifs), langue),
            "profils_lus": len(profils),
            "profils_actifs_3_videos_plus": len(actifs),
            "mots_generiques": mots_generiques(handles),
        },
        "nous": {
            "handles": mesures_handles(nos_h),
            "noms_affiches": mesures_noms(nos_p),
            "bios": mesures_bios([p["bio"] for p in nos_p], prenoms(nos_p), langue),
        },
    }


if __name__ == "__main__":
    langues = [l for l in (sys.argv[1:] or LANGUES) if (BRUT / f"{l}_profils.json").exists()]
    res = [analyser(l) for l in langues]
    (ICI / "resultats.json").write_text(json.dumps(res, ensure_ascii=False, indent=1))
    print("langues analysées :", langues)
