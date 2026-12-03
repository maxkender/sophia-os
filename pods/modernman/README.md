# Podz 57 — Remakes @the.modern.man (Calyra)

Atelier du podz 57. Adrien l'a lancé le 02/12 au **palier 1** (7 langues) ; la
migration 0918 crée le label `modernman_calyra` et le pod `remakes_modernman`.
C'est un module **isolé** du reste de l'OS : il a ses propres dépendances
(`package.json`) et n'importe rien depuis `src/` ni `supabase/`. L'agent suit
`AGENT.md` ; `ANALYSE.md` analyse le compte modèle.

## Ce qu'il fait

Il refait, **sans IA**, les guides pour hommes de
[@the.modern.man](https://www.tiktok.com/@the.modern.man) :

- ses slides sont reprises au pixel près ;
- son papier froissé est le même sur toutes ses slides : `npm run papier` le
  recompose sans texte, et ses textes s'effacent en y remettant son papier ;
- ses textes sont réécrits dans ses polices (Bebas Neue, Montserrat, Arimo,
  Roboto), traduits à la main dans les 7 langues du palier 1 ;
- les marques de ses photos (Nike, Technogym) sont retouchées.

Il n'a pas de slide d'appli : un **point Calyra** est ajouté au milieu de ses
posts, sur son papier, avec la vraie capture de l'appli. **Aucun logo ni icône
de Calyra** (Adrien, 02/12) : le haut de la capture est effacé, et
`npm run livrer` le vérifie.

```
atelier/
  api.ts            constantes du podz (remakes_modernman, Calyra, les 7 langues), appels à la fonction `pods`
  slides.ts         le rendu : son papier remis, ses textes réécrits (titre, bloc…), la capture de Calyra sans logo
  polices.ts        Bebas Neue, Montserrat, Arimo, Roboto, TikTok Sans (OFL)
  cli-papier.ts     son papier recomposé sans texte, d'après images/source/<post>/papier.json
  cli-source.ts     ses slides d'un post (cache de la veille) dans images/source/<post>/
  cli-zones.ts      une grille pour mesurer ses textes
  cli-*.ts          veille, rendu (--superposer), livrer, etat, boite
assets/calyra/      la capture de l'accueil de Calyra (fond transparent) ; pas de logo
images/source/      ses slides, par post, et son papier recomposé
posts/mx-NNN.json   les remakes (versionnés) : zones et textes dans les 7 langues
sources/manifeste.json  ses 12 diaporamas les plus vus : la preuve
```

`npm install`, puis `npm run rendu -- mx-001` : les slides sortent dans
`sortie/mx-001/<langue>/`, les planches dans `sortie/apercus/`.
