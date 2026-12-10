-- 1035 (09/12, Max : « oui on passe à 5$ ») : le bonus de parrainage passe de 10 $ à 5 $
-- pour les amis invités à partir du 09/12 à 11 h 45 UTC (mise en ligne des textes à 5 $).
-- Les amis invités avant gardent 10 $ (ce qui leur a été promis).
--
-- 1. Le réglage reglages.bonus.parrainage_montant passe à 5 (montant des nouveaux parrainages).
-- 2. public.parrainage_montant_referral(referral) : 10 $ si le parrainage a été déclaré avant la
--    bascule, sinon le montant du réglage. La date est écrite dans la fonction (et pas dans le
--    réglage) parce que l'écran Payroll → Réglages réécrit tout reglages.bonus.
-- 3. parrainage_bonus_lundi et bonus_calculer prennent le montant de chaque parrainage.
--    Les bonus déjà créés ne changent pas.

-- 1. Le réglage (seule la clé parrainage_montant change).
update public.reglages
   set valeur = jsonb_set(valeur, '{parrainage_montant}', to_jsonb(5)),
       updated_at = now()
 where cle = 'bonus'
   and (valeur->>'parrainage_montant')::numeric = 10;

-- 2. Le montant d'un parrainage.
create or replace function public.parrainage_montant_referral(p_referral uuid)
returns numeric
language sql
stable
security definer
set search_path to 'public'
as $$
  select case
           when cr.created_at < timestamptz '2026-12-09 11:45:00+00' then 10::numeric
           else coalesce((public.bonus_reglages()->>'parrainage_montant')::numeric, 0)
         end
    from public.creator_referrals cr
   where cr.id = p_referral
$$;

comment on function public.parrainage_montant_referral(uuid) is
  '1035 : montant du bonus de parrainage : 10 $ pour un ami invité avant le 09/12 11:45 UTC, sinon reglages.bonus.parrainage_montant (5 $).';

revoke all on function public.parrainage_montant_referral(uuid) from public, anon, authenticated;

-- 3. Les deux fonctions de calcul (même méthode que 0937 : remplacement du texte, sauvegarde avant).
create or replace function pg_temp.corriger(p_fn regprocedure, p_ancien text, p_nouveau text)
returns void language plpgsql as $$
declare
  d text := pg_get_functiondef(p_fn);
  motif text;
  n text;
begin
  if position(p_nouveau in d) > 0 then return; end if; -- déjà fait
  motif := regexp_replace(regexp_replace(btrim(p_ancien), '([^[:alnum:][:space:]_])', '\\\1', 'g'), '\s+', '\\s+', 'g');
  n := regexp_replace(d, motif, replace(replace(p_nouveau, '\', '\\'), '&', '\&'), 'g');
  if n = d then raise exception '1035 : % : texte introuvable : %', p_fn, left(p_ancien, 120); end if;
  insert into public.fonctions_sauvegarde (nom, migration, def)
  select p_fn::text, '1035', d
   where not exists (select 1 from public.fonctions_sauvegarde s where s.nom = p_fn::text and s.migration = '1035');
  execute n;
end $$;

select pg_temp.corriger('public.parrainage_bonus_lundi(date)'::regprocedure,
  $a$1, (r->>'parrainage_montant')::numeric, 'a_valider',$a$,
  $n$1, coalesce(public.parrainage_montant_referral(f.ref_id), (r->>'parrainage_montant')::numeric) /* 1035 */, 'a_valider',$n$);

select pg_temp.corriger('public.bonus_calculer(date)'::regprocedure,
  $a$s.n, null::int, (r->>'parrainage_montant')::numeric$a$,
  $n$s.n, null::int, coalesce(public.parrainage_montant_referral(f.id), (r->>'parrainage_montant')::numeric) /* 1035 */$n$);
