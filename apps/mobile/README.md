# Jeem'ko Express — application mobile

Fondation Flutter commune aux expériences **Client** et **Livreur**. L'administration reste dans `apps/admin` et ne fait pas partie de cette application.

L'application fournit le design system, la navigation, l'authentification réelle et le premier workflow métier Client connecté au backend.

## Prérequis

- Flutter stable 3.47.5 ou compatible ;
- Dart 3.13.4 ou compatible ;
- Java 17, Android SDK et NDK `28.2.13676358` avec les licences acceptées pour construire l'APK ;
- Xcode sur macOS pour construire l'application iOS.

Vérifier l'environnement :

```sh
flutter doctor -v
```

## Installation et lancement

```sh
cd apps/mobile
flutter pub get
flutter run --dart-define=API_BASE_URL=http://10.0.2.2:3000
```

`10.0.2.2` désigne la machine hôte depuis l'émulateur Android standard. Pour un appareil physique, fournir une adresse accessible depuis son réseau. La valeur n'est jamais dupliquée dans les services : elle est lue par `ApiConfig`.

Exemple pour une API locale accessible directement depuis la plateforme utilisée :

```sh
flutter run --dart-define=API_BASE_URL=http://127.0.0.1:3000
```

Sans `--dart-define`, le défaut de développement est `http://10.0.2.2:3000`.

## Architecture

```text
lib/
├── app/
│   ├── router/        # go_router et routes structurantes
│   └── theme/         # couleurs, typographie, espacements, rayons, ThemeData
├── core/
│   ├── config/        # configuration centralisée de l'API
│   ├── constants/     # chemins de navigation
│   ├── errors/        # exceptions et mapping HTTP
│   ├── network/       # client Dio centralisé
│   ├── storage/       # abstraction et implémentation sécurisée des jetons
│   └── widgets/       # composants visuels partagés
├── features/
│   ├── auth/          # API, repository, session Riverpod et écrans Auth
│   ├── client/        # shell Client
│   ├── deliveries/    # création, liste et détail des livraisons Client
│   ├── locations/     # localités actives fournies par ZonesModule
│   ├── pricing/       # devis tarifaire fourni par PricingModule
│   ├── driver/        # shell Livreur et acquisition de la position
│   └── tracking/      # publication Livreur et dernière position Client
└── main.dart
```

L'organisation est feature-first et volontairement pragmatique. Les fonctionnalités futures ne créent pas de couches vides avant leur intégration.

## Choix techniques

- **State management :** `flutter_riverpod`, unique solution d'état retenue ;
- **Routing :** `go_router` ;
- **HTTP :** `dio`, avec Bearer automatique, refresh contrôlé et rejeu unique des requêtes ayant reçu `401` ;
- **Stockage :** `flutter_secure_storage` derrière `TokenStorage` ; aucun JWT dans `SharedPreferences` ;
- **Localisation :** `geolocator`, encapsulé derrière `LocationService` afin de conserver les widgets et tests indépendants du plugin ;
- **UI :** thème et composants traduits de `docs/design/design-system.md`.

Les modèles `AppUser`, `UserRole`, `UserStatus` et `AuthSession` parsèrent strictement le contrat backend. Une valeur de rôle ou de statut inconnue est refusée.

## Authentification mobile

- Le parcours mobile de production est OTP-only : téléphone, code à six chiffres, puis ouverture de session pour un CLIENT ou DRIVER existant.
- Le code des anciens formulaires password a été retiré du mobile. Les endpoints password restent disponibles uniquement dans le backend pour la compatibilité et les futurs besoins Admin.
- Un nouveau téléphone reçoit un `registrationToken` temporaire et complète prénom, nom et email facultatif. Le backend crée exclusivement un CLIENT ; aucun mot de passe ni choix de rôle n'est présenté.
- Le `registrationToken` reste uniquement dans l'état Riverpod en mémoire. Il n'est jamais écrit dans le stockage persistant et une fermeture avant finalisation impose de recommencer l'OTP.
- Le renvoi respecte le countdown fourni par `resendAfterSeconds`. Le backend reste l'autorité pour les limites et l'invalidation de l'ancien code.
- Flutter appelle uniquement le backend OTP et ne contient aucune configuration, credential ou logique OAuth Orange SMS.
- Après vérification ou inscription OTP, les access et refresh tokens suivent exactement le pipeline de session existant et sont sauvegardés dans le stockage sécurisé.
- `/auth/me` recharge le profil complet depuis PostgreSQL au démarrage.
- Un seul refresh peut être exécuté à la fois : les requêtes concurrentes partagent la même future, ce qui protège la rotation du refresh token.
- Après un refresh réussi, les deux nouveaux tokens sont sauvegardés et la requête initiale est rejouée une seule fois.
- Un refresh impossible supprime la session locale et renvoie l'utilisateur vers l'authentification.
- Un `403` ne déconnecte pas automatiquement l'utilisateur : l'application vérifie `/auth/me` une seule fois pour les requêtes concurrentes. Un refus de rôle ou métier conserve la session d'un compte `ACTIVE`, tandis qu'un compte `SUSPENDED` ou `DISABLED` provoque la suppression des tokens.
- Le logout tente la révocation backend, mais supprime toujours la session locale si le serveur est inaccessible.
- Les comptes `CLIENT` et `DRIVER` sont dirigés vers leurs shells respectifs. `ADMIN` reçoit un écran indiquant d'utiliser l'administration web.
- Les comptes `SUSPENDED` ou `DISABLED` ne peuvent pas ouvrir ou restaurer une session.

## Routes disponibles

- `/welcome`, `/auth/phone`, `/auth/otp`, `/auth/complete-profile` ;
- `/client/home`, `/client/deliveries`, `/client/deliveries/new`, `/client/deliveries/:id`, `/client/notifications`, `/client/profile` ;
- `/driver/courses`, `/driver/active`, `/driver/notifications`, `/driver/profile` ;
- `/dev/client`, `/dev/driver` : raccourcis disponibles depuis Welcome et l’écran OTP uniquement dans les builds de développement pour tester les interfaces sans OTP ni session ; ils sont absents des builds de production et ne permettent pas les appels nécessitant une authentification.

## Validation

```sh
dart format .
flutter analyze
flutter test
flutter build apk --debug --dart-define=API_BASE_URL=http://10.0.2.2:3000
```

## Build de production

Une release refuse de démarrer si `API_BASE_URL` est absente, invalide ou non HTTPS :

```sh
flutter build appbundle --release \
  --dart-define=API_BASE_URL=https://api.example.invalid
```

La signature Android de production doit être injectée par la future pipeline de release ; la clé debug n'est jamais utilisée pour un artefact release. Android n'autorise le HTTP local que dans le manifeste `debug`. iOS ne contient aucune exception ATS pour du trafic non sécurisé.

La carte utilise actuellement les tuiles publiques OpenStreetMap avec attribution et user-agent. Avant une montée en charge, il faudra valider la politique d'usage, choisir si nécessaire un fournisseur de tuiles adapté et définir une stratégie de cache. Aucun choix de fournisseur n'est fait dans cette phase.

## Livraisons Client — Phase 3A

- `GET /zones/localities` alimente les sélecteurs de localités actives ; l'utilisateur ne choisit jamais directement une zone.
- `GET /pricing/quote` fournit le devis après sélection du départ et de la destination. Un changement de localité invalide immédiatement le devis précédent et les réponses obsolètes sont ignorées.
- `POST /deliveries` crée la livraison avec le JWT Client. Flutter n'envoie jamais `price`, `status`, `customerId`, `driverId` ou `trackingNumber`.
- Le devis affiché est informatif : le backend recalcule le prix et la valeur retournée dans la livraison créée fait autorité.
- `GET /deliveries/me` alimente l'accueil et la liste Client ; `GET /deliveries/:id` alimente le détail.
- Le prix est formaté en XOF et les dates sont formatées pour l'affichage par des utilitaires centralisés.
- L'accueil et la liste proposent le pull-to-refresh et leurs providers sont invalidés après une création réussie.

## Détail Client et progression — Phase 3B

- Le détail Client présente le numéro de suivi serveur, le statut, le trajet avec les localités actives, le destinataire, les informations de colis disponibles, le tarif snapshot serveur, les notes et les dates réellement retournées par `GET /deliveries/:id`.
- L'API Client n'expose pas encore `delivery_status_history`. L'interface affiche donc une **progression de la livraison** dérivée uniquement du statut courant, et non un historique supposé.
- `CONFIRMED` reste une étape optionnelle : une livraison peut être affectée directement depuis `PENDING`, conformément au workflow backend.
- `CANCELLED` et `FAILED` sont des branches terminales explicites et ne sont jamais prolongées visuellement jusqu'à `DELIVERED`. Aucune cause n'est inventée.
- Seuls `createdAt`, `updatedAt`, `assignedAt`, `pickedUpAt`, `deliveredAt` et `cancelledAt` sont affichés lorsqu'ils existent. Flutter ne fabrique ni `acceptedAt` ni `inTransitAt`.
- Le détail se recharge manuellement par pull-to-refresh et invalide la liste Client afin que son prochain chargement puisse récupérer le statut récent. Aucun polling n'est actif.
- Le numéro de suivi peut être copié sans dépendance supplémentaire. Flutter ne le génère jamais.
- `canTrackDelivery()` reflète le contrat backend (`ACCEPTED`, `PICKED_UP`, `IN_TRANSIT`) pour une intégration future. Aucun écran GPS, Maps ou Socket.IO n'est encore exposé.

## Workflow Livreur — Phase 4

- `GET /drivers/me` alimente le profil et la disponibilité réelle `OFFLINE`, `AVAILABLE` ou `BUSY`.
- Le Livreur peut choisir manuellement uniquement `OFFLINE` ou `AVAILABLE` avec `PATCH /drivers/me/availability`. `BUSY` est contrôlé exclusivement par le backend pendant une course acceptée.
- `GET /drivers/deliveries` alimente la liste des courses réellement affectées, avec loading, empty, error, retry et pull-to-refresh. Le contrat Driver ne renvoie actuellement aucun prix ; Flutter n'en invente pas.
- `GET /drivers/deliveries/:deliveryId` alimente le détail avec le tracking, le trajet, les adresses, le destinataire, le colis, les notes et les timestamps disponibles.
- Une seule action métier principale est proposée selon le statut : `ASSIGNED → ACCEPTED`, `ACCEPTED → PICKED_UP`, `PICKED_UP → IN_TRANSIT`, puis `IN_TRANSIT → DELIVERED`. Le refus secondaire existe uniquement pour `ASSIGNED`.
- Toutes les transitions invalident le profil, la liste, la course active et le détail. Les soumissions concurrentes sont bloquées et un `409` provoque un rafraîchissement avec un message explicite.
- Après acceptation, le backend passe le Livreur à `BUSY`. Après refus il reste `AVAILABLE`, et après livraison il repasse automatiquement à `AVAILABLE`.
- La course active est dérivée exclusivement des statuts `ACCEPTED`, `PICKED_UP` et `IN_TRANSIT`. Aucun GPS, Maps, Socket.IO ou polling n'est intégré dans cette phase.

## Notifications internes — Phase 5

- `GET /notifications` alimente un écran commun aux rôles Client et Livreur. Le filtre « Non lues » interroge explicitement `GET /notifications?unread=true` et conserve l'ordre serveur, du plus récent au plus ancien.
- `GET /notifications/unread-count` alimente le badge des navigations Client et Livreur. `0` masque le badge, les valeurs de `1` à `99` sont exactes et les valeurs supérieures sont affichées `99+`.
- L'ouverture d'une notification non lue appelle `PATCH /notifications/:notificationId/read`. L'action « Tout marquer comme lu » appelle `PATCH /notifications/read-all` et est protégée contre les doubles soumissions.
- Lorsqu'un `deliveryId` est présent, l'application vérifie l'accès puis ouvre le détail Client ou Livreur selon la session. Une ancienne notification Livreur devenue inaccessible reste sur l'écran Notifications et affiche un message clair.
- Les providers dépendent de l'identifiant de la session authentifiée : logout et changement de compte réinitialisent la liste et le compteur, sans filtrage de sécurité côté Flutter.
- Ces notifications sont internes et persistantes. Il n'existe volontairement aucun Firebase, FCM, APNs, push système, polling agressif ou Socket.IO Notifications. Les données sont rechargées à l'ouverture, après lecture et par pull-to-refresh.

## GPS Livreur — Phase 6A

- `LocationService` encapsule `geolocator`, la vérification des services GPS, les permissions et le flux de positions. Le flux utilise une précision élevée et un filtre de distance de 25 mètres ; aucune collecte en arrière-plan n'est active.
- Le suivi démarre uniquement pour la course active du Livreur dans les statuts `ACCEPTED`, `PICKED_UP` ou `IN_TRANSIT`. Une seule souscription GPS peut être active à la fois.
- Chaque position retenue est publiée par le client Dio authentifié vers `POST /tracking/location` avec exactement `latitude` et `longitude`. Flutter n'envoie aucun `deliveryId` : le backend détermine et valide la livraison active du Livreur authentifié.
- Le suivi s'arrête lorsqu'il n'existe plus de course active, après `DELIVERED`, ou lorsque le backend refuse le contexte métier avec `404` ou `409`.
- Une panne réseau est signalée sans file hors ligne ni rejeu de positions anciennes. Les erreurs d'autorisation suivent le traitement centralisé de la session authentifiée.
- Cette phase ne contient ni collecte GPS en arrière-plan, ni Maps, ni affichage du tracking Client, ni connexion Socket.IO Flutter. Redis et la diffusion Socket.IO restent des responsabilités backend.

## Carte de suivi Client — Phase 6B

- Le CTA « Suivre la livraison » est disponible dans le détail Client uniquement pour les statuts `ACCEPTED`, `PICKED_UP` et `IN_TRANSIT`.
- `GET /deliveries/:deliveryId/tracking` fournit le statut et la dernière position connue du Livreur. Le backend reste responsable de l'autorisation du Client propriétaire et masque les autres livraisons avec `404`.
- La carte utilise `flutter_map`, `latlong2` et les tuiles OpenStreetMap avec une attribution visible et le user-agent de l'application. Aucune clé cartographique propriétaire n'est utilisée.
- `location: null` masque la carte et affiche que la position n'est pas encore disponible. Aucune position, route, distance ou ETA n'est inventée.
- Le bouton « Actualiser » recharge explicitement la dernière position. Aucun timer, polling automatique ou client Socket.IO n'est actif pendant cette phase.
- Un `409` invalide le détail afin de récupérer le statut final et présente un état de fin propre sans être traité comme une erreur d'authentification.

## Tracking Client temps réel — Phase 6C

- `socket_io_client` ouvre une seule connexion logique par écran de tracking. Le JWT d'accès courant est fourni avec `handshake.auth.token` et la rotation éventuelle réutilise le mécanisme Auth existant.
- Après le chargement HTTP initial, le Client émet `tracking:join` avec le `deliveryId`. L'ACK peut fournir une position plus récente, puis chaque événement `tracking:location` met à jour immédiatement le marqueur et l'horodatage sans nouveau GET.
- À la sortie, l'application émet `tracking:leave`, retire tous les listeners et ferme le socket. Une reconnexion réseau rejoint de nouveau la room avec un maximum de cinq tentatives et sans créer de listener supplémentaire.
- `tracking:ended` arrête définitivement le suivi de la room, invalide le détail et affiche « Livraison terminée ». Aucune reconnexion à cette room n'est ensuite effectuée.
- L'interface distingue connexion, direct, reconnexion et indisponibilité. Le bouton « Actualiser » conserve le GET HTTP comme fallback explicite ; aucun timer ou polling HTTP n'est ajouté.
- Après une interaction manuelle avec la carte, les nouvelles positions ne forcent plus son centre. Le bouton « Recentrer » réactive le suivi automatique du marqueur.

## Périmètre actuel

L'authentification, les workflows Client et Livreur, les notifications internes, la publication GPS du Livreur et le suivi Client temps réel sont connectés. Pendant une course active, Flutter envoie la position vers `/tracking/location` ; le Client initialise la carte par `/deliveries/:deliveryId/tracking`, rejoint ensuite la room Socket.IO autorisée et conserve l'actualisation HTTP manuelle comme secours. Aucune localisation en arrière-plan, route cartographique, ETA réel ou notification push n'est active. L'ETA « 12 min », la simulation de livraison et les statistiques Admin fictives de la maquette ne sont pas portés dans Flutter.
