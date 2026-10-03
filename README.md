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

## Santé, arrêt et logs

`GET /health` est une sonde de liveness volontairement légère. Elle confirme que le processus HTTP répond, sans rendre l'API indisponible lors d'une panne Redis ou PostgreSQL. Ces dépendances doivent avoir leurs propres alertes.

Nest active les shutdown hooks : un `SIGTERM` ferme proprement les ressources gérées par les modules. Les erreurs détaillées restent dans les logs serveur ; les réponses publiques continuent d'utiliser les exceptions métier contrôlées.

## OTP Orange SMS

Le provider se choisit avec `OTP_DELIVERY_PROVIDER`. `development` utilise le provider local sécurisé hors production ; `orange` utilise `OrangeSmsOtpProvider`. Le token OAuth Orange est mis en cache jusqu'à son expiration et renouvelé sur `401`. Aucun secret, token ou code OTP n'est journalisé.

Avant la production, l'application Orange, le bundle SMS et le sender name doivent être validés. Les tests utilisent un fake et n'envoient aucun SMS payant.

## Conteneur

```sh
docker build -t jeemko-backend ./backend
docker run --rm -p 3000:3000 --env-file backend/.env jeemko-backend
```

L'image multi-stage exécute uniquement les dépendances de production sous l'utilisateur non privilégié `node` et inclut un healthcheck HTTP.
