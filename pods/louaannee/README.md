# Podz 42 — Remakes @louaannee_healthy (Calyra)

Atelier du podz 42, lancé par Adrien le 01/12 au **palier 1** (7 langues).
Module **isolé** du reste de l'OS : ses propres dépendances (`package.json`),
aucun import depuis `src/` ni `supabase/`. L'agent suit `AGENT.md` ;
`ANALYSE.md` analyse les comptes modèles.

## Ce qu'il fait

Des remakes des diaporamas d'idées de snacks sains de
[@louaannee_healthy](https://www.tiktok.com/@louaannee_healthy), **sans IA** :
SES photos de plats au pixel près, ses petites légendes effacées (retouche
des seuls pixels clairs du texte) et réécrites à la main dans les 7 langues
du palier 1, en EB Garamond comme chez elle. Sa dernière slide (Ora) devient
la **slide Calyra** : la vraie capture de l'appli, libellés traduits, et
« j'utilise l'appli Calyra : une photo de mon plat suffit ! ». Les slides
finies partent au label `louaannee_calyra` (Calyra seule, 0901). Infra
reprise des podz 40 et 41.

Depuis le 01/12, le podz refait aussi
[@thatgirlvaultco](https://www.tiktok.com/@thatgirlvaultco) (« rajoute ce
compte sur le podz qui met des photos de bouffe avant une dernière page sur
Calyra ») : ses « healthy alternatives for your cravings » (3,9 M vues), deux
photos par slide avec le texte « Classique » de TikTok. Ses textes sont
recalés sur sa slide dans leur police (TikTok Sans SemiBold), effacés par la
forme exacte de leurs lettres (refaites de la texture d'à côté, ou de leurs
voisins) et réécrits à leur place ; une page Calyra est AJOUTÉE à la fin, sur
une photo de la banque de l'OS (lo-002).

```
atelier/
  api.ts            constantes du podz (remakes_louaannee, Calyra, les 7 langues), appels à la fonction `pods`
  slides.ts         le rendu : sa slide, ses légendes retouchées et réécrites, ses textes de TikTok recalés,
                    effacés par leurs lettres et réécrits, la capture de Calyra traduite
  polices.ts        EB Garamond, TikTok Sans (OFL)
  cli-source.ts     ses slides d'un post (cache de la veille) dans images/source/<post>/, en 1080 × 1920
  cli-zones.ts      repère ses légendes sur une grille, ou trace les zones d'un post
  cli-photos.ts     cherche et garde une photo de la banque de l'OS
  cli-*.ts          veille, rendu, livrer, etat, boite
assets/calyra/      la capture de l'accueil de Calyra (fond transparent) et son logo
images/source/      leurs slides, par post (1080 × 1920)
images/banque/      les photos de la banque : celles qui remplacent leurs célébrités et leurs marques, et le fond
                    de la page Calyra ajoutée
posts/lo-NNN.json   les remakes (versionnés) : zones et textes dans les 7 langues (lo-001 @louaannee_healthy,
                    lo-002 @thatgirlvaultco)
sources/manifeste.json  les posts des deux comptes, par vues : la preuve
```
