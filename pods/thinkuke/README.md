# Podz 37 — Originaux @thinkuke (Artura)

Atelier du podz 37, lancé par Adrien le 29/11 **directement au palier 2**
(14 langues). Module **isolé** du reste de l'OS : ses propres dépendances
(`package.json`), aucun import depuis `src/` ni `supabase/`. L'agent suit
`AGENT.md` ; `ANALYSE.md` analyse le compte modèle.

## Ce qu'il fait

Des originaux au format exact de [@thinkuke](https://www.tiktok.com/@thinkuke)
(« 7 niche habits of superintelligent people » : fond blanc, Google Sans, un
titre, un court paragraphe, un tableau), traduits à la main dans les
14 langues du palier 2. **Sans IA** : chaque image est un vrai tableau du
domaine public (Met Open Access). **Artura** est la dernière habitude, avec
sa **carte App Store** posée au rendu (son icône et sa fiche, jamais une
capture). Les slides finies partent au label `thinkuke_art` (Artura seule,
0882). Infra reprise du podz 33.

```
atelier/
  api.ts            constantes du podz (originaux_thinkuke, Artura, les 14 langues), appels à la fonction `pods`
  slides.ts         le rendu : couverture, habitude (colonne ou large), slide Artura (œuvre + carte App Store)
  polices.ts        Google Sans Flex 500 et 400, OFL (latin et latin étendu : pas de grec ni de cyrillique)
  cli-oeuvre.ts     cherche et garde une œuvre du domaine public au Met (bords noirs retirés)
  cli-*.ts          veille, rendu, livrer, etat, boite
assets/artura/      l'icône d'Artura
images/oeuvres/     les tableaux (fiche de chacun dans `oeuvres` du post)
posts/th-NNN.json   les originaux (versionnés), chacun dans les 14 langues
sources/manifeste.json  ses 30 posts les plus vus : la preuve
```
