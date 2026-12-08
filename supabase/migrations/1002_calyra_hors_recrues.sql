-- 07/12 (Max, Calyra) : les créateurs Calyra arrivés sur l'OS ne sont pas des recrues : ni relances de recrue,
-- ni étapes d'onboarding (onboarding_posteurs les lit dans etapes_recrues_v2), même avec leur contrat Upwork sur la fiche.
create or replace function public.posteur_calyra_nouveau(p_poster uuid) returns boolean
language sql stable security definer set search_path to 'public' as $$
  select exists (select 1 from public.calyra_mig_fiches f where f.profile_id = p_poster and not coalesce(f.doublon_vik, false));
$$;

do $$
declare d text; f text;
  a constant text := 'and not exists (select 1 from public.hub_posteurs h where h.profile_id = pr.id and h.exclu_suivi /* 0575 */)';
begin
  foreach f in array array['relances_recrues', 'etapes_recrues_v2'] loop
    select pg_get_functiondef(p.oid) into d from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = f;
    if position('posteur_calyra_nouveau' in d) = 0 then
      if (length(d) - length(replace(d, a, ''))) / length(a) <> 1 then raise exception '% : motif', f; end if;
      execute replace(d, a, a || ' and not public.posteur_calyra_nouveau(pr.id)');
    end if;
  end loop;
end $$;

-- Branches « deuxième compte » (comptes Calyra créés < 28 j, y compris ceux des doublons VIK) et cohorte du lundi soir.
do $$
declare d text; r record;
begin
  for r in select * from (values
    ('etapes_recrues_v2', 'and not exists (select 1 from public.hub_posteurs h where h.profile_id = c.poster_id and h.exclu_suivi /* 0575 */)', ' and not public.compte_migre_calyra(c.id)'),
    ('lundi_soir_posteurs', 'where pr.is_active and pr.cohorte_lundi = p_lundi', ' and not public.posteur_calyra_nouveau(pr.id)'),
    ('lundi_soir_posteurs', 'd.type_compte = ''perso'' and d.created_at < c.created_at)', ' and not public.compte_migre_calyra(c.id)')
  ) v(f, a, b) loop
    select pg_get_functiondef(p.oid) into d from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = r.f;
    if position(r.a || r.b in d) = 0 then
      if (length(d) - length(replace(d, r.a, ''))) / length(r.a) <> 1 then raise exception '% : motif', r.f; end if;
      execute replace(d, r.a, r.a || r.b);
    end if;
  end loop;
end $$;
