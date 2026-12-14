# Le réseau des structures et des familles

*Analyse et plan du 12 décembre 2026, à partir des chiffres de la base (Supabase), de Stripe et de l'audience.*

## 1. Le constat

| Côté | Ce qui marche | Ce qui bloque |
|---|---|---|
| Jeunes (formation, stage, job) | ~5 300 visiteurs par mois (ChatGPT 1 674, Google 1 295), 2 342 clics vers les organismes, 19 profils, 18 demandes | Les demandes n'arrivaient nulle part |
| Structures | Pages, offre gratuite, séjours, demandes : tout existe | 1 structure (gratuite), 0 offre, 0 paiement ; prospection par e-mail sous 1 % de réponses |
| Familles | Guides, aides, calculateur Pass Colo, « Décrire mon besoin » | 615 pages qui disent « pas encore de structure » ; 1 besoin, 2 comptes |

**La cause principale** : les demandes des candidats ne partaient que chez les structures **abonnées**. Sans abonnée,
aucune demande n'arrivait, et une structure gratuite ne recevait rien qui lui donne envie de payer. Et la seule porte
d'entrée d'une structure était « créer un compte + SIRET », trop haute pour un premier contact.

**Ce qui a fait marcher le côté jeunes** : des données publiques (les sessions des organismes) qui rendent les pages
utiles dès le premier jour. Pas d'équivalent ouvert pour les séjours et les accueils de loisirs (vérifié : pas de liste
nationale ouverte des accueils collectifs de mineurs ; le catalogue Pass Colo n'est pas exploitable) : il faut donc
**partir de la demande** (jeunes et familles) pour faire venir l'offre (structures).

## 2. Ce qui est fait (v61, supabase/migrations/v61_reseau_structures.sql)

1. **Les demandes des candidats suivent la règle des familles** (décision de Pufu2) : une structure vérifiée, même
   gratuite, reçoit automatiquement la première demande de son secteur en entier ; les suivantes lui sont signalées par
   e-mail (prénom, poste, ville, période), et s'ouvrent avec le Pass ou l'abonnement.
2. **La veille sans compte** (`/recruter/veille/`, et sur `/recruter/` et chaque page « Recruter des animateurs » d'un
   département) : une adresse e-mail suffit ; chaque semaine, **des chiffres seulement** (décision de Pufu2 : la promesse
   faite aux candidats est tenue). Le bouton de chaque e-mail mène à la création de la page.
3. **Les chiffres du secteur en direct** sur ces pages (`compteurs_secteur`) : demandes de stage, d'animateurs,
   profils, familles. Rien de personnel.
4. Les pages parents sans structure proposent aux structures du coin de recevoir les demandes des familles.

## 3. La boucle

Jeunes et familles déposent une demande → la structure du secteur la voit (chiffres, veille, e-mail d'aperçu) → elle
crée sa page et reçoit la première en entier → elle passe au Pass pour lire les suivantes → les candidats ont des
réponses, en parlent, reviennent.

## 4. La suite (par ordre d'intérêt)

1. **La prospection** propose d'abord la veille (« recevez les chiffres de votre secteur ») : un oui beaucoup plus
   facile qu'« inscrivez-vous ». Lien suivi : `/recruter/veille/?utm_source=prospection&utm_campaign=<lot>`.
2. **Les organismes de formation** (en cours, conversation prospection) : ils ont besoin de lieux de stage pour leurs
   stagiaires ; Fil Roug'Anim est le pont. Leur proposer de diffuser `/trouver-un-poste/demande/` à leurs stagiaires.
3. **Le kit partenaires** (à faire) : une page pour les organismes, les Info Jeunes (~1 100 structures, 70 % municipales)
   et les mairies, avec des liens suivis et un encart à poser sur leur site.
4. **Les chiffres de l'admin** : suivre inscrits à la veille, structures créées depuis la veille (provenance « veille »),
   demandes offertes et Pass pris.

**État au 14 décembre 2026** : les quatre points sont faits (veille proposée par la prospection, organismes
contactés, kit `/relayer/`, onglet « Réseau » de l'admin). S'y ajoutent, côté jeunes : partage du profil, lecture du
CV, carnet de stage, annonce aux 20 animateurs ; côté structures abonnées : l'alerte des nouveaux profils.

## 5. La méthode pour la suite (décidée le 14 décembre 2026)

Constat de Pufu2 : les dernières propositions étaient inventées au fil de l'eau, et portaient surtout sur le côté
jeunes, qui marchait déjà. Désormais :

1. **Un seul chiffre qui compte : les structures vérifiées, puis abonnées (ou au Pass).** Le reste sert ce chiffre ou
   attend.
2. **Chaque proposition dit quelle étape de la boucle (section 3) elle débloque, et quel chiffre elle doit faire
   bouger.** Sinon, elle n'est pas proposée.
3. **On mesure avant de construire** : pas de nouvelle fonction tant qu'on ne sait pas à quelle étape les structures
   s'arrêtent. Une seule action à la fois, sur l'étape qui casse.
4. **Ce fichier est la seule trame** : ce qui est fait, les chiffres, la suite. Il est mis à jour après chaque
   chantier, et on ne propose rien qui n'y soit pas.

Le parcours d'une structure, étape par étape (les chiffres à suivre) :

| Étape | Où on le lit |
|---|---|
| 1. Contactée (prospection, kit, veille) | `admin_prospects`, liens `utm_source` |
| 2. Intéressée : clique, répond ou s'inscrit à la veille | audience (campagnes), `admin_prospects.statut`, `veille_structures` |
| 3. Crée sa page | `structures`, `evenements_admin` (type « structure ») |
| 4. Vérifiée, reçoit sa première demande offerte | `structures.verifiee`, `demande_offerte` |
| 5. Prend le Pass ou l'abonnement | `structures.abonnement_fin`, Stripe |

## 6. Diagnostic du 14 décembre 2026

| Étape | Chiffre | Lecture |
|---|---|---|
| 1. Contactées | **1 268** (dont 732 via l'annuaire officiel des mairies) ; 505 en Île-de-France, 763 ailleurs | beaucoup de volume |
| 2. Intéressées | **15 réponses utiles** (12 réponses, 2 intéressées, 1 cliente) et 21 refus, soit **1,2 %** ; même taux en Île-de-France et ailleurs. Clics des campagnes : une dizaine à peine (« mairies » 4). Veille : 0 inscrit (ouverte le 12/12, trop tôt) | **c'est ici que ça casse** |
| 3. Page créée | 2 vraies structures en un mois (Les Juliennes, et une autre créée le 27/11 qui n'est plus dans la base) ; les 8 autres sont des tests | trop peu pour juger |
| 4. Vérifiée, demande offerte | 1 (Les Juliennes, demande offerte le 13/12) | trop tôt |
| 5. Pass ou abonnement | 0 | personne n'arrive encore à cette étape |

Côté demande, de quoi convaincre : 18 demandes de candidats dans 15 départements (11 en Île-de-France), 21 profils
(13 en Île-de-France), environ 5 300 visiteurs par mois.

**Ce qui casse : le passage de « contactée » à « intéressée ».** Le volume est là, la réponse non. Le taux ne dépend
pas de la région : la cause est donc plutôt **qui on contacte** et **ce qu'on lui propose** que l'endroit. Indices :
près de 6 contacts sur 10 sont l'adresse générale d'une mairie, pas la personne qui recrute (service enfance-jeunesse,
direction d'accueil de loisirs) ; une réponse (Lagord, 14/12) dit que la mairie ne fait que le périscolaire et transmet
à **l'association qui organise les accueils de loisirs**. Beaucoup d'accueils sont gérés par des associations ou des
fédérations, pas par la mairie.

**Ce que disent les réponses** (résumé de la session prospection, 14/12) :
- qui répond : surtout l'accueil ou le secrétariat de la mairie, qui transfère ou dit stop ; un responsable
  enfance-jeunesse 3 ou 4 fois, une direction d'accueil de loisirs une fois ; aucune fédération ni centre social ;
- ce qu'ils disent : 5 « transmis au service concerné » sans suite ; 4 renvois vers un prestataire ou l'association
  qui gère les accueils (IFAC, association locale, communes voisines) ; Paris recrute seulement par son portail ;
  1 accueil : « les animateurs doivent nous écrire directement » ; refus surtout sans motif, sinon « équipe au
  complet » ou « pas de budget » ;
- ce qui marche : l'angle « un animateur précis de votre département » fait réagir (surtout à la relance J+7), mais
  au secrétariat il produit un renvoi ou un « pas de besoin ».

Conclusion : le diagnostic se confirme, **l'adresse générale de la mairie mène au secrétariat**. Les bons
interlocuteurs sont les **services enfance-jeunesse** et les **associations ou prestataires qui gèrent les accueils**.
Paris (Ville) est à retirer de la cible.

**Action décidée (validée par Pufu2 le 14/12, transmise à la session prospection)** : sur l'étape 2, changer la cible
plutôt que le volume, et changer le sujet.
- **Cible** : la personne qui gère les accueils (service enfance-jeunesse ou périscolaire, direction d'accueil de
  loisirs) et les associations ou prestataires gestionnaires, plutôt que l'adresse générale de la mairie ; sans la
  Ville de Paris ; en commençant par l'Île-de-France (93, 75, 78), où sont déjà les demandes et les profils.
- **Sujet (décision de Pufu2)** : **la publication des séjours et du périscolaire / des accueils de loisirs**
  (`/recruter/sejours/`, `/enfants/`) : publier gratuitement, être trouvé par les familles du secteur, recevoir leurs
  demandes. Le recrutement et la veille viennent ensuite.
- **Chiffres à faire bouger** : le taux de réponses utiles (1,2 % aujourd'hui), puis les séjours ou accueils publiés
  et les pages créées. Bilan le 4 janvier 2027.
- **Mise en œuvre (session prospection, 14/12, après validation du texte et du lot par Pufu2)** : fin des envois
  automatiques aux adresses générales des mairies ; adresses enfance-jeunesse ou périscolaire, directions d'accueil,
  associations gestionnaires et « associations des ACM » signalées ; Ville de Paris exclue. Nouveau premier message
  sur la publication gratuite des accueils (périscolaire, mercredis, vacances) et des séjours, avec `/recruter/sejours/`
  et `/enfants/`, les animateurs en une ligne. Lots : 93, 75 hors Ville, 78, puis le reste de l'Île-de-France,
  environ 25 par jour, plus les fédérations.
  **En place le 14/12** (validé par Pufu2 dans la session prospection, commit c3a727c) : objet « Vos accueils et
  séjours, visibles par les familles <du département> » ; mairies automatiques arrêtées ; premier lot le 15/12.
