# Préparation production

Cette page est une checklist de déploiement. Elle ne choisit ni hébergeur, ni domaine, ni service payant et ne contient aucun secret réel.

## Configuration et secrets

- Servir l'Admin et l'API exclusivement en HTTPS ; le mobile utilise une URL API `https://...` fournie par `--dart-define`.
- Injecter les variables depuis le secret manager ou l'environnement de la plateforme. Ne jamais copier un `.env` dans une image ou dans Git.
- Générer quatre secrets longs, aléatoires et distincts : `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `OTP_HASH_SECRET`, `OTP_REGISTRATION_TOKEN_SECRET`.
- Si `OTP_DELIVERY_PROVIDER=twilio` : définir `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_VERIFY_SERVICE_SID` (et optionnel `TWILIO_PHONE_NUMBER`).
- Renseigner PostgreSQL (`DB_HOST`, `DB_PORT`, `DB_USERNAME`, `DB_PASSWORD`, `DB_NAME`) et activer `DB_SSL=true` si le fournisseur l'exige. Fournir sa CA avec `DB_SSL_CA` ; ne jamais désactiver globalement la vérification TLS.
- Configurer `REDIS_URL` en `redis://` ou `rediss://` et `TRACKING_REDIS_TTL_SECONDS`.
- Configurer `CORS_ORIGINS` avec les seules origins web HTTPS autorisées, séparées par des virgules. Flutter natif n'est pas un client CORS navigateur.
- Laisser `TRUST_PROXY=false` jusqu'à connaître précisément la chaîne de proxies. Définir ensuite le nombre de sauts ou un sous-réseau contrôlé afin que l'adresse IP utilisée par les limites OTP reste fiable.
- Utiliser `OTP_DELIVERY_PROVIDER=orange` avec les credentials Orange injectés comme secrets. Faire valider l'application, le sender name et le bundle SMS avant ouverture.
- **Alternative** : `OTP_DELIVERY_PROVIDER=twilio` avec `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_VERIFY_SERVICE_SID` (et optionnel `TWILIO_PHONE_NUMBER` pour envoi SMS direct sans Verify). Créer un Verify Service dans la console Twilio.
- Ne jamais définir `OTP_DEVELOPMENT_CODE` en production. Cette option de code fixe, réservée aux tests manuels locaux privés, provoque un refus de démarrage hors développement local.

Le backend refuse de démarrer en production si les secrets critiques, le mot de passe PostgreSQL, la configuration Orange ou les origins HTTPS sont absents ou faibles.

## PostgreSQL et migrations

`synchronize` reste toujours à `false`.

Nouvelle installation : créer une base vide puis appliquer le schéma de référence :

```sh
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f database/init.sql
```

`database/seed.sql` contient des données de développement et ne doit pas être exécuté automatiquement en production.

Base existante :

1. arrêter les écritures ou ouvrir une fenêtre de maintenance ;
2. produire une sauvegarde cohérente avec `pg_dump` ;
3. appliquer, une seule fois et dans l'ordre, chaque fichier non encore exécuté de `database/migrations/` avec `psql -v ON_ERROR_STOP=1 -f ...` ;
4. vérifier le schéma puis démarrer la nouvelle version du backend.

La migration OTP actuelle est transactionnelle. Aucun runner automatique complexe n'est introduit dans cette phase ; le journal des migrations appliquées doit être conservé par la procédure de déploiement.

Planifier des sauvegardes régulières, une rétention adaptée au besoin métier et au moins un test périodique de restauration sur une base isolée. Une sauvegarde jamais restaurée n'est pas considérée comme validée.

## Runtime

- `GET /health` est une sonde de liveness du processus HTTP. PostgreSQL et Redis doivent être monitorés séparément.
- Redis améliore la dernière position et la diffusion temps réel. Si Redis est indisponible, la lecture retombe sur PostgreSQL ; les performances et la fraîcheur du temps réel peuvent être dégradées.
- Les CORS HTTP et Socket.IO partagent la même liste d'origins explicites. Le mobile se connecte à l'API HTTPS/WSS configurée, sans localhost codé en production.
- Les shutdown hooks Nest ferment les ressources gérées lors de `SIGTERM` ou `SIGINT`.
- Ne jamais journaliser mots de passe, OTP, JWT, refresh tokens, tokens Orange, secrets ni le flux continu de coordonnées GPS. Conserver des logs de démarrage, erreurs serveur et dépendances sans donnée sensible.
- Ne jamais retourner de stack trace, requête SQL, chemin interne ou configuration secrète au client.

Les Dockerfiles backend et Admin sont multi-stage et ne rendent pas Docker Compose obligatoire en production. `compose.infrastructure.yml` sert uniquement au développement et aux tests locaux de PostgreSQL/Redis.

## Admin Next.js et domaines

Construire l'Admin avec `NEXT_PUBLIC_API_BASE_URL=https://...`. Le build standalone est disponible pour un runtime Node minimal.

Dans un modèle `admin.example.com` / `api.example.com`, les cookies de session restent host-only sur l'Admin : ils sont `HttpOnly`, `Secure` et `SameSite=Lax`, puis les Route Handlers BFF transmettent le Bearer au backend côté serveur. Il n'est pas nécessaire de partager ces cookies avec le domaine API. L'origin Admin doit néanmoins figurer dans `CORS_ORIGINS` si un accès navigateur direct ou Socket.IO est utilisé.

Le domaine final, le reverse proxy, les certificats et le nombre de sauts proxy restent à décider avant déploiement.

## Mobile

- Construire avec `--dart-define=API_BASE_URL=https://...`. Une release refuse une URL absente ou non HTTPS.
- Configurer une clé de signature Android de production dans la pipeline ; ne jamais utiliser la clé debug.
- Le cleartext Android local est limité au manifeste debug. iOS ne possède pas d'exception ATS globale.
- Les tuiles OpenStreetMap conservent l'attribution visible et le user-agent applicatif. Avant une forte charge, vérifier la politique d'usage, le cache et le besoin d'un fournisseur de tuiles dédié.

## Monitoring et exploitation

Surveiller au minimum : disponibilité `/health`, taux et latence HTTP, erreurs `5xx`, connexions et espace PostgreSQL, sauvegardes, disponibilité/mémoire Redis, erreurs Orange SMS, déclenchements de rate-limit OTP, connexions/erreurs Socket.IO, CPU, mémoire, disque et redémarrages du runtime.

Avant chaque mise en production :

- vérifier les secrets et les domaines sans les afficher dans les logs ;
- sauvegarder PostgreSQL et tester la procédure de rollback applicatif ;
- appliquer les migrations avant de démarrer le backend ;
- vérifier PostgreSQL, Redis, Orange SMS, CORS, proxy/IP OTP et HTTPS ;
- tester `/health`, login Admin, OTP sur un numéro autorisé, création/lifecycle livraison et tracking ;
- vérifier les cookies Admin et la signature Android ;
- confirmer alertes, rétention des logs, sauvegardes et restauration.

## Décisions encore ouvertes

Les audits `npm audit --omit=dev` backend et Admin ne signalent aucune vulnérabilité au moment de cette phase. L'audit complet relève cinq alertes côté backend liées à l'outil de déploiement de développement `@nestjs/mau`, et cinq côté Admin liées à `eslint-config-next`. Ces outils ne sont pas inclus dans les runtimes Docker. Leur nettoyage reste à traiter avant de les utiliser dans une pipeline de déploiement ; les remédiations automatiques proposées changent des versions majeures et ne sont pas appliquées ici.

- hébergeur et région ;
- domaines définitifs et reverse proxy ;
- PostgreSQL/Redis managés ou auto-hébergés ;
- secret manager et rotation des secrets ;
- fournisseur de monitoring/logs ;
- cadence/rétention des sauvegardes ;
- stratégie de tuiles cartographiques à l'échelle ;
- gestion et stockage sécurisé de la signature Android.
