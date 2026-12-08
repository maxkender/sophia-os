"""Écrit le rapport markdown à partir de resultats.json (agrégats seulement)."""
import json, statistics, sys
from pathlib import Path

ICI = Path(__file__).parent
R = json.loads((ICI / "resultats.json").read_text())
J = []
for f in ("journal_hu.json", "journal.json"):
    p = ICI / f
    if p.exists():
        J += json.loads(p.read_text())
cout = round(sum(j["cout_total"] for j in J), 2)
langues = [r["langue"] for r in R]


def ligne(titre, chemin_reel, chemin_nous, cle):
    reels, nous = [], []
    cells = []
    for r in R:
        a = r["reel"][chemin_reel].get(cle)
        b = r["nous"][chemin_nous].get(cle)
        reels.append(a); nous.append(b)
        cells.append(f"{a:g} / {b:g}" if a is not None and b is not None else "—")
    med_r = statistics.median([x for x in reels if x is not None])
    med_n = statistics.median([x for x in nous if x is not None])
    return f"| {titre} | **{med_r:g}** | **{med_n:g}** | " + " | ".join(cells) + " |"


def tableau(titre, chemin_reel, chemin_nous, lignes):
    out = [f"### {titre}", "", "Médiane des langues, puis par langue « vrais / nous » (en %).", "",
           "| Mesure | Vrais | Nous | " + " | ".join(langues) + " |",
           "| --- | --- | --- | " + " | ".join("---" for _ in langues) + " |"]
    out += [ligne(t, chemin_reel, chemin_nous, k) for t, k in lignes]
    return "\n".join(out)


H = [
    ("Sans aucun chiffre", "sans_chiffre"),
    ("Finit par 1 chiffre", "chiffres_fin_1"),
    ("Finit par 2 chiffres", "chiffres_fin_2"),
    ("Finit par 3 chiffres", "chiffres_fin_3"),
    ("Finit par 4 chiffres", "chiffres_fin_4"),
    ("Finit par 5 chiffres ou plus", "chiffres_fin_5plus"),
    ("Année sur 4 chiffres (1985-2012)", "annee_4"),
    ("Année sur 2 chiffres", "annee_2"),
    ("Chiffres au milieu", "chiffres_au_milieu"),
    ("Contient un point", "point"),
    ("Contient un tiret bas", "tiret_bas"),
    ("Aucun séparateur", "sans_separateur"),
    ("Deux séparateurs ou plus", "deux_separateurs_ou_plus"),
    ("Finit par un tiret bas", "finit_par_tiret_bas"),
    ("Lettre doublée à la fin", "lettre_doublee_fin"),
    ("Préfixe its/im/the/just…", "prefixe_its_im_the"),
    ("Commence par un prénom de nos listes", "commence_par_prenom_connu"),
    ("Contient un nom de famille de nos listes", "contient_nom_famille_connu"),
    ("@ par défaut « user123… »", "user_par_defaut"),
    ("Longueur moyenne (caractères)", "longueur_moyenne"),
]
N = [
    ("Un seul mot", "un_mot"),
    ("Deux mots", "deux_mots"),
    ("Trois mots ou plus", "trois_mots_plus"),
    ("Tout en minuscules", "tout_minuscules"),
    ("Tout en majuscules", "tout_majuscules"),
    ("Chaque mot capitalisé", "mots_capitalises"),
    ("Avec emoji", "avec_emoji"),
    ("Avec accent", "avec_accent"),
    ("Avec chiffre", "avec_chiffre"),
    ("Ponctuation déco (| • ✦ ~ . _)", "avec_ponctuation_deco"),
    ("Égal au @", "egal_au_handle"),
    ("« Prénom Nom » d'après nos listes", "prenom_nom_forme"),
    ("Le @ commence par le 1er mot du nom", "handle_commence_par_premier_mot"),
]
B = [
    ("Bio vide", "vide"),
    ("Emojis seulement", "emojis_seulement"),
    ("Avec emoji", "avec_emoji"),
    ("Plusieurs lignes", "plusieurs_lignes"),
    ("Avec un âge", "avec_age"),
    ("Avec une année de naissance", "avec_annee_naissance"),
    ("Drapeau ou 📍", "avec_drapeau_ou_lieu"),
    ("Autre réseau ou contact (ig, snap, @…)", "avec_reseau_ou_contact"),
    ("Répète le prénom du nom affiché", "repete_le_prenom"),
    ("En anglais (comptes non anglophones)", "anglais"),
    ("Longueur médiane (bios non vides)", "longueur_mediane_non_vide"),
]

formes = ["### Les silhouettes de @ les plus fréquentes", "",
          "`w` = un mot (lettres), `n3` = un nombre de 3 chiffres, séparateurs gardés : `emma.mrtn482` → `w.wn3`.", "",
          "| Langue | Vrais (commentateurs) | Nous |", "| --- | --- | --- |"]
for r in R:
    f = lambda L: ", ".join(f"`{a}` {b:g}" for a, b in L[:6])
    formes.append(f"| {r['langue']} | {f(r['reel']['handles']['formes_top'])} | {f(r['nous']['handles']['formes_top'])} |")

effectifs = ["| Langue | Pays | Vidéos | Commentateurs (@) | Profils lus | Profils actifs (≥ 3 vidéos) | Nos comptes comparés |",
             "| --- | --- | --- | --- | --- | --- | --- |"]
jl = {j["langue"]: j for j in J}
for r in R:
    j = jl.get(r["langue"], {})
    effectifs.append(f"| {r['langue']} | {j.get('pays','')} | {j.get('videos_choisies','')} | {r['reel']['handles']['n']} | "
                     f"{r['reel']['profils_lus']} | {r['reel']['profils_actifs_3_videos_plus']} | {r['nous']['handles']['n']} |")

mots = ["| Langue | Mots vus chez au moins 4 comptes différents |", "| --- | --- |"]
for r in R:
    m = [f"{a} ({k})" for a, k, t in r["reel"]["mots_generiques"] if t != "prenom" and a != "user"][:20]
    mots.append(f"| {r['langue']} | {', '.join(m) or '—'} |")

texte = "\n\n".join([
    "## Annexe : le relevé des vrais comptes (08/12)",
    f"Relevé Apify du 08/12, {cout} $ en tout. Pour chaque langue : 4 recherches TikTok de sujets 18-30 ans "
    "(études, salle, recettes, couple) depuis le pays, les 20 vidéos les plus commentées (créateurs différents), "
    "30 commentaires par vidéo ; les auteurs des commentaires sont les « vrais comptes ». 150 d'entre eux tirés "
    "au hasard sont lus en entier (nom affiché, bio). Un profil sans vidéo ne rend ni nom ni bio : les mesures "
    "de nom et de bio portent sur les profils **actifs** (3 vidéos ou plus), les plus proches de nos comptes. "
    "« Nous » : nos comptes de la même langue créés depuis le 15/11, hors import Calyra.",
    "**Rien d'identifiant n'est gardé** : ni @, ni nom, ni bio. Seulement des proportions, et des mots vus chez "
    "plusieurs comptes différents. Le brut a été effacé après le calcul.",
    "\n".join(effectifs),
    tableau("Le @ (tous les commentateurs)", "handles", "handles", H),
    "\n".join(formes),
    tableau("Le nom affiché (profils actifs)", "noms_affiches_actifs", "noms_affiches", N),
    tableau("La bio (profils actifs)", "bios_actifs", "bios", B),
    "### Pas de vocabulaire commun\n\nSur ~5 300 vrais @, aucun mot autre qu'un prénom ou un nom de famille ne revient chez 4 comptes "
    "différents d'une même langue. Un vrai @ ne parle pas d'un sujet ; les nôtres portent presque tous un mot du thème du label.",
])
(ICI / "annexe.md").write_text(texte + "\n")
print(texte[:3000])
