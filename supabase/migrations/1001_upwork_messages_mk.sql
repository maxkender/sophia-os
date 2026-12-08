-- 07/12 (Max, Calyra) : l'historique des conversations Maximilien Kender est gardé comme celui de VIk Studios
-- (upwork_messages), sans rien déclencher : la détection des parrainages ignore cette organisation.
do $$
declare d text; a text; b text;
begin
  d := pg_get_functiondef('public.upwork_messages_garder(text,uuid,text,jsonb,text)'::regprocedure);
  a := 'if v_org is distinct from ''2074065383597823773'' then';
  b := 'if v_org is null or v_org not in (''2074065383597823773'', ''1908160914854122444'') then';
  if position(b in d) = 0 then
    if (length(d) - length(replace(d, a, ''))) / length(a) <> 1 then raise exception 'upwork_messages_garder : motif'; end if;
    execute replace(d, a, b);
  end if;

  d := pg_get_functiondef('public.parrainages_detecter'::regproc);
  a := 'where um.role = ''posteur'' and um.at > now() - interval ''60 days''';
  b := a || ' and um.organisation_id is distinct from ''1908160914854122444''';
  if position(b in d) = 0 then
    if (length(d) - length(replace(d, a, ''))) / length(a) <> 1 then raise exception 'parrainages_detecter : motif'; end if;
    execute replace(d, a, b);
  end if;
end $$;
