# Relevé des vrais comptes TikTok (identités)

Voir `docs/realisme-identites.md` (section 2.6 et annexe). ~0,55 $ Apify par langue.

1. `python3 -I relever.py [langues…]` : recherche, commentaires, profils (brut dans `brut/`, jamais versé).
2. `node --experimental-strip-types export_listes.mts "$PWD/brut/listes.json"` : nos listes de prénoms et de noms.
3. Nos comptes à comparer dans `brut/nos_comptes.json` (requête SQL : `langue, handle_tiktok h, persona_nom n,
   persona_bio b` des comptes récents, hors import Calyra).
4. `python3 -I analyser.py` puis `python3 -I rapport.py` : `resultats.json` et `annexe.md`.
5. **Effacer `brut/`** : on ne garde que des proportions, jamais un @, un nom ni une bio.
