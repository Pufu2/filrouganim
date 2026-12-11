---
titre: "BAFA en internat, en demi-pension ou en externat : que choisir ?"
court: Internat ou externat ?
description: "Internat, demi-pension, externat : ce que change la formule d'une session BAFA, pour le prix, l'ambiance et l'organisation, avec les prix médians de chaque formule."
resume: "Ce que change la formule pour le prix, l'ambiance et l'organisation."
categorie: Se former
date: 2026-11-02
mis_a_jour: 2026-12-11
faq:
  - q: "L'internat est-il obligatoire pour le BAFA ?"
    r: "Non. Le diplôme est le même quelle que soit la formule. L'internat est conseillé si vous visez les colos, mais l'externat est un choix tout aussi valable."
  - q: "Quelle formule est la moins chère ?"
    r: "L'externat, en général, puisqu'il ne comprend ni nuits ni dîners. Les prix médians par formule sont recalculés chaque nuit sur les sessions relevées par Fil Roug'Anim."
  - q: "Peut-on être mineur en internat BAFA ?"
    r: "Oui, dès 16 ans. L'organisme demande alors une autorisation des parents et applique des règles adaptées pour les stagiaires mineurs."
---

Sur chaque session BAFA, vous verrez une **formule** : internat, demi-pension ou externat. Elle change le prix, mais aussi la façon dont vous vivez la formation.

## Les trois formules

- **Internat** : vous dormez et mangez sur place pendant toute la session. C'est le plus proche de la vie en colo.
- **Demi-pension** : vous déjeunez sur place et rentrez chez vous le soir.
- **Externat** : vous venez pour la journée, repas à prévoir selon l'organisme.

## Ce que ça change pour le prix

Pour la formation générale, sur les sessions dont la formule est indiquée :

| Formule | Prix médian | Sessions |
|---|---|---|
{% for f, x in c.formules.items() if x.n %}| {{ f | majuscule }} | {{ x.med | euros }} | {{ x.n }} |
{% endfor %}

## Ce que ça change pour la formation

**L'internat** est souvent le meilleur souvenir des stagiaires : les veillées, la vie en groupe, les repas ensemble font partie de l'apprentissage. Si vous visez les colos, c'est un bon entraînement.

**L'externat** convient si vous avez des contraintes (travail, famille, budget) ou si la session est près de chez vous. On apprend autant, mais on vit moins le collectif.

**La demi-pension** est un entre-deux : le repas de midi partagé, sans les nuits.

## Comment choisir

1. Regardez d'abord **les dates** : la bonne session est celle que vous pouvez suivre en entier, sans absence.
2. Puis **la distance** : une session en externat à une heure de transport chaque jour fatigue vite.
3. Enfin **le budget**, aides comprises : [Combien coûte le BAFA ?](/blog/combien-coute-le-bafa/)

## Une journée type, selon la formule

| Heure | Internat | Externat |
|---|---|---|
| 8 h 30 | petit-déjeuner avec le groupe | arrivée, café |
| 9 h - 12 h | ateliers, jeux, mises en situation | pareil |
| 12 h - 14 h | repas et temps libre ensemble | repas sur place ou apporté |
| 14 h - 18 h | activités, préparation de projets | pareil |
| 18 h - 21 h | dîner, préparation de la veillée | retour à la maison |
| 21 h - 22 h 30 | veillée animée par les stagiaires | |

En internat, **la veillée fait partie de la formation** : vous en organisez une, vous en vivez plusieurs. C'est un entraînement direct pour la colo, où les soirées comptent autant que les journées.

## Les questions à se poser

- **Vous visez les colos d'été ?** L'internat vous met dans les conditions réelles : vie collective, rythme, fatigue, organisation des chambres.
- **Vous visez le centre de loisirs ou le périscolaire ?** L'externat suffit largement : ces accueils fonctionnent à la journée.
- **Vous n'avez jamais dormi loin de chez vous ?** L'internat peut faire peur. C'est justement une bonne façon de le découvrir, entouré, avant de partir encadrer des enfants.
- **Vous avez un emploi, des enfants, des cours ?** L'externat ou la demi-pension vous laissent vos soirées.

## Ce qu'il faut emporter en internat

Un sac de couchage ou des draps (selon l'organisme), une lampe frontale, une tenue de sport, des vêtements qui ne craignent rien, un carnet, un jeu de cartes et votre bonne humeur. Pour la veillée, un instrument ou un déguisement font toujours plaisir.

## Et le prix des repas en externat ?

En externat, vérifiez si le **repas de midi** est compris. Sur 8 jours, apporter son repas ou payer la cantine de l'organisme change le budget de quelques dizaines d'euros. Si la différence entre externat et demi-pension est faible, la demi-pension a l'avantage de partager le repas avec le groupe.

[Chercher une session près de chez vous](/se-former/sessions/)

## Sources

- [Brevet d'aptitude aux fonctions d'animateur (Bafa), Service-Public.fr](https://www.service-public.gouv.fr/particuliers/vosdroits/F21074)
- Les prix cités sont calculés chaque nuit sur les sessions publiées par les organismes et relevées par Fil Roug'Anim.
