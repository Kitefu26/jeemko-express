# Jeem'ko Express — backend

API NestJS 12, TypeScript ESM/NodeNext, TypeORM et PostgreSQL. Le schéma est géré explicitement : `synchronize` reste désactivé dans tous les environnements.

## Démarrage local

Copier `.env.example` vers `.env`, renseigner des secrets distincts, puis lancer :

```sh
npm ci
npm run start:dev
```

Contrôles :

```sh
npm run lint
npm test
npm run build
```

## Configuration de production

La validation au démarrage refuse une configuration incomplète. En production :

- `DB_PASSWORD` est obligatoire ; `DB_SSL=true` active TLS avec vérification du certificat et `DB_SSL_CA` accepte une CA PEM avec des `\n` échappés ;
- les quatre secrets `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `OTP_HASH_SECRET` et `OTP_REGISTRATION_TOKEN_SECRET` doivent être distincts et contenir au moins 32 caractères ;
- `OTP_DELIVERY_PROVIDER=orange` et les identifiants Orange requis sont obligatoires ;
- `CORS_ORIGINS` contient une liste d'origins HTTPS explicites séparées par des virgules ; le joker est interdit ;
- `TRUST_PROXY` reste `false` tant que le nombre ou le sous-réseau des reverse proxies n'est pas connu ;
- `REDIS_URL` accepte `redis://` ou `rediss://`. Redis est recommandé pour le tracking temps réel, avec fallback PostgreSQL si le cache est indisponible.

Les secrets doivent être injectés par la plateforme de déploiement, jamais committés. Voir `../docs/production.md` pour la checklist complète.

Argon2id protège les nouveaux mots de passe et jetons de renouvellement dans tous
les environnements. En développement, le premier login réussi d’un compte local
au format `dev$` met à jour son hachage. Les anciens jetons `dev$` restent valides
en développement jusqu’à leur rotation ou leur expiration.

## Santé, arrêt et logs

`GET /health` est une sonde de liveness volontairement légère. Elle confirme que le processus HTTP répond, sans rendre l'API indisponible lors d'une panne Redis ou PostgreSQL. Ces dépendances doivent avoir leurs propres alertes.

Nest active les shutdown hooks : un `SIGTERM` ferme proprement les ressources gérées par les modules. Les erreurs détaillées restent dans les logs serveur ; les réponses publiques continuent d'utiliser les exceptions métier contrôlées.

## OTP Orange SMS

Pour tester Flutter localement sans SMS, définir explicitement `NODE_ENV=development`, `OTP_DELIVERY_PROVIDER=development` et `OTP_DEVELOPMENT_CODE` avec six chiffres dans le `.env` non versionné. Le code choisi fonctionne uniquement après une demande OTP et conserve expiration, limites, consommation unique, restrictions de rôle et contrôle du statut utilisateur. Aucun code n'est ajouté aux réponses HTTP ni aux logs.

Ce mode est réservé à une base locale (`localhost`, `127.0.0.1` ou `::1`) et à un backend de développement privé. Ne pas exposer cette instance sur Internet ou à des utilisateurs non autorisés. Le démarrage est refusé si cette variable est définie en production, en test, avec Orange ou avec une base distante. Effacer la variable pour retrouver la génération aléatoire normale ; ne jamais l'injecter dans un déploiement.

Le provider se choisit avec `OTP_DELIVERY_PROVIDER`. `development` utilise le provider local sécurisé hors production ; `orange` utilise `OrangeSmsOtpProvider`. Le token OAuth Orange est mis en cache jusqu'à son expiration et renouvelé sur `401`. Aucun secret, token ou code OTP n'est journalisé.

Avant la production, l'application Orange, le bundle SMS et le sender name doivent être validés. Les tests utilisent un fake et n'envoient aucun SMS payant.

## Conteneur

```sh
docker build -t jeemko-backend ./backend
docker run --rm -p 3000:3000 --env-file backend/.env jeemko-backend
```

L'image multi-stage exécute uniquement les dépendances de production sous l'utilisateur non privilégié `node` et inclut un healthcheck HTTP.
