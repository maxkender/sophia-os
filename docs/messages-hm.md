# Messages aux HM : date de début des nouvelles recrues

Règle (réglage `cohorte_jour_limite` = 6, fonction `public.cohorte_lundi_de`) :

- une offre acceptée **jusqu'au samedi 23 h 59 (heure de Paris)** démarre le **lundi suivant** ;
- une offre acceptée le dimanche démarre le lundi d'après (J+8).

Ne jamais écrire « Wednesday » dans un message aux HM : c'était une erreur du modèle de message du 10/12,
corrigée par Max auprès des HM le jour même. Le mercredi ne concerne que la pop-up du 2ᵉ compte (Yes / No).

Avant d'écrire une date à une HM, la vérifier :

```sql
select public.cohorte_lundi_de(current_date);
```

Modèle (anglais) :

> Offers accepted by Saturday {date} (11:59 pm Paris time) start on Monday {lundi}.
> Offers accepted after that start the following Monday.
