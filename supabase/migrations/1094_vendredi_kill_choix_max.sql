-- 12/12 (Max) : « enlève le garde fou ». Quand Max a choisi lui-même (decision_max), le Kill passe même avec une
-- demande support ouverte ou une absence excusée. Sans choix de Max, les gardes restent.
do $$
declare d text; avant text; apres text;
begin
  d := pg_get_functiondef('public.vendredi_executer_kill'::regproc);
  avant := 'if v_dec = ''kill_np'' then
    if exists (select 1 from public.support_demandes';
  apres := 'if v_dec = ''kill_np'' and l.decision_max is null then
    if exists (select 1 from public.support_demandes';
  if (length(d) - length(replace(d, avant, ''))) / length(avant) <> 1 then raise exception '1094 : motif 1 introuvable'; end if;
  d := replace(d, avant, apres);
  avant := 'jsonb_build_object(''handle'', c.handle_tiktok, ''manuel'', true,';
  apres := 'jsonb_build_object(''handle'', c.handle_tiktok, ''manuel'', true, ''choix_max'', l.decision_max is not null,';
  if (length(d) - length(replace(d, avant, ''))) / length(avant) <> 1 then raise exception '1094 : motif 2 introuvable'; end if;
  d := replace(d, avant, apres);
  execute d;

  d := pg_get_functiondef('public.ruul_samedi_proposition'::regproc);
  avant := 'if not exists (select 1 from public.profiles pr where pr.id = new.poster_id and pr.canal_paie = ''ruul'') then return new; end if;';
  apres := avant || '
  -- 1094 : choix de Max sur la page du vendredi : pas de garde.
  if coalesce((new.donnees->>''choix_max'')::boolean, false) then return new; end if;';
  if (length(d) - length(replace(d, avant, ''))) / length(avant) <> 1 then raise exception '1094 : motif 3 introuvable'; end if;
  d := replace(d, avant, apres);
  execute d;
end $$;
