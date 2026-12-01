# Podz 39 — Originaux @maya.muscu (Calyra)

Atelier du podz 39, lancé par Adrien le 30/11 au **palier 1** (7 langues).
Module **isolé** du reste de l'OS : ses propres dépendances (`package.json`),
aucun import depuis `src/` ni `supabase/`. L'agent suit `AGENT.md` ;
`ANALYSE.md` analyse le compte modèle.

## Ce qu'il fait

Des originaux au format de [@maya.muscu](https://www.tiktok.com/@maya.muscu)
(diaporamas de musculation en français : le programme « Tes fessiers ne
grossiront pas tant que… » et les listes « taille fine »), traduits à la
main dans les 7 langues du palier 1. Sa slide d'appli **« calories &
protéines »** porte **Calyra** : la vraie carte calories et macros de
l'appli (capture fournie par Adrien, détourée et agrandie), ses libellés
réécrits dans la langue, et son logo. Rendus d'exercices et couvertures
générés (Higgsfield), sans visage ni marque, jamais une célébrité. Les
slides finies partent au label `maya_calyra` (Calyra seule, 0890). Infra
reprise des podz 38 et 37.

```
atelier/
  api.ts            constantes du podz (originaux_maya, Calyra, les 7 langues), appels à la fonction `pods`
  slides.ts         le rendu : couverture, muscles, grille, liste, slide Calyra (carte de l'appli traduite)
  polices.ts        Playfair Display, Cormorant Garamond, TikTok Sans (OFL)
  cli-*.ts          veille, rendu, livrer, etat, boite
assets/calyra/      la capture de l'accueil de Calyra (détourée) et son logo
images/exercices/   rendus 3D (programme) et illustrations (liste) ; images/photos/ couvertures et bol
posts/my-NNN.json   les originaux (versionnés), chacun dans les 7 langues, avec l'origine de chaque image
sources/manifeste.json  ses 30 posts les plus vus : la preuve
```
