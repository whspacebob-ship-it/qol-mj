# QOL MJ 1.10.1 · Pathfinder 2e

[English guide](README-EN.md)

## Réglages imposés par le MJ

Une seule installation sur le serveur suffit. Après activation dans le monde, Foundry charge le module chez chaque joueur. Dans **Configurer les paramètres**, le MJ choisit les réglages du monde. Ils s’appliquent aussi aux absents à leur prochaine connexion. Accepte le rechargement des clients proposé par Foundry, notamment pour un changement d’interface. Les joueurs avec les permissions habituelles ne disposent pas de réglages locaux pour contourner ces choix.

Dans **Langue de l’interface / Interface language**, laisse **Automatique** pour suivre la langue Foundry de chaque lecteur, ou choisis **Français** ou **English** pour l’imposer à toute la table. Le choix est indépendant pour chaque module. Le mode automatique utilise le français pour les locales francophones et l’anglais pour les autres. Les noms, questions, données et dialogues natifs de PF2e gardent leur propre langue. Certains anciens messages et textes d’erreur enregistrés restent dans leur langue initiale.

Le module utilise les [paramètres de monde Foundry](https://foundryvtt.com/api/v14/classes/foundry.helpers.ClientSettings.html). [Force Client Settings](https://foundryvtt.com/packages/force-client-settings) peut rester installé pour le reste de la table. Aucun cadenas supplémentaire n’est nécessaire ici. Les anciennes préférences de navigateur sont ignorées. Les réglages du monde dont la clé est conservée restent actifs. Aucun réglage de Foundry, PF2e ou d’un autre module n’est modifié.


## Gestionnaire de compatibilité

En tant que MJ, ouvre **QOL MJ → Gestionnaire de compatibilité** depuis les outils du pion. Le tableau affiche les protections en cours, les chevauchements à vérifier et les dépendances déclarées des modules installés. **Vérifier les clients** compare la version QOL et les réglages du monde pour chaque personne connectée. Si un réglage exige un rechargement, le tableau le signale. Les clients qui ne répondent pas restent sans diagnostic.

Quand **Better Merchant** est activé dans Toolbelt, QOL suspend ses propres transactions et garde les fiches et l’historique accessibles. Une carte de Déluge explicitement lancée via une macro liée de Toolbelt ne déclenche pas les Frappes automatiques de QOL. Le bouton manuel reste disponible. Le tableau signale les protections existantes pour les versions séparées d’Aider et du Déluge et pour Automated Action Tracker. Il lit les paramètres concernés sans modifier les autres modules.

## Installation et passage depuis les modules séparés

1. Extraire le dossier qol-mj dans Data/modules. Vérifier que le fichier se trouve dans Data/modules/qol-mj/module.json.
2. Redémarrer Foundry. Entre deux rencontres, terminer les aides en attente et désactiver Coup de main (aid-assist) et Déluge de coups (monk-flurry). Les réglages, cartes et recharges des versions indépendantes ne sont pas migrés.
3. Activer QOL MJ. Dorako UI est facultatif. Les réglages du monde permettent de désactiver séparément chacun des cinq outils, de régler le DD d’Aider et les jets de dégâts automatiques.
4. Ouvrir QOL MJ via le dé à vingt faces des outils de token. En affichage automatique, Argon ou PF2e HUD masquent les boutons au-dessus des macros. Le réglage du monde **Affichage pour toute la table** permet aussi de forcer les modes compact ou complet. Les réglages du Déluge restent accessibles dans le panneau. Aucune touche à mémoriser. Une macro Script facultative peut appeler game.modules.get("qol-mj").api.open().

## Réactions

En combat, les joueurs reçoivent des suggestions pour leurs personnages et le MJ pour les PNJ sans propriétaire joueur. Le module observe les déplacements depuis une case à portée sur grille carrée et les cartes PF2e publiques compatibles. Il suggère notamment Frappe réactive, Immobilisation (Stand Still), Esquive agile, Riposte opportune, Blocage au bouclier et certaines réactions de champion. Les déclencheurs dépendent des identifiants des capacités et des informations figurant dans le chat. Une alerte ouvre le choix, elle ne suspend pas le tour. Le bouton Lire ouvre la fiche de la capacité.

Vérifier la portée, les obstacles, le type de mouvement, les déclencheurs et les ressources. Les Pas, téléportations et mouvements forcés peuvent produire une suggestion indue. La Frappe de réaction utilise la première variante sans pénalité. Un déplacement déjà terminé peut nécessiter de replacer le token. Les autres réactions sont annoncées dans le chat, leurs effets sont manuels. Le marqueur suit une réaction par tour de personnage et peut être rétabli pour les exceptions. QOL MJ lit les compteurs compatibles et les usages explicites dans le chat. Signale à la main une réaction qui ne produit aucun signal reconnu.

## Repos et récupération

Ouvrir le panneau avec le soigneur ou l’artisan, puis lancer Soigner les blessures ou Réparer via PF2e. Résoudre les jets et appliquer leurs résultats dans le chat. Le MJ peut cocher les patients traités même en cas d’échec, choisir le délai de soins et indiquer les points à récupérer pour chaque PJ de la scène. En général, une Refocalisation rend un point. Les champs sont à zéro pour éviter les doubles gains. Les PJ peuvent également mettre à jour leur propre focalisation, se coordonner avec le MJ. Valider une seule fois par tranche de dix minutes, hors combat. Le délai d’immunité est un rappel interne basé sur le temps du monde. Les soins prolongés, Médecine de guerre et les conditions des dons se vérifient à la table.

## Se souvenir

Cibler un PNJ, choisir le personnage qui pose la question et envoyer une demande privée. Le MJ ouvre la demande dans le chat ou lance directement le jet pour un personnage. PF2e fournit les DD selon le niveau, la rareté et les savoirs. Les étoiles désignent les compétences suggérées. Le MJ peut adapter le DD. Le nombre de tentatives utilise l’historique chargé pour le même couple personnage et créature. Le jet secret et le résumé sont destinés aux MJ. Le MJ communique la réponse de son choix et décide des tentatives après un échec. Le module ne génère pas de fausses informations automatiquement.

## Aider

La liste propose les pions visibles de la même alliance PF2e que le personnage qui aide. Une créature neutre est exclue. Si l’alliance change, une aide préparée ne peut plus être résolue tant que les personnages ne sont pas alliés.

Utiliser le panneau ou la poignée de main du HUD (clic droit sur le token). Choisir un allié, une compétence, une description et le DD. Les cartes sont publiques. Préparer puis Réagir au moment du jet ou passer directement à la réaction. Le début du tour de l’allié rappelle une aide préparée à son auteur. La résolution via QOL MJ marque la réaction. L’allié peut lancer une compétence ou une Frappe depuis la carte avec le modificateur de circonstance. Pour une attaque, cibler d’abord l’adversaire et choisir la variante de pénalité. Les dons, relances, jets privés et résultats spéciaux restent soumis à l’arbitrage du MJ. Fermer les cartes expirées. La protection contre la réutilisation dépend du chat chargé. Éviter les clics simultanés du MJ et du joueur.

## Déluge de coups

Pour arbitrer une exception, le MJ sélectionne le pion et ouvre **QOL MJ → Déluge de coups**. Si le Déluge a déjà été utilisé, si le personnage est en recharge ou si ce n’est pas son tour, le bouton **Forcer les deux Frappes (MJ)** permet de choisir les Frappes et la pénalité. Une recharge déjà en cours garde son échéance. Les cartes automatiques laissent le MJ lancer cette dérogation depuis un bouton. Dans **Réactions**, le bouton **Forcer (MJ)** permet aussi d’utiliser une réaction déjà comptée.

Le joueur cible un ou deux adversaires. Sur sa fiche PF2e, dans les actions, il clique sur **2 Frappes** à côté du Déluge. Le menu QOL MJ fonctionne aussi. Si plusieurs Frappes sont possibles, il choisit la première, la seconde et le nombre d’attaques déjà faites. Le système effectue deux jets avec les paliers successifs de pénalité. Un avertissement indique une cible absente, le mauvais tour ou un pouvoir indisponible.

Le réglage **Déluge depuis le HUD ou une carte d’action** est activé par défaut. Une carte publique de la capacité émise par le joueur depuis un HUD ou une macro déclenche les Frappes si une cible est déjà désignée. La bulle de partage de la ligne d’action sur la fiche publie une carte avec un bouton. Elle ne lance pas les dés à elle seule. Si un autre module fournit déjà une macro qui réalise les Frappes, désactive le lancement automatique depuis les cartes. Une macro personnalisée qui ne publie aucune carte compatible nécessite le bouton de la fiche ou le menu QOL MJ. Ne relance pas le Déluge après une première Frappe interrompue sans vérifier le chat.

Le bouton direct utilise le personnage attribué au joueur. Le MJ sélectionne le token du moine. Le menu QOL MJ conserve ce même comportement pour Déluge. Le personnage doit avoir la capacité de classe du moine, le don Monk’s Flurry ou un don d’archétype lié à l’action dans PF2e. La dédicace seule ne suffit pas. Cibler un ou deux ennemis puis lancer le Déluge. Les réglages permettent de choisir les deux Frappes à mains nues et la pénalité initiale. Le compteur utilise les attaques reçues dans le chat ce tour, vérifier après rechargement. Le module mémorise les choix de Frappes pour la session.

Les dégâts ordinaires sont regroupés par type pour deux réussites sur une même cible. Appliquer une seule fois. Les dégâts complexes, résistances conditionnelles, relances, dons annexes et PV restent à vérifier par le MJ. Le don d’archétype Monk’s Flurry utilise la recharge de 1d4 rounds en combat. La classe de moine conserve une utilisation par tour. Les fioritures concurrentes et les coûts d’actions restent à gérer manuellement.

## Vérification avant la partie

Conçu pour Foundry 13 et 14 avec PF2e. Tests en simulation Chromium. Faire une répétition sur une scène de test avec un MJ et un joueur avant la première utilisation. Éviter les automatismes redondants des autres modules.

## Pour les utilisateurs des versions 1.1 et 1.2

Remplacer le dossier qol-mj hors partie et redémarrer Foundry. Garder Automated Action Tracker désactivé. Le suivi local des réactions est activé par défaut, mais une préférence enregistrée en 1.1 est conservée. Vérifier le réglage Suivre une réaction par tour. Aucune modification des autres modules.

Un effet PF2e Aider actif bloque le jet aidé de la carte pour éviter le cumul. Utiliser alors la fiche et clôturer la carte. Une immunité PF2e active rend indisponible la case de rappel du patient. Si le temps ou les points de focalisation ont changé entre l’ouverture et la validation, rouvrir le panneau.

Le fichier COMPATIBILITE.md décrit les protections et les limites.

Le jet de Se souvenir lancé par le MJ suit son mode de dés et reste réservé aux MJ. Les Frappes et tests natifs de PF2e suivent le mode de la personne qui les lance.

## Vol

Un PJ ou PNJ contrôlé avec une vitesse de vol active reçoit le bouton **Vol** dans son HUD. **Décoller** mémorise le point de départ et règle l’élévation native du pion. **Atterrir** revient à l’altitude de départ. Le repère animé respecte le réglage de réduction des animations du navigateur.

Lance les attaques depuis la fiche PF2e. Si une attaque ciblée est publiée dans le chat et que les pions sont à des altitudes différentes, QOL MJ affiche un avertissement sur le client qui a lancé le jet. PF2e gère le jet, la distance, la portée et ses modificateurs.


## Synchronisation des réactions

- **Toolbelt et Workbench**. QOL MJ détecte les usages de réaction explicitement marqués par Toolbelt et les jets PF2e de réaction, y compris quand ils proviennent de Workbench. La publication d’une simple description ne dépense pas la réaction. Ces modules ne fournissent pas de compteur de réactions à modifier.
- **PF2E Automated Action Tracker**. Lorsque le module est actif, QOL MJ lit le journal du combattant. Une réaction réalisée dans QOL MJ est signalée dans son message de chat pour que le Tracker la comptabilise. Rétablis une réaction décomptée par le Tracker depuis son interface.
- **Argon PF2e**. Si le HUD est ouvert sur le personnage, QOL MJ lit le compteur affiché et met à jour ce compteur quand le personnage utilise une réaction depuis QOL MJ. QOL MJ conserve son suivi local pour les usages distincts du HUD.

### Boutiques

Le MJ crée un marchand dans **Actions rapides → Boutiques** et configure son stock sur sa fiche PF2e. Dans la boutique, il sélectionne le personnage et règle séparément ses prix d’achat et de revente entre 0 et 200 %. À 100 %, le prix de la fiche s’applique. Le total est arrondi au cuivre inférieur.

Les achats et ventes sont exécutés automatiquement par le client du MJ connecté. La fenêtre affiche les dernières transactions visibles, avec le personnage, la quantité, le total et le résultat. Toute la table peut aussi lire le reçu dans le chat public. Si le prix a changé depuis l’affichage, le joueur peut revoir le nouveau total avant de cliquer de nouveau.

### Hexploration

Sur une carte à grille hexagonale, le MJ ouvre **Actions rapides → Hexploration**, choisit le pion du groupe et règle les minutes par hexagone. La durée proposée est de 480 minutes. Adapte-la à la vitesse du groupe et au terrain. Les déplacements à la souris ou au clavier hors combat font avancer l’horloge de Foundry pour chaque hexagone parcouru. Les réglages sont enregistrés par scène.

Si tu utilises aussi le module Kingdom Building, Camping & Weather, le bouton manuel **+1 activité d’hexploration** avance également l’horloge. Réserve-le aux activités qui ne sont pas déjà comptées par le déplacement.

### Baguettes

Sur la fiche, utilise le bouton ajouté à côté de la baguette, ou ouvre **Actions rapides → Baguettes**. Le lancer normal consomme la charge via PF2e. À zéro charge, **Surcharger** lance le sort puis un jet nu DD 10 avec le réglage de dés Foundry de la personne qui lance. En cas de réussite, la baguette est brisée et peut être réparée. Si ses PV n’étaient pas renseignés, QOL MJ applique les valeurs d’une baguette en bois mince. En cas d’échec, elle est retirée de l’inventaire et le résultat est annoncé dans le chat.

Une seconde surcharge le même jour en jeu détruit la baguette sans lancer le sort, même après réparation. Le repos natif recharge les baguettes. Si le jet est interrompu, utilise **Reprendre la surcharge**. Sépare les baguettes empilées pour que chaque objet conserve son propre suivi.

### Temps libre

Dans **Actions rapides → Temps libre**, le MJ crée un apprentissage ou un réentraînement. Les propriétaires des personnages peuvent lire le suivi et ses cartes privées. Pour comptabiliser plusieurs activités en parallèle, coche une activité par personnage, indique les heures ou jours écoulés et choisis si Foundry doit avancer l’horloge. Décoche l’option si le temps a déjà été compté ailleurs.

- **Apprendre un sort**. Indique l’UUID du sort, le grimoire ou répertoire, le DD et confirme l’accès à la source. Le module propose le coût et une heure par rang. Quand l’étude est terminée, le MJ lance le jet PF2e dans le tableau. Le module déduit les matériaux selon le degré et ajoute le sort en cas de réussite. Après un échec, il attend un gain de niveau pour le même sort.
- **Réentraîner un don**. Le MJ vérifie les prérequis au niveau d’origine et saisit les frais éventuels. Après sept jours, valide l’activité pour appliquer les frais. Remplace ensuite le don sur la fiche, avec **PF2e Toolbelt → Retrain Feats Button** ou manuellement, puis confirme le remplacement dans le tableau.
- **Artisanat en parallèle**. Avec Crafting QOL 1.1.0 ou ultérieur actif, les projets de fabrication figurent également dans ce tableau. Si un projet de fabrication est coché, sélectionne des jours entiers. L’horloge avance une fois pour toute la sélection.

## Licence

Le code original et la documentation du module sont sous [GNU General Public License version 3 uniquement](LICENSE) (GPL-3.0-only).

### Blocage sur une carte gérée par Zone MJ

Avec **Zone MJ 1.4.0**, une carte de dégâts de bombe prise en charge par Zone MJ peut proposer **Annoncer dans Zone MJ** à la cible principale qui peut bloquer l’attaque physique. La réaction passe dans le suivi du MJ. Le MJ valide le blocage et applique les dégâts une fois depuis le suivi. Pour les jets ciblés habituels, QOL MJ conserve son fonctionnement direct.
