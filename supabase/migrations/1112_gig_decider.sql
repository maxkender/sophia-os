-- 1112 (15/12, Max) : décision sur une vidéo de gig, depuis le QG (clé serveur seulement).
-- Accepter : la livraison passe « acceptée » et une ligne de bonus 'gig' (tarif de la commande) est ajoutée
-- au prochain lundi de bonus, à payer par le circuit habituel. Refuser : le motif est montré au créateur.
-- Une livraison déjà décidée ne bouge plus (pas de double bonus).
create or replace function public.gig_decider(p_livraison uuid, p_accepter boolean, p_motif text, p_par text, p_qg_asset text default null)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  l record;
  g record;
  v_lundi date := public.bonus_lundi_carte();
  v_bonus uuid;
  v_canal text;
begin
  select * into l from public.gig_livraisons where id = p_livraison for update;
  if not found then return jsonb_build_object('ok', false, 'erreur', 'livraison introuvable'); end if;
  if l.statut <> 'deposee' then return jsonb_build_object('ok', false, 'erreur', 'déjà décidée'); end if;
  select * into g from public.gigs where id = l.gig_id;
  if not p_accepter then
    update public.gig_livraisons set statut = 'refusee', motif = left(coalesce(nullif(btrim(p_motif), ''), 'Refused'), 300),
           decide_par = p_par, decide_at = now() where id = l.id;
    return jsonb_build_object('ok', true);
  end if;
  select coalesce(p.canal_paie, 'upwork') into v_canal from public.profiles p where p.id = l.poster_id;
  if g.tarif > 0 then
    insert into public.bonus (poster_id, type, lundi_bonus, periode_debut, periode_fin, detail, quantite, montant, statut, raison, canal_paie, tarif)
    values (l.poster_id, 'gig', v_lundi, v_lundi, v_lundi, left('Gig : ' || g.titre, 200), 1, g.tarif, 'a_payer', left('Gig : ' || g.titre, 200), coalesce(v_canal, 'upwork'), g.tarif)
    returning id into v_bonus;
  end if;
  update public.gig_livraisons set statut = 'acceptee', motif = null, bonus_id = v_bonus, qg_asset_id = p_qg_asset,
         decide_par = p_par, decide_at = now() where id = l.id;
  return jsonb_build_object('ok', true, 'bonus', v_bonus, 'lundi', v_lundi);
end;
$$;
revoke all on function public.gig_decider(uuid, boolean, text, text, text) from public, anon, authenticated;
grant execute on function public.gig_decider(uuid, boolean, text, text, text) to service_role;
