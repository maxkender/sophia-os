# Podz 40 — Remakes @kai.maxed (Calyra)

Atelier du podz 40, lancé par Adrien le 30/11 au **palier 1** (7 langues).
Module **isolé** du reste de l'OS : ses propres dépendances (`package.json`),
aucun import depuis `src/` ni `supabase/`. L'agent suit `AGENT.md` ;
`ANALYSE.md` analyse le compte modèle.

## Ce qu'il fait

Des remakes des infographies glow-up de [@kai.maxed](https://www.tiktok.com/@kai.maxed)
(« HOW TO BECOME ATTRACTIVE AS F**K »), **sans IA** : SES slides et son
personnage au pixel près, ses textes effacés (son fond quadrillé redessiné
dessous) et réécrits à la main dans les 7 langues du palier 1, dans ses
polices. Sa case d'appli (LooksLab, Skinmaxx) devient la **case Calyra** : la
vraie carte calories et macros de l'appli, libellés traduits, et son logo.
Les slides finies partent au label `kai_calyra` (Calyra seule, 0891). Infra
reprise des podz 39 et 32.

```
atelier/
  api.ts            constantes du podz (remakes_kai, Calyra, les 7 langues), appels à la fonction `pods`
  slides.ts         le rendu : sa slide, son quadrillage redessiné sous chaque zone, ses textes réécrits, la case Calyra
  polices.ts        Anton, Bebas Neue, Barlow, Poppins, TikTok Sans (OFL)
  cli-source.ts     ses slides d'un post (cache de la veille) dans images/source/<post>/
  cli-zones.ts      propose les zones de texte d'une slide (en-tête, pastilles, légendes), avec un aperçu
  cli-*.ts          veille, rendu, livrer, etat, boite
assets/calyra/      la capture de l'accueil de Calyra (détourée) et son logo
images/source/      ses slides, par post (1440 × 1800)
posts/kx-NNN.json   les remakes (versionnés) : zones et textes dans les 7 langues
sources/manifeste.json  ses 30 posts les plus vus : la preuve
```
