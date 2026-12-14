-- 1099 : BLEO, un emoji par tribu (demande d'Adrien, 14/12).
--
-- Chaque tribu peut avoir un emoji qui la représente, choisi sur /admin/bleo/tribus et affiché
-- devant son nom. Vide = pas d'emoji. Au plus 16 caractères : un emoji composé (drapeau, couleur
-- de peau, famille liée par ZWJ) en prend plusieurs.
--
-- ✅ Appliquée le 14/12/2026 (MCP apply_migration).

alter table public.bleo_tribus add column if not exists emoji text;

alter table public.bleo_tribus drop constraint if exists bleo_tribus_emoji_court;
alter table public.bleo_tribus add constraint bleo_tribus_emoji_court
  check (emoji is null or char_length(btrim(emoji)) between 1 and 16);

comment on column public.bleo_tribus.emoji is
  'BLEO (1099) : l''emoji qui représente la tribu, choisi sur /admin/bleo/tribus. null = aucun.';
