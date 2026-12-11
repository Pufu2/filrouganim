---
titre: "Combien coûte le BAFA ? Les vrais prix, session par session"
court: Combien coûte le BAFA ?
description: "Le prix du BAFA calculé sur toutes les sessions relevées : formation générale, approfondissement, internat ou externat, et ce qui reste à payer après l'aide de la CAF."
resume: "Les prix médians de la formation générale et de l'approfondissement, recalculés chaque nuit."
categorie: Budget
date: 2026-11-06
mis_a_jour: 2026-12-11
faq:
  - q: "Combien coûte le BAFA au total ?"
    r: "Avec les prix médians relevés aujourd'hui, la formation générale coûte {{ c.fg.med | euros }} et l'approfondissement {{ c.appro.med | euros }}. Après l'aide nationale de la CAF de 200 €, il reste environ {{ ((c.fg.med or 0) + (c.appro.med or 0) - 200) | euros }} à payer, avant les aides locales."
  - q: "Le stage pratique du BAFA est-il payant ?"
    r: "Non. Le stage pratique ne coûte rien et il est souvent rémunéré, le plus souvent en contrat d'engagement éducatif, payé à la journée."
  - q: "Peut-on payer le BAFA en plusieurs fois ?"
    r: "Beaucoup d'organismes acceptent un paiement en deux ou trois fois, et certains acceptent les chèques-vacances. Demandez-le à l'organisme avant de vous inscrire."
  - q: "Le BAFA est-il finançable par le CPF ?"
    r: "Non, le BAFA n'est pas une certification professionnelle et il n'est pas éligible au compte personnel de formation. Les aides de la CAF, des mairies et des employeurs prennent le relais."
---

Le BAFA n'a pas de prix unique : chaque organisme fixe le sien, et il change avec la formule. Plutôt que des fourchettes au hasard, voici les prix **calculés sur les sessions relevées sur Fil Roug'Anim** ({{ c.total }} sessions à venir aujourd'hui).

## Les deux sessions payantes

Le BAFA compte deux sessions payantes : la **formation générale** et l'**approfondissement** (ou la qualification). Le stage pratique, au milieu, ne coûte rien et il est souvent payé.

| Session | Prix médian | Du moins cher au plus cher | Sessions relevées |
|---|---|---|---|
| Formation générale | {{ c.fg.med | euros }} | {{ c.fg.min | euros }} à {{ c.fg.max | euros }} | {{ c.fg.n }} |
| Approfondissement | {{ c.appro.med | euros }} | {{ c.appro.min | euros }} à {{ c.appro.max | euros }} | {{ c.appro.n }} |
| Qualification (surveillant de baignade…) | {{ c.qualif.med | euros }} | {{ c.qualif.min | euros }} à {{ c.qualif.max | euros }} | {{ c.qualif.n }} |

Le **prix médian** coupe les sessions en deux : la moitié coûte moins, l'autre moitié plus. Il est plus juste qu'une moyenne, que quelques sessions très chères tirent vers le haut.

## Le calcul complet

Avec les prix médians d'aujourd'hui :

- formation générale : {{ c.fg.med | euros }} ;
- approfondissement : {{ c.appro.med | euros }} ;
- aide nationale de la CAF : − 200 € ;
- **reste à payer : {{ ((c.fg.med or 0) + (c.appro.med or 0) - 200) | euros }}** environ.

L'aide de la CAF (200 €, sans condition de ressources) se demande **après la dernière session**, dans les 3 mois. Votre mairie, votre département ou un futur employeur peuvent aider en plus : tout est dans [Financer son BAFA](/se-former/financer-son-bafa/).

## Pourquoi un tel écart de prix ?

- **La formule** : l'internat (logé, nourri) coûte plus cher que l'externat. [Internat ou externat ?](/blog/bafa-internat-ou-externat/)
- **L'organisme** : associations nationales, mouvements d'éducation populaire, organismes régionaux n'ont pas les mêmes tarifs.
- **Le lieu et la saison** : une session à la montagne en février ne coûte pas comme un externat en ville en novembre.

## Payer moins cher

1. Comparez les sessions **de votre département et des départements voisins** : on peut suivre chaque session où l'on veut.
2. Regardez l'**externat** si vous pouvez rentrer le soir.
3. Demandez les **aides locales** avant de vous inscrire : certaines doivent être demandées avant la formation.

## Ce que le prix comprend (et ce qu'il ne comprend pas)

Avant de comparer deux sessions, vérifiez ce qui est inclus. Deux prix proches peuvent cacher des écarts réels.

| Poste | Souvent inclus | À vérifier |
|---|---|---|
| Les heures de formation | oui | le nombre de jours (8 pour la formation générale, 6 pour l'approfondissement) |
| Les repas | en internat et en demi-pension | en externat, le repas de midi est parfois à apporter |
| L'hébergement | en internat | chambres partagées, draps, serviettes |
| Le transport | non | le trajet jusqu'au lieu de formation, surtout en internat loin de chez vous |
| L'adhésion à l'association | parfois en plus | certains organismes demandent une adhésion de quelques euros |
| Le matériel | oui, en général | une tenue de sport, une lampe, de quoi écrire |

**Le transport** est le coût qu'on oublie le plus. Une session moins chère à 300 km peut finir plus chère qu'une session proche.

## Un budget réaliste, poste par poste

Pour un parcours complet, en partant des prix médians d'aujourd'hui :

| Étape | Coût | Ce que vous gagnez |
|---|---|---|
| Formation générale (8 jours) | {{ c.fg.med | euros }} | |
| Stage pratique (14 jours au moins) | 0 € | souvent rémunéré, en contrat d'engagement éducatif |
| Approfondissement (6 jours) | {{ c.appro.med | euros }} | |
| Aide nationale de la CAF | − 200 € | |
| **Total à prévoir** | **{{ ((c.fg.med or 0) + (c.appro.med or 0) - 200) | euros }}** | |

Si votre stage pratique est rémunéré au minimum légal, 14 jours en contrat d'engagement éducatif rapportent déjà plus de 700 € brut. Dans bien des cas, **le stage rembourse une bonne partie de la formation**. [Calculer son salaire en CEE](/outils/salaire-cee/)

## Les aides qui se cumulent

Les aides ne s'excluent pas : on peut souvent en cumuler deux ou trois.

- **La CAF, au niveau national** : 200 € sans condition de ressources, pour l'approfondissement ou la qualification.
- **La CAF de votre département** : certaines ajoutent une aide pour la formation générale, parfois selon le quotient familial. Les montants varient beaucoup d'un département à l'autre.
- **Votre mairie** : les dispositifs du type « BAFA citoyen » financent une partie de la formation contre quelques jours d'engagement dans la commune.
- **Un employeur** : une structure qui vous recrute pour l'été peut payer tout ou partie de l'approfondissement.
- **France Travail ou la Mission locale**, si vous êtes demandeur d'emploi ou accompagné : parlez-en à votre conseiller.

L'ordre compte : **les aides locales se demandent souvent avant l'inscription**, l'aide nationale de la CAF après l'approfondissement.

[Comparer les sessions et leurs prix](/se-former/sessions/bafa/)

## Sources

- [L'aide au Bafa pour accompagner les jeunes vers l'animation, caf.fr](https://www.caf.fr/allocataires/actualites/actualites-nationales/l-aide-au-bafa-pour-accompagner-les-jeunes-vers-l-animation)
- [Brevet d'aptitude aux fonctions d'animateur (Bafa), Service-Public.fr](https://www.service-public.gouv.fr/particuliers/vosdroits/F21074)
- Les prix cités sont calculés chaque nuit sur les sessions publiées par les organismes et relevées par Fil Roug'Anim.
