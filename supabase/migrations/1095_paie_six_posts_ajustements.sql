-- 12/12 : la vérification TikTok testée sur la semaine du 30/11 : 12 relevés sur 17 rendent « aucun post » (comptes vides).
-- 1. Un compte sous le minimum et dont TikTok ne se lit pas n'est pas payé, mais la ligne du posteur ne passe plus « à voir »
--    (sinon ses autres comptes, eux bien payés, seraient bloqués dans le lot Mellow). La raison le dit.
-- 2. Un compte à 0 lien et TikTok illisible : rien à payer, comme avant (pas de mention « à vérifier »).
-- 3. Les comptes avec des liens sont relevés en premier.
do $$
declare d text; avant text; apres text;
begin
  d := pg_get_functiondef('public.paie_calculer_v3(date)'::regprocedure);
  avant := '(pc.sous6 and pc.tiktok_posts is null) as tiktok_a_voir';
  apres := '(pc.sous6 and pc.tiktok_posts is null and pc.faits > 0) as tiktok_a_voir';
  if (length(d) - length(replace(d, avant, ''))) / length(avant) <> 1 then raise exception '1095 : motif 1'; end if;
  d := replace(d, avant, apres);
  avant := 'or d.rythme = ''a_verifier'' or d.comptes_tiktok_a_voir > 0';
  apres := 'or d.rythme = ''a_verifier''';
  if (length(d) - length(replace(d, avant, ''))) / length(avant) <> 1 then raise exception '1095 : motif 2'; end if;
  d := replace(d, avant, apres);
  avant := 'case when e.comptes_sous6 > 0 and e.comptes_tiktok_a_voir = 0';
  apres := 'case when e.comptes_sous6 > e.comptes_tiktok_a_voir';
  if (length(d) - length(replace(d, avant, ''))) / length(avant) <> 1 then raise exception '1095 : motif 3'; end if;
  d := replace(d, avant, apres);
  avant := '''Moins de 6 posts (liens et TikTok vérifié) : '' || e.comptes_sous6 ||';
  apres := '''Moins de 6 posts (liens et TikTok) : '' || (e.comptes_sous6 - e.comptes_tiktok_a_voir) ||';
  if (length(d) - length(replace(d, avant, ''))) / length(avant) <> 1 then raise exception '1095 : motif 4'; end if;
  d := replace(d, avant, apres);
  avant := 'compte(s) non payé(s), à vérifier''';
  apres := 'compte(s) non payé(s) (TikTok à vérifier à la main)''';
  if (length(d) - length(replace(d, avant, ''))) / length(avant) <> 1 then raise exception '1095 : motif 5'; end if;
  d := replace(d, avant, apres);
  execute d;
end $$;

create or replace function public.paie_tiktok_a_verifier(p_lundi date)
returns table(compte_id uuid, handle text, attendus int, faits int, seuil int)
language sql stable security definer
set search_path to 'public'
as $$
  select (d->>'compte_id')::uuid, d->>'handle', (d->>'attendus')::int, (d->>'faits')::int, (d->>'seuil')::int
    from public.paie_calculer_v3(p_lundi) v
   cross join lateral jsonb_array_elements(v.detail_comptes) d
   where coalesce((d->>'attendus')::int, 0) > 0
     and coalesce((d->>'faits')::int, 0) < coalesce((d->>'seuil')::int, 0)
     and not exists (select 1 from public.paie_verif_tiktok vt
                      where vt.lundi = p_lundi and vt.compte_id = (d->>'compte_id')::uuid and vt.statut <> 'echec'
                        and vt.verifie_at >= ((p_lundi + 7)::timestamp at time zone 'Europe/Paris'))
   order by (d->>'faits')::int desc;
$$;
revoke all on function public.paie_tiktok_a_verifier(date) from public, anon, authenticated;
grant execute on function public.paie_tiktok_a_verifier(date) to service_role;
