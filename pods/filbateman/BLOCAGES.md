# Blocages du podz 61

## 09/12 : `npm run veille -- --urls …` ne télécharge pas ses slides

- Commande : `npm run veille -- --urls https://www.tiktok.com/@filbateman/photo/7710718456655514913,https://www.tiktok.com/@filbateman/photo/7711096834525023520,https://www.tiktok.com/@filbateman/photo/7712944565153582369 --jours 2000`
- Le relevé Apify passe (3 posts, 0,00 $), mais chaque slide sort en « TypeError: fetch failed » : `donnees/cache/` reste vide.
- Cause : le réseau de l'environnement cloud (« Default », accès limité) refuse l'hôte des images TikTok, `p16-common-sign.tiktokcdn-us.com` (CONNECT 403 du proxy).
- À débloquer : ajouter les hôtes des images TikTok (`p16-common-sign.tiktokcdn-us.com`, et selon le CDN `p16-sign-va.tiktokcdn.com`, `p19-common-sign.tiktokcdn-us.com`…) aux domaines autorisés de l'environnement, ou ouvrir l'accès réseau.
- Effet : aucun remake possible (Day 22, Day 23, Day 25 relevés mais sans leurs slides) ; rien déposé le 09/12.
