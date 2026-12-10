# Podz 42 — Remakes @louaannee_healthy (Calyra)

Atelier du podz 42, lancé par Adrien le 01/12 au **palier 1** (7 langues).
Module **isolé** du reste de l'OS : ses propres dépendances (`package.json`),
aucun import depuis `src/` ni `supabase/`. L'agent suit `AGENT.md` ;
`ANALYSE.md` analyse les comptes modèles.

## Ce qu'il fait

Depuis le 01/12 au soir, le podz est en **mode texte** (Adrien : « je veux
pas de texte burnt in. juste du texte écrit en anglais et après écrivable sur
les slides de manière normale, distribuée et traduite pas au niveau des
podz. juste avoir les images créées par les podz ») : il fait des
**originaux** d'après les diaporamas d'idées de snacks sains de
[@louaannee_healthy](https://www.tiktok.com/@louaannee_healthy) et les
« healthy alternatives for your cravings » de
[@thatgirlvaultco](https://www.tiktok.com/@thatgirlvaultco), **sans IA** :
LEURS photos au pixel près, leurs textes effacés (retouche des seuls pixels du
texte, puis retouche par exemples : Criminisi, puis vote PatchMatch), leurs
marques effacées. Chaque image **propre** entre dans la banque du label
`recetas_calyra` (Calyra seule ; `louaannee_calyra`, 0901, y a été fusionné le 10/12) ; le texte de chaque slide est écrit
en **anglais**, à part ; leur slide d'origine part comme **référence** (le
modèle du créateur). L'OS traduit le texte pour chaque compte, le créateur le
pose sur l'image. La **dernière slide** est la slide Calyra (`slide_app`) :
son image (un plat et la vraie capture de Calyra) est faite par le podz, et
l'OS y écrit la pub Calyra dans chaque langue. lo-001 et lo-002
(`posts/`) sont les anciens remakes en texte gravé ; lo-003 (`originaux/`)
est le premier original.

```
atelier/
  api.ts            constantes du podz (remakes_louaannee, Calyra, ses langues), appels à la fonction `pods`,
                    les originaux (types, lecture, BLEO), l'envoi des références et des images à la banque
  slides.ts         le rendu : l'image propre (leurs textes effacés, rien de réécrit), la référence (leur slide
                    avec son texte, leurs marques effacées), et les anciens remakes ; la retouche par exemples
  polices.ts        EB Garamond, TikTok Sans (OFL)
  cli-source.ts     leurs slides d'un post (cache de la veille) dans images/source/<post>/, en 1080 × 1920
  cli-zones.ts      repère leurs textes sur une grille, ou trace les zones d'un original sur son image propre
  cli-photos.ts     cherche et garde une photo de la banque de l'OS
  cli-banque.ts     les images propres, les références et la planche ; --envoyer : références et banque
  cli-deposer.ts    dépose un original dans la file
  cli-*.ts          veille, rendu (anciens remakes), etat, boite
assets/calyra/      la capture de Calyra et son logo (les anciens remakes)
images/source/      leurs slides, par post (1080 × 1920)
images/banque/      les photos de la banque de l'OS qui remplacent leurs célébrités, leurs marques ou une photo
                    qu'on ne sait pas rendre propre
originaux/lo-NNN.json  les originaux (versionnés) : zones, texte anglais, ids de la banque, références
posts/lo-00{1,2}.json  les anciens remakes en texte gravé
sources/manifeste.json  les posts des deux comptes, par vues : la preuve
```
