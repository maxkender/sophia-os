-- 0935 (3/12, audit support point 16, OK Max) : une recrue Join qui tape comme parrain l'email Ruul de son parrain
-- (profiles.ruul_email, ex. Luana → Mariana le 02/12) n'était pas rattachée : parrainage_resoudre_texte ne cherchait
-- que profiles.email et email_perso. Il cherche aussi ruul_email. L'ancienne version est gardée dans fonctions_sauvegarde.

insert into public.fonctions_sauvegarde (nom, migration, def, at)
select 'parrainage_resoudre_texte', '0935', pg_get_functiondef('public.parrainage_resoudre_texte(text,uuid)'::regprocedure), now();

create or replace function public.parrainage_resoudre_texte(p_texte text, p_recrue uuid default null::uuid)
returns jsonb
language plpgsql
stable security definer
set search_path to 'public', 'extensions'
as $function$
declare
  t text := btrim(coalesce(p_texte, ''));
  v_code text;
  v_ids uuid[];
  v_mots text[];
  v_norm text;
begin
  if t = '' then return jsonb_build_object('certain', false, 'methode', 'vide', 'candidats', '[]'::jsonb); end if;
  v_code := upper(regexp_replace(t, '[\s#]', '', 'g'));
  select array_agg(c.poster_id) into v_ids from public.parrainage_codes c where c.code = v_code;
  if cardinality(v_ids) = 1 then return jsonb_build_object('certain', true, 'methode', 'code', 'parrain_id', v_ids[1]); end if;
  if t ~ '^[^\s@]+@[^\s@]+\.[^\s@]{2,}$' then
    select array_agg(distinct p.id) into v_ids from public.profiles p
     where (lower(p.email) = lower(t) or lower(p.email_perso) = lower(t) or lower(p.ruul_email) = lower(t)) and p.id is distinct from p_recrue;
    if cardinality(v_ids) = 1 then return jsonb_build_object('certain', true, 'methode', 'email', 'parrain_id', v_ids[1]); end if;
    return jsonb_build_object('certain', false, 'methode', 'email', 'candidats', coalesce(to_jsonb(v_ids), '[]'::jsonb));
  end if;
  if t !~ '\s' then
    select array_agg(distinct co.poster_id) into v_ids from public.comptes co
     where (lower(ltrim(co.handle_tiktok, '@')) = lower(ltrim(t, '@')) or lower(ltrim(co.handle_instagram, '@')) = lower(ltrim(t, '@')))
       and co.poster_id is not null and co.poster_id is distinct from p_recrue;
    if cardinality(v_ids) = 1 then return jsonb_build_object('certain', true, 'methode', 'handle', 'parrain_id', v_ids[1]); end if;
    if left(t, 1) = '@' then
      return jsonb_build_object('certain', false, 'methode', 'handle', 'candidats', coalesce(to_jsonb(v_ids), '[]'::jsonb));
    end if;
  end if;
  v_norm := lower(unaccent(regexp_replace(t, '\s+', ' ', 'g')));
  v_mots := string_to_array(v_norm, ' ');
  select array_agg(distinct p.id) into v_ids from public.profiles p
   where p.id is distinct from p_recrue and coalesce(p.prenom, '') <> ''
     and (lower(unaccent(btrim(coalesce(p.prenom, '') || ' ' || coalesce(p.nom, '')))) = v_norm
          or lower(unaccent(btrim(coalesce(p.nom, '') || ' ' || coalesce(p.prenom, '')))) = v_norm);
  if cardinality(v_mots) >= 2 and cardinality(v_ids) = 1 then
    return jsonb_build_object('certain', true, 'methode', 'nom_complet', 'parrain_id', v_ids[1]);
  end if;
  if coalesce(cardinality(v_ids), 0) = 0 then
    select array_agg(distinct p.id) into v_ids from (
      select p.id from public.profiles p
       where p.id is distinct from p_recrue and lower(unaccent(split_part(btrim(coalesce(p.prenom, '')), ' ', 1))) = v_mots[1]
       limit 20) p;
  end if;
  return jsonb_build_object('certain', false, 'methode', 'nom', 'candidats', coalesce(to_jsonb(v_ids), '[]'::jsonb));
end;
$function$;
