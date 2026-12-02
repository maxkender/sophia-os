# Podz 52 — Originaux @project.saxum (Calyra), en mode texte

Atelier du podz 52, lancé par Adrien le 01/12 au **palier 1** (7 langues).
Module **isolé** du reste de l'OS : ses propres dépendances (`package.json`),
aucun import depuis `src/` ni `supabase/`. L'agent suit `AGENT.md` ;
`ANALYSE.md` analyse le compte modèle.

## Ce qu'il fait

Depuis le 01/12 au soir (Adrien : « je veux pas de texte burnt in. juste du
texte écrit en anglais […] juste avoir les images créées par les podz »), le
podz dépose des **originaux en texte** d'après les listes de glow-up pour
hommes de [@project.saxum](https://www.tiktok.com/@project.saxum) (« Glow up
tips for white guys (best tips of all time) ») :

- les **images propres**, **sans IA** : SES grilles de photos au pixel près,
  ses légendes effacées (la même photo, propre, recopiée depuis l'autre case
  de sa diagonale ; sa couverture recadrée sur ses parties propres), ses
  marques effacées ; en 9:16 (sa grille 3:4 au centre), ajoutées à la banque
  du label `saxum_calyra` ;
- le **texte de chaque slide en anglais**, à part ;
- **ses slides d'origine**, envoyées au stockage de l'OS : le modèle de mise
  en page que voit le créateur.

**L'OS traduit** pour chaque compte et le créateur pose le texte en TikTok.
Chaque post a, au milieu, **la slide de l'appli** (`slide_app`, Adrien :
« juste ajouter une slide avec division en 4 avec de la bouffe et ajout de
calyra ») : une de ses grilles de repas et, sur une case en double, le
téléphone avec la vraie capture de Calyra (libellés en anglais), sans logo à
part ; son texte « Eat healthy and track your carbs » ne cite
aucune appli, **l'OS y écrit la pub de Calyra** dans chaque langue. sx-001
(l'ancien remake, texte gravé dans les 7 langues) a été rejeté ; sx-002 est le
premier original.

```
atelier/
  api.ts            constantes du podz (remakes_saxum, Calyra, les langues), appels à la fonction `pods`, la déclaration BLEO
  slides.ts         ses retouches (cases recopiées, marques effacées, raccord d'étiquette) ; `rendrePropre` : l'image sans texte, en 9:16 (et le téléphone de Calyra sur la slide de l'appli)
  cli-propre.ts     les images propres d'un original et la planche de contrôle (images, texte anglais, slides d'origine)
  cli-references.ts ses slides d'origine envoyées au stockage de l'OS (`reference_url`)
  cli-banque.ts     les images propres ajoutées à la banque du label (`media_id`)
  cli-deposer.ts    l'original déposé dans la file (contrôles : aucune appli, aucune marque, aucun @…)
  cli-source.ts     ses slides d'un post (cache de la veille) en 1080 × 1440, sa grille coupée à 540 × 720
  cli-zones.ts      ses cases en double, ses textes repérés et mesurés
  cli-photos.ts     cherche et garde une photo de la banque de l'OS
  cli-rendu.ts      l'ancien mode (texte gravé) : relire sx-001 seulement
  cli-*.ts          veille, etat, boite
assets/calyra/      la vraie capture de Calyra (le téléphone, en français : ses libellés réécrits en anglais)
images/source/      ses slides, par post (1080 × 1440)
posts/sx-NNN.json   les originaux (versionnés) : retouches, texte anglais, banque, références
sources/manifeste.json  ses 30 posts les plus vus : la preuve
```
