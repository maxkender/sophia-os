# LoRA texte « girl aesthetic » (Tinker)

LoRA qui écrit en anglais le texte des slideshows TikTok smart girl / clean girl / that girl.

- Données : les 400 posts anglais importés les plus vus (55 k à 19 M vues) des labels smart_girl,
  beau_smart_girl, clean_girl_run, classic_study, classic_girl_run, clean_study, asia_girl.
  Textes pris dans `contenu_langues` (texte d'origine), sans les slides Sophia ni les mentions d'applis,
  dédoublonnés sur l'accroche.
- Entrée : niche, sujet (résumé par Gemini), format, nombre de slides. Sortie : « Slide 1: … ».
- 380 exemples d'entraînement, 20 de test (`test.jsonl`).
- Modèle : moonshotai/Kimi-K2.6, LoRA rang 32, lr 2e-4, 3 epochs, batch 16.

Scripts : `extraire.py` → `nettoyer.py` → `sujets.py` → `dataset.py` → `train_lora.py` ; `generer.py` pour écrire.

## Résultat (04/12/2026)

- Checkpoint retenu : **époque 1**
  `tinker://9aac99ec-1e11-5bbb-b6c6-cb7e3385c8b3:train:0/sampler_weights/000024`
  (toutes les sauvegardes dans `checkpoints.jsonl`).
- NLL sur les 20 posts de test : base 1,916, époque 1 **1,635**, époque 2 1,687, époque 3 1,713.
  Au-delà de l'époque 1, le modèle commence à apprendre par cœur.
- Recopie : 0 à 2 % des suites de 6 mots générées existent dans le jeu d'entraînement.
- Exemples LoRA / base / original : `comparaison.json`.

Écrire un slideshow :

    HF_HUB_DISABLE_XET=1 TINKER_API_KEY=… python3 generer.py tinker://9aac99ec-1e11-5bbb-b6c6-cb7e3385c8b3:train:0/sampler_weights/000024 \
      "smart girl" "habits of women who are quietly well-read" "habits" 7 3

(`HF_HUB_DISABLE_XET=1` : sans lui, le tokenizer Kimi ne se télécharge pas derrière le proxy.)
