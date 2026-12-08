# Podz 60 — Remakes @ilona.pdt (Calyra)

Remakes SANS IA des listes d'habitudes glow-up de
[@ilona.pdt](https://www.tiktok.com/@ilona.pdt) (une habitude par photo, texte
TikTok blanc cerné de noir) pour le label `ilona_calyra` (Calyra seule, genre
femme), lancé le 08/12/2026 au palier 1 : es, en, hu, sr (latin), it, pt-BR, ro.
Sa dernière slide (son appli de skincare) devient la slide Calyra : un plat
sain de la banque de l'OS et la vraie carte de l'appli.

- `AGENT.md` : la mission, la slide Calyra, l'ordre de travail, les règles.
- `ANALYSE.md` : le compte modèle.
- `sources/manifeste.json` : ses posts à 10 k vues ou plus (la preuve).
- `posts/il-NNN.json` : les remakes ; `il-001` est l'exemple complet.
- `atelier/` : `veille`, `source`, `zones`, `photos`, `rendu`, `livrer`, `etat`, `boite` (`npm run …`).
- `polices/` : TikTok Sans et Figtree (SIL OFL 1.1).

```bash
npm install
npm run rendu -- il-001 --langues es
```
