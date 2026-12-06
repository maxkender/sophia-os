# Plan BLEO et podz du 5/12/2026 : scripts

Calculs du rapport `analyse/rapports/2026-12-05-plan-bleo-podz.md`. Lecture seule.

1. `python3 pull.py` lit la base (clé dans la variable d'environnement `SECRET_KEY_SUPABASE_SOPHIA_OS`, jamais écrite) et écrit `data.json` (à ne pas commiter).
2. `base.py` charge `data.json` et définit le périmètre (labels mixtes, 100 % podz, import), la maturité (72 h), le statut d'un contenu au tirage et les intervalles de Wilson.
3. Les calculs :
   - `t1.py` : où vont les créneaux, et ce qu'ils rendent (§3.1) ;
   - `t7.py`, `t8.py` : semaine par semaine, tests d'imports selon l'âge (§3.2, §3.4) ;
   - `t4.py`, `t11.py`, `t12.py` : livraisons et rendements des anciens podz, labels 100 % podz (§3.3, §4) ;
   - `t5.py`, `t10.py` : gagnants selon la définition, rendement selon le meilleur r connu (§3.5) ;
   - `t6.py` : déclinaisons selon le parent (§3.6) ;
   - `t3e.py`, `t2.py` : récolte selon le score, l'âge, la fatigue, stock par langue (§3.7) ;
   - `t3d.py` : valeurs par défaut des classes (§3.8) ;
   - `t9.py` : labels 100 % podz par sorte de contenu (§4) ;
   - `proj.py` : projection du plan (§5).
