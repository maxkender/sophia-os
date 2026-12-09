-- 1025 (08/12, Max) : la phrase de paie en haut du dashboard d'un posteur Mellow donne aussi le montant approché dans
-- sa monnaie (« ≈ 3,300 HUF »). Le pays qui compte est celui où il vit : hub_posteurs.pays_code (rempli pour tous les
-- posteurs Mellow actifs le 08/12 ; profiles.nationalite est vide), que le posteur ne peut pas lire lui-même (RLS
-- admin). Le pays de son compte TikTok (comptes.pays) est le marché du compte, pas toujours son pays : un posteur de
-- Bosnie ou du Monténégro a un compte « RS ».
--
-- Ajout seul : une fonction en lecture pour le posteur connecté (son pays, rien d'autre). Aucune table, aucune donnée
-- touchée. Sans elle (migration pas encore passée), le dashboard montre la phrase sans le montant local.
-- Retour arrière : drop function public.mon_pays_paie();

create or replace function public.mon_pays_paie()
returns text
language sql
stable
security definer
set search_path = public
as $$
  -- Le pays où il vit (Join / hub), sinon celui de son premier compte perso (la règle de paie_pays_posteur).
  select coalesce(
    (select upper(nullif(btrim(h.pays_code), '')) from public.hub_posteurs h where h.profile_id = auth.uid() limit 1),
    public.paie_pays_posteur(auth.uid()));
$$;
revoke all on function public.mon_pays_paie() from public, anon;
grant execute on function public.mon_pays_paie() to authenticated;

notify pgrst, 'reload schema';
