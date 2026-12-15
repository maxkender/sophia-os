-- 1100 : BLEO, une tribu peut être cross-app, et la coupe proposée est retirée (Adrien, 14/12).
--
-- 1. `bleo_tribus.application_id` devient facultatif : vide = tribu cross-app, ouverte aux labels
--    de toutes les applis. Une patate garde l'appli du compte qui la poste (le deck est cuisiné
--    pour cette appli ; un contenu d'une autre appli doit y être éligible, `contenu_pertinences`).
--    Une tribu avec une appli n'accepte que les labels qui la servent, comme avant (côté page).
-- 2. Les cinq tribus proposées par 1098 sont supprimées (leurs labels repassent hors tribu) :
--    Adrien fait les tribus à la main sur /admin/bleo/tribus. Seules les lignes posées par 1098 et
--    jamais touchées sont visées (même note, jamais activées, ni emoji ni modification).
--
-- ✅ Appliquée le 14/12/2026 (MCP apply_migration).

alter table public.bleo_tribus alter column application_id drop not null;

comment on column public.bleo_tribus.application_id is
  'BLEO (1100) : l''appli de la tribu (seuls ses labels y entrent) ; vide = tribu cross-app, toutes applis.';

delete from public.bleo_tribus
 where note = 'Coupe proposée le 14/12 (appli + genre), à corriger puis activer.'
   and not active
   and emoji is null
   and cree_par is null
   and modifie_le = cree_le;
