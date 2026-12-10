-- 1051 : un sujet écrit par un humain dans la Bible passe avant les sujets
-- automatiques du jour (09/12, Max : « on peut dire exactement ce qu'on veut
-- et ça recherche direct »). Avant, il attendait derrière les 30 sujets
-- « Sources pour le label … » créés à 10 h 28. Seul l'ordre de prise change.
CREATE OR REPLACE FUNCTION public.sources_sujet_prendre(p_agent text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_jour date := (now() at time zone 'Europe/Paris')::date;
  s public.sources_sujets;
begin
  if auth.uid() is not null and not public.is_admin() then
    raise exception 'réservé à l''admin' using errcode = '42501';
  end if;
  if not exists (select 1 from reglages r, jsonb_array_elements(r.valeur->'agents') a
                  where r.cle = 'eclaireur' and a->>'cle' = p_agent) then
    raise exception 'sources : agent inconnu (%)', p_agent;
  end if;

  select * into s from sources_sujets where agent = p_agent and statut = 'pris';
  if s.id is null then
    select * into s from sources_sujets
     where statut = 'en_attente' and jour <= v_jour
     order by (cree_par is null), jour, created_at
     limit 1
     for update skip locked;
    if s.id is null then
      return null;
    end if;
    update sources_sujets set statut = 'pris', agent = p_agent, pris_le = now(), updated_at = now()
     where id = s.id
    returning * into s;
  end if;

  return to_jsonb(s) || jsonb_build_object(
    'label', (select nom from labels where id = s.label_id),
    'depense_usd', (select coalesce(sum(cout_usd), 0) from sources_recherches where sujet_id = s.id),
    'cartes', (select count(*) from sources_candidats where sujet_id = s.id and statut <> 'ecarte'));
end;
$function$;
