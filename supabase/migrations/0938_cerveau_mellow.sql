-- 0938 (Max, 03/12) : le cerveau de l'OS sait ce qui s'est passé le 03/12/2026 (Ruul → Mellow hors US).
-- Ce qui change dans les textes que lit le moteur FAQ (faq_moteur.chargerBase) :
--  - « Comment fonctionne Vik Studios » : trois plateformes (Upwork ; Mellow hors US ; Ruul aux US), le parcours Mellow,
--    les salons Slack de chaque plateforme ;
--  - la réponse « I have a question or a problem » pour tous : le salon de chaque plateforme ;
--  - la réponse parrainage, la consigne « vérifie avant de répondre », la consigne bonus questionnaire et la règle
--    parrainage : + Mellow ;
--  - nouveau document « Le passage à Mellow (03/12/2026) » (ce qui s'est passé, qui est concerné, la paie du lundi,
--    Mellow support) et une règle interne pour tous les bots.
-- Sauvegarde de chaque texte remplacé dans reglages 'cerveau_avant_0938' (les tables d'historique gardent aussi
-- l'ancienne version). Rejouable : un texte déjà changé n'est pas retouché.

insert into public.reglages (cle, valeur)
select 'cerveau_avant_0938', jsonb_build_object(
  'support_documents', (select jsonb_agg(jsonb_build_object('id', id, 'titre', titre, 'contenu', contenu))
                          from public.support_documents where id = 'd891dc0d-b195-41d3-a82a-d0b26fcb7cfd'),
  'reponses_officielles', (select jsonb_agg(jsonb_build_object('id', id, 'question', question, 'reponse', reponse))
                             from public.reponses_officielles
                            where id in ('f0404840-9edd-4586-a44e-a36970d40ba9', 'd728d6cb-8c94-41c4-9e7e-cae71936028f')),
  'support_consignes', (select jsonb_agg(jsonb_build_object('id', id, 'texte', texte))
                          from public.support_consignes
                         where id in ('bdd41aa0-ea20-4d5c-93f0-fa1bae51ef11', '6137b64d-b65d-4891-8815-245897d650b6')),
  'regles_bots', (select jsonb_agg(jsonb_build_object('id', id, 'regle', regle))
                    from public.regles_bots where id = 'ece43bc6-7c88-414e-a476-bde038b8ec8c'),
  'at', now())
on conflict (cle) do nothing;

-- 1. Comment fonctionne Vik Studios.
update public.support_documents
   set contenu = replace(replace(replace(replace(contenu,
     $a$Deux plateformes, jamais mélangées
- Upwork : paie par milestone chaque semaine.
- Ruul : depuis le 02/12,$a$,
     $n$Trois plateformes de paie, jamais mélangées (depuis le 03/12/2026)
- Upwork : paie par milestone chaque semaine. Inchangé.
- Mellow : TOUS les posteurs hors États-Unis qui étaient payés par Ruul sont passés sur Mellow le 03/12/2026 (problème
  grave chez notre prestataire de paie). Payés CHAQUE LUNDI via Mellow pour la semaine qui vient de finir, sans minimum ;
  l'argent arrive sur le solde Mellow et le posteur le retire sur sa carte, sans frais. Les semaines déjà faites sont
  gardées et payées sur Mellow. Un problème avec Mellow lui-même (compte, vérification, carte, numéro fiscal, code SMS,
  retrait) : Mellow support (le chat de l'appli Mellow ou support@mellow.io).
- Ruul : seulement les posteurs aux États-Unis (Mellow ne paie pas les cartes américaines). Rien ne change pour eux ;
  ne leur parle jamais de Mellow. Depuis le 02/12,$n$),
     $a$- Un posteur Ruul passe sur Upwork seulement par exception$a$,
     $n$- Un posteur Ruul (US) passe sur Upwork seulement par exception$n$),
     $a$Parcours Upwork$a$,
     $n$Parcours Mellow (hors États-Unis)
Contrat signé → compte OS → connexion, TikTok, warm-up, Slack → invitation Mellow par email (expéditeur Mellow) → il crée
son compte avec l'email déjà rempli, complète son profil (Tasks, « Complete Sign Up ») et ajoute une carte Visa ou
Mastercard de débit en EUR ou USD → payé chaque lundi. Mellow n'est pas nécessaire pour poster, seulement pour être payé.

Parcours Upwork$n$),
     $a$- #ruul-posters et #upwork-posters : le salon de sa plateforme.$a$,
     $n$- Le salon de sa plateforme : #mellow-posters (Mellow, hors US), #us-payments (Ruul, États-Unis), #upwork-posters (Upwork).$n$),
       maj_at = now()
 where id = 'd891dc0d-b195-41d3-a82a-d0b26fcb7cfd'
   and contenu not like '%Trois plateformes de paie%';

-- 2. « I have a question or a problem » (portée tous ; la version Mellow existe déjà).
update public.reponses_officielles
   set reponse = replace(reponse,
     '#ruul-posters or #upwork-posters for your platform.',
     '#upwork-posters if you''re paid on Upwork, #mellow-posters if you''re paid with Mellow, #us-payments if you''re paid with Ruul (United States).'),
       maj_at = now()
 where id = 'f0404840-9edd-4586-a44e-a36970d40ba9'
   and reponse like '%#ruul-posters or #upwork-posters%';

-- 3. Parrainage (portée tous).
update public.reponses_officielles
   set reponse = replace(reponse,
     '(on your Upwork contract, or with your next Ruul payment)',
     '(on your Upwork contract, with your next Mellow payment on Monday, or with your next Ruul payment in the United States)'),
       maj_at = now()
 where id = 'd728d6cb-8c94-41c4-9e7e-cae71936028f'
   and reponse like '%(on your Upwork contract, or with your next Ruul payment)%';

-- 4. Consignes.
update public.support_consignes
   set texte = replace(texte, 'paie, Ruul ou Upwork)', 'paie, Mellow, Ruul (US) ou Upwork)'), maj_at = now()
 where id = 'bdd41aa0-ea20-4d5c-93f0-fa1bae51ef11' and texte like '%paie, Ruul ou Upwork)%';

update public.support_consignes
   set texte = replace(texte, '(Upwork : bonus immédiat ; Ruul : avec son prochain paiement)',
                       '(Upwork : bonus immédiat ; Mellow : avec son prochain paiement Mellow du lundi ; Ruul (US) : avec son prochain paiement Ruul)'),
       maj_at = now()
 where id = '6137b64d-b65d-4891-8815-245897d650b6' and texte like '%(Upwork : bonus immédiat ; Ruul : avec son prochain paiement)%';

-- 5. Règle parrainage.
update public.regles_bots
   set regle = replace(regle, 'Parrain Ruul : avec son prochain paiement Ruul.',
                       'Parrain Mellow (hors US) : avec son prochain paiement Mellow (lundi). Parrain Ruul (US) : avec son prochain paiement Ruul.'),
       maj_at = now()
 where id = 'ece43bc6-7c88-414e-a476-bde038b8ec8c' and regle like '%Parrain Ruul : avec son prochain paiement Ruul.%';

-- 6. Le document « Le passage à Mellow (03/12/2026) » (connaissance pour répondre aux posteurs ; en anglais).
insert into public.support_documents (titre, contenu, audience, ordre)
select 'The move to Mellow (03/12/2026)', $d$What happened on December 3, 2026: we had a serious problem with our payment contractor, so payments for posters outside the United States moved from Ruul to Mellow.

Who is concerned:
- Every active poster outside the United States who was paid by Ruul is now paid by Mellow.
- Posters in the United States stay on Ruul: nothing changes for them (same rate, same payments). Never talk to them about Mellow.
- Posters paid on Upwork: nothing changes.

What it means for a Mellow poster:
- Pay: every Monday via Mellow, for the week that just ended. No minimum. The money lands on the Mellow balance and the poster withdraws it to a Visa or Mastercard debit card (EUR or USD), with no fee from Mellow.
- The weeks already done are kept and paid on Mellow once the account is ready. Weeks that are not validated are not paid.
- Rate: unchanged.
- Bonuses (referral, questionnaire, performance if eligible) are paid with the next Mellow payment on Monday.
- Setup: the invitation email comes from Mellow; create the account with the email already filled in, complete the profile, add a card. About 10 minutes. Mellow is not needed to post, only to get paid.
- Any problem with Mellow itself (account, verification, card, tax number, SMS code, withdrawal): Mellow support, the chat in the Mellow app or support@mellow.io. Anything else (posts, pay amount, a missing week): Help on the dashboard.

Slack: #mellow-posters for Mellow payments, #us-payments for Ruul (United States), #upwork-posters for Upwork, #posting-help for posts.$d$, 'tous', 5
 where not exists (select 1 from public.support_documents where titre = 'The move to Mellow (03/12/2026)');

-- 7. Une règle pour tous les bots (interne, jamais citée aux posteurs).
insert into public.regles_bots (bot, regle)
select 'tous', $r$Passage à Mellow du 03/12/2026 : la plateforme d'un posteur est celle de sa fiche (canal_paie). mellow = posteurs hors US ex-Ruul, payés chaque lundi via Mellow, semaines déjà faites gardées. ruul = posteurs US seulement, inchangé, jamais de Mellow. upwork = inchangé. Anciens posteurs Ruul inactifs non touchés. Problème avec Mellow lui-même : Mellow support (chat de l'appli ou support@mellow.io).$r$
 where not exists (select 1 from public.regles_bots where regle like 'Passage à Mellow du 03/12/2026%');
