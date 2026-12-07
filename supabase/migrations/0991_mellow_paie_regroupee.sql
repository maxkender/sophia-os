-- 0991 (ex-0977) (05/12, Max : « on paie les 2 comptes sur un seul compte Mellow ») — une même personne avec deux profils
-- posteur : les semaines de son 2e profil sont payées sur le compte Mellow de son profil principal. Additif seulement.
--   mellow_paie_regroupee : poster_id (le profil payé ailleurs) → payeur_id (le profil dont le compte Mellow reçoit).
--   Posé à la main, profil par profil (jamais deviné depuis l'email : « prenom1@ » n'est pas toujours la même personne).
--   Pas de chaîne : un payeur n'est jamais lui-même payé ailleurs, et un profil payé ailleurs ne paie pour personne.
-- Effets :
--   - la paie Mellow (_shared/mellow_paie.ts) lit le compte Mellow du payeur pour les lignes du 2e profil (une tâche
--     par profil et par semaine, comme avant : chaque profil garde sa propre ligne, ses posts et son contrôle « jamais
--     deux paiements ») ;
--   - mellow_mon_suivi() : le tableau de bord du 2e profil montre l'état du compte Mellow du payeur (on ne lui demande
--     plus de créer un 2e compte Mellow) ;
--   - decisions_mellow (liste du jeudi) lit aussi le compte du payeur.

create table if not exists public.mellow_paie_regroupee (
  poster_id uuid primary key references public.profiles(id) on delete cascade,
  payeur_id uuid not null references public.profiles(id) on delete cascade,
  motif text,
  par text not null default 'admin',
  cree_at timestamptz not null default now(),
  check (poster_id <> payeur_id)
);

create index if not exists mellow_paie_regroupee_payeur_idx on public.mellow_paie_regroupee (payeur_id);

create or replace function public.mellow_paie_regroupee_sans_chaine()
returns trigger
language plpgsql
set search_path to 'public'
as $$
begin
  if exists (select 1 from public.mellow_paie_regroupee g where g.poster_id = new.payeur_id) then
    raise exception 'mellow_paie_regroupee : le payeur % est lui-même payé ailleurs', new.payeur_id;
  end if;
  if exists (select 1 from public.mellow_paie_regroupee g where g.payeur_id = new.poster_id) then
    raise exception 'mellow_paie_regroupee : % paie déjà pour un autre profil', new.poster_id;
  end if;
  return new;
end $$;

drop trigger if exists mellow_paie_regroupee_sans_chaine on public.mellow_paie_regroupee;
create trigger mellow_paie_regroupee_sans_chaine
  before insert or update on public.mellow_paie_regroupee
  for each row execute function public.mellow_paie_regroupee_sans_chaine();

alter table public.mellow_paie_regroupee enable row level security;

do $p$ begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'mellow_paie_regroupee' and policyname = 'mellow_paie_regroupee_admin') then
    create policy mellow_paie_regroupee_admin on public.mellow_paie_regroupee for all to authenticated
      using (public.is_admin()) with check (public.is_admin());
  end if;
end $p$;

-- Le profil dont le compte Mellow paie ce posteur (lui-même s'il n'est pas regroupé).
create or replace function public.mellow_payeur(p_poster uuid)
returns uuid
language sql
stable
security definer
set search_path to 'public'
as $$
  select coalesce((select g.payeur_id from public.mellow_paie_regroupee g where g.poster_id = p_poster), p_poster);
$$;

revoke all on function public.mellow_payeur(uuid) from public, anon;
grant execute on function public.mellow_payeur(uuid) to authenticated, service_role;

-- Le suivi Mellow du posteur connecté : sa ligne, ou celle du profil qui le paie. Jamais celle d'un autre posteur
-- sans lien. paye_via_autre_profil : vrai quand c'est le compte d'un autre de ses profils.
create or replace function public.mellow_mon_suivi()
returns table(email text, freelancer_uuid uuid, invite_at timestamptz, inscrit boolean, profil_complet boolean,
              pret boolean, pret_at timestamptz, paye_via_autre_profil boolean)
language sql
stable
security definer
set search_path to 'public'
as $$
  select m.email, m.freelancer_uuid, m.invite_at, coalesce(m.inscrit, false), coalesce(m.profil_complet, false),
         coalesce(m.pret, false), m.pret_at, public.mellow_payeur(auth.uid()) <> auth.uid()
    from public.mellow_posteurs m
   where auth.uid() is not null and m.poster_id = public.mellow_payeur(auth.uid());
$$;

revoke all on function public.mellow_mon_suivi() from public, anon;
grant execute on function public.mellow_mon_suivi() to authenticated;

-- La liste du jeudi : l'état Mellow est celui du compte qui paie le posteur.
create or replace function public.decisions_mellow(p_posteurs uuid[])
 returns table(poster_id uuid, signe_at timestamp with time zone, invite_at timestamp with time zone, inscrit boolean, profil_complet boolean, moyen_paiement boolean, pret boolean, erreur text, emails jsonb, relances jsonb, reponses jsonb, demandes jsonb, dernier_nudge jsonb)
 language sql
 stable security definer
 set search_path to 'public'
as $function$
  with p as (
    select pr.*, m.invite_at as m_invite_at, m.inscrit as m_inscrit, m.profil_complet as m_profil, m.moyen_paiement as m_moyen,
           m.pret as m_pret, m.erreur as m_erreur,
           array_remove(array[lower(h.email_perso), lower(pr.email_perso), lower(pr.ruul_email), lower(m.email), lower(pr.email)], null) as adresses
      from public.profiles pr
      left join public.hub_posteurs h on h.profile_id = pr.id
      left join public.mellow_posteurs m on m.poster_id = public.mellow_payeur(pr.id)
     where pr.id = any(p_posteurs) and pr.canal_paie = 'mellow'
  )
  select p.id,
         coalesce((select max(rc.signe_at) from public.ruul_candidatures rc where rc.os_profile_id = p.id),
                  (select max(rc.signe_at) from public.ruul_candidatures rc where lower(rc.email) = any(p.adresses))),
         p.m_invite_at,
         coalesce(p.m_inscrit, false),
         coalesce(p.m_profil, false),
         coalesce(p.m_moyen, false),
         coalesce(p.m_pret, false),
         p.m_erreur,
         (select coalesce(jsonb_agg(jsonb_build_object('objet', e.objet, 'at', e.cree_at, 'statut', coalesce(e.dernier_evenement, e.statut))
                                    order by e.cree_at desc), '[]'::jsonb)
            from (select * from public.emails_envois e where lower(e.destinataire) = any(p.adresses)
                   order by e.cree_at desc limit 5) e),
         (select coalesce(jsonb_agg(jsonb_build_object('etape', r.etape, 'at', r.envoye_at, 'canaux', r.canaux, 'erreur', r.erreur)
                                    order by r.envoye_at desc), '[]'::jsonb)
            from (select * from public.mellow_relances r where r.poster_id = p.id order by r.envoye_at desc limit 3) r),
         (select coalesce(jsonb_agg(jsonb_build_object('canal', r.canal, 'at', r.recu_at, 'texte', left(r.texte, 160))
                                    order by r.recu_at desc), '[]'::jsonb)
            from (select * from public.posteur_reponses r where r.poster_id = p.id order by r.recu_at desc limit 2) r),
         (select coalesce(jsonb_agg(jsonb_build_object('categorie', d.categorie, 'statut', d.statut, 'at', d.cree_at, 'source', d.source,
                                                       'texte', left(coalesce(d.resume, d.texte), 140)) order by d.cree_at desc), '[]'::jsonb)
            from (select * from public.support_demandes d where d.poster_id = p.id order by d.cree_at desc limit 3) d),
         (select jsonb_build_object('at', n.envoye_at, 'canaux', n.canaux, 'erreur', coalesce(n.erreur_canal, n.slack_erreur))
            from public.nudges n where n.poster_id = p.id and n.type = 'jeudi' order by n.envoye_at desc nulls last limit 1)
    from p
   where public.is_admin();
$function$;
