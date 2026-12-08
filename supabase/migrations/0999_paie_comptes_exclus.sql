-- 0999 (07/12, Max) : Calyra dans la paie de l'OS.
--
-- 1. Les comptes Calyra d'un créateur déjà payé par VIK (doublon) ne sont jamais payés sur son contrat VIK :
--    ils le sont sur son contrat Maximilien Kender.
-- 2. Les nouveaux créateurs Calyra restent sur leur forfait mensuel jusqu'à sa fin : l'OS ne les paie qu'à partir
--    du lundi qui suit (jalon chaque semaine ensuite).
--
-- Une table seulement en ajout : paie_comptes_exclus (un compte, de quelle semaine à quelle semaine il sort de la
-- paie du profil). Les fonctions de paie lisent paie_compte_exclu(compte, lundi) :
--   paie_calculer_v3 (comptes de la semaine et comptes de la semaine suivante),
--   paie_suivante_calc (comptes de la semaine suivante).
-- Et paie_liste_v2 ne donne pas la prime de 1re semaine à un compte repris de Calyra (compte_migre_calyra) :
-- ces créateurs postent déjà, ce ne sont pas des recrues.
--
-- Les fonctions sont modifiées par remplacement exact d'une ligne (chaque motif doit être trouvé une seule fois,
-- sinon la migration échoue sans rien changer).

create table if not exists public.paie_comptes_exclus (
  compte_id uuid primary key references public.comptes(id) on delete cascade,
  depuis    date not null,
  jusqu_au  date,
  raison    text not null,
  cree_at   timestamptz not null default now(),
  cree_par  text
);
alter table public.paie_comptes_exclus enable row level security;
drop policy if exists paie_comptes_exclus_admin on public.paie_comptes_exclus;
create policy paie_comptes_exclus_admin on public.paie_comptes_exclus for select using (public.is_admin());

create or replace function public.paie_compte_exclu(p_compte uuid, p_lundi date)
returns boolean language sql stable security definer set search_path to 'public' as $$
  select exists (select 1 from public.paie_comptes_exclus x
                  where x.compte_id = p_compte and p_lundi >= x.depuis and (x.jusqu_au is null or p_lundi <= x.jusqu_au));
$$;

create or replace function public.compte_migre_calyra(p_compte uuid)
returns boolean language sql stable security definer set search_path to 'public' as $$
  select exists (select 1 from public.calyra_mig_fiches f where p_compte = any(f.comptes_ids));
$$;

do $migr$
declare
  d text;
  avant text;
  apres text;
begin
  -- paie_calculer_v3 : les comptes de la semaine.
  d := pg_get_functiondef('public.paie_calculer_v3'::regproc);
  avant := E'     where c.type_compte = ''perso''\n     group by c.id, c.poster_id, c.handle_tiktok';
  apres := E'     where c.type_compte = ''perso''\n       and not public.paie_compte_exclu(c.id, p_lundi) /* 0999 */\n     group by c.id, c.poster_id, c.handle_tiktok';
  if (length(d) - length(replace(d, avant, ''))) / length(avant) <> 1 then raise exception '0999 : motif 1 (paie_calculer_v3) introuvable ou multiple'; end if;
  d := replace(d, avant, apres);
  -- paie_calculer_v3 : les comptes de la semaine suivante (n_suiv).
  avant := E'where c.poster_id = a.poster_id and c.type_compte = ''perso'' and c.is_active\n';
  apres := E'where c.poster_id = a.poster_id and c.type_compte = ''perso'' and c.is_active\n               and not public.paie_compte_exclu(c.id, p_lundi + 7) /* 0999 */\n';
  if (length(d) - length(replace(d, avant, ''))) / length(avant) <> 1 then raise exception '0999 : motif 2 (paie_calculer_v3) introuvable ou multiple'; end if;
  d := replace(d, avant, apres);
  execute d;

  -- paie_suivante_calc : les comptes de la semaine suivante.
  d := pg_get_functiondef('public.paie_suivante_calc'::regproc);
  avant := E'     where c.type_compte = ''perso''\n       and c.poster_id in (select l.poster_id from lignes l)';
  apres := E'     where c.type_compte = ''perso''\n       and c.poster_id in (select l.poster_id from lignes l)\n       and not public.paie_compte_exclu(c.id, p_lundi + 7) /* 0999 */';
  if (length(d) - length(replace(d, avant, ''))) / length(avant) <> 1 then raise exception '0999 : motif 3 (paie_suivante_calc) introuvable ou multiple'; end if;
  d := replace(d, avant, apres);
  execute d;

  -- paie_liste_v2 : pas de prime de 1re semaine pour un compte repris de Calyra.
  d := pg_get_functiondef('public.paie_liste_v2'::regproc);
  avant := E'     where co.type_compte = ''perso''\n       and co.poster_id in (select b.poster_id from base b)';
  apres := E'     where co.type_compte = ''perso''\n       and co.poster_id in (select b.poster_id from base b)\n       and not public.compte_migre_calyra(co.id) /* 0999 */';
  if (length(d) - length(replace(d, avant, ''))) / length(avant) <> 1 then raise exception '0999 : motif 4 (paie_liste_v2) introuvable ou multiple'; end if;
  d := replace(d, avant, apres);
  execute d;
end
$migr$;
