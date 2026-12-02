# Podz 48 — Remakes @kittyglows.skin (Calyra)

Atelier du podz 48, lancé par Adrien le 01/12 au **palier 1** (7 langues).
Module **isolé** du reste de l'OS : ses propres dépendances (`package.json`),
aucun import depuis `src/` ni `supabase/`. L'agent suit `AGENT.md` ;
`ANALYSE.md` analyse le compte modèle.

## Ce qu'il fait

Des remakes des conseils peau de [@kittyglows.skin](https://www.tiktok.com/@kittyglows.skin)
(« top 4 ways you're quietly making your face ugly: (backed by actual
research & studies) »), **sans IA** : SES slides au pixel près, ses textes
effacés et réécrits à la main dans les 7 langues du palier 1 (Ribeye, Gelasio
et TikTok Sans, proches de ses polices), ses célébrités et ses marques
remplacées par la banque de l'OS. Sa slide d'appli (Acnera), au milieu du
post, devient la **slide Calyra** : une phrase vraie sur l'assiette, la vraie
carte calories et macros de l'appli (libellés traduits) et son logo, jamais
une promesse sur la peau. Les slides finies partent au label `kitty_calyra`
(Calyra seule, 0907). Infra reprise des podz 40 à 43.

```
atelier/
  api.ts            constantes du podz (remakes_kitty, Calyra, les 7 langues), appels à la fonction `pods`
  slides.ts         le rendu : sa slide, ses textes effacés et réécrits, ses photos remplacées, la carte Calyra
  polices.ts        Gelasio, Ribeye, TikTok Sans (OFL)
  cli-source.ts     ses slides d'un post (cache de la veille) dans images/source/<post>/
  cli-zones.ts      repère ses blocs de texte et ses photos
  cli-photos.ts     cherche et garde une photo de la banque de l'OS
  cli-*.ts          veille, rendu, livrer, etat, boite
assets/calyra/      la capture de l'accueil de Calyra (sa carte calories et macros) et son logo
images/source/      ses slides, par post (1080 × 1920)
images/banque/      les photos de la banque qui remplacent les siennes (id dans `images` du post)
posts/kt-NNN.json   les remakes (versionnés) : zones et textes dans les 7 langues
sources/manifeste.json  ses 30 posts les plus vus : la preuve
```
