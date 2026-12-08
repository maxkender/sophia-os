# Podz 58 — Remakes @maelys.nrr (Artura)

Atelier du podz 58, lancé par Adrien le 07/12 au **palier 1** (7 langues).
Module **isolé** du reste de l'OS : ses propres dépendances (`package.json`),
aucun import depuis `src/` ni `supabase/`. L'agent suit `AGENT.md` ;
`ANALYSE.md` analyse le compte modèle.

## Ce qu'il fait

Des remakes des listes blanches de santé mentale de
[@maelys.nrr](https://www.tiktok.com/@maelys.nrr) (« les symptômes bizarres
de l'anxiété que personne ne t'explique », 99 k vues), **sans IA** : ses
slides redessinées sur son blanc, ses photos recopiées au pixel près, ses
textes réécrits à la main dans les 7 langues du palier 1 en Arial Narrow
(Arimo compressé), à ses tailles. Sa slide **Delesta** devient la slide
**Artura** à la même position (Adrien, 07/12) : son texte presque mot pour mot,
« l'app Artura : elle a été créée pour réduire l'anxiété en apprenant l'art,
un tableau à la fois. et ça a marché pour moi. », le logo d'Artura à la place
de l'icône Delesta. Label `maelys_art` (Artura seule, 1003). Infra reprise des
podz 47 et 55.

```
atelier/
  api.ts            constantes du podz (remakes_maelys, Artura, les 7 langues), appels à la fonction `pods`
  slides.ts         le rendu : sa slide redessinée sur son blanc (titre, texte souligné, ses photos, le logo), le bloc recentré
  polices.ts        Arimo (OFL), compressé en Arial Narrow
  cli-source.ts     ses slides d'un post (cache de la veille) dans images/source/<post>/
  cli-zones.ts      mesure ses lignes, ses photos, son icône et le centre de son bloc
  cli-rendu.ts      rend les slides et la planche ; --superposer (notre français sur les siennes)
  cli-livrer.ts     dépose les decks (la slide Artura marquée position_app) après les contrôles
  cli-*.ts          veille, etat, boite
assets/artura/      l'icône d'Artura
images/source/      ses slides, par post (1080 × 1350)
posts/ma-NNN.json   les remakes (versionnés) : éléments et textes dans les 7 langues
sources/manifeste.json  ses 30 diaporamas les plus vus : la preuve
veille/comptes.json     les comptes relevés par la veille
polices/            Arimo-Regular.ttf et sa licence (OFL-Arimo.txt)
```

`sortie/` et `donnees/` (rendus, cache de la veille) ne sont pas versionnés.
