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
