-- 0975 (05/12, refonte du support, partie « qualité ») : le suivi quotidien du support.
-- support_metriques_jour(jour) : pour un jour de Paris, le volume, la résolution sans humain, les escalades, les demandes
-- rouvertes, les réponses répétées (même texte déjà envoyé à la même personne) et les captures illisibles.
-- L'envoi quotidien à Max sur WhatsApp (action max_metriques de la fonction whatsapp, même voie que le récap) est derrière
-- le réglage support_metriques_max, inséré ÉTEINT ; le cron ne fait rien tant qu'il est éteint.
-- Additif : une fonction en lecture seule, la contrainte de source de whatsapp_max_problemes élargie (+ « metriques »),
-- un réglage (inséré seulement s'il n'existe pas), un cron, et la mise à jour de 5 faits de support_connaissances (table créée
-- par 0974 le même jour) encore « a_valider ». Aucune autre ligne existante n'est modifiée.

create or replace function public.support_metriques_jour(jour date)
returns jsonb
language sql
stable
security definer
set search_path to 'public'
as $f$
with b as (
  select $1 as jour, ($1::timestamp at time zone 'Europe/Paris') as t0, (($1 + 1)::timestamp at time zone 'Europe/Paris') as t1
),
-- Les demandes du jour, sans les doublons (messages rattachés à une autre demande).
dem as (
  select d.* from public.support_demandes d, b
  where d.cree_at >= b.t0 and d.cree_at < b.t1 and d.doublon_de is null and coalesce(d.verdict_fermeture, '') <> 'doublon'
),
equipe as (
  select distinct m.demande_id from public.support_messages m join dem on dem.id = m.demande_id where m.auteur = 'equipe'
),
-- Les réponses du bot envoyées ce jour-là, rattachées à la personne (le posteur, sinon la demande).
bot_jour as (
  select m.id, coalesce(d.poster_id::text, 'demande:' || d.id::text) as qui, m.cree_at,
         lower(regexp_replace(btrim(m.texte), '\s+', ' ', 'g')) as norm
  from public.support_messages m join public.support_demandes d on d.id = m.demande_id, b
  where m.auteur = 'bot' and m.cree_at >= b.t0 and m.cree_at < b.t1 and length(btrim(coalesce(m.texte, ''))) > 0
),
-- Répétée : le même texte (espaces et casse ignorés) a déjà été envoyé à la même personne dans les 30 jours d'avant.
repetes as (
  select bj.* from bot_jour bj
  where exists (
    select 1 from public.support_messages m2 join public.support_demandes d2 on d2.id = m2.demande_id
    where m2.auteur = 'bot' and m2.id <> bj.id and m2.cree_at < bj.cree_at and m2.cree_at >= bj.cree_at - interval '30 days'
      and coalesce(d2.poster_id::text, 'demande:' || d2.id::text) = bj.qui
      and lower(regexp_replace(btrim(m2.texte), '\s+', ' ', 'g')) = bj.norm)
),
-- Les captures reçues : chaque « [Screenshot: …] » des messages de posteurs ; illisible = « (screenshot not readable) »
-- (avant 0973) ou « not readable (raison) » (support_captures, depuis le 05/12).
textes as (
  select d.texte as t from public.support_demandes d, b where d.cree_at >= b.t0 and d.cree_at < b.t1 and d.texte like '%[Screenshot:%'
  union all
  select m.texte from public.support_messages m, b
  where m.auteur = 'posteur' and m.cree_at >= b.t0 and m.cree_at < b.t1 and m.texte like '%[Screenshot:%'
),
caps as (
  select
    coalesce(sum((length(t) - length(replace(t, '[Screenshot:', ''))) / length('[Screenshot:')), 0)::int as recues,
    coalesce(sum((length(t) - length(replace(t, '[Screenshot: (screenshot not readable)', ''))) / length('[Screenshot: (screenshot not readable)')
               + (length(t) - length(replace(t, '[Screenshot: not readable', ''))) / length('[Screenshot: not readable')), 0)::int as illisibles
  from textes
),
n as (
  select
    (select count(*) from dem) as total,
    (select count(*) from dem where statut = 'resolu' and escalade_at is null and equipe_at is null and resolu_par is null
       and id not in (select demande_id from equipe)) as resolues_sans_humain,
    (select count(*) from dem where escalade_at is null and equipe_at is null and id not in (select demande_id from equipe)
       and exists (select 1 from public.support_messages m where m.demande_id = dem.id and m.auteur = 'bot')) as bot_seul,
    (select count(*) from dem where escalade_at is not null) as escaladees,
    (select count(*) from dem where statut in ('ouvert', 'attente_posteur')) as encore_ouvertes,
    (select count(*) from dem where not exists (
       select 1 from public.support_messages m where m.demande_id = dem.id and m.auteur in ('bot', 'equipe'))) as sans_reponse,
    (select count(*) from public.support_demandes d, b where d.rouverte_at >= b.t0 and d.rouverte_at < b.t1) as rouvertes,
    (select count(*) from bot_jour) as reponses_bot,
    (select count(*) from repetes) as reponses_repetees,
    (select count(distinct qui) from repetes) as personnes_repetees,
    (select recues from caps) as captures,
    (select illisibles from caps) as captures_illisibles
)
select jsonb_build_object(
  'jour', (select jour from b),
  'total', n.total,
  'resolues_sans_humain', n.resolues_sans_humain,
  'taux_resolution_bot', case when n.total > 0 then round(100.0 * n.resolues_sans_humain / n.total, 1) end,
  'bot_seul', n.bot_seul,
  'taux_bot_seul', case when n.total > 0 then round(100.0 * n.bot_seul / n.total, 1) end,
  'escaladees', n.escaladees,
  'encore_ouvertes', n.encore_ouvertes,
  'sans_reponse', n.sans_reponse,
  'rouvertes', n.rouvertes,
  'reponses_bot', n.reponses_bot,
  'reponses_repetees', n.reponses_repetees,
  'personnes_repetees', n.personnes_repetees,
  'captures', n.captures,
  'captures_illisibles', n.captures_illisibles,
  'taux_captures_illisibles', case when n.captures > 0 then round(100.0 * n.captures_illisibles / n.captures, 1) end
)
from n
$f$;
comment on function public.support_metriques_jour(date) is
  'Suivi quotidien du support (jour de Paris) : volume, résolution sans humain, escalades, rouvertes, réponses répétées, captures illisibles.';
revoke all on function public.support_metriques_jour(date) from public, anon, authenticated;
grant execute on function public.support_metriques_jour(date) to service_role;

-- La source « metriques » : le message quotidien des métriques à Max.
alter table public.whatsapp_max_problemes drop constraint if exists whatsapp_max_problemes_source_check;
alter table public.whatsapp_max_problemes add constraint whatsapp_max_problemes_source_check
  check (source in ('audit', 'support', 'vendredi', 'recap', 'metriques'));

-- support_metriques_max : { mode: "on" | "off", heure?: 9 (Paris) }. ÉTEINT.
insert into public.reglages (cle, valeur)
values ('support_metriques_max', '{"mode":"off"}'::jsonb)
on conflict (cle) do nothing;

-- Faits mis à jour (05/12, après 0974) d'après les règles de Max dans regles_bots :
-- #ad (386efa56), Outlook / Hotmail (04a93f0c), parrainage (ece43bc6), 2e compte (8a77471e).
-- Seulement sur les lignes encore « a_valider » : un fait déjà validé ou refusé par Max n'est pas touché.
insert into public.support_connaissances (cle, theme, fait_en, fait_fr, valeur, source) values
  ('mellow.email_refuse', 'mellow',
   $t$Mellow doesn't accept addresses with "+" or "-" before the @, nor Outlook / Hotmail addresses: send us another address (Gmail for example) here in Help, and we'll send you a new Mellow invitation to it today.$t$,
   $t$Mellow refuse les adresses avec « + » ou « - » avant le @, et les adresses Outlook, Hotmail, Live et MSN : on réinvite une autre adresse (Gmail), le jour même.$t$,
   $t${"refus": ["+ avant @", "- avant @", "outlook", "hotmail", "live", "msn"], "action": "réinviter une autre adresse le jour même"}$t$::jsonb,
   $t$Réponse officielle f743cc50 (+/-) ; règle regles_bots 04a93f0c « Mellow et Outlook / Hotmail (04/12) » (Outlook, Hotmail, Live, MSN) ; observé sur au moins 5 posteurs. Aucune page officielle Mellow.$t$),
  ('paie.ruul_us', 'paie',
   $t$Ruul is only used for posters in the United States. Ruul requires a minimum per payment, so you may be paid every few weeks; Vik Studios pays the Ruul fees.$t$,
   $t$Ruul ne sert plus qu'aux posteurs des États-Unis (zone US, 30 $/compte/semaine). Minimum Ruul : 50 € / 56 $ par paiement. Vik Studios paie les frais Ruul. [à confirmer]$t$,
   $t${"pays": ["US"], "minimum": {"eur": 50, "usd": 56}, "frais": "payés par Vik Studios"}$t$::jsonb,
   $t$Max (mission du 05/12) ; règle regles_bots ece43bc6 (« Parrain Ruul (US) ») ; reglages.ruul_minimum_paiement {eur 50, usd 56} ; consigne df334750 ; support_infos.ruul_frais. 42 posteurs actifs encore en canal_paie = ruul le 05/12.$t$),
  ('bonus.parrainage', 'bonus',
   $t$The only bonus is the referral bonus: $10 for each friend you bring, paid with your next payment once your friend's first week has been paid.$t$,
   $t$Le seul bonus est le parrainage : 10 $ par ami, une seule fois, dès que la 1re semaine de l'ami a été PAYÉE ; jamais en cash. Parrain Upwork : sur son contrat ; parrain Mellow : avec son prochain paiement Mellow (lundi) ; parrain Ruul (US) : avec son prochain paiement Ruul. [à confirmer]$t$,
   $t${"montant_usd": 10, "parrainage_posts_min_semaine": 12, "parrainage_semaines_min": 2, "actif": true}$t$::jsonb,
   $t$Règle regles_bots ece43bc6 ; reglages parrainage_montant = 10, parrainage_posts_min_semaine = 12, parrainage_semaines_min = 2, bonus_parrainage_actif = true ; migration 0585_parrainage_bonus_semaine.sql. (Le rôle de parrainage_semaines_min = 2 est à confirmer.)$t$),
  ('posts.label_pub', 'posts',
   $t$Yes: if it's required where you live, add #ad (or turn on TikTok's "Branded content" / "Promotional content" toggle). It doesn't hurt your post.$t$,
   $t$#ad (décision de Max du 04/12) : si la loi du pays du posteur l'exige, il met #ad ou active le réglage TikTok « Branded content » / « Promotional content » ; sinon pas besoin.$t$,
   $t${"regle": "#ad si la loi du pays l'exige", "depuis": "2026-12-04"}$t$::jsonb,
   $t$Règle regles_bots 386efa56 « #ad (04/12, décision Max) » (migration 0944).$t$),
  ('compte.deuxieme', 'posts',
   $t$Extra accounts are reviewed every week based on consistency and results; the team offers them to you. Please don't create one yourself.$t$,
   $t$2e compte : revu chaque semaine (décidé le jeudi) selon la régularité et les résultats, proposé par l'équipe ; ne jamais le promettre ; le posteur n'en crée pas lui-même. Paie × 2 à partir du lundi qui suit son accord.$t$,
   $t${"jour_decision": "jeudi"}$t$::jsonb,
   $t$Consigne fe347160 ; règle regles_bots 8a77471e (réponse mot pour mot « Extra accounts are reviewed every week based on consistency and results. »).$t$)
on conflict (cle) do update set fait_en = excluded.fait_en, fait_fr = excluded.fait_fr, valeur = excluded.valeur, source = excluded.source
  where public.support_connaissances.statut = 'a_valider';

-- Le cron : 7 h 12 et 8 h 12 UTC ; la fonction ne garde que l'heure du réglage à Paris (9 h par défaut, été / hiver),
-- une fois par jour (signature metriques:<jour>), avec les chiffres de la veille.
do $$
begin
  perform cron.unschedule(j.jobid) from cron.job j where j.jobname = 'whatsapp-max-metriques';
  perform cron.schedule('whatsapp-max-metriques', '12 7,8 * * *',
    $c$select net.http_post(url := 'https://mbikecieskoobeizixig.supabase.co/functions/v1/whatsapp',
        headers := jsonb_build_object('content-type', 'application/json', 'x-cron-secret', public.cron_secret_lire()),
        body := '{"action":"max_metriques"}'::jsonb, timeout_milliseconds := 120000)$c$);
end $$;
