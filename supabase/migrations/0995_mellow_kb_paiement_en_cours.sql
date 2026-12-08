-- 0995 (07/12) : réponse officielle validée par Max le 07/12 : le paiement Mellow de la semaine est en cours
-- (virement bancaire, environ 2 jours ouvrés). Ajout seulement.
insert into public.reponses_officielles (question, reponse, ordre, actif, valide_at, valide_par, portee, categorie, formulations, niveau)
select
  'Has this week''s payment been made? Where is my Mellow payment?',
  'This week''s payment is being processed: with the bank transfer it takes about 2 business days, and you''ll receive everything during the week (make sure your Mellow account is fully set up). Please continue posting as usual!',
  3, true, now(), 'dde5916a-89b8-4fc3-897b-dc7f0d88e20e'::uuid, 'mellow', 'paiement',
  array['where is my payment','I was not paid','payment not received','when will I receive my money','did you pay this week'],
  'bot'
where not exists (
  select 1 from public.reponses_officielles where question = 'Has this week''s payment been made? Where is my Mellow payment?'
);
