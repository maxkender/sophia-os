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
