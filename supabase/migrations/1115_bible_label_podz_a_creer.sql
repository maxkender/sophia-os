-- 1115 : « Label podz à créer » dans chaque application de la Bible (Max, 16/12). Un bloc par application, dans
-- « À importer » : on y range les comptes à refaire en podz pour un label qu'on n'a pas encore. Depuis Propositions,
-- « Podz à créer » y envoie un compte d'un clic (comme « Idées → Autre »).
-- Le bloc n'a pas de label dans l'OS (label_id nul, badge « idee ») : ses comptes ne partent pas à l'import. Quand le
-- podz est créé, « Fusionner » verse ses comptes dans le bloc du nouveau label.
-- Additif : des lignes de labels_proposes, rien d'autre. Une application ajoutée plus tard a son bloc à la première
-- utilisation (l'OS le crée).

insert into public.labels_proposes (nom, titre, section, badge, statut, ordre, a_podzer, description_da, application_ids, apps_attente)
select 'label_podz_a_creer_' || a.slug,
       'Label podz à créer',
       a.slug,
       'idee',
       'a_valider',
       0,
       false,
       'Les comptes à refaire en podz, pour un label qu''on n''a pas encore. Quand le podz est créé, « Fusionner » les verse dans son label.',
       array[a.id],
       '{}'::text[]
  from public.applications a
 where a.slug <> 'unswipe'
   and a.slug ~ '^[a-z0-9]+(_[a-z0-9]+)*$'
   and not exists (
     select 1 from public.labels_proposes lp
      where lp.nom = 'label_podz_a_creer_' || a.slug and lp.statut <> 'refuse'
   );
