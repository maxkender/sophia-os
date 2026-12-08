# Podz 59 — Remakes @petalsofemily (Artura)

Remakes SANS IA des listes de détachement et de guérison de
[@petalsofemily](https://www.tiktok.com/@petalsofemily) (fond blanc pur, 3:4,
titre gras en Arial minuscule, un paragraphe, une ou deux petites photos) pour
le label `petals_art` (Artura seule, genre femme, sans logo), lancé le
08/12/2026 au palier 1 : en, hu, sr (latin), it, pt-BR, ro, el.

- `AGENT.md` : la mission, la slide Artura, l'ordre de travail, les règles.
- `ANALYSE.md` : le compte modèle.
- `sources/manifeste.json` : ses posts à 10 k vues ou plus (la preuve).
- `posts/pe-NNN.json` : les remakes ; `pe-001` est l'exemple complet.
- `atelier/` : `veille`, `source`, `zones`, `oeuvre`, `rendu`, `livrer`, `etat`, `boite` (`npm run …`).
- `polices/` : Arimo (SIL OFL 1.1).

```bash
npm install
npm run rendu -- pe-001 --langues en --superposer
```
