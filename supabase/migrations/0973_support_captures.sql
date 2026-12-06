-- 0973 (05/12, Max) : la vision des captures du support. Chaque capture jointe par un posteur (Slack, Help, WhatsApp,
-- email) est lue EN IMAGE par le modèle (_shared/support_captures.ts) ; une ligne par capture : où elle est (copie dans
-- le seau privé « support »), son statut (lu / illisible) avec la raison précise d'un échec, ce que le modèle y a lu
-- (texte visible, erreur, écran, appli, résumé) et le modèle. La ligne « [Screenshot: …] » ajoutée au message porte
-- une `marque` (le permalien Slack, sinon son début) : les déclencheurs relient la capture à la demande et au message
-- qui la contiennent dès qu'ils sont écrits (le crochet ne connaît pas encore la demande quand il lit l'image).
-- Additif : une table, deux fonctions et deux déclencheurs sur insertion (ils n'écrivent que dans support_captures).
-- Rien d'existant n'est modifié ni supprimé.
create table if not exists public.support_captures (
  id uuid primary key default gen_random_uuid(),
  demande_id uuid references public.support_demandes (id) on delete set null,
  message_id uuid references public.support_messages (id) on delete set null,
  poster_id uuid,
  source text not null check (source in ('slack', 'help', 'whatsapp', 'email')),
  -- L'identifiant d'origine : fichier Slack (F…), wamid WhatsApp, chemin Help, « <message-id email>:<nom> ».
  ref text,
  url text,
  permalien text,
  -- La copie de l'original dans le seau privé « support ».
  chemin text,
  mime text,
  taille integer,
  statut text not null check (statut in ('lu', 'illisible')),
  raison text,
  -- { lisible, appli, ecran, texte_visible, erreur, resume }
  lecture jsonb,
  modele text,
  -- La ligne exacte ajoutée au message passé au bot, et ce qui permet de la retrouver dans le texte enregistré.
  ligne text,
  marque text,
  etapes jsonb,
  slack_canal text,
  slack_ts text,
  fil_ts text,
  -- « direct » : lue à l'arrivée ; « relecture » : relue après coup (test, rattrapage), jamais renvoyée au posteur.
  origine text not null default 'direct' check (origine in ('direct', 'relecture')),
  cree_at timestamptz not null default now()
);
create index if not exists support_captures_demande on public.support_captures (demande_id, cree_at);
create index if not exists support_captures_a_relier on public.support_captures (cree_at desc) where message_id is null and origine = 'direct';
create index if not exists support_captures_ref on public.support_captures (source, ref);

alter table public.support_captures enable row level security;
do $p$
begin
  if not exists (select 1 from pg_policies where tablename = 'support_captures' and policyname = 'support_captures_admin') then
    create policy support_captures_admin on public.support_captures for select to authenticated using (public.is_admin());
  end if;
end
$p$;

-- Une demande créée avec des captures dans son texte : elles lui sont reliées.
create or replace function public.support_captures_relier_demande()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $function$
begin
  if new.texte is null or position('[Screenshot:' in new.texte) = 0 then return new; end if;
  update public.support_captures c set demande_id = new.id, poster_id = coalesce(c.poster_id, new.poster_id)
   where c.demande_id is null and c.origine = 'direct' and c.marque is not null
     and c.cree_at > now() - interval '2 hours'
     and (c.poster_id is null or new.poster_id is null or c.poster_id = new.poster_id)
     and position(c.marque in new.texte) > 0;
  return new;
end;
$function$;

-- Un message du posteur (suite d'un fil, email dans une demande ouverte, fusion Help) : ses captures lui sont reliées.
create or replace function public.support_captures_relier_message()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $function$
begin
  if new.auteur <> 'posteur' or new.texte is null or position('[Screenshot:' in new.texte) = 0 then return new; end if;
  update public.support_captures c set message_id = new.id, demande_id = coalesce(c.demande_id, new.demande_id),
         poster_id = coalesce(c.poster_id, new.auteur_id)
   where c.message_id is null and c.origine = 'direct' and c.marque is not null
     and c.cree_at > now() - interval '2 hours'
     and (c.demande_id is null or c.demande_id = new.demande_id)
     and (c.poster_id is null or new.auteur_id is null or c.poster_id = new.auteur_id)
     and position(c.marque in new.texte) > 0;
  return new;
end;
$function$;

revoke all on function public.support_captures_relier_demande() from public, anon, authenticated;
revoke all on function public.support_captures_relier_message() from public, anon, authenticated;

-- Sans « drop » : les déclencheurs ne sont créés que s'ils n'existent pas encore (rejouable).
do $t$
begin
  if not exists (select 1 from pg_trigger where tgname = 'support_captures_relier_demande') then
    create trigger support_captures_relier_demande after insert on public.support_demandes
      for each row execute function public.support_captures_relier_demande();
  end if;
  if not exists (select 1 from pg_trigger where tgname = 'support_captures_relier_message') then
    create trigger support_captures_relier_message after insert on public.support_messages
      for each row execute function public.support_captures_relier_message();
  end if;
end
$t$;
