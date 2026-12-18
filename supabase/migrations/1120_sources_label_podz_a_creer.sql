-- 1120 — Une proposition des éclaireurs n'est jamais posée sur un label 100 % podz : elle va dans « Label podz à
-- créer » de son application (Max, 17/12 : « arrête de proposer directement un contenu à un label podz […] propose à
-- chaque fois de mettre dans Label podz à créer de l'app »).
--
-- Un label 100 % podz (`labels_100_podz`) n'importe rien : ses posts sont refaits par son podz, au format de ses
-- modèles. Un compte trouvé pour lui (texte au design spécial, pas retapable dans TikTok) n'en devient pas une source :
-- il attend un podz à créer, rangé sous son application. Le 17/12, 103 propositions à décider étaient posées sur un
-- tel label ; elles ont été déplacées à la main (sorte « concept », concept « Label podz à créer (App) »).
--
-- Ajout seulement : un déclencheur qui fait de même pour toute nouvelle proposition, à l'insertion ou quand son label
-- change, tant qu'elle est à décider ou à plus tard. L'application est celle que le label sert (`label_applications`,
-- la sienne d'abord), sinon celle du label. Rien n'est refusé : la carte change de place, et `pourquoi` dit d'où
-- elle vient. L'onglet « Propositions » range ces cartes sous leur application.
--
-- ✅ Appliquée le 2026-12-17 (MCP).

create or replace function public.sources_candidats_podz_a_creer()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_label text;
  v_app text;
begin
  if new.sorte is distinct from 'label' or new.label_id is null
     or coalesce(new.statut, 'propose') not in ('propose', 'plus_tard') then
    return new;
  end if;
  if tg_op = 'UPDATE' and new.label_id is not distinct from old.label_id and new.sorte is not distinct from old.sorte then
    return new;
  end if;
  if not exists (select 1 from public.labels_100_podz v where v.label_id = new.label_id) then
    return new;
  end if;

  select l.nom,
         (select a.nom from public.applications a
           where a.id = coalesce(
             (select la.application_id from public.label_applications la
               where la.label_id = l.id
               order by (la.application_id = l.application_id) desc, la.application_id
               limit 1),
             l.application_id))
    into v_label, v_app
    from public.labels l
   where l.id = new.label_id;

  new.sorte := 'concept';
  new.concept := case when v_app is null then 'Label podz à créer' else 'Label podz à créer (' || v_app || ')' end;
  new.pourquoi := 'Pour « Label podz à créer »' || coalesce(' (' || v_app || ')', '')
    || ' : proposé sur ' || coalesce(v_label, 'un label') || ', un label 100 % podz qui n''importe rien ;'
    || ' le compte attend un podz à créer. — ' || coalesce(new.pourquoi, '');
  new.label_id := null;
  return new;
end;
$function$;

comment on function public.sources_candidats_podz_a_creer() is
  '1120 : une proposition posée sur un label 100 % podz va dans « Label podz à créer (App) » (Max, 17/12).';

drop trigger if exists sources_candidats_podz_a_creer on public.sources_candidats;
create trigger sources_candidats_podz_a_creer
  before insert or update of label_id, sorte on public.sources_candidats
  for each row execute function public.sources_candidats_podz_a_creer();
