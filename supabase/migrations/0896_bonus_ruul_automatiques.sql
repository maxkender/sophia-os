-- 1/12 (Max) : « pour Ruul, les bonus tu dois les mettre automatiquement sur les paiements Ruul de la semaine ».
-- 1. Un bonus donné à un posteur payé par Ruul (sans contrat Upwork) part sur Ruul : les bonus manuels naissaient
--    toujours « upwork » (bonus_donner / bonus_donner_a ne disaient pas le canal) et restaient bloqués
--    (« pas de contrat Upwork relié »), comme celui de Maroua Ammine (16/11, 6,50 $).
-- 2. Le lot Ruul de la semaine ne demande plus de valider une ligne parce qu'elle porte un bonus : le bonus y est
--    ajouté et payé avec la semaine (les autres vérifications : plafond, calcul, restent).
-- Appliquée en base le 1/12. Anciennes versions dans fonctions_sauvegarde.

create or replace function public.bonus_canal_ruul_tg()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $$
begin
  if coalesce(new.canal_paie, 'upwork') = 'upwork'
     and exists (select 1 from public.profiles p where p.id = new.poster_id and p.canal_paie = 'ruul' and p.upwork_contract_id is null) then
    new.canal_paie := 'ruul';
  end if;
  return new;
end;
$$;
drop trigger if exists bonus_canal_ruul on public.bonus;
create trigger bonus_canal_ruul before insert on public.bonus for each row execute function public.bonus_canal_ruul_tg();

update public.bonus b set canal_paie = 'ruul'
 where b.id = 'd45da8af-ff58-4ec3-a393-bb74f2f7c548' and b.canal_paie = 'upwork' and b.statut = 'a_valider';

insert into public.fonctions_sauvegarde (nom, migration, def, at)
select 'ruul_lot_preparer', '0896', pg_get_functiondef('public.ruul_lot_preparer(date)'::regprocedure), now();

do $$
declare
  v_def text := pg_get_functiondef('public.ruul_lot_preparer(date)'::regprocedure);
  v_ancien text := E'case when rp.bonus > 0 then ''bonus '' || rp.bonus || '' $'' end,';
begin
  if position(v_ancien in v_def) = 0 then
    raise notice 'ruul_lot_preparer : déjà à jour';
    return;
  end if;
  execute replace(v_def, v_ancien, '');
end $$;
