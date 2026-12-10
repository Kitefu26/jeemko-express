# Jeem'ko Express — Administration

Fondation Next.js du dashboard réservé aux comptes `ADMIN` actifs.

## Installation et lancement

```bash
npm --prefix ../../packages/design-tokens run build -- --target admin
npm install
npm run dev
```

L'application est disponible sur `http://localhost:3000` par défaut. Si le backend utilise déjà ce port, lancer Next.js sur un autre port, par exemple `npm run dev -- -p 3001`.

Copier `.env.example` vers `.env.local` et adapter si nécessaire :

```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:3000
```

Cette valeur est la seule source de configuration de l'URL backend.

## Authentification Admin

- `/login` utilise le contrat password backend `POST /auth/login`.
- Seuls les utilisateurs `ADMIN` et `ACTIVE` sont acceptés. Une session CLIENT ou DRIVER reçue du backend est immédiatement révoquée et refusée.
- Les JWT ne sont jamais placés dans `localStorage`, `sessionStorage` ou le JavaScript navigateur. Les Route Handlers Next.js les conservent dans des cookies `HttpOnly`, `SameSite=Lax`, et `Secure` en production.
- `/api/auth/session` recharge systématiquement le profil avec `GET /auth/me`. Une réponse `401` déclenche une rotation single-flight via `POST /auth/refresh`, puis un seul nouvel essai.
- La déconnexion appelle `POST /auth/logout`, puis efface toujours les cookies locaux, même si le backend est indisponible.

Cette stratégie BFF est pragmatique pour le MVP et ne nécessite aucune modification du backend actuel, qui retourne encore ses tokens dans le corps JSON.

## Architecture

- `app/` : routes App Router et Route Handlers Auth ;
- `components/auth/` : contexte de session et formulaire de connexion ;
- `components/admin/` : shell et navigation ;
- `lib/auth/` : contrats, client backend, validation des rôles, refresh et cookies ;
- `lib/api/` : client navigateur centralisé vers le BFF ;
- `test/` : tests ciblés Auth, protection des routes et sidebar.

## Routes

- `/login` : authentification Admin réelle ;
- `/admin` : dashboard calculé depuis les vraies livraisons retournées par `GET /admin/deliveries` ;
- `/admin/deliveries` : liste réelle, filtres serveur par statut, recherche locale, actualisation et détail depuis la ligne sélectionnée ;
- `/admin/drivers` : liste réelle des livreurs `AVAILABLE`, avec actualisation manuelle et états loading, empty et error/retry.

## Livraisons et statistiques

- Le BFF `/api/admin/deliveries` transmet les cookies `HttpOnly` au backend sous forme de Bearer, avec le même mécanisme de rotation single-flight que la session Admin.
- Les filtres utilisent le contrat backend `GET /admin/deliveries?status=...`. La recherche textuelle s’applique seulement aux données déjà chargées et ne crée aucun endpoint supplémentaire.
- Le backend ne fournit pas de route Admin de détail ni de relations client/localité dans cette réponse. Le panneau de détail affiche donc exclusivement les champs de l’entité sélectionnée : identifiants, adresses, destinataire, colis, prix snapshot, statut et timestamps.
- Les compteurs sont calculés sans valeur fictive : total, `PENDING`, `DELIVERED`, et « En cours » défini par `ASSIGNED`, `ACCEPTED`, `PICKED_UP` ou `IN_TRANSIT`.
- Les prix sont affichés en FCFA depuis le snapshot serveur ; ils ne sont jamais recalculés dans l’Admin.

## Livreurs et affectation

- Le BFF `/api/admin/drivers/available` consomme `GET /admin/drivers/available` et n’expose au navigateur que les données réellement retournées par le backend.
- Une livraison `PENDING` ou `CONFIRMED` peut être affectée depuis la liste avec `PATCH /admin/deliveries/:deliveryId/assign`. Aucun autre statut ne présente cette action.
- Après succès, la liste des livraisons et celle des livreurs disponibles sont rechargées. Le dashboard recalcule ses compteurs à partir des données serveur lors de son prochain chargement.
- Un conflit `409` affiche un message explicite et recharge les deux listes sans réessai automatique.
- L’affectation fait passer la livraison à `ASSIGNED`, mais le backend actuel conserve le livreur `AVAILABLE` jusqu’à son acceptation. L’Admin ne simule donc jamais un état `BUSY`.

## État final du MVP Admin

- Le dashboard, les neuf filtres de livraison, la recherche locale, le détail, la liste des livreurs disponibles et l’affectation utilisent exclusivement les données backend réelles.
- Les sessions ADMIN actives supportent la restauration après rechargement, la rotation du refresh token et un seul rejeu de la requête protégée. Les comptes CLIENT, DRIVER, SUSPENDED ou DISABLED restent refusés.
- Les panneaux de détail et d’affectation reçoivent le focus, le conservent pour la navigation au clavier et se ferment avec `Échap`. Le focus revient ensuite au déclencheur.
- Limites actuelles : aucune création ou modification de livreur, désaffectation, réaffectation, gestion d’utilisateurs, carte/GPS Admin, tracking live ou paiement.

## Vérifications

```bash
npm run lint
npm test
npm run build
```

## Production

`NEXT_PUBLIC_API_BASE_URL` est incorporée au build Next.js. Elle doit donc contenir l'URL publique définitive de l'API et utiliser HTTPS hors localhost. Les JWT restent dans des cookies `HttpOnly`, `Secure` et `SameSite=Lax` appartenant au domaine Admin ; le BFF Next.js contacte ensuite l'API côté serveur.

Depuis la racine du dépôt, le build Docker génère les tokens CSS avant le build standalone.

```sh
docker build \
  -f apps/admin/Dockerfile \
  --build-arg NEXT_PUBLIC_API_BASE_URL=https://api.example.invalid \
  -t jeemko-admin .
```

Le choix des domaines, du reverse proxy et de la plateforme d'hébergement reste une décision de déploiement. Voir `docs/production.md`.
