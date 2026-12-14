# Podz 66 — Remakes @ascentialism (Sophia + Artura)

Atelier du podz 66, lancé par Adrien le 10/12 au **palier 1** (7 langues).
Module **isolé** du reste de l'OS : ses propres dépendances (`package.json`),
aucun import depuis `src/` ni `supabase/`. L'agent suit `AGENT.md`.

## Ce qu'il fait

Des remakes des listes « dark academia » de [@ascentialism](https://www.tiktok.com/@ascentialism)
(« Reading List For Beginner Polymaths », 81,1 k vues), **sans IA** : SES
slides au pixel près, son texte effacé (son fond noir refait de ses zones sans
texte ; sa couverture sur photo retouchée par OpenCV FSR, du traitement du
signal) puis réécrit à la main dans les 7 langues du palier 1, dans ses
polices (Instrument Serif, Fira Sans Condensed, Noto Serif Display en grec ;
OFL), à sa place et à sa taille. Une slide d'appli ajoutée au milieu de sa
liste, en deux variantes à la même position : **Sophia** (le deck) et
**Artura** (`decks_applications.artura`), chacune avec sa phrase vraie, sans
logo. Les slides finies partent au label `ascent_sophia_art` (Sophia et
Artura, 1079). Atelier repris du podz 65 (rendu) et du podz 55 (deux applis).

```
atelier/
  api.ts            constantes du podz (remakes_ascent, Sophia + Artura, les 7 langues), appels à la fonction `pods`
  slides.ts         le rendu : sa slide, son texte effacé (son fond refait), notre texte, les deux variantes
  polices.ts        Instrument Serif, Fira Sans Condensed, Noto Serif Display (OFL)
  fond.py           sa couverture sur photo : son titre retiré (OpenCV FSR), les affiches lisibles floutées
  cli-source.ts     ses slides d'un post (cache de la veille) dans images/source/<post>/<n>.jpg
  cli-zones.ts      repère ses lignes de texte : le bloc et la zone à effacer
  cli-*.ts          veille, rendu, livrer, etat, boite
images/source/      ses slides, par post (1080 × 1440)
images/fond/        ses slides sur photo sans son texte (npm run fond)
posts/as-NNN.json   les remakes (versionnés) : zones, blocs et textes dans les 7 langues
```
