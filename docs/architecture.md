## Backend

- Node.js 24 LTS
- NestJS 12
- TypeScript
- ESM / NodeNext
- PostgreSQL
- TypeORM
- `synchronize: false`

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
- Réserver la disponibilité `BUSY` au futur workflow métier backend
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

L'affectation ne passe pas encore le livreur à `BUSY`. Il reste `AVAILABLE` jusqu'à la future acceptation de la livraison par le livreur.

### État d'avancement

Implémentés :

- `UsersModule`
- `AuthModule`
- JWT access token et refresh token
- Rotation et révocation des refresh tokens
- `ZonesModule`
- `PricingModule`
- `DeliveriesModule` — Phase 1
- `DriversModule` — Phase 1
- Affectation ADMIN des livraisons

Prochaine étape :

- Acceptation ou refus d'une affectation par le livreur
