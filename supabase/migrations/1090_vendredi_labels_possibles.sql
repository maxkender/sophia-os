-- 11/12 (Max) : « ajoute une proposition : garder mais changer le label ». Les labels actuels du compte et ceux qui
-- servent son application (non manuels), pour la page du vendredi. Le changement passe par compte_deplacer (tracé, annulable).
create or replace function public.vendredi_labels_possibles(p_compte uuid)
returns jsonb
language plpgsql stable security definer
set search_path to 'public'
as $$
declare
  c public.comptes;
begin
  if not public.is_admin() then raise exception 'vendredi_labels_possibles : réservé à l''admin'; end if;
  select * into c from public.comptes where id = p_compte;
  if not found then raise exception 'vendredi_labels_possibles : compte inconnu'; end if;
  return jsonb_build_object(
    'actuels', coalesce((select jsonb_agg(jsonb_build_object('id', l.id, 'nom', l.nom) order by l.nom)
                           from public.compte_labels cl join public.labels l on l.id = cl.label_id
                          where cl.compte_id = p_compte), '[]'::jsonb),
    'possibles', coalesce((select jsonb_agg(jsonb_build_object('id', l.id, 'nom', l.nom) order by l.nom)
                             from public.labels l
                            where not coalesce(l.manuel, false)
                              and public.compte_applications(c) && public.label_applications_ids(l.id)
                              and not exists (select 1 from public.compte_labels cl where cl.compte_id = p_compte and cl.label_id = l.id)), '[]'::jsonb));
end $$;

revoke all on function public.vendredi_labels_possibles(uuid) from public, anon;
grant execute on function public.vendredi_labels_possibles(uuid) to authenticated;
