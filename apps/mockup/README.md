# Maquette UI/UX Jeem'ko Express

Prototype web statique et navigable des expériences Client, Livreur et Admin. Cette application utilise uniquement des données mock : elle ne contacte ni le backend NestJS, ni PostgreSQL, ni Redis, ni un service cartographique.

## Installation et lancement

```bash
cd apps/mockup
npm install
npm run dev
```

Vite affiche l'URL locale, généralement `http://localhost:5173`.

## Contrôles

```bash
npm run typecheck
npm run lint
npm run build
npm run preview
```

## Structure

- `src/components.tsx` : design system et composants partagés ;
- `src/client.tsx` : écrans du parcours Client ;
- `src/driver.tsx` : écrans du parcours Livreur ;
- `src/admin.tsx` : écrans desktop d'administration ;
- `src/showcase.tsx` : catalogue des écrans et composants ;
- `src/data.ts` : données fictives cohérentes avec le seed PostgreSQL ;
- `src/styles.css` : tokens, styles responsive et animations.

## Routes principales

- `/showcase` : index de revue de tous les écrans et composants ;
- `/client/welcome` : départ du parcours Client ;
- `/client/home` : accueil Client connecté ;
- `/client/new-delivery` : création d'une livraison ;
- `/client/tracking` : suivi temps réel simulé ;
- `/driver/login` : départ du parcours Livreur ;
- `/driver/courses` : courses affectées ;
- `/driver/active` : cycle opérationnel simulé ;
- `/admin` : tableau de bord Admin ;
- `/admin/deliveries` : liste des livraisons ;
- `/admin/assign` : affectation d'un livreur.

Les boutons de ces écrans permettent de parcourir les scénarios sans API. Un rechargement réinitialise les états locaux.
