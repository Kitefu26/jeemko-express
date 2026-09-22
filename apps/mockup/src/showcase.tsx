import { Bell, Box, LayoutDashboard, Palette, Smartphone, Truck } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  AvailabilityBadge,
  Avatar,
  DeliveryCard,
  DeliveryMark,
  DriverCard,
  EmptyState,
  LoadingState,
  Logo,
  NotificationCard,
  PackageTypeCard,
  PriceCard,
  PrimaryButton,
  SecondaryButton,
  StatusBadge,
} from './components';
import { deliveries, drivers } from './data';
import type { DeliveryStatus } from './types';

const clientScreens = [
  ['Splash', '/client/splash'], ['Bienvenue', '/client/welcome'], ['Inscription', '/client/register'], ['Connexion', '/client/login'],
  ['Accueil', '/client/home'], ['Nouvelle livraison', '/client/new-delivery'], ['Tarif', '/client/quote'], ['Confirmation', '/client/confirmation'],
  ['Succès', '/client/success'], ['Mes livraisons', '/client/deliveries'], ['Détail', '/client/deliveries/1'], ['Tracking', '/client/tracking'],
  ['Livrée', '/client/delivered'], ['Notifications', '/client/notifications'], ['Profil', '/client/profile'],
];
const driverScreens = [['Connexion', '/driver/login'], ['Courses', '/driver/courses'], ['Course affectée', '/driver/assigned'], ['Course active', '/driver/active'], ['Livraison terminée', '/driver/delivered'], ['Notifications', '/driver/notifications'], ['Profil', '/driver/profile']];
const adminScreens = [['Tableau de bord', '/admin'], ['Livraisons', '/admin/deliveries'], ['Affectation', '/admin/assign'], ['Livreurs', '/admin/drivers'], ['Clients', '/admin/clients']];

function ScreenLinks({ items }: { items: string[][] }) {
  return <div className="screen-links">{items.map(([label, href], index) => <Link to={href} key={href}><span>{String(index + 1).padStart(2, '0')}</span><strong>{label}</strong><i>↗</i></Link>)}</div>;
}

export function Showcase() {
  const statuses: DeliveryStatus[] = ['PENDING', 'CONFIRMED', 'ASSIGNED', 'ACCEPTED', 'PICKED_UP', 'IN_TRANSIT', 'DELIVERED', 'CANCELLED', 'FAILED'];
  return <div className="showcase">
    <header className="showcase-hero">
      <nav><Logo /><div><a href="#screens">Écrans</a><a href="#components">Composants</a><Link to="/client/welcome">Ouvrir la maquette</Link></div></nav>
      <div className="showcase-hero__content"><span className="kicker"><Palette /> Design system · MVP 2026</span><h1>Livrer Dakar,<br /><em>avec confiance.</em></h1><p>Une maquette navigable pour aligner l’expérience Client, les opérations Livreur et le pilotage Admin de Jeem’ko Express.</p><div><Link className="button button--primary" to="/client/welcome">Parcours Client</Link><Link className="button button--secondary" to="/admin">Dashboard Admin</Link></div></div>
      <div className="showcase-phone"><div><small>Bonjour, Awa 👋🏾</small><h2>Besoin d’envoyer<br />un colis ?</h2><DeliveryMark size="large" className="mini-bike" /><button>Nouvelle livraison</button></div></div>
    </header>
    <main>
      <section className="showcase-intro" id="screens"><span>01 — Expériences</span><h2>Trois interfaces.<br />Une même promesse.</h2><p>Chaque parcours reprend le même langage chaleureux, avec une densité et une navigation adaptées au contexte d’usage.</p></section>
      <section className="experience-grid">
        <article><span className="experience-icon"><Smartphone /></span><small>15 écrans · Mobile</small><h3>Application Client</h3><p>Commander, suivre et consulter ses livraisons sans friction.</p><ScreenLinks items={clientScreens} /></article>
        <article><span className="experience-icon experience-icon--driver"><Truck /></span><small>7 écrans · Mobile terrain</small><h3>Application Livreur</h3><p>Traiter une affectation et faire progresser une course, une action à la fois.</p><ScreenLinks items={driverScreens} /></article>
        <article><span className="experience-icon experience-icon--admin"><LayoutDashboard /></span><small>5 écrans · Desktop</small><h3>Administration</h3><p>Superviser les livraisons, les clients et les disponibilités terrain.</p><ScreenLinks items={adminScreens} /></article>
      </section>
      <section className="component-showcase" id="components">
        <div className="showcase-intro"><span>02 — Fondations</span><h2>Composants Jeem’ko.</h2><p>Un catalogue partagé, documenté et pensé pour être transposé ensuite dans Flutter.</p></div>
        <div className="component-grid">
          <article className="component-card"><small>Boutons</small><PrimaryButton>Action principale</PrimaryButton><SecondaryButton>Action secondaire</SecondaryButton></article>
          <article className="component-card"><small>Statuts livraison</small><div className="badge-cloud">{statuses.map(status => <StatusBadge key={status} status={status} />)}</div></article>
          <article className="component-card"><small>Disponibilité</small><div className="badge-cloud"><AvailabilityBadge availability="AVAILABLE" /><AvailabilityBadge availability="BUSY" /><AvailabilityBadge availability="OFFLINE" /></div></article>
          <article className="component-card component-card--wide"><small>Carte livraison</small><DeliveryCard delivery={deliveries[0]} /></article>
          <article className="component-card"><small>Tarif backend</small><PriceCard /></article>
          <article className="component-card"><small>Livreur</small><DriverCard driver={drivers[0]} /></article>
          <article className="component-card"><small>Types de colis</small><div className="package-grid"><PackageTypeCard label="Petit" size="small" /><PackageTypeCard label="Moyen" size="medium" selected /><PackageTypeCard label="Gros" size="large" /></div></article>
          <article className="component-card"><small>Notification</small><NotificationCard title="Votre colis est en route" message="Mamadou se dirige vers Almadies." time="À l’instant" unread /></article>
          <article className="component-card"><small>États système</small><LoadingState /><EmptyState title="Aucune livraison" message="Créez votre première demande." /></article>
          <article className="component-card component-card--identity"><small>Identité</small><Logo /><div className="avatar-row"><Avatar initials="AD" /><Avatar initials="MF" /><span><Bell /></span><span><Box /></span></div></article>
        </div>
      </section>
    </main>
    <footer><Logo /><p>Maquette statique — aucune connexion au backend, à Redis ou à un service cartographique.</p><Link to="/client/welcome">Commencer la visite →</Link></footer>
  </div>;
}
