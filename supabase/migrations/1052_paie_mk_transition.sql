-- 09/12 (soir, Max : « ne paie rien en trop et la transition doit être seamless pour les posteurs ») :
-- passage Calyra (mensuel) → hebdo OS sur le compte Upwork MK.
--
-- 1. paie_mk_jours_regles : les jours au prorata réglés hors paie auto (bonus quand la 1re semaine est déjà
--    financée devant eux, « Days » libéré seul dès la fin de sa période, « Days » de rattrapage des mois jamais
--    financés). paie_mk_jours ne les rend plus : la paie auto ne les crée ni ne les paie une 2e fois.
-- 2. Chaque jour : la 1re semaine et les jours du lundi suivant sont préparés (Days AVANT Week, non financés,
--    « Who to fund »), et les anciens mensuels finis puis les « Days » finis sont libérés (financés seulement,
--    période finie, relus chez Upwork).
--
-- Ajout seulement : une table neuve, une fonction remplacée (même résultat tant que la table est vide), deux crons.

create table if not exists public.paie_mk_jours_regles (
  id bigserial primary key,
  poster_id uuid not null references public.profiles(id),
  contrat_id text not null,
  nom text not null,
  debut date not null,
  fin date not null,
  montant numeric not null check (montant > 0),
  mode text not null check (mode in ('bonus', 'jalon')),
  statut text not null default 'prevu' check (statut in ('prevu', 'envoi', 'fait', 'erreur')),
  ref text,
  detail jsonb,
  cree_at timestamptz not null default now(),
  unique (poster_id, fin)
);
alter table public.paie_mk_jours_regles enable row level security;
revoke all on public.paie_mk_jours_regles from anon, authenticated;
grant select, insert, update on public.paie_mk_jours_regles to service_role;
grant usage on sequence public.paie_mk_jours_regles_id_seq to service_role;

create or replace function public.paie_mk_jours(p_lundi date)
returns table(poster_id uuid, contrat_id text, debut date, fin date, comptes integer, montant numeric, detail jsonb)
language sql
stable security definer
set search_path to 'public'
as $function$
  with base as (
    select co.poster_id, co.id as compte_id, co.handle_tiktok, x.jusqu_au,
           (select m from regexp_match(x.raison, 'jusqu''au (\d{2})/(\d{2})') m) as m,
           f.fin_mensuel,
           public.posteur_tarif_semaine(co.poster_id) as tarif
      from public.paie_comptes_exclus x
      join public.comptes co on co.id = x.compte_id
      join public.calyra_mig_fiches f on f.profile_id = co.poster_id
     where x.jusqu_au = p_lundi - 1
       and x.raison like 'Calyra : forfait mensuel%'
       -- 1052 : jours déjà réglés hors paie auto (bonus, « Days » libéré seul ou de rattrapage) : jamais deux fois.
       and not exists (select 1 from public.paie_mk_jours_regles r
                        where r.poster_id = co.poster_id and r.fin = x.jusqu_au)
       and co.type_compte = 'perso'
       and co.is_active
       and public.calyra_paie_os(co.poster_id)
  ),
  dates as (
    select b.*,
           case
             when b.m is null then b.fin_mensuel
             when make_date(extract(year from b.jusqu_au)::int, b.m[2]::int, b.m[1]::int) > b.jusqu_au
               then make_date(extract(year from b.jusqu_au)::int - 1, b.m[2]::int, b.m[1]::int)
             else make_date(extract(year from b.jusqu_au)::int, b.m[2]::int, b.m[1]::int)
           end as echeance
      from base b
  ),
  jours as (
    select d.*, (d.jusqu_au - d.echeance)::int as n,
           ceil(d.tarif / 7.0 * (d.jusqu_au - d.echeance)) as du
      from dates d
     where d.echeance is not null and d.tarif > 0
       and d.jusqu_au - d.echeance between 1 and 31
  )
  select j.poster_id, pr.upwork_contract_id, min(j.echeance) + 1, max(j.jusqu_au), count(*)::int, sum(j.du),
         jsonb_agg(jsonb_build_object('compte_id', j.compte_id, 'handle', j.handle_tiktok, 'echeance', j.echeance,
                                      'jours', j.n, 'tarif', j.tarif, 'montant', j.du) order by j.handle_tiktok)
    from jours j
    join public.profiles pr on pr.id = j.poster_id
   group by j.poster_id, pr.upwork_contract_id;
$function$;

revoke all on function public.paie_mk_jours(date) from public, anon, authenticated;
grant execute on function public.paie_mk_jours(date) to service_role;

do $$
begin
  perform cron.unschedule('paie-mk-preparer') where exists (select 1 from cron.job where jobname = 'paie-mk-preparer');
  perform cron.schedule('paie-mk-preparer', '23 7 * * *', $c$
    select net.http_post(
      url := 'https://mbikecieskoobeizixig.supabase.co/functions/v1/upwork',
      headers := jsonb_build_object('content-type', 'application/json', 'x-cron-secret', public.cron_secret_lire()),
      body := jsonb_build_object('action', 'paie_mk_preparer', 'confirmer', true,
                'semaine', (date_trunc('week', now() at time zone 'Europe/Paris')::date + 7)::text),
      timeout_milliseconds := 280000)
  $c$);
  perform cron.unschedule('paie-mk-liberer') where exists (select 1 from cron.job where jobname = 'paie-mk-liberer');
  perform cron.schedule('paie-mk-liberer', '43 6,16 * * *', $c$
    select net.http_post(
      url := 'https://mbikecieskoobeizixig.supabase.co/functions/v1/upwork',
      headers := jsonb_build_object('content-type', 'application/json', 'x-cron-secret', public.cron_secret_lire()),
      body := '{"action":"paie_mk_liberer","executer":true}'::jsonb,
      timeout_milliseconds := 280000)
  $c$);
end $$;
