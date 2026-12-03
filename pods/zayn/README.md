# Podz 53 — Remakes @zayn.calisthenics (Calyra)

Atelier du podz 53. Adrien l'a lancé le 02/12 au **palier 1** (7 langues) ; la
migration 0912 crée le label `zayn_calyra` et le pod `remakes_zayn`. C'est un
module **isolé** du reste de l'OS : il a ses propres dépendances
(`package.json`) et n'importe rien depuis `src/` ni `supabase/`. L'agent suit
`AGENT.md` ; `ANALYSE.md` analyse le compte modèle.

## Ce qu'il fait

Il refait, **sans IA**, les infographies de calisthénie et de « maxxing » de
[@zayn.calisthenics](https://www.tiktok.com/@zayn.calisthenics) :

- ses slides sont reprises au pixel près, son personnage noir dessiné compris ;
- ses titres et ses séries sont effacés sur son fond blanc et réécrits ;
- ses pastilles noires sont repeintes sous le texte, puis réécrites en blanc ;
- tous les textes sont traduits à la main dans les 7 langues du palier 1.

Sa slide d'appli (« USE MAXED AI », « USE ABMAXX ») devient la **page Calyra**
dans son gabarit. Le moteur reprend celui des podz 40 à 52.

```
atelier/
  api.ts            constantes du podz (remakes_zayn, Calyra, les 7 langues), appels à la fonction `pods`
  slides.ts         le rendu : ses textes effacés et réécrits (gras, serie, pilule, grand), le logo et la capture de Calyra traduite
  polices.ts        Inter Bold et SemiBold, Oswald, TikTok Sans (OFL)
  cli-source.ts     ses slides d'un post (cache de la veille) dans images/source/<post>/, à 1080 de large
  cli-zones.ts      une grille pour mesurer ses textes
  cli-*.ts          veille, rendu, livrer, etat, boite, photos
assets/calyra/      la capture de l'accueil de Calyra (fond transparent) et son logo
images/source/      ses slides, par post
posts/zn-NNN.json   les remakes (versionnés) : zones et textes dans les 7 langues
sources/manifeste.json  ses 12 diaporamas les plus vus : la preuve
```

`npm install`, puis `npm run rendu -- zn-001` : les slides sortent dans
`sortie/zn-001/<langue>/`, les planches dans `sortie/apercus/`.
