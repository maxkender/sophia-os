-- 1/12 (Max) : la carte « Bonus de lundi » montrait toujours le PROCHAIN lundi : le mardi, les bonus du lundi passé
-- pas encore envoyés devenaient invisibles. Sans lundi demandé, elle montre d'abord le lundi passé le plus récent
-- (4 semaines au plus) qui a encore des bonus à envoyer (à valider / à payer, non retirés), sinon le prochain lundi.
-- Appliquée en base le 1/12 (0894 puis 0895 : min → max, pour qu'un vieux bonus bloqué ne cache pas la semaine).
insert into public.fonctions_sauvegarde (nom, migration, def, at)
select 'bonus_carte', '0894', pg_get_functiondef('public.bonus_carte(date)'::regprocedure), now();

do $$
declare
  v_def text := pg_get_functiondef('public.bonus_carte(date)'::regprocedure);
  v_ancien text := 'v_lundi date := coalesce(p_lundi, public.bonus_lundi_carte());';
  v_nouveau text := 'v_lundi date := coalesce(p_lundi, (select max(b0.lundi_bonus) from public.bonus b0 where b0.lundi_bonus < public.bonus_lundi_carte() and b0.lundi_bonus >= public.bonus_lundi_carte() - 28 and b0.statut in (''a_valider'', ''a_payer'') and b0.retire_at is null and b0.montant > 0), public.bonus_lundi_carte());';
begin
  if position(v_ancien in v_def) = 0 then
    raise notice 'bonus_carte : déjà à jour';
    return;
  end if;
  execute replace(v_def, v_ancien, v_nouveau);
end $$;
