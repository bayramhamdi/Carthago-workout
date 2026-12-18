# CARTHAGO (ex BURN THE SHIPS)

App d'entraînement personnelle de Bayram Hamdi. Lis ce fichier en entier au début de chaque session.
Le code dans `app/` est la source de vérité. Les docs dans `archive/` datent de mai/juin 2026 (v5.5) : si elles contredisent le code, le code gagne.

## Qui est l'utilisateur
- Bayram : dev, designer et seul utilisateur. Combattant BJJ / Muay-Thaï, home gym, apprenti électricien (CEFF Moutier + Willemin Électricité).
- Ton : direct, court, fraternel. Pas de préambule. Il corrige vite : prends ses corrections telles quelles.
- JAMAIS de tiret cadratin (em dash) dans la prose, les commits, les messages UI que tu ajoutes. Utilise deux-points, point, parenthèses.
- Français : formes masculines uniquement.
- Pour une vraie feature : explique ce qu'elle fait, esquisse l'UX, attends le feu vert, PUIS code. Pour un fix clair : fais-le.

## Stack
- `app/` = déploiement Netlify (dossier) : `index.html` (UI React + sync) + `program.js` (données du programme : séances, exercices, rotations, planning, nutrition) + `manifest.json` + `sw.js` + icônes. `program.js` est un script classique chargé avant celui de l'app (portée globale partagée). Les gates et le validator lisent les deux fichiers. PWA installable sur téléphone (depuis v9.0).
- React 18 inline, SANS JSX (`React.createElement` partout). Pas de bundler, pas de build step.
- Firebase 10.x (Auth Google + Firestore `users/{uid}`), région eur3. localStorage = stockage primaire, Firebase = sync.
- Design system v8 : police Sora ; tokens `--ink`, `--coal`, `--ash`, `--full` (#3ECF8E ember), `--smoke`, `--dim`.
- Site live : carthago-workout.netlify.app (ex burn-the-ships.netlify.app, renomme le 2026-10-09 ; voir section Renommage avant de toucher au domaine).

## Version
- Version actuelle : v9.0. Elle reste v9.0 jusqu'à ce que Bayram déclare une nouvelle version. Ne bumpe jamais seul : demande.

## Les 3 gates (OBLIGATOIRES avant tout deploy)
1. `tools/preship.sh app/index.html` : syntaxe (extraction du script React + `node --check`) + validator si présent.
2. `rendertest.js` : montage headless jsdom, l'app doit rendre sans écran blanc.
3. `weektest.js` : mock de Date sur les 7 jours, vérifie le bon label du jour (hero).
Nées après le hotfix écran blanc (strip à 7 cases sur un tableau de 6 labels). Si `rendertest.js` / `weektest.js` / `burn-the-ships-validator.py` manquent dans le dossier de Bayram, signale-le et propose de les reconstruire dans `tools/`. Aucun deploy sans les 3 gates au vert.
Gate 0 en plus pendant le renommage : `tools/rename-audit.sh` (zéro occurrence de l'ancien nom hors exceptions documentées).

## Règles du programme (ne jamais casser)
- Aucun exercice orphelin : chaque exercice de la librairie reste en rotation active. Pour équilibrer une séance : déplacer / tourner des exercices ou ajuster les séries, JAMAIS supprimer.
- Pas de nouvel onglet sans demander. Pas de feature supprimée sans confirmation.
- Renommer un exercice : vérifier que la vidéo correspond toujours (voir `archive/VIDEO-REFERENCE.md`, noms canoniques et vidéos mortes à ne pas réutiliser).
- Exercices prescrits par le physio (Overhead Barbell Press, Behind-Neck Pull-Ups) : ne pas retirer.
- KB Shoulder Arm Bar s'appelle comme ça (pas "Loaded Windmill").
- Vue Nutrition : ne pas modifier doses / horaires des compléments sans confirmation de Bayram.
- Ancres (ne pas bouger sans accord explicite) : `ANCHOR_DATE = new Date(2026, 3, 27)`, `FIRST_TEST = new Date(2026, 4, 2)`, BJJ semaine 1 = 27.04.2026.

## Pièges techniques connus
- Insertion dans `tier6OverridesA/B` : utiliser un splice SCOPÉ (par jour + bloc). Un remplacement par string match multiple fait avorter (multi-match abort).
- JS `getDay()` : dimanche = 0. Toute logique d'auto-avance doit le gérer (bug historique : Monday fantôme le dimanche).
- Strip 7 jours (L M M J V S D), dimanche = repos permanent. Les gates d'index ont été migrés en conséquence.
- Bouton Rest Day : un jour sauté renvoie `role: "rest"` pour que `liftsBetween` l'ignore.
- Vague d'intensité FULL / LIGHT / RECOVERY intégrée à une queue de 14 séances (depuis le 17.10.2026, ex 12), auto + override manuel. Garde de complétion via state `lastDone` (race condition corrigée).
- File de 14 : Pull, Push, Work Cap, Legs, Arms, Armor, Mobility, en A puis B. Contenu dans `tier6OverridesA/B` (clé `ARMOR` pour Armor, stub vide dans `workoutsA/B.ARMOR`). Chaque seance <= 60 min avec echauffement (trainTime). Les 147 exercices (programme + modele recovery ; Neck Rotations retire pour de bon le 26.11.2026 a la demande de Bayram, doublon de Neck Circles ; Reverse Hyper ajoute le 20.11.2026 dans Armor A/B bloc B. LOWER BACK + version legere dans Posterior Chain recovery) sont tous dans la file : ne jamais en sortir un.
- FULL : `cond` (tour 1) / `cond2` (tour 2), au moins 2 seances entre deux FULL. `cyclePos` = { [tier]: index, c[tier]: tour 0/1, q: 14 }. Fin de tour au Mark Complete = index 0 et tour suivant. Ancienne file de 12 migree par `carthagoQueue14` (au demarrage et au chargement cloud).
- Seance de la file (`qNoSkip`) : rien n'est saute. LIGHT = memes exercices, une serie de moins (plus de rotationMap, plus de finisher optionnel, plus de "power = 1 exercice"). Main lift en LIGHT : meme poids, moins de series, stop 2 reps avant l'echec, PR seulement en FULL. Mobility de la file = vraie seance Mobility A/B ; le modele `recoveryWorkouts` ne sert plus que si Bayram choisit RECOVERY a la main. Ce modele est choisi par TYPE de seance via `CARTHAGO_RECOVERY_FOR` (Pull: Posterior Chain, Push: Chest + Shoulder, Work Cap: Core + Hip, Legs: Leg + Knee, Arms: Rotator Cuff + Neck, Armor: Full Body Flow), plus par jour de semaine (avant le 19.11.2026 : Legs recevait Rotator Cuff, Push et Armor restaient en seance complete). Test : `tools/queuetest.js`.
- Set caps sur les jours Leg / Arms / Push FULL : 2 séries, avec exceptions par NOM de bloc (MAIN LIFT, T-SPINE PREP).
- Audit du 28.11.2026 (14 seances x FULL / LIGHT / RECOVERY) : libelle de ligne = SEC si track contient Seconds, MIN si Minutes, DIST si Dist ; `rotationMap` ne s'applique jamais dans un modele recovery (`skipCond` = full quand `recWo`) ; lettres de blocs sans trou (teste) ; `bodyZones` elargi (Dips, curls, rows, Reverse Hyper, RDL...) ; le temps affiche dans le hero est CALCULE par l'app (prep 1, main 2.5, finisher 1.5, autres 1.8 min par serie), `trainTime` n'est pas affiche. Scripts d'audit rejouables : cas 14 a 16 de `tools/queuetest.js`.
- Decisions du 28.11.2026 (validees par Bayram) : (1) LIGHT = une serie de moins mais jamais moins de 2 sur un bloc prevu a 3+ series (`lightSets`), donc sur Arms / Legs / Push LIGHT differe surtout par l'effort ; (2) badge DELOAD retire (`deload = false`) ; (3) bloc FOREARMS + GRIP deplace d'Armor vers la fin de Pull A/B (plus de forearms deux seances de suite apres Arms) ; (4) les anciennes variantes de `rotationMap` entrent dans le choix SWAP (`getSwapIndex`) ; (5) temps affiche = estimation x `paceFactor` (mediane duree chrono / `estMin` des 8 dernieres seances, actif des 3 seances, borne 0.8 a 1.6, mention "your pace") ; `estMin` est ecrit dans `workoutHistory` au Mark Complete.
- Mobility (depuis le 28.11.2026, demande de Bayram) : FULL par defaut dans la file (`cond` et `cond2` = full), hors regle d'espacement des FULL (qui vise les seances de force). LIGHT = une serie de moins, RECOVERY = modele Full Body Flow. Aucune seance ne doit etre identique dans deux modes : cas 21 de `tools/queuetest.js`. (Remplace la phrase plus haut "Mobility de la file = vraie seance en recovery".)
- Custom (12.12.2026, demande de Bayram) : sur le jour Custom la rangee de modes a 4 boutons, ALL / FULL / LIGHT / RECOVERY. ALL (`customGen` false, defaut) = toute la librairie des parties choisies. Un mode = seance construite par `customPlan` : FULL 6 exercices x 3 series par partie (2 de preparation puis charge), LIGHT 4 x 2, RECOVERY 6 x 1 (correction du 12.12.2026 : Bayram attend les elastiques, pas "tout ce qui est sans charge") : seulement les exercices `isRecoveryExercise` (program.js : sans charge et ni force ni pliometrie), 2/3 d'elastiques (`isBandedExercise`) d'abord puis mobilite ; en FULL / LIGHT la preparation vient de ce meme groupe et le "travail" = tout le reste (charge, tractions, sauts), un exercice de puissance en premier ; une partie qui manque d exercices sans charge emprunte aux parties voisines (table NEAR dans customPlan : Arms chez Shoulders + Stretch, Forearms et Grip entre eux + Stretch, Calves et Ankles entre eux...), mention "mobility from X" ; "very light load" seulement s il reste du charge ; total <= 60 min (moins d'exercices par partie si beaucoup de parties, minimum 2) ; les moins recents d'abord via `workoutHistory[date].customDone` (jours passes seulement, donc seance stable dans la journee) ; zones blessees ecartees ; bouton "Other session" (`customSeed`, par jour). Affichage d'une seance construite : une carte par PHASE dans l'ordre logique (`customPhase` / `CUSTOM_PHASES` dans program.js : mobilite, activation elastiques, puissance, force des grosses parties avec benchmarks d'abord, accessoires des petites parties, etirements statiques a la fin ; dans une phase, grosses parties avant petites via `CUSTOM_PART_ORDER`), chaque exercice garde l'etiquette de sa partie ; ALL reste range par partie (`customPlan.groups`). En FULL / LIGHT le benchmark de la partie (nom en MAJUSCULES : BENCH PRESS, BACK SQUAT, TRAP BAR DEADLIFT...) est toujours pris en premier dans le travail. Aucun doublon entre parties choisies, dans aucun mode (un exercice partage n'apparait que dans la premiere partie ; cas 10 du test). Partie `mobility` ajoutee a la librairie Custom (region RECOVERY, avec Stretch) : generee en fin de program.js a partir des seances Mobility A + B, sans doublon ni charge. Test : `tools/customtest.js`.
- Bouton START TIMER (chrono de tenue) : sur tout exercice dont le track CONTIENT Seconds (avant le 14.12.2026 seulement `=== "Seconds"`, donc Plate Pinch Hold "Seconds + Weight" n'en avait pas).
- Planche en dernier (regle de Bayram, 15.12.2026) : dans tout bloc CORE, les exercices `isPlankExercise` (nom qui commence par Plank) sont places a la fin, par un tri en fin de program.js (ne pas compter sur l'ordre ecrit dans les donnees) ; en Custom la planche ferme la partie Core (ALL) et sa phase (seance construite). Hip Flexor Plank n'est pas concerne.
- `xSets` (boutons +Set / -Set par exercice) persisté en localStorage.
- Depuis le 18.12.2026 (demande de Bayram) : `xSets[ek]` peut etre negatif, - SET descend jusqu a 1 serie (`nSets` = max 1, min 8), plus seulement les series ajoutees. Champs de saisie : la distance par defaut (`ex.dr`) ne s affiche que tant que le champ n a jamais ete touche (`rV`), donc il se vide ; un appui selectionne le contenu (`selAll`) pour remplacer en tapant. Cas 23 de `tools/queuetest.js`.
- Saisie des series : ligne 1 = `r` (REPS, SEC si track Seconds, DIST si track contient Dist), ligne 2 = `w` en KG seulement si track contient Weight. Avant le 26.11.2026 les carries "Dist + Weight" affichaient REPS + DIST et aucun poids.
- Toute action destructive ("clear" de l'état courant, Mark Complete) doit persister de façon SYNCHRONE (`saveLS()` direct) avant toute lecture/écriture Firebase. Jamais via une cascade de `useEffect`.
- Format des clés `workoutHistory` : `YYYY-MM-DD`. Pas de changement sans migration.
- Unites : metrique partout (m, cm, kg), jamais de pieds / pouces / livres. Tests physiques : les entrees `testHistory` sans `units: "m"` (avant le 26.11.2026) sont en pieds (carry) et pouces (broad jump), converties a l'affichage, jamais reecrites. Les carries ont `dr` = distance cible en metres.
- Chargement cloud : JAMAIS d'ecrasement aveugle. Fusion 3 voies avec la base persistee `syncBase` ({ uid, doc }, ecrite a chaque load et save reussi). Sans base (appareil neuf, autre compte) : le cloud gagne. Bug du 13.10.2026 : seance terminee + envoi non parti = seance perdue et chrono relance le lendemain. Test : `tools/staletest.js`.
- Mise a jour de l'app installee : `reg.update()` au retour (visibilitychange / focus / 30 min) ; le nouveau sw (skipWaiting + clients.claim) declenche `controllerchange` => un seul reload. Pas de reload au tout premier controle (premiere installation).
- Envoi cloud : debounce 1.5 s, mais vide immediatement a `visibilitychange: hidden` et `pagehide`.
- Chrono : `carthagoSaneTimer` l'arrete si la seance de son jour est terminee (`completedAt` >= depart) ou s'il tourne depuis plus de 6 h. Applique a l'init, au chargement cloud et en continu.
- File de seances : bouton "Set today's session" (ou "Set next session" si aujourd'hui est fait) = ecrit `cyclePos[tier]`. L'auto-avance au Mark Complete reste inchangee. Sur un jour de repos (week-end ou Rest Day), choisir une seance ecrit aussi `trainDays[YYYY-MM-DD] = true` (synchro) : `resolveQueueDay` renvoie alors une seance ce jour-la, et "Back to rest day" l'annule.
- Vue publique (non connecté) : uniquement le programme, aucune donnée perso. Ne pas casser.
- Onglets (proprietaire) : Workout, Progress, Nutrition. Onglet Schedule retire le 17.10.2026 (donnees `schedule` gardees dans program.js, plus affichees). "Progress" = id de vue interne `calendar` (calendrier + progression + backup + rappel).
- Couleurs d'intensite : une seule palette `CARTHAGO_COND_COLOR` (FULL `--full`, LIGHT `--light`, RECOVERY `--recovery`, repos `--smoke`/`--dim`) pour la bande des jours, le calendrier Progress, le choix de seance et les jours faits.

## Renommage BURN THE SHIPS -> CARTHAGO
Règle : tout ce que l'utilisateur VOIT et tout le code interne passe à Carthago. Ce qui stocke des DONNÉES ne change jamais sans migration.
- À renommer : `<title>`, logo / textes UI, `manifest.json` (`name`, `short_name`), composant principal (`BurnTheShips` -> `Carthago`), wrappers globaux (`window.btsFirebase` -> `window.carthagoFirebase`, `btsOnAuthChange` -> `carthagoOnAuthChange`), commentaires, nom de cache du service worker (nouveau nom = forcer le refresh du cache, c'est voulu), noms des outils dans `tools/`.
- Clés localStorage (préfixe `bts` ou autre) : NE PAS renommer à sec. Écrire un shim de migration au démarrage : si la nouvelle clé est vide et l'ancienne existe, copier l'ancienne vers la nouvelle. Garder la lecture de l'ancienne clé au moins une version. Sinon Bayram perd ses logs, ses xSets, son état.
- Firestore : chemin `users/{uid}` inchangé. Les noms de champs synchronisés restent identiques.
- Config Firebase (`projectId`, `authDomain`) : NE PAS toucher. Un ID de projet Firebase ne se renomme pas.
- Tagline "No Retreat" : ne pas changer sans que Bayram le décide.
- Domaine Netlify : ne pas renommer le site sans validation. Changer `the-ships.netlify.app` = nouvelle origine : localStorage vide sur le téléphone, PWA à réinstaller, ET le nouveau domaine doit être ajouté dans Firebase Console > Authentication > Authorized domains, sinon Google Sign-In casse.

## Git
- Une branche par chantier (`rename-carthago`, etc.), un commit par étape logique, message court sans em dash.
- Ne jamais commit de secrets. Les clés web Firebase ne sont pas secrètes au sens strict mais le repo reste PRIVÉ.

## Deploy
Voir "Règle de livraison" ci-dessous : c'est le seul circuit autorisé.

## Hors périmètre de ce repo
- THE CODEX (life-OS séparé). Protocoles nutrition / suppléments détaillés (vivent hors de l'app).
- Futur mode invité (Ahmed, le frère de Bayram, avec ses propres séances) : idée notée, ne pas construire sans demande.

## Règle de livraison (permanente)
Toute modification validée part en ligne dans la même session, sans attendre :
1. Travail sur une branche, les 3 gates passent (preship, rendertest, weektest).
2. Merge dans main, push sur GitHub (git@github.com:bayramhamdi/Carthago-workout.git).
3. Netlify déploie automatiquement depuis main (dossier publié : app/).
4. Le nom du cache dans sw.js change à chaque déploiement (version + hash court du commit), sinon le téléphone garde l'ancienne version.
5. Après le déploiement : vérifie l'URL live (index.html contient la bonne version, sw.js a le nouveau cache) et donne le lien du commit.
Interdit : pousser sur main si une gate échoue, ou déployer à la main en dehors de ce circuit.
Exception : renommage de domaine, changement des règles Firebase, suppression de données = go de Bayram avant.
Hook pre-push versionné dans `tools/githooks/` (activé par `git config core.hooksPath tools/githooks`) : il lance les 3 gates.
