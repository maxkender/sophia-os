-- 03/12 (Max) : la Turquie sur Mellow (carte, pas de compte bancaire local ; TCKN + VKN) et « problème de compte Ruul
-- ou Mellow : leur support ». Ajouts seulement : le document « The move to Mellow » est complété, une règle bots ajoutée.
update public.support_documents
   set contenu = contenu || $d$

Turkey (and any country missing from Mellow's "Linking a bank account" list): that list only shows countries where Mellow pays into a local bank account. Turkey is not in it, and that's normal. Turkish posters add a Visa or Mastercard debit card instead (Finances tab, card), or a EUR IBAN (SEPA) from Wise or Revolut, or USDT. Mellow has already paid out to Turkish cards. In Turkey, Mellow asks for two numbers: the T.C. Kimlik No (11 digits) and the Vergi Kimlik Numarası (VKN, 10 digits, found on ivd.gib.gov.tr), plus an identity and address check.

Problems with a Ruul or Mellow account (delete a Ruul account, an old Ruul payout, a verification, a card, a withdrawal): only their support can act on their accounts. Ruul: the help chat in the Ruul app (app.ruul.io). Mellow: the chat in the Mellow app or support@mellow.io.$d$
 where titre = 'The move to Mellow (03/12/2026)' and contenu not like '%Linking a bank account%';

insert into public.regles_bots (bot, regle)
select 'tous', $r$Mellow et Turquie (03/12) : la liste « Linking a bank account » de Mellow ne contient pas la Turquie, c'est normal. Un posteur turc ajoute une carte Visa ou Mastercard (onglet Finances), ou un IBAN EUR (SEPA) Wise/Revolut, ou USDT. Mellow demande en Turquie le T.C. Kimlik No (11 chiffres) ET la VKN (10 chiffres, ivd.gib.gov.tr), plus la vérification identité et adresse.$r$
 where not exists (select 1 from public.regles_bots where regle like 'Mellow et Turquie (03/12)%');

insert into public.regles_bots (bot, regle)
select 'tous', $r$Comptes Ruul et Mellow (03/12) : tout problème de compte Ruul (supprimer le compte, ancien paiement, vérification) va au support Ruul (chat d'aide dans app.ruul.io) ; tout problème de compte Mellow va au support Mellow (chat de l'appli ou support@mellow.io). On ne peut rien changer dans leurs comptes.$r$
 where not exists (select 1 from public.regles_bots where regle like 'Comptes Ruul et Mellow (03/12)%');
