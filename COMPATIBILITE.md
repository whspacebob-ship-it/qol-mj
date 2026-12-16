# QOL MJ 1.3 — vérifications pour les 27 modules de la capture

Inventaire des installations, sans confirmation d’activation. Vérification statique ciblée des cinq dépôts cités et simulation du module. Aucun test sur le monde du MJ.

## Priorité haute

- PF2E Automated Action Tracker 0.19.0 désactivé. Aucune carte parent supplémentaire. Si le tracker est réactivé, QOL MJ suspend son Déluge pour éviter le double décompte. Les actions du tour sont à suivre à la table.
- Une ancienne copie active de Coup de main ou Déluge de coups suspend la fonction correspondante de QOL MJ. Désactiver les anciennes copies pour utiliser la suite.
- PF2e Workbench 7.4.4. La protection noAutoDamageRoll ne vise que les attaques du Déluge dont QOL MJ gère les dégâts. Vérifier une carte groupée après deux touches ordinaires sur une même cible.
- Un seul utilisateur doit résoudre une carte ou valider une période de repos. Les contrôles locaux ne constituent pas un verrou distribué. Les modules ne synchronisent pas leurs historiques respectifs.

## Selon les réglages

- PF2e Automations 1.4.5. Les règles Aid et Treat Wounds ont des déclencheurs distincts. Vérifier les effets après le jet avant de cocher un patient ou de saisir un bonus. La présence de la règle ne prouve pas qu’elle s’active depuis QOL MJ.
- PF2e HUD 2.50.0, Argon CORE 5.0.1, Argon PF2E 4.0.1, PF2e Dorako UI 4.1.9. En mode automatique, affichage compact pour Argon ou PF2e HUD. Le MJ peut imposer le mode complet. Si Toolbelt ou une macro lance déjà les Frappes du Déluge, désactiver le lancement depuis les cartes. Utiliser les outils de token. PF2e HUD possède aussi son propre outil de rappel de connaissances. Choisir un seul point de départ pour chaque question.
- PF2e Toolbelt 3.50.0. Avec Target Helper, vérifier le destinataire de la carte de dégâts avant application. Pas de retrait de PV automatique par QOL MJ.
- PF2e Flat Check 4.0.0. Tester une cible dissimulée. QOL MJ se base sur le degré fourni par la Frappe. Si un test nu séparé annule la touche, ne pas appliquer les dégâts.
- Kingdom Building, Camping & Weather 6.3.1 et Pathfinder Kingmaker 2.3.2. Si le camp fait déjà avancer le temps, ne pas avancer aussi de dix minutes dans QOL MJ.
- Carousel Combat Tracker 5.0.0 et Monk’s Combat Details 14.02. Vérifier le tour actif et la visibilité des rappels. QOL MJ ne modifie pas l’initiative.
- Automated Animations 7.0.14, PF2e Animation Macros 2.20.3, JB2A 0.9.0, PSFX 0.14.0, Sequencer 4.2.2. Vérifier le nombre d’effets visuels ou sonores quand une carte parent et deux Frappes sont publiées. Une animation répétée ne prouve pas un second retrait de PV.
- Force Client Settings 2.6.0. Les options de QOL MJ sont désormais des réglages du monde. L’ancien verrou de qol-mj.sideOnly n’est plus consulté. Vérifier le mode d’affichage côté MJ après la mise à jour.

## Aucun chevauchement direct évident dans le code de QOL MJ

libWrapper 1.13.5.1, Lock View 2.1.0, PF2e Effects Halo 8.0.0, PF2E Modifiers Matter 1.16.6, PF2e Pathmuncher 1.6.0, socketlib 1.1.4, Swipe 2.9.2 et Tokenizer 5.0.3. Vérifier les liens de dons si un personnage importé ne montre pas Déluge.

## Références du contrôle

- https://github.com/soch0601/pf2e-auto-action-tracker/tree/1b9c2808fa32b79b86d76416ace7b68b6a04677b/src
- https://github.com/xdy/xdy-pf2e-workbench/blob/34ace167c5162cf5106a22ab66935a44965ad6f4/src/module/hooks/createChatMessageHook.ts
- https://github.com/reyzor1991/pf2e-automations/tree/72d8b5f034f60b9424a18b6c66c68eca57611097/rule-groups/actions
- https://github.com/reonZ/pf2e-hud/blob/00299cc44bc06a7bde91afc7b58d642dc195e8d7/styles/persistent/_hotbar.scss
- https://github.com/reonZ/pf2e-toolbelt/tree/fe4627b9acd2033e8f1beb3848efcf6c2ee4ce14/src/tools/target-helper
