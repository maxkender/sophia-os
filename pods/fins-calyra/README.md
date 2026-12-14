# Banque de la slide de fin Calyra (1078)

Atelier **isolé** (ses propres dépendances, aucun import depuis `src/` ni
`supabase/`) qui fait la banque de la **slide de fin Calyra** : la slide
ajoutée à la fin des posts importés d'un label dont la slide de fin est
allumée (page **Labels & applications**, case « Slide de fin Calyra » ;
d'abord `louaannee_calyra`).

## Le chemin d'un post (10/12, demande de Max)

1. Le post est importé normalement (Bible, sources du label), mais il naît
   **à cocher** : le pipeline l'attend.
2. Dans la Bible, le bouton **À cocher** montre chaque post (la dernière slide
   en grand) et on choisit, au clic ou au clavier :
   **R** remplacer la dernière slide (la pub d'une appli concurrente, le plus
   souvent), **A** ajouter la slide à la fin, **N** rien, **X** ne pas
   importer. **Z** défait le dernier choix tant que le pipeline ne l'a pas pris.
3. Le choix vaut pour tous les comptes et toutes les langues. Au moment du
   deck de chaque compte, l'OS ajoute la slide de fin : l'image d'un modèle de
   cette banque **dans la langue du compte**, et un texte écrit par l'OS pour
   la pub Calyra (60 à 140 caractères, sans numéro), **à poser** par le
   créateur comme sur l'image de **référence** du modèle. Rien n'est gravé
   sur l'image hormis l'écran de Calyra, traduit.
4. Le modèle d'un post est tiré une fois (le moins servi, au hasard à
   égalité) : tous ses comptes ont la même photo, chacun dans sa langue.

## Les modèles

`atelier/modeles.json` : 12 modèles, une photo de plat (`photos/`, prises
dans la banque du podz 42) et la vraie capture de Calyra
(`atelier/capture-accueil.png`), **sans le logo** :

- **téléphone** (B) : le téléphone penché sur le plat ;
- **carte** (C) : le bloc calories et macros seul, en carte sur le plat.

L'écran est réécrit dans les **32 langues** de l'OS (`atelier/libelles.json`,
mêmes positions que `pods/louaannee/atelier/slides.ts`). Polices : TikTok
Sans (latin, grec, cyrillique) et Noto Sans découpée aux seuls caractères de
l'écran pour le japonais, le coréen, l'arabe et l'hébreu (licences OFL dans
`polices/`). En arabe et en hébreu, l'écran garde sa mise en page (icônes à
gauche, semaine du lundi au dimanche au-dessus des dates).

La clé d'un modèle ne change jamais (`fins_app_modeles.cle`) : pour retirer
un modèle, passe-le inactif (`fins_app_modeles.actif`), ne le supprime pas.

## Commandes

```bash
npm install
npm run rendu                                  # sortie/<cle>/<langue>.jpg + reference.jpg (384 + 12 images)
npm run planche -- --langues fr,ar,ja          # sortie/planche-<langue>.jpg, pour relire l'écran traduit
POD_JETON=… npm run etat                       # ce qui est déjà déposé
POD_JETON=… npm run deposer                    # dépose ce qui manque (fonction Edge pods, jeton du podz remakes_louaannee)
POD_JETON=… npm run deposer -- --remplacer     # redépose tout (un modèle redessiné)
```

Le dépôt passe par la fonction Edge `pods` (`fin_app_image`, `fin_app_etat`,
`supabase/functions/pods/fin_app.ts`) : chaque image devient un média de la
bibliothèque **hors de toute banque de label** (`fins_app/calyra/…`), rangé
dans `fins_app_images` (modèle × langue). Une image redéposée sert les
prochains posts ; les posts déjà faits gardent la leur.
