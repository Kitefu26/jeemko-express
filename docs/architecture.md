## Backend

- Node.js 24 LTS
- NestJS 12
- TypeScript
- ESM / NodeNext
- PostgreSQL
- TypeORM
- `synchronize: false`

## Authentification OTP backend — Phase 1

- Les endpoints `POST /auth/otp/request`, `POST /auth/otp/verify` et `POST /auth/otp/complete-registration` fournissent le parcours téléphone + OTP. L'application Flutter utilise désormais ce parcours ; les endpoints historiques `/auth/register` et `/auth/login` restent compatibles côté backend.
- Un challenge contient un code aléatoire de six chiffres valable cinq minutes, au plus cinq tentatives, et un délai de renvoi de 60 secondes. Le code est stocké uniquement sous forme de HMAC-SHA-256 avec `OTP_HASH_SECRET`, lié à l'identifiant du challenge et au téléphone.
- Les demandes sont limitées à cinq par téléphone et vingt par empreinte HMAC d'adresse IP sur quinze minutes. Les limites répondent `429` sans indiquer si le compte existe.
- Un CLIENT ou DRIVER existant et `ACTIVE` reçoit la session JWT/refresh habituelle. Les comptes `SUSPENDED` ou `DISABLED` sont refusés ; un ADMIN reste exclusivement authentifié par mot de passe.
- Un téléphone inconnu reçoit après vérification un JWT d'inscription dédié de dix minutes, signé avec `OTP_REGISTRATION_TOKEN_SECRET`. La finalisation crée toujours un CLIENT `ACTIVE`, avec `password_hash = NULL` et `phone_verified_at` renseigné ; le téléphone provient uniquement du token.
- `auth_otp_challenges` conserve les challenges, compteurs et empreintes HMAC. La migration `database/migrations/20261003_add_otp_authentication.sql` adapte une base existante ; `database/init.sql` reste la référence des nouvelles installations.
- Orange SMS Sénégal est le provider commercial prévu pour la production. Le provider local ne révèle pas le code et refuse de démarrer sous `NODE_ENV=production` ; les tests remplacent explicitement la livraison par un fake contrôlé.

## Livraison OTP — Orange SMS

- `OtpDeliveryProvider` isole l'authentification du fournisseur SMS. `OTP_DELIVERY_PROVIDER=orange` sélectionne `OrangeSmsOtpProvider` en production ; `development` conserve le provider local hors production et les tests injectent un fake.
- Le provider Orange utilise OAuth 2.0 client credentials via `/oauth/v3/token`, réutilise le token jusqu'à son expiration et le renouvelle après une réponse `401`. L'envoi utilise `/smsmessaging/v1/outbound/{senderAddress}/requests`.
- La configuration repose sur `ORANGE_SMS_CLIENT_ID`, `ORANGE_SMS_CLIENT_SECRET`, `ORANGE_SMS_SENDER_ADDRESS` et `ORANGE_SMS_SENDER_NAME`. Aucune valeur secrète n'est versionnée et aucun code OTP, secret client ou access token Orange n'est journalisé.
- La conversion vers le format international sénégalais est limitée à l'appel Orange et ne modifie jamais `users.phone`. Les erreurs fournisseur sont classées côté backend puis exposées par `/auth/otp/request` sous une erreur générique, sans information permettant l'énumération des comptes.
- Le passage en production nécessite la validation de l'application Orange, un bundle SMS actif et la validation/whitelist du sender name par Orange Sénégal.

## Authentification OTP mobile — Phase 2

- Le parcours Flutter normal est désormais `Welcome → téléphone → OTP`. Les anciens écrans et appels téléphone/mot de passe ont été supprimés du mobile ; l'authentification password reste disponible uniquement côté backend pour la compatibilité et les futurs besoins Admin.
- Une vérification OTP d'un CLIENT ou DRIVER existant réutilise la session JWT/refresh, le stockage sécurisé, la restauration `/auth/me`, le refresh single-flight et le logout existants. Un ADMIN inattendu reste dirigé vers la protection mobile dédiée.
- Un téléphone inconnu passe par `/auth/complete-profile` avec prénom, nom et email facultatif. Le backend reste seul responsable de créer le rôle CLIENT et Flutter ne propose aucun choix de rôle.
- Le `registrationToken` reste uniquement dans l'état Riverpod du flow et n'est jamais persisté. Une interruption avant la finalisation impose une nouvelle vérification OTP.
- Le countdown de renvoi utilise `resendAfterSeconds`. Flutter ne connaît ni Orange SMS, ni ses credentials, ni son OAuth : toute livraison SMS reste une responsabilité backend.

## Maquette UI/UX

- Une maquette web statique et navigable est disponible dans `apps/mockup`.
- Elle couvre les parcours Client et Livreur sur mobile ainsi que l'administration sur desktop.
- Elle utilise uniquement des données fictives et ne se connecte ni au backend, ni à PostgreSQL, ni à Redis, ni au WebSocket.
- Cette maquette sert à valider le design et les parcours avant l'implémentation Flutter ; elle n'est pas l'application mobile finale.
- Le design system associé est documenté dans `docs/design/design-system.md`.

## Application mobile Flutter — Authentification Phase 2

- Le projet Flutter commun aux rôles `CLIENT` et `DRIVER` est situé dans `apps/mobile` ; le rôle `ADMIN` reste destiné à `apps/admin`.
- L'architecture est organisée par fonctionnalité, avec des fondations partagées dans `lib/app` et `lib/core`.
- `flutter_riverpod` est l'unique solution de gestion d'état et `go_router` centralise la navigation.
- Le design system Flutter traduit les couleurs, la typographie, les espacements, les rayons et les composants de base validés dans `docs/design/design-system.md`.
- `Dio` fournit un client HTTP centralisé. `API_BASE_URL` est fourni par `--dart-define` et utilise `http://10.0.2.2:3000` comme valeur de développement pour l'émulateur Android.
- Les access et refresh tokens sont stockés avec `flutter_secure_storage` derrière une abstraction testable ; aucun JWT n'est stocké dans `SharedPreferences`.
- Welcome et les écrans téléphone, OTP et finalisation du profil sont connectés au backend réel. Le code des écrans password historiques a été retiré de l'application mobile.
- L'application restaure la session avec `/auth/me`, sans utiliser le JWT comme profil utilisateur.
- Dio ajoute le Bearer aux requêtes protégées et effectue un refresh single-flight : plusieurs `401` simultanés déclenchent une seule rotation, puis chaque requête est rejouée au maximum une fois.
- Un refresh échoué nettoie la session locale. Le logout tente la révocation backend et nettoie toujours les tokens locaux, même si le serveur est inaccessible.
- `go_router` protège les routes par rôle : `CLIENT` utilise le shell Client, `DRIVER` le shell Livreur et `ADMIN` est renvoyé vers l'administration web.
- Les routes `/dev/client` et `/dev/driver` n'existent que dans les builds de développement et ne peuvent pas contourner l'authentification en production.
- Les shells Client et Livreur exposent chacun quatre destinations avec des contenus structurants temporaires.
- Aucune intégration Flutter Deliveries, Zones, Pricing, Notifications métier, GPS, Socket.IO, Maps ou push mobile n'est active dans cette phase.
- Les éléments exclusivement visuels de la maquette — carte fictive, ETA fictif, simulation de livraison et statistiques Admin — ne sont pas portés comme fonctionnalités mobiles.

## Administration Next.js — Phase 1

- `apps/admin` utilise Next.js App Router, React, TypeScript et Tailwind CSS avec les tokens visuels Jeem'ko centralisés.
- `/login` conserve l'authentification téléphone/mot de passe du backend. Seul un utilisateur `ADMIN` et `ACTIVE`, confirmé par `/auth/me`, peut accéder à `/admin`.
- Les tokens retournés par le backend sont isolés derrière des Route Handlers Next.js et stockés dans des cookies `HttpOnly`, `SameSite=Lax` et `Secure` en production. Aucun JWT n'est exposé au JavaScript navigateur ou à `localStorage`.
- Le client Auth centralise le Bearer backend, la rotation du refresh token en single-flight, le rejeu unique de `/auth/me` et le nettoyage local après échec ou logout.
- Le layout protégé fournit la sidebar Dashboard, Livraisons et Livreurs. Les deux derniers modules restent des placeholders et le dashboard n'affiche aucune statistique métier fictive.

## Administration Next.js — Phase 2

- Le dashboard et la page `/admin/deliveries` consomment le contrat réel `GET /admin/deliveries`, via un Route Handler BFF qui conserve les JWT en cookies `HttpOnly` et réutilise la rotation single-flight existante.
- Les filtres de statut sont exécutés par le backend avec `GET /admin/deliveries?status=...`; la recherche textuelle reste locale aux résultats chargés.
- Aucun endpoint Admin de détail n'existe à cette phase : le panneau de détail utilise uniquement l'entité sélectionnée dans la liste, sans inventer de relation client, localité ou livreur.
- Les statistiques sont calculées depuis les livraisons réelles : total, `PENDING`, `DELIVERED`, et « En cours » pour `ASSIGNED`, `ACCEPTED`, `PICKED_UP` et `IN_TRANSIT`.
- Les prix affichés sont les snapshots `deliveries.price`, formatés en XOF sans recalcul. La page Livreurs reste un placeholder jusqu'à la Phase 3.

## Administration Next.js — Phase 3

- `/admin/drivers` expose les profils réellement retournés par `GET /admin/drivers/available`, avec les états loading, empty, error/retry et une actualisation manuelle.
- Depuis `/admin/deliveries`, seules les livraisons `PENDING` ou `CONFIRMED` proposent l’affectation d’un livreur. Le BFF transmet `PATCH /admin/deliveries/:deliveryId/assign` sans exposer les JWT au JavaScript navigateur et réutilise la rotation refresh single-flight.
- Après une affectation réussie, les livraisons et les livreurs disponibles sont rechargés. Un conflit `409` déclenche le même rafraîchissement, affiche une erreur claire et n’est jamais rejoué automatiquement.
- L’affectation passe la livraison à `ASSIGNED` avec `driverId` et `assignedAt`. Le backend conserve actuellement le livreur `AVAILABLE` jusqu’à son acceptation ; l’interface Admin ne force donc aucun état `BUSY`.

## Administration Next.js — Phase 4

- Le MVP Admin final stabilise l’authentification et la restauration de session, la navigation, le dashboard réel, les livraisons, les livreurs disponibles et l’affectation sans ajouter de fonctionnalité métier.
- Les compteurs du dashboard restent calculés uniquement depuis `GET /admin/deliveries` et sont recalculés après rechargement des données serveur. Les neuf statuts, la recherche locale, les états loading/empty/error et les conflits `409` sont couverts.
- Les dialogues de détail et d’affectation gèrent le focus, la navigation clavier et `Échap`. Les layouts desktop et compacts conservent le défilement horizontal à l’intérieur de la table.
- Les JWT restent exclusivement dans des cookies `HttpOnly`, `SameSite=Lax`, marqués `Secure` en production. Aucun token n’est rendu dans le HTML ni conservé dans les stockages navigateur.
- Les limites restent inchangées : pas de création/modification de livreur, désaffectation, réaffectation, gestion d’utilisateurs, GPS Admin, tracking live ou paiement.

## Application mobile Flutter — Client Phase 3A

- Le Client Home et l'onglet Livraisons utilisent `GET /deliveries/me` et présentent les états loading, empty, error et success avec rafraîchissement manuel.
- Le formulaire de création charge les localités actives via `GET /zones/localities`. Le client sélectionne des localités, jamais directement des zones.
- Quand les deux localités sont sélectionnées, Flutter demande un devis à `GET /pricing/quote`. Tout changement de localité invalide immédiatement le devis affiché et un identifiant de requête empêche une réponse obsolète de remplacer le dernier trajet choisi.
- Flutter ne contient aucune matrice tarifaire et ne calcule jamais le prix. Le devis est informatif ; `POST /deliveries` n'envoie aucun prix et la livraison retournée par le backend constitue l'autorité finale.
- `POST /deliveries` n'envoie pas les champs serveur-only `price`, `status`, `customerId`, `driverId` ou `trackingNumber`.
- Après création, l'application affiche la confirmation avec le tracking number, le statut et le prix retournés par le serveur, puis invalide les providers de liste et de détail.
- `GET /deliveries/:id` alimente le détail Client avec les seules données réellement disponibles. Aucun driver, ETA ou carte n'est inventé.
- Les neuf statuts backend sont parsés strictement et leur libellé/style UI est centralisé. Les prix XOF et les dates disposent également de formatters centralisés.
- Les appels de livraison réutilisent le client Dio authentifié de la Phase 2. Un `403` métier ou de rôle déclenche une vérification single-flight de `/auth/me` : la session est conservée si le compte reste `ACTIVE`, et supprimée uniquement si le compte est devenu `SUSPENDED` ou `DISABLED`. Cette vérification utilise le client Auth hors de l'intercepteur protégé afin d'éviter toute boucle.

## Application mobile Flutter — Client Phase 3B

- `GET /deliveries/:id` alimente un détail Client enrichi : tracking number serveur, statut, localités et adresses, destinataire, colis disponible, tarif snapshot, notes et timestamps réellement exposés.
- Le backend n'expose pas `delivery_status_history` au Client. Flutter présente une **progression** dérivée du seul statut courant et ne la qualifie pas d'historique.
- La progression prend en charge les neuf statuts backend. `CONFIRMED` est représenté comme optionnel lorsqu'un statut ultérieur est courant, car l'affectation peut partir directement de `PENDING`.
- `CANCELLED` et `FAILED` forment des branches terminales sans prolongement fictif jusqu'à `DELIVERED` et sans cause inventée.
- Flutter affiche uniquement `createdAt`, `updatedAt`, `assignedAt`, `pickedUpAt`, `deliveredAt` et `cancelledAt` lorsqu'ils sont fournis. Il ne dérive ni `acceptedAt` ni `inTransitAt`.
- Le détail propose une copie locale du tracking number et un pull-to-refresh manuel. Le rafraîchissement invalide également la liste Client ; aucun polling ni cache complexe n'est introduit.
- La règle `canTrackDelivery()` est centralisée et correspond au TrackingModule : seuls `ACCEPTED`, `PICKED_UP` et `IN_TRANSIT` sont trackables. Elle prépare une phase future sans afficher de CTA ou de carte fictive.
- Aucun GPS, Maps, Socket.IO ou endpoint Notifications n'est connecté dans Flutter pendant cette phase.

## Application mobile Flutter — Driver Phase 4

- Le profil Livreur est chargé par `GET /drivers/me`. `PATCH /drivers/me/availability` permet uniquement les choix manuels `OFFLINE` et `AVAILABLE` ; `BUSY` reste backend-only.
- `GET /drivers/deliveries` alimente la liste des affectations et `GET /drivers/deliveries/:deliveryId` leur détail. Flutter affiche uniquement les champs réellement exposés ; notamment, le contrat Driver actuel ne contient pas le prix.
- La course active correspond exclusivement à une livraison `ACCEPTED`, `PICKED_UP` ou `IN_TRANSIT`. En l'absence de livraison dans ces statuts, aucun contenu fictif n'est affiché.
- Les actions UI suivent strictement le workflow backend : acceptation ou refus sur `ASSIGNED`, récupération sur `ACCEPTED`, départ sur `PICKED_UP`, livraison sur `IN_TRANSIT`, et aucune action après `DELIVERED`.
- L'acceptation passe le Livreur de `AVAILABLE` à `BUSY`. Un refus conserve `AVAILABLE`, retire l'affectation et remet la livraison à `PENDING`. La livraison terminée repasse automatiquement le Livreur à `AVAILABLE`.
- Chaque transition rafraîchit le profil, les courses, la course active et le détail. Les doubles soumissions sont bloquées ; un conflit `409` invalide les données périmées avant d'informer l'utilisateur.
- Cette phase ne connecte aucun GPS, Maps, Socket.IO, Redis ou endpoint Notifications dans Flutter.

## Application mobile Flutter — Notifications Phase 5

- Un composant commun Client/Livreur consomme `GET /notifications` et le filtre serveur `GET /notifications?unread=true`, sans pagination ni nouveau tri côté Flutter.
- Le compteur `GET /notifications/unread-count` alimente les badges des deux navigations. Les providers sont indexés par la session courante afin qu'un logout ou un changement d'utilisateur supprime toute donnée précédente.
- Une notification est marquée lue par `PATCH /notifications/:notificationId/read`. `PATCH /notifications/read-all` marque toutes les notifications de l'utilisateur courant et remet le compteur à zéro.
- Les six types métier supportés sont parsés explicitement. Un type futur inconnu conserve son texte serveur et reçoit une présentation neutre, sans faux mapping métier.
- Un `deliveryId` ouvre le détail correspondant au rôle après vérification de l'accès backend. Un détail Livreur devenu inaccessible (`403`/`404`) ne provoque ni crash ni contournement des droits.
- Le rafraîchissement intervient à l'ouverture, par pull-to-refresh et après les actions de lecture. Aucun polling agressif ni temps réel Notifications n'est actif.
- Les notifications restent internes à l'application : aucun Firebase, FCM, APNs, push système ou permission de notification mobile n'est ajouté.

## Application mobile Flutter — GPS Livreur Phase 6A

- `geolocator` est encapsulé par `LocationService` pour isoler les permissions, l'état du service GPS et l'acquisition des positions du code de présentation.
- Le suivi GPS est limité à la course active du Livreur dans les statuts `ACCEPTED`, `PICKED_UP` et `IN_TRANSIT`. Il utilise une seule souscription avec une précision élevée et un filtre de distance de 25 mètres.
- Le client authentifié publie chaque position retenue avec `POST /tracking/location`. Le payload contient exclusivement `latitude` et `longitude` ; Flutter ne fournit jamais de `deliveryId`.
- Le backend identifie le Livreur et sa livraison active depuis le JWT, valide la disponibilité et le statut, persiste la position, puis gère Redis et Socket.IO en best effort selon le contrat du `TrackingModule`.
- La publication s'arrête lorsqu'il n'existe plus de course active, après `DELIVERED`, ou sur un refus métier backend `404`/`409`. Une erreur réseau n'introduit ni file hors ligne ni rejeu de positions périmées.
- La souscription GPS est suspendue dès que l'application quitte le premier plan. Au retour, la liste des courses est rechargée et le suivi ne reprend que si une course reste active ; aucun tracking permanent en arrière-plan n'est implémenté.
- L'interface expose les états utiles de permission, GPS, réseau et refus backend sans afficher les coordonnées brutes.
- Cette phase ne couvre ni la localisation en arrière-plan, ni Maps, ni l'interface de tracking Client, ni un client Socket.IO Flutter.

## Application mobile Flutter — Tracking Client Phase 6B

- Le détail Client expose « Suivre la livraison » uniquement pour `ACCEPTED`, `PICKED_UP` et `IN_TRANSIT`, selon la règle partagée `canTrackDelivery()`.
- L'écran de suivi consomme `GET /deliveries/:deliveryId/tracking` avec le client Dio authentifié et parse strictement `deliveryId`, `trackingNumber`, `status` et la `location` nullable.
- La dernière position connue est affichée avec `flutter_map` et `latlong2` sur des tuiles OpenStreetMap. L'attribution reste visible et le `userAgentPackageName` identifie l'application ; aucune clé API propriétaire n'est requise.
- Lorsque `location` vaut `null`, aucune carte ni position fictive n'est affichée. L'interface ne génère ni route, ni distance, ni ETA.
- Le rafraîchissement est exclusivement manuel avec le bouton « Actualiser ». Cette phase n'introduit aucun timer, polling HTTP automatique, room ou connexion Socket.IO Flutter.
- Un `409 Conflict` invalide les données du détail et affiche un état de suivi terminé ou indisponible. Les `401`/`403` restent gérés par l'infrastructure Auth globale et un `404` ne révèle aucune livraison appartenant à un autre Client.

## Application mobile Flutter — Tracking Client temps réel Phase 6C

- `TrackingSocketService` encapsule `socket_io_client` et garantit une seule connexion et un seul jeu de listeners pour l'écran de suivi. Il utilise exclusivement le transport WebSocket et limite la reconnexion native à cinq tentatives espacées progressivement.
- Le JWT courant est transmis avec `handshake.auth.token`. En cas d'échec d'authentification Socket, une seule tentative réutilise la rotation centralisée de l'access token avant reconnexion ; aucun second mécanisme Auth n'est introduit.
- Le GET tracking authentifié reste la source de l'état initial. Une fois chargé, Flutter émet `tracking:join` pour `delivery:{deliveryId}`, applique la position éventuellement renvoyée par l'ACK, puis traite directement `tracking:location` sans GET supplémentaire.
- À la sortie, Flutter émet `tracking:leave`, retire les listeners et détruit le socket. Une reconnexion temporaire rejoint la room seulement si la livraison est toujours trackable.
- En arrière-plan, l'écran quitte la room et déconnecte le socket. Au retour au premier plan, il recharge d'abord le snapshot HTTP puis rejoint de nouveau la room si le suivi reste actif.
- `tracking:ended` met fin à l'écoute et à toute reconnexion, invalide le détail une fois et affiche l'état final. Le bouton « Actualiser » conserve le GET comme fallback manuel lorsque le temps réel est indisponible.
- Aucun timer, polling HTTP, tracking Client en arrière-plan, route cartographique, distance ou ETA n'est ajouté.

## Application mobile Flutter — Stabilisation MVP Phase 6D

- Les ressources de suivi sont liées à l'usage actif de l'application : socket Client et flux GPS Livreur sont suspendus hors premier plan et libérés à la sortie de leurs écrans.
- La reprise au premier plan revalide l'état serveur avant de réactiver le suivi, sans créer de listener, de room ou de flux GPS en double.
- Les providers de livraisons Client et Livreur sont auto-libérés lorsqu'ils ne sont plus observés afin qu'un logout ou un changement de compte ne conserve aucune donnée métier de la session précédente.
- La fin `DELIVERED`, les refus backend et la perte de session arrêtent le suivi sans file hors ligne, tâche cachée ou publication différée.

### Authentification

- Authentification par numéro de téléphone + mot de passe
- Mots de passe hashés avec Argon2
- Access Token JWT : 15 minutes
- Refresh Token JWT : 7 jours
- Refresh Tokens stockés sous forme de hash Argon2 dans PostgreSQL
- Rotation du Refresh Token lors de `/auth/refresh`
- Révocation du Refresh Token lors de `/auth/logout`
- Routes protégées avec Passport + `JwtStrategy` + `JwtAuthGuard`
- Rôles : CLIENT, DRIVER, ADMIN
- Login, refresh, `/auth/me` et `JwtStrategy` rechargent l'utilisateur depuis PostgreSQL et refusent les comptes `SUSPENDED` ou `DISABLED` avec `403 Forbidden`.
- `/auth/me` retourne le profil public complet, sans `password_hash`.
- Les refresh tokens incluent un `jti` unique afin que deux rotations dans la même seconde ne puissent pas produire le même JWT.
- Le statut du compte est vérifié avant la révocation de l'ancien refresh token ; un refresh refusé pour compte inactif n'est donc pas consommé.

### ZonesModule

Endpoints :

- `GET /zones`
- `GET /zones/localities`
- `GET /zones/:zoneId/localities`

Responsabilités :

- Exposer les zones de livraison actives
- Exposer les localités actives
- Chaque localité appartient à une zone de livraison
- Le client choisit une localité et non directement une zone

### PricingModule

Endpoint :

- `GET /pricing/quote?pickupLocalityId=UUID&deliveryLocalityId=UUID`

Calcul du tarif :

```text
Localité de départ
→ Zone de départ

Localité de destination
→ Zone de destination

Zone de départ + Zone de destination
→ pricing_rules
→ Tarif
```

- La tarification dépend des zones et non de la distance
- Les règles sont directionnelles : A → B et B → A sont deux règles distinctes
- Seules les règles tarifaires actives sont utilisées
- Seules les localités actives sont utilisées
- Le tarif est déterminé exclusivement côté backend
- Le frontend n'est jamais la source de vérité du prix
- `PricingService` expose `calculatePrice()` afin d'être réutilisé par `DeliveriesModule`
- Devise actuelle : XOF

### DeliveriesModule — Phase 1

Endpoints CLIENT protégés par JWT :

- `POST /deliveries`
- `GET /deliveries/me`
- `GET /deliveries/:id`

Responsabilités :

- Créer une livraison pour le client authentifié
- Déduire `customer_id` du JWT et ne jamais l'accepter depuis le frontend
- Réutiliser `PricingService.calculatePrice()` et conserver le tarif appliqué dans `deliveries.price`
- Générer le numéro de suivi côté backend au format `JEX-YYYYMMDD-XXXXXXXXXXXX`
- Créer toute nouvelle livraison avec le statut `PENDING`
- Créer atomiquement la livraison et son historique initial dans une transaction PostgreSQL
- Limiter la consultation aux livraisons appartenant au client authentifié
- Retourner une ressource introuvable sans exposer les livraisons d'un autre client

La phase 1 ne couvre pas l'affectation d'un livreur, le workflow complet des statuts, le GPS/WebSocket, les notifications ou le paiement.

### DriversModule — Phase 1

Endpoints DRIVER protégés par JWT :

- `GET /drivers/me`
- `PATCH /drivers/me/availability`

Responsabilités :

- Exposer le profil associé au compte DRIVER authentifié sans données sensibles
- Déduire `user_id` du JWT et ne jamais l'accepter depuis le frontend
- Permettre au livreur de passer entre `OFFLINE` et `AVAILABLE`
- Réserver la disponibilité `BUSY` au workflow métier backend
- Fournir des méthodes de recherche par `userId` et par identifiant driver pour les phases suivantes

La phase 1 ne permet ni la création ou la promotion autonome d'un livreur, ni l'affectation ou le traitement des livraisons.

### Affectation ADMIN des livraisons

Endpoints ADMIN protégés par JWT :

- `GET /admin/deliveries`
- `GET /admin/deliveries?status=STATUS`
- `GET /admin/drivers/available`
- `PATCH /admin/deliveries/:deliveryId/assign`

Responsabilités :

- Réserver ces opérations au rôle `ADMIN`
- Lister toutes les livraisons par date de création décroissante, avec un filtre optionnel validé sur le statut
- Lister uniquement les profils livreur `AVAILABLE` associés à un compte utilisateur `DRIVER` et `ACTIVE`
- Affecter une livraison `PENDING` ou `CONFIRMED` à un livreur disponible
- Déduire `changed_by` du JWT ADMIN et ne jamais l'accepter depuis le frontend
- Passer atomiquement la livraison à `ASSIGNED`, renseigner `driver_id` et `assigned_at`, puis créer l'entrée `ASSIGNED` dans `delivery_status_history`
- Verrouiller la livraison en écriture pendant la transaction afin d'empêcher deux affectations concurrentes

L'affectation ne passe pas le livreur à `BUSY`. Il reste `AVAILABLE` jusqu'à l'acceptation de la livraison par le livreur.

### Réponse DRIVER à une affectation

Endpoints DRIVER protégés par JWT :

- `GET /drivers/deliveries`
- `GET /drivers/deliveries/:deliveryId`
- `PATCH /drivers/deliveries/:deliveryId/accept`
- `PATCH /drivers/deliveries/:deliveryId/refuse`
- `PATCH /drivers/deliveries/:deliveryId/pick-up`
- `PATCH /drivers/deliveries/:deliveryId/start-transit`
- `PATCH /drivers/deliveries/:deliveryId/deliver`

Workflow :

```text
PENDING / CONFIRMED
       ↓ ADMIN ASSIGN
ASSIGNED
       ├── DRIVER REFUSE → PENDING
       │                    driver_id = NULL
       │                    assigned_at = NULL
       │                    driver = AVAILABLE
       │
       └── DRIVER ACCEPT
                ↓
             ACCEPTED
                ↓ PICK_UP
             PICKED_UP
                ↓ START_TRANSIT
             IN_TRANSIT
                ↓ DELIVER
             DELIVERED
                ↓
           driver = AVAILABLE
```

Responsabilités :

- Limiter la liste et le détail aux livraisons affectées au driver authentifié
- Retourner `404` sans exposer une livraison affectée à un autre driver
- Accepter ou refuser uniquement une livraison `ASSIGNED`
- Passer atomiquement la livraison à `ACCEPTED`, le driver à `BUSY` et créer l'historique `ACCEPTED`
- Lors d'un refus, remettre atomiquement la livraison à `PENDING`, supprimer son affectation et créer un historique `PENDING` portant une note de refus
- Autoriser exclusivement les transitions `ACCEPTED → PICKED_UP`, `PICKED_UP → IN_TRANSIT` et `IN_TRANSIT → DELIVERED`
- Retourner `409 Conflict` pour toute transition métier invalide
- Renseigner `picked_up_at` lors du passage à `PICKED_UP` et `delivered_at` lors du passage à `DELIVERED`
- Conserver le driver `BUSY` pendant `ACCEPTED`, `PICKED_UP` et `IN_TRANSIT`, puis le repasser automatiquement à `AVAILABLE` lors de `DELIVERED`
- Créer une entrée dans `delivery_status_history` pour chaque transition opérationnelle
- Déduire `changed_by` du `users.id` présent dans le JWT DRIVER
- Verrouiller la livraison et le driver dans une transaction afin qu'une seule transition concurrente réussisse

La disponibilité `BUSY` est contrôlée par le backend. Un driver `BUSY` ne peut pas repasser manuellement à `AVAILABLE` ou `OFFLINE`. Le refus conserve le driver en `AVAILABLE`. Aucun statut `REFUSED` n'est ajouté : le refus est conservé dans `delivery_status_history` grâce à la note associée. Une livraison opérationnelle ne peut être modifiée que par le driver auquel elle est affectée ; les autres drivers reçoivent une réponse `404`.

### NotificationsModule — Phase 1

Endpoints protégés par JWT et accessibles aux rôles CLIENT, DRIVER et ADMIN :

- `GET /notifications`
- `GET /notifications?unread=true`
- `GET /notifications/unread-count`
- `PATCH /notifications/:notificationId/read`
- `PATCH /notifications/read-all`

Types de notifications :

- `DELIVERY_ASSIGNED`
- `DELIVERY_ACCEPTED`
- `DELIVERY_REFUSED`
- `DELIVERY_PICKED_UP`
- `DELIVERY_IN_TRANSIT`
- `DELIVERY_DELIVERED`

Responsabilités :

- Persister les notifications internes dans PostgreSQL
- Réserver leur création aux événements métier du backend ; aucun endpoint public de création n'existe
- Identifier le destinataire exclusivement par `users.id`
- Isoler la consultation, le compteur et les opérations de lecture avec l'identité issue du JWT
- Conserver une référence directe `delivery_id` sans charger inutilement les entités User ou Delivery
- Créer la notification dans la même transaction TypeORM que l'affectation ou la transition de livraison correspondante
- Annuler toute la transaction métier si la création de la notification échoue
- Gérer `is_read` et renseigner `read_at` lors de la lecture individuelle ou globale

Événements notifiés :

```text
ADMIN ASSIGN     → DELIVERY_ASSIGNED   → DRIVER
DRIVER ACCEPT    → DELIVERY_ACCEPTED   → CLIENT
DRIVER REFUSE    → DELIVERY_REFUSED    → CLIENT
PICKED_UP        → DELIVERY_PICKED_UP  → CLIENT
IN_TRANSIT       → DELIVERY_IN_TRANSIT → CLIENT
DELIVERED        → DELIVERY_DELIVERED  → CLIENT
```

Cette phase ne contient aucun push mobile, Firebase/FCM, email, SMS ou WebSocket.

### TrackingModule — Phase 1

Endpoints protégés par JWT :

- `POST /tracking/location` — rôle `DRIVER`
- `GET /deliveries/:deliveryId/tracking` — rôle `CLIENT`

Publication d'une position :

- Le driver est déterminé exclusivement à partir de l'utilisateur authentifié et de `drivers.user_id`
- Le profil driver doit exister et sa disponibilité doit être `BUSY`
- Une livraison affectée au driver doit réellement être active avec le statut `ACCEPTED`, `PICKED_UP` ou `IN_TRANSIT`
- Chaque appel valide crée une ligne dans `driver_locations` avec la livraison active correspondante
- Les coordonnées sont validées côté backend : latitude entre `-90` et `90`, longitude entre `-180` et `180`
- La publication ne modifie ni le statut de la livraison, ni la disponibilité du driver, ni l'historique des statuts
- Aucune notification n'est créée pour une mise à jour GPS

Consultation par le client :

- Le client accède au tracking uniquement à travers une livraison qui lui appartient
- Une livraison appartenant à un autre client est retournée comme introuvable
- Le tracking est disponible uniquement pour les statuts `ACCEPTED`, `PICKED_UP` et `IN_TRANSIT`
- La dernière position PostgreSQL liée au driver et à la livraison est retournée selon `recorded_at DESC`
- Si aucune position n'a encore été publiée, la livraison est retournée avec `location: null`

PostgreSQL conserve toutes les positions valides pendant cette phase afin de fournir une base persistante et un historique testable. Cette stratégie est temporaire : les mises à jour GPS haute fréquence ne devront pas toutes être écrites directement dans PostgreSQL.

Le GPS est strictement indépendant du tarif. `deliveries.price` reste le snapshot obtenu à la création depuis les localités, les zones et `pricing_rules` ; aucune distance GPS ne le recalcule.

Cette phase ne contient aucune diffusion temps réel. Une phase future introduira Redis et WebSocket pour distribuer la position courante aux clients, avec éventuellement un historique PostgreSQL échantillonné.

### TrackingModule — Phase 2 temps réel

Flux de publication :

```text
DRIVER — POST /tracking/location
  → validation métier
  → PostgreSQL / driver_locations
  → Redis / dernière position temporaire
  → Socket.IO / room delivery:{deliveryId}
  → CLIENT
```

Redis :

- Redis conserve uniquement la dernière position temps réel d'une livraison active
- Convention de clé : `tracking:delivery:{deliveryId}:latest`
- Le TTL est configuré par `TRACKING_REDIS_TTL_SECONDS`, avec une valeur par défaut de 300 secondes
- La connexion est configurée par `REDIS_URL` ; aucune adresse Redis n'est codée en dur dans les services métier
- PostgreSQL reste la persistance durable et conserve l'historique des positions
- Une absence, une expiration ou une valeur Redis invalide déclenche un fallback vers la dernière position PostgreSQL
- Une panne Redis après l'écriture PostgreSQL est journalisée mais n'annule jamais la position persistée

WebSocket / Socket.IO :

- Le socket fournit l'access token avec `handshake.auth.token`
- Le token est vérifié avec le même contrat JWT d'accès que l'API HTTP
- Un socket non authentifié ou muni d'un token invalide ou expiré est refusé avant la connexion
- `tracking:join` permet uniquement à un CLIENT de rejoindre la room de sa propre livraison active
- L'ACK de `tracking:join` contient la dernière position Redis, ou le fallback PostgreSQL, ou `location: null`
- `tracking:leave` quitte la room `delivery:{deliveryId}`
- `tracking:location` diffuse une position uniquement dans la room de la livraison concernée
- `tracking:ended` est émis après le passage réussi à `DELIVERED`

Lors de `DELIVERED`, la transaction PostgreSQL et la notification métier sont terminées avant la suppression best effort de la clé Redis et l'émission de `tracking:ended`. Une indisponibilité Redis ne peut donc pas annuler la livraison.

Le driver continue de publier exclusivement par l'endpoint HTTP contrôlé `POST /tracking/location`. WebSocket ne permet aucune publication GPS, transition de statut, modification de disponibilité ou action métier. Le tracking temps réel ne modifie jamais `deliveries.price` et ne crée aucune notification PostgreSQL par position.

### État d'avancement

Implémentés :

- `UsersModule`
- `AuthModule`
- JWT access token et refresh token
- Rotation et révocation des refresh tokens
- Authentification OTP backend — Phase 1, coexistante avec password
- `ZonesModule`
- `PricingModule`
- `DeliveriesModule` — Phase 1
- `DriversModule` — Phase 1
- Affectation ADMIN des livraisons
- Réponse DRIVER à une affectation
- Cycle opérationnel DRIVER jusqu'à `DELIVERED`
- `NotificationsModule` — Phase 1
- `TrackingModule` — Phase 1
- `TrackingModule` — Phase 2 Redis + WebSocket
- Authentification mobile Flutter — Phase 2
- Application mobile Flutter — Client Phase 3A : accueil, devis, création, liste et détail des livraisons
- Application mobile Flutter — Client Phase 3B : détail enrichi, progression et rafraîchissement manuel
- Application mobile Flutter — Driver Phase 4 : disponibilité, courses affectées et workflow opérationnel complet
- Application mobile Flutter — Phase 5 : notifications internes Client/Livreur, compteur non lu et navigation vers les livraisons
- Application mobile Flutter — Phase 6A.1 : permissions et acquisition GPS du Livreur
- Application mobile Flutter — Phase 6A.2 : publication authentifiée des positions du Livreur vers le backend
- Application mobile Flutter — Phase 6B : carte Client de dernière position avec actualisation manuelle
- Application mobile Flutter — Phase 6C : tracking Client temps réel Socket.IO avec fallback HTTP manuel
- Application mobile Flutter — Phase 6D : stabilisation du cycle de vie du tracking et isolation des sessions

Prochaine étape :

- À définir ; les notifications push ne sont pas encore implémentées

### Préparation production — Phase 1

Le développement local peut activer explicitement `OTP_DEVELOPMENT_CODE` avec le provider `development` pour tester le parcours OTP sans SMS. Le code reste soumis aux challenges hashés, à l'expiration, aux limites, à la consommation unique et aux contrôles utilisateur existants. Cette option est refusée au démarrage hors développement, avec une base distante ou avec Orange ; elle ne doit jamais être utilisée sur une instance publique. Les réponses HTTP et les logs ne révèlent aucun code.

- Le backend valide sa configuration au démarrage et refuse une production sans secrets robustes et distincts, PostgreSQL authentifié, provider OTP Orange et origins CORS HTTPS explicites.
- PostgreSQL conserve `synchronize: false`. Une nouvelle base utilise `database/init.sql` ; une base existante est sauvegardée puis mise à jour avec les migrations SQL ordonnées.
- `DB_SSL` active TLS avec validation du certificat, et une CA spécifique peut être injectée avec `DB_SSL_CA`.
- `GET /health` est une liveness HTTP légère. PostgreSQL et Redis sont supervisés séparément afin qu'une panne Redis, pour laquelle un fallback PostgreSQL existe, ne rende pas la sonde du processus négative.
- HTTP et Socket.IO utilisent `CORS_ORIGINS`. Le trust proxy est désactivé par défaut et doit être réglé explicitement selon l'infrastructure pour préserver la fiabilité de l'IP des limites OTP.
- Les shutdown hooks Nest ferment proprement les ressources lors des signaux d'arrêt.
- L'Admin est construit en mode Next.js standalone avec une URL API HTTPS. Ses JWT restent dans des cookies host-only `HttpOnly`, `Secure` en production et sont transmis par le BFF.
- Une release Flutter exige une `API_BASE_URL` HTTPS explicite. La signature Android de production et le fournisseur de tuiles à l'échelle restent des décisions de déploiement.
- Les images Docker backend/Admin sont des runtimes multi-stage optionnels. `compose.infrastructure.yml` est réservé à PostgreSQL/Redis locaux et ne définit pas l'architecture d'hébergement production.
- La checklist opérationnelle, les sauvegardes, le monitoring et les décisions ouvertes sont documentés dans `docs/production.md`.
