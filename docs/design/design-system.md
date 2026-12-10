# Design system — Jeem'ko Express

Cette documentation décrit la maquette web de revue située dans `apps/mockup`. Elle prépare l'implémentation Flutter future sans constituer l'application de production.

## Génération des tokens

Depuis la racine du dépôt, lancez `node packages/design-tokens/build-tokens.js`
avant le premier lancement de l’application Flutter et après toute modification
de `packages/design-tokens/tokens.json`. Cette commande génère aussi le CSS de
l’administration et le fichier d’import Figma.

## Direction visuelle

La référence `reference-jeemko.png` combine une palette chocolat et crème, des cartes blanches, de grands arrondis et des illustrations de livraison urbaine. La maquette conserve cette chaleur locale tout en renforçant la grille, les espacements, le contraste et la cohérence entre les trois rôles.

## Palette

| Token | Valeur | Usage |
| --- | --- | --- |
| `primary` | `#713817` | CTA, identité, navigation active |
| `primary-dark` | `#3B1D12` | Sidebar Admin, fonds forts |
| `secondary` | `#E8C79F` | Accent caramel |
| `background` | `#F8F3EC` | Fond crème |
| `surface` | `#FFFFFF` | Cartes et formulaires |
| `text` | `#251914` | Texte principal |
| `muted` | `#756861` | Métadonnées |
| `border` | `#E8DFD6` | Séparateurs et contours |
| `success` | `#257A5A` | Livrée, disponible |
| `warning` | `#A75D13` | En attente, affectée |
| `error` | `#B53D3D` | Échec, annulée |
| `info` | `#28719C` | Acceptée, récupérée, en transit |

La couleur n'est jamais le seul indicateur : chaque badge associe un point, une couleur et un libellé.

## Typographie

La maquette utilise une pile système légalement disponible : `Segoe UI`, `Arial`, sans-serif. `Manrope` et `DM Sans` sont prévues en tête de pile lorsqu'elles sont installées localement. La hiérarchie comprend Display (43–65 px), H1 (23–28 px mobile), H2 (15–21 px), Body (12–16 px), Small (9–11 px) et Caption (8–9 px).

## Espacement et rayons

- grille de base : 4 px ;
- espacements usuels : 8, 12, 16, 20, 24, 32 et 40 px ;
- rayons : 12 px (`small`), 18 px (`medium`), 26 px (`large`), 36 px (`extra large`) ;
- zone tactile minimale des actions structurantes : environ 44 × 44 px.

## Composants

- boutons `PrimaryButton`, `SecondaryButton`, `IconButton` ;
- champs `TextInput`, `SelectInput`, `LocationField` ;
- structures `AppHeader`, `BottomNavigation`, `AdminShell` ;
- métier `DeliveryCard`, `PriceCard`, `DriverCard`, `PackageTypeCard`, `Timeline` ;
- retours `StatusBadge`, `NotificationCard`, `EmptyState`, `LoadingState`, `Modal` ;
- identité `Logo`, `Avatar`, `SuccessVisual`, `MapMock`.

`MapMock` est une illustration CSS/SVG locale : aucune carte réelle, clé API ou position GPS n'est utilisée.

## Statuts

| Backend | Libellé français |
| --- | --- |
| `PENDING` | En attente |
| `CONFIRMED` | Confirmée |
| `ASSIGNED` | Livreur affecté |
| `ACCEPTED` | Acceptée |
| `PICKED_UP` | Colis récupéré |
| `IN_TRANSIT` | En cours de livraison |
| `DELIVERED` | Livrée |
| `CANCELLED` | Annulée |
| `FAILED` | Échec |

Disponibilités Livreur : `OFFLINE` → Hors ligne, `AVAILABLE` → Disponible, `BUSY` → En livraison.

## Navigation et écrans

### Client

Navigation basse : Accueil, Livraisons, Notifications, Profil. Le parcours de commande va de la sélection des localités à la confirmation, puis au suivi. Le tarif est présenté comme le résultat des zones de livraison et jamais comme un calcul par distance.

### Livreur

Navigation basse : Courses, Course active, Notifications, Profil. Une seule transition métier est proposée selon le statut : récupérer, démarrer la livraison ou marquer comme livré.

### Admin

Navigation latérale desktop : Tableau de bord, Livraisons, Livreurs, Clients. La maquette ne comporte aucun module Paiements ni statistique financière.

## Responsive et accessibilité

Les écrans Client et Livreur ciblent 390 × 844 px et occupent toute la largeur sous 700 px. L'Admin est desktop-first et conserve une largeur de travail minimale pour ses tables. Les formulaires ont des labels visibles, les contrôles ont un focus explicite, les contrastes sont renforcés et les icônes d'action possèdent un nom accessible.

## Éléments volontairement exclus

Wave, Orange Money, carte bancaire, paiement à la livraison, notation par étoiles, Google Maps et toute connexion API ont été retirés. Ils figurent dans la référence visuelle mais ne sont pas supportés par le MVP backend actuel.

## Captures de contrôle

Les rendus Client, Livreur, Admin et Showcase conservés pour la revue visuelle sont indexés dans `docs/design/screenshots/README.md`.

## Mockup-only elements

Les éléments suivants servent uniquement à rendre les parcours visuels évaluables. Ils ne décrivent pas des fonctionnalités disponibles dans le backend et ne doivent pas être portés tels quels dans Flutter :

- **Carte fictive** : `MapMock` est une illustration CSS/SVG locale, sans service Maps, sans clé API, sans position GPS réelle et sans calcul d'itinéraire.
- **ETA fictif** : la valeur « 12 min » est une donnée visuelle fixe. Le backend ne fournit pas encore d'ETA temps réel fiable.
- **Simulation de livraison** : le bouton « Simuler la livraison » est un raccourci de démonstration vers l'écran livré. Cette action ne doit pas exister dans l'application Flutter.
- **Statistiques Admin fictives** : les volumes, répartitions et compteurs du dashboard sont des données mock et non des agrégats calculés par le backend.

Lors de l'implémentation Flutter, la carte et les informations de trajet devront être remplacées par les intégrations mobiles retenues. Aucun ETA ne devra être présenté comme fiable tant qu'un service métier dédié ne le fournit pas.
