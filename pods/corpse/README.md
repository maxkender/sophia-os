# Podz 55 — Remakes @corpseprize (Sophia + Artura)

Atelier du podz 55, lancé par Adrien le 02/12 au **palier 1** (7 langues).
Module **isolé** du reste de l'OS : ses propres dépendances (`package.json`),
aucun import depuis `src/` ni `supabase/`. L'agent suit `AGENT.md` ;
`ANALYSE.md` analyse le compte modèle.

## Ce qu'il fait

Des remakes des listes d'activités créatives en collages de
[@corpseprize](https://www.tiktok.com/@corpseprize) (« fun journaling prompts
to enhance your creativity »), **sans IA** : SES slides au pixel près (ses
carnets, ses cafés, ses photos découpées), ses textes effacés sur son fond
blanc cassé et réécrits à la main dans les 7 langues du palier 1, en Arimo, à
ses tailles. Ses marques et noms lisibles sont effacés ou floutés. Une **slide
d'appli** est ajoutée au milieu, en deux variantes à la même position : le logo
de **Sophia** dans le deck déposé (`decks`), celui d'**Artura** dans
`decks_applications.artura` ; chaque compte du label `corpse_sophia_art`
(Sophia + Artura, 0914) reçoit la variante de son appli. Infra reprise du
podz 41.

```
atelier/
  api.ts            constantes du podz (remakes_corpse, Sophia et Artura, les 7 langues), appels à la fonction `pods`
  slides.ts         le rendu : sa slide, ses textes effacés et réécrits (bloc qui coule entre ses images), retouches, gribouillis, slide d'appli par variante
  polices.ts        Arimo (OFL)
  cli-source.ts     ses slides d'un post (cache de la veille) dans images/source/<post>/
  cli-zones.ts      propose ses blocs de texte et ses images, avec un aperçu
  cli-rendu.ts      rend le deck Sophia, la slide Artura et la planche ; --superposer
  cli-livrer.ts     dépose decks (Sophia) + decks_applications.artura
  cli-*.ts          veille, etat, boite
assets/sophia/      l'icône de Sophia
assets/artura/      l'icône d'Artura
images/source/      ses slides, par post (1080 × 1350)
posts/cp-NNN.json   les remakes (versionnés) : mise en page et textes dans les 7 langues
sources/manifeste.json  ses 30 diaporamas les plus vus : la preuve
```
