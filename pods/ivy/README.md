# Podz 38 — Originaux @ivy...quel (Artura)

Atelier du podz 38, lancé par Adrien le 30/11 au **palier 1** (7 langues).
Module **isolé** du reste de l'OS : ses propres dépendances (`package.json`),
aucun import depuis `src/` ni `supabase/`. L'agent suit `AGENT.md` ;
`ANALYSE.md` analyse le compte modèle.

## Ce qu'il fait

Des originaux au format de [@ivy...quel](https://www.tiktok.com/@ivy...quel)
(collages Canva de listes en espagnol : « 3 Hobbies que te harán más
interesante »), dans trois thèmes (amarillo, elegante, cuaderno), traduits à
la main dans les 7 langues du palier 1. **Sans IA** : chaque image est un
vrai objet du Met détouré sans IA, ou un vrai tableau du domaine public.
**Artura** est un point du milieu, citée dans le texte, avec son **logo**
(jamais une capture). Les slides finies partent au label `ivy_art` (Artura
seule, 0886). Infra reprise des podz 37 et 34.

```
atelier/
  api.ts            constantes du podz (originaux_ivy, Artura, les 7 langues), appels à la fonction `pods`
  slides.ts         le rendu : trois thèmes, couverture, idée, slide Artura, fin ; images placées à la main
  polices.ts        Archivo Black, DM Serif Display, Poppins, Open Sans, Playfair Display, League Spartan (OFL)
  cli-objet.ts      cherche et détoure un objet du Met sur son fond uni (sans IA)
  cli-oeuvre.ts     cherche et garde un tableau du domaine public au Met
  cli-*.ts          veille, rendu, livrer, etat, boite
assets/artura/      l'icône d'Artura (son logo)
images/objets/      les objets détourés (PNG) ; images/oeuvres/ les tableaux
posts/iv-NNN.json   les originaux (versionnés), chacun dans les 7 langues
sources/manifeste.json  ses 11 posts : la preuve
```
