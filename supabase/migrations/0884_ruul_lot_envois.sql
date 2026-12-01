-- 0884 (30/11, Max : « je veux que ce soit automatique, on va avoir beaucoup plus de lignes ») : un lot Ruul part en
-- plusieurs paiements Ruul (paquets). Le 30/11, POST /payouts/calculate a été refusé (HTTP 403 sans corps, en 23 ms :
-- le pare-feu devant l'API de Ruul) pour 85 posteurs, soit 15 Ko de JSON ; 56 posteurs (10 Ko) étaient passés le 23/11.
-- ruul-api découpe désormais le lot en paquets de taille sûre : chacun a son paiement Ruul (batch), sa clé
-- d'idempotence, son virement (montant + référence) et ses statuts. Ajouts seulement : l'ancien circuit (un seul
-- paiement par lot : ruul_lots.ruul_batch_id, ruul_envoi, ruul_funding) reste lu pour les lots d'avant.

create table if not exists public.ruul_lot_envois (
  id uuid primary key default gen_random_uuid(),
  lot_id uuid not null references public.ruul_lots(id),
  numero int not null,
  env text not null,
  cle text not null,
  corps jsonb not null,
  emails text[] not null default '{}',
  lignes int not null default 0,
  net_usd numeric not null default 0,
  -- inconnu : pas encore de réponse claire (le même envoi repart, même clé) ; cree : paiement Ruul créé ;
  -- refuse : refus net de Ruul (le prochain clic repart d'une clé neuve) ; remplace : refusé puis refait à neuf.
  resultat text not null default 'inconnu' check (resultat in ('inconnu', 'cree', 'refuse', 'remplace')),
  essais int not null default 0,
  tente_at timestamptz,
  http int,
  erreur text,
  batch_id bigint,
  statut_ruul text,
  funding jsonb,
  paiement jsonb,
  resume jsonb,
  lu_at timestamptz,
  cree_par uuid,
  created_at timestamptz not null default now(),
  maj_at timestamptz not null default now(),
  unique (lot_id, numero)
);
create unique index if not exists ruul_lot_envois_batch on public.ruul_lot_envois (batch_id) where batch_id is not null;
alter table public.ruul_lot_envois enable row level security;
do $$
begin
  if not exists (select 1 from pg_policies where tablename = 'ruul_lot_envois' and policyname = 'ruul_lot_envois_admin') then
    create policy ruul_lot_envois_admin on public.ruul_lot_envois for select to authenticated using (public.is_admin());
  end if;
end $$;

-- Les paquets à envoyer (serveur seulement). Premier clic (ou tout refusé avant) : les paquets reçus deviennent des
-- envois neufs, chacun avec sa clé. Sinon on reprend les envois existants : « inconnu » repart à l'identique (même
-- clé : jamais deux paiements), « refuse » repart avec une clé neuve, « cree » ne repart jamais.
create or replace function public.ruul_lot_envois_preparer(p_semaine date, p_user uuid, p_env text, p_paquets jsonb)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_lot public.ruul_lots;
  v_n int;
  v_base int;
  p jsonb;
  i int := 0;
begin
  if coalesce(auth.role(), '') <> 'service_role' then raise exception 'réservé au serveur'; end if;
  select * into v_lot from public.ruul_lots where semaine = p_semaine for update;
  if v_lot.id is null then return jsonb_build_object('ok', false, 'erreur', 'lot introuvable'); end if;
  if v_lot.ruul_batch_id is not null then
    return jsonb_build_object('ok', false, 'erreur', 'ce lot a déjà son paiement Ruul (ancien circuit, un seul paiement)');
  end if;
  if v_lot.ruul_envoi is not null and v_lot.ruul_envoi->>'resultat' = 'inconnu' then
    return jsonb_build_object('ok', false, 'erreur', 'un envoi de l''ancien circuit attend une réponse de Ruul : à voir avant de renvoyer');
  end if;
  select count(*) into v_n from public.ruul_lot_envois where lot_id = v_lot.id and resultat in ('cree', 'inconnu');
  if v_n = 0 then
    if v_lot.statut <> 'prepare' then return jsonb_build_object('ok', false, 'erreur', 'lot déjà ' || v_lot.statut); end if;
    if jsonb_typeof(p_paquets) <> 'array' or jsonb_array_length(p_paquets) = 0 then
      return jsonb_build_object('ok', false, 'erreur', 'aucun paquet à envoyer');
    end if;
    update public.ruul_lot_envois set resultat = 'remplace', maj_at = now() where lot_id = v_lot.id and resultat = 'refuse';
    select coalesce(max(numero), 0) into v_base from public.ruul_lot_envois where lot_id = v_lot.id;
    for p in select * from jsonb_array_elements(p_paquets) loop
      i := i + 1;
      insert into public.ruul_lot_envois (lot_id, numero, env, cle, corps, emails, lignes, net_usd, cree_par)
      values (v_lot.id, v_base + i, p_env, gen_random_uuid()::text, p->'corps',
              coalesce(array(select jsonb_array_elements_text(p->'emails')), '{}'),
              coalesce((p->>'lignes')::int, 0), coalesce((p->>'net_usd')::numeric, 0), p_user);
    end loop;
  else
    update public.ruul_lot_envois
       set resultat = 'inconnu', cle = gen_random_uuid()::text, erreur = null, http = null, maj_at = now()
     where lot_id = v_lot.id and resultat = 'refuse';
  end if;
  update public.ruul_lot_envois
     set essais = essais + 1, tente_at = now(), maj_at = now()
   where lot_id = v_lot.id and resultat = 'inconnu';
  return jsonb_build_object(
    'ok', true,
    'a_envoyer', coalesce((select jsonb_agg(jsonb_build_object('id', e.id, 'numero', e.numero, 'cle', e.cle, 'corps', e.corps,
                                                                'env', e.env, 'lignes', e.lignes, 'renvoi', e.essais > 1) order by e.numero)
                             from public.ruul_lot_envois e where e.lot_id = v_lot.id and e.resultat = 'inconnu'), '[]'::jsonb),
    'deja', coalesce((select jsonb_agg(e.batch_id order by e.numero) from public.ruul_lot_envois e
                       where e.lot_id = v_lot.id and e.resultat = 'cree'), '[]'::jsonb),
    'total', (select count(*) from public.ruul_lot_envois e where e.lot_id = v_lot.id and e.resultat in ('cree', 'inconnu')));
end;
$function$;

-- Un paquet créé ou relu chez Ruul (réponse de POST /payouts ou GET /payouts/{batchId}) : le paquet, son lot
-- (« saisi » au premier paquet créé), et le statut de chaque ligne (par l'email Ruul, dans ce lot seulement).
create or replace function public.ruul_lot_envoi_noter(p_envoi uuid, p_batch jsonb, p_user uuid default null)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_e public.ruul_lot_envois;
  v_lot public.ruul_lots;
  r jsonb;
  n int := 0;
  inconnus text[] := '{}';
begin
  if coalesce(auth.role(), '') <> 'service_role' then raise exception 'réservé au serveur'; end if;
  select * into v_e from public.ruul_lot_envois where id = p_envoi for update;
  if v_e.id is null then return jsonb_build_object('ok', false, 'erreur', 'paquet introuvable'); end if;
  if nullif(p_batch->>'batchId', '') is null then return jsonb_build_object('ok', false, 'erreur', 'réponse sans batchId'); end if;
  if v_e.batch_id is not null and v_e.batch_id <> (p_batch->>'batchId')::bigint then
    return jsonb_build_object('ok', false, 'erreur', 'un autre paiement Ruul est déjà lié à ce paquet');
  end if;
  update public.ruul_lot_envois
     set batch_id = (p_batch->>'batchId')::bigint,
         statut_ruul = p_batch->>'status',
         funding = coalesce(p_batch->'funding', funding),
         paiement = coalesce(p_batch->'payment', paiement),
         resume = coalesce(p_batch->'summary', resume),
         resultat = 'cree', http = null, erreur = null,
         lu_at = now(), maj_at = now()
   where id = v_e.id;
  select * into v_lot from public.ruul_lots where id = v_e.lot_id for update;
  update public.ruul_lots l
     set ruul_env = coalesce(l.ruul_env, v_e.env),
         ruul_cree_at = coalesce(l.ruul_cree_at, now()),
         ruul_cree_par = coalesce(l.ruul_cree_par, p_user),
         ruul_lu_at = now(),
         ruul_statut = (select case when count(distinct e.statut_ruul) = 1 then max(e.statut_ruul) else 'MIXTE' end
                          from public.ruul_lot_envois e where e.lot_id = l.id and e.resultat = 'cree'),
         statut = case when l.statut = 'prepare' then 'saisi' else l.statut end,
         facture = 'Ruul ' || (select string_agg(e.batch_id::text, ' + ' order by e.numero)
                                 from public.ruul_lot_envois e where e.lot_id = l.id and e.resultat = 'cree'),
         saisi_at = coalesce(l.saisi_at, now()),
         saisi_par = coalesce(l.saisi_par, p_user)
   where l.id = v_lot.id;
  for r in select * from jsonb_array_elements(coalesce(p_batch->'rows', '[]'::jsonb)) loop
    update public.ruul_paiements rp
       set ruul_transaction_id = (r->>'transactionId')::bigint, maj_at = now()
      from public.profiles pr
     where pr.id = rp.poster_id and rp.lot_id = v_lot.id and rp.statut in ('a_payer', 'paye')
       and lower(btrim(pr.ruul_email)) = lower(btrim(r->>'email'));
    if found then
      n := n + 1;
      perform public.ruul_ligne_statut((r->>'transactionId')::bigint, r->>'status', r#>>'{payout,failureReason}');
    else
      inconnus := inconnus || (r->>'transactionId');
    end if;
  end loop;
  return jsonb_build_object('ok', true, 'numero', v_e.numero, 'batch', (p_batch->>'batchId')::bigint, 'lignes', n, 'sans_ligne', inconnus);
end;
$function$;

-- Un paquet sans paiement créé : refus net de Ruul (4xx) → « refuse » (clé neuve au prochain clic) ; pas de réponse
-- claire (réseau, 5xx) → reste « inconnu » (même clé au prochain clic).
create or replace function public.ruul_lot_envoi_echec(p_envoi uuid, p_http int, p_erreur text, p_net boolean)
returns void
language sql
security definer
set search_path to 'public'
as $function$
  update public.ruul_lot_envois
     set resultat = case when p_net then 'refuse' else resultat end,
         http = p_http, erreur = left(p_erreur, 500), maj_at = now()
   where id = p_envoi and resultat = 'inconnu' and coalesce(auth.role(), '') = 'service_role';
$function$;

revoke all on function public.ruul_lot_envois_preparer(date, uuid, text, jsonb) from public, anon, authenticated;
revoke all on function public.ruul_lot_envoi_noter(uuid, jsonb, uuid) from public, anon, authenticated;
revoke all on function public.ruul_lot_envoi_echec(uuid, int, text, boolean) from public, anon, authenticated;

-- ruul_lot (la carte Ruul de la page Paie) rend aussi les paquets ; ruul_lot_preparer refuse de recalculer un lot
-- dont un paquet est créé ou attend une réponse de Ruul (les lignes ne bougent plus sous un paiement en cours).
do $mig$
declare
  a_lot text := pg_get_functiondef('public.ruul_lot(date)'::regprocedure);
  a_prep text := pg_get_functiondef('public.ruul_lot_preparer(date)'::regprocedure);
  d text;
begin
  if position('ruul_lot_envois' in a_lot) = 0 then
    insert into public.fonctions_sauvegarde (nom, migration, def) values ('ruul_lot', '0884', a_lot);
    d := replace(a_lot,
      $o$'devis_at', v_lot.ruul_devis_at,$o$,
      $n$'devis_at', v_lot.ruul_devis_at,
    'envois', coalesce((select jsonb_agg(jsonb_build_object(
                'id', e.id, 'numero', e.numero, 'env', e.env, 'lignes', e.lignes, 'net_usd', e.net_usd,
                'resultat', e.resultat, 'essais', e.essais, 'http', e.http, 'erreur', e.erreur, 'batch_id', e.batch_id,
                'statut_ruul', e.statut_ruul, 'funding', e.funding, 'resume', e.resume, 'lu_at', e.lu_at) order by e.numero)
              from public.ruul_lot_envois e where v_lot.id is not null and e.lot_id = v_lot.id and e.resultat <> 'remplace'), '[]'::jsonb),$n$);
    if position('ruul_lot_envois' in d) = 0 then raise exception 'ruul_lot : texte inattendu, rien n''est changé'; end if;
    execute d;
  end if;
  if position('ruul_lot_envois' in a_prep) = 0 then
    insert into public.fonctions_sauvegarde (nom, migration, def) values ('ruul_lot_preparer', '0884', a_prep);
    d := replace(a_prep,
      $o$  update public.ruul_paiements set statut = 'reporte', lot_id = null, maj_at = now()$o$,
      $n$  if exists (select 1 from public.ruul_lot_envois e where e.lot_id = v_lot.id and e.resultat in ('cree', 'inconnu')) then /* 0884 */
    return jsonb_build_object('ok', false, 'erreur', 'un paiement Ruul de ce lot est créé ou en cours : le lot ne se recalcule plus');
  end if;

  update public.ruul_paiements set statut = 'reporte', lot_id = null, maj_at = now()$n$);
    if position('ruul_lot_envois' in d) = 0 then raise exception 'ruul_lot_preparer : texte inattendu, rien n''est changé'; end if;
    execute d;
  end if;
end
$mig$;
