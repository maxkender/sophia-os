# Podz 61 — Remakes @filbateman (Calyra)

Remakes SANS IA, en mode texte, du journal « Day N » de
[@filbateman](https://www.tiktok.com/@filbateman). C'est un étudiant de 19 ans
qui vise la finance (« Lock-in maxxing »), une activité et sa durée par slide.
Le podz sert Calyra seule, via le label `filbateman_calyra` (migration 1020).

- **Images** : ses photos recadrées en 9:16, son texte jaune effacé par
  retouche, ses marques floutées, et aucune métadonnée. Elles entrent dans la
  banque du label.
- **Texte** : en anglais, à part (`texte_overlay`). L'OS le traduit dans
  **toutes les langues** des comptes du label (pas de palier) et le créateur
  le pose comme sur la référence.
- **Calyra** : une slide au milieu, comme une activité de sa journée
  (« Tracked my macros! »), sur un plat de la banque, sans logo ni capture.
  L'OS y écrit l'aparté honnête de l'angle du label : « (i use the Calyra app
  but there are other ones for it!!) ».
- **Célébrités** : ses couvertures et ses fins se reprennent (permises depuis
  le 08/12), jamais sur la slide Calyra.

Lis `AGENT.md` avant tout. `ANALYSE.md` analyse le compte,
`sources/manifeste.json` donne ses posts par vues, et `originaux/fb-001.json`
est le premier remake complet (son Day 26, 288,4 k).

```bash
npm install
npm run boite
npm run source -- <id du post>
npm run banque -- fb-NNN
npm run deposer -- fb-NNN --essai
```

Les commandes qui écrivent dans l'OS prennent `POD_JETON=…` devant
(`npm run banque -- fb-NNN --envoyer`, `npm run deposer -- fb-NNN`).
