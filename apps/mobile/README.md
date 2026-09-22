# Jeem'ko Express — application mobile

Fondation Flutter commune aux expériences **Client** et **Livreur**. L'administration reste dans `apps/admin` et ne fait pas partie de cette application.

Cette phase fournit le design system, la navigation, le client HTTP, le stockage sécurisé et des écrans structurants. Elle ne connecte pas encore l'authentification ni les fonctionnalités métier au backend.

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
│   ├── auth/          # modèles de session et écrans visuels
│   ├── client/        # shell Client
│   └── driver/        # shell Livreur
└── main.dart
```

L'organisation est feature-first et volontairement pragmatique. Les dossiers `deliveries`, `notifications` et `tracking` seront ajoutés quand leurs intégrations commenceront, afin de ne pas créer de couches vides.

## Choix techniques

- **State management :** `flutter_riverpod`, unique solution d'état retenue ;
- **Routing :** `go_router` ;
- **HTTP :** `dio`, configuré avec base URL, timeouts, JSON et point d'extension pour les futurs intercepteurs JWT ;
- **Stockage :** `flutter_secure_storage` derrière `TokenStorage` ; aucun JWT dans `SharedPreferences` ;
- **UI :** thème et composants traduits de `docs/design/design-system.md`.

Les modèles `AppUser`, `UserRole`, `UserStatus` et `AuthSession` préparent le vrai contrat backend sans créer de session fictive.

## Routes disponibles

- `/welcome`, `/login`, `/register` ;
- `/client/home`, `/client/deliveries`, `/client/notifications`, `/client/profile` ;
- `/driver/courses`, `/driver/active`, `/driver/notifications`, `/driver/profile` ;
- `/dev/client`, `/dev/driver` : raccourcis de développement vers les shells, sans état d'authentification persistant.

## Validation

```sh
dart format .
flutter analyze
flutter test
flutter build apk --debug --dart-define=API_BASE_URL=http://10.0.2.2:3000
```

## Périmètre de cette phase

Ne sont pas encore connectés : authentification réelle, livraisons, notifications, GPS, Socket.IO et Maps. La carte fictive, l'ETA « 12 min », la simulation de livraison et les statistiques Admin de la maquette ne sont pas portés dans Flutter.
