import { useState } from 'react';
import { Bell, Bike, Box, ChevronRight, LogOut, MapPin, Navigation, Phone, ShieldCheck } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { AppHeader, AvailabilityBadge, Avatar, DeliveryCard, DeliveryMark, DriverCard, LocationField, MapMock, MobileShell, NotificationCard, PrimaryButton, SecondaryButton, StatusBadge, SuccessVisual, TextInput } from './components';
import { deliveries, drivers } from './data';
import type { DeliveryStatus, DriverAvailability } from './types';

export function DriverLoginScreen() {
  const navigate = useNavigate();
  return <MobileShell noNav><div className="driver-login"><div className="driver-login__hero"><span><DeliveryMark size="large" /></span><small>Espace livreur</small><h1>Prêt à prendre la route ?</h1><p>Retrouvez vos courses et accompagnez chaque colis jusqu’à destination.</p></div><div className="driver-login__form"><TextInput label="Téléphone" defaultValue="+221 77 321 45 67" /><TextInput label="Mot de passe" type="password" defaultValue="motdepasse" /><PrimaryButton onClick={() => navigate('/driver/courses')}>Se connecter</PrimaryButton><Link to="/client/welcome">Retour à l’espace client</Link></div></div></MobileShell>;
}

export function DriverCoursesScreen() {
  const [availability, setAvailability] = useState<DriverAvailability>('AVAILABLE');
  return <MobileShell role="driver"><header className="driver-home-header"><div><small>Bonjour, Mamadou</small><h1>Mes courses</h1></div><button aria-label="Notifications"><Bell /><i>1</i></button></header><div className="screen-content driver-content"><section className="availability-card"><div><span className="live-dot" /><small>Ma disponibilité</small><AvailabilityBadge availability={availability} /></div><div className="availability-switch">{(['OFFLINE', 'AVAILABLE'] as DriverAvailability[]).map(x => <button className={availability === x ? 'active' : ''} onClick={() => setAvailability(x)} key={x}>{x === 'OFFLINE' ? 'Hors ligne' : 'Disponible'}</button>)}</div></section><div className="driver-summary"><div><strong>2</strong><span>Courses affectées</span></div><div><strong>6</strong><span>Terminées cette semaine</span></div></div><div className="tabs"><button className="active">À traiter <i>2</i></button><button>En cours</button><button>Terminées</button></div>{availability === 'AVAILABLE' ? <div className="delivery-list"><DeliveryCard delivery={deliveries[2]} href="/driver/assigned" action="Voir la course" /><DeliveryCard delivery={{...deliveries[3], status: 'ASSIGNED'}} href="/driver/assigned" action="Voir la course" /></div> : <div className="offline-message"><ShieldCheck /><h3>Vous êtes hors ligne</h3><p>Passez en disponible pour consulter les courses affectées.</p></div>}</div></MobileShell>;
}

export function DriverAssignedDeliveryScreen() {
  const navigate = useNavigate();
  return <MobileShell noNav><AppHeader title="Course affectée" back /><div className="screen-content assigned-screen"><div className="assignment-banner"><StatusBadge status="ASSIGNED" /><span>Nouvelle affectation</span><small>Il y a 2 min</small></div><section className="summary-card"><LocationField type="pickup" locality="Pikine" address="Tally Bou Mack, lot 12" /><LocationField type="delivery" locality="Mermoz" address="Mermoz Pyrotechnie, porte 6" /></section><div className="metric-row"><div><small>Tarif</small><strong>2 500 FCFA</strong></div><div><small>Colis</small><strong>Gros colis</strong></div></div><section className="summary-card recipient-card"><Avatar initials="MD" /><div><small>Destinataire</small><strong>Marième Diop</strong><span>+221 78 111 22 33</span></div><a href="tel:+221781112233" aria-label="Appeler"><Phone /></a></section><section className="package-note"><Box /><span><small>Informations colis</small><strong>Petit équipement électroménager</strong><p>Manipuler avec précaution.</p></span></section><PrimaryButton onClick={() => navigate('/driver/active')}>Accepter la course</PrimaryButton><SecondaryButton onClick={() => navigate('/driver/courses')}>Refuser</SecondaryButton><p className="flow-note">Un refus remet la livraison au statut En attente.</p></div></MobileShell>;
}

export function DriverActiveDeliveryScreen() {
  const navigate = useNavigate();
  const [status, setStatus] = useState<Extract<DeliveryStatus, 'ACCEPTED' | 'PICKED_UP' | 'IN_TRANSIT'>>('ACCEPTED');
  const action = status === 'ACCEPTED' ? 'Colis récupéré' : status === 'PICKED_UP' ? 'Démarrer la livraison' : 'Marquer comme livré';
  const next = () => {
    if (status === 'ACCEPTED') setStatus('PICKED_UP');
    else if (status === 'PICKED_UP') setStatus('IN_TRANSIT');
    else navigate('/driver/delivered');
  };
  return <MobileShell noNav className="driver-active-stage"><div className="tracking-header driver-map-header"><Link to="/driver/courses">←</Link><span><strong>Course active</strong><small>JEX-20260922-A7K9M2</small></span><StatusBadge status={status} /></div><MapMock /><section className="driver-route-panel"><div className="driver-route-panel__handle" /><div className="next-stop"><span><MapPin /></span><div><small>{status === 'ACCEPTED' ? 'Point de retrait' : 'Destination'}</small><h2>{status === 'ACCEPTED' ? 'Sacré-Cœur' : 'Almadies'}</h2><p>{status === 'ACCEPTED' ? 'Rue SC-93, près de la pharmacie' : 'Route des Almadies, immeuble Horizon'}</p></div>{/* MOCKUP ONLY: visual ETA, not provided by the backend. */}<span className="eta" title="ETA fictif de la maquette">12<br /><small>min</small></span></div><div className="client-strip"><Avatar initials="AD" /><span><small>Contact</small><strong>{status === 'ACCEPTED' ? 'Awa Diallo' : 'Fatou Ndiaye'}</strong></span><button aria-label="Appeler"><Phone /></button><button aria-label="Itinéraire"><Navigation /></button></div><PrimaryButton onClick={next}>{action} <ChevronRight /></PrimaryButton><p className="gps-note"><span className="pulse" /> Position GPS simulée · mise à jour maintenant</p></section></MobileShell>;
}

export function DriverDeliveredScreen() {
  const navigate = useNavigate();
  return <MobileShell noNav><div className="success-screen driver-success"><SuccessVisual kind="driver" /><small>Course terminée</small><h1>Livraison effectuée !</h1><p>Le colis a bien été remis à sa destinataire.</p><div className="delivery-receipt"><div><span>Suivi</span><strong>JEX-20260922-A7K9M2</strong></div><div><span>Destination</span><strong>Almadies</strong></div><div><span>Tarif</span><strong>2 000 FCFA</strong></div></div><div className="available-again"><span className="live-dot" /><p><small>Votre disponibilité</small><strong>Disponible</strong></p></div><PrimaryButton onClick={() => navigate('/driver/courses')}>Retour aux courses</PrimaryButton></div></MobileShell>;
}

export function DriverNotificationsScreen() {
  return <MobileShell role="driver"><AppHeader title="Notifications" /><div className="screen-content"><div className="notification-tools"><span>1 non lue</span><button>Tout marquer comme lu</button></div><NotificationCard title="Nouvelle livraison affectée" message="Une course Pikine → Mermoz vous a été affectée." time="Il y a 2 min" unread /><NotificationCard title="Course terminée" message="La livraison JEX-20260921-R4P8L1 est terminée." time="Hier, 16:45" /></div></MobileShell>;
}

export function DriverProfileScreen() {
  return <MobileShell role="driver"><AppHeader title="Mon profil" /><div className="screen-content profile-screen"><div className="profile-card profile-card--driver"><Avatar initials="MF" size="large" /><h2>Mamadou Fall</h2><AvailabilityBadge availability="AVAILABLE" /></div><section className="profile-details"><DriverCard driver={drivers[0]} /><div><Phone /><span><small>Téléphone</small><strong>+221 77 321 45 67</strong></span></div><div><Bike /><span><small>Véhicule</small><strong>Scooter · DK-1234-AB</strong></span></div></section><Link className="logout-link" to="/driver/login"><LogOut /> Se déconnecter</Link></div></MobileShell>;
}
