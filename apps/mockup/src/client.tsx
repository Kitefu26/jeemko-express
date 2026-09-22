import { useState } from 'react';
import { Bell, Bike, Box, CheckCircle2, ChevronRight, CircleUserRound, LockKeyhole, LogOut, Mail, MapPin, Package, Phone, Plus, Send, ShieldCheck, Sparkles, UserRound } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AppHeader, Avatar, DeliveryCard, EmptyState, IconButton, LocationField, MapMock, MobileShell, NotificationCard, PackageTypeCard, PriceCard, PrimaryButton, SecondaryButton, SectionTitle, StatusBadge, SuccessVisual, TextInput, Timeline } from './components';
import { deliveries, localities, notifications } from './data';

export function ClientSplashScreen() {
  const navigate = useNavigate();
  return <MobileShell noNav className="splash-stage"><section className="splash" onClick={() => navigate('/client/welcome')}>
    <div className="splash__orb"><Send size={66} /><span><Package size={38} /></span></div>
    <div className="splash__logo"><strong>Jeem’ko</strong><b>Express</b></div><p>Plus proche de vous !</p><small>Toucher pour continuer</small>
  </section></MobileShell>;
}

export function ClientWelcomeScreen() {
  const navigate = useNavigate();
  return <MobileShell noNav className="welcome-stage"><section className="welcome">
    <div className="welcome__art"><span className="sun" /><span className="building building--one" /><span className="building building--two" /><div className="courier"><Bike size={92} /><Box size={34} /></div></div>
    <div className="welcome__content"><div className="wordmark"><Send /><span><strong>Jeem’ko</strong><small>Express</small></span></div><h1>Vos livraisons,<br /><em>en toute confiance.</em></h1><p>Envoyez vos colis partout à Dakar, simplement et sereinement.</p><PrimaryButton onClick={() => navigate('/client/register')}>Créer un compte</PrimaryButton><SecondaryButton onClick={() => navigate('/client/login')}>Se connecter</SecondaryButton><small>Rapide <b>•</b> Fiable <b>•</b> Partout à Dakar</small></div>
  </section></MobileShell>;
}

export function ClientRegisterScreen() {
  const navigate = useNavigate();
  return <MobileShell noNav><AppHeader title="Créer un compte" back /><div className="screen-content auth-screen"><div className="auth-intro"><span><Sparkles /></span><h2>Bienvenue chez Jeem’ko</h2><p>Quelques informations et votre compte sera prêt.</p></div><div className="form-grid form-grid--two"><TextInput label="Prénom" placeholder="Awa" /><TextInput label="Nom" placeholder="Diallo" /></div><TextInput label="Téléphone" type="tel" placeholder="+221 77 000 00 00" /><TextInput label="Email (optionnel)" type="email" placeholder="awa@exemple.sn" /><TextInput label="Mot de passe" type="password" placeholder="8 caractères minimum" /><TextInput label="Confirmation" type="password" placeholder="Répétez le mot de passe" /><PrimaryButton onClick={() => navigate('/client/home')}>Créer mon compte</PrimaryButton><button className="text-link" onClick={() => navigate('/client/login')}>J’ai déjà un compte</button></div></MobileShell>;
}

export function ClientLoginScreen() {
  const navigate = useNavigate();
  return <MobileShell noNav><div className="login-hero"><Link to="/client/welcome" aria-label="Retour">←</Link><div className="wordmark wordmark--light"><Send /><span><strong>Jeem’ko</strong><small>Express</small></span></div><h1>Heureux de vous revoir.</h1><p>Connectez-vous pour suivre vos livraisons.</p></div><div className="screen-content login-card"><TextInput label="Téléphone" type="tel" defaultValue="+221 77 234 56 78" /><TextInput label="Mot de passe" type="password" defaultValue="motdepasse" /><PrimaryButton onClick={() => navigate('/client/home')}>Se connecter</PrimaryButton><p>Pas encore de compte ? <Link to="/client/register">S’inscrire</Link></p></div></MobileShell>;
}

export function ClientHomeScreen() {
  const navigate = useNavigate();
  return <MobileShell role="client"><header className="home-header"><div><small>Bonjour,</small><h1>Awa 👋🏾</h1></div><IconButton label="Notifications" onClick={() => navigate('/client/notifications')}><Bell /><i className="button-badge">2</i></IconButton></header><div className="screen-content home-content"><section className="client-hero"><span className="client-hero__shape" /><small>Livraison urbaine</small><h2>Besoin d’envoyer<br />un colis ?</h2><p>Un livreur fiable, au plus près de vous.</p><PrimaryButton onClick={() => navigate('/client/new-delivery')}><Plus size={18} /> Nouvelle livraison</PrimaryButton><div className="hero-bike"><Bike size={82} /><Box size={32} /></div></section><SectionTitle eyebrow="En direct" title="Livraison active" action={<Link to="/client/tracking">Suivre</Link>} /><DeliveryCard delivery={deliveries[0]} href="/client/tracking" /><SectionTitle title="Vos dernières livraisons" action={<Link to="/client/deliveries">Voir tout</Link>} />{deliveries.slice(1, 3).map(d => <DeliveryCard delivery={d} key={d.id} />)}<details className="empty-preview"><summary>Voir l’état vide</summary><EmptyState title="Aucune livraison" message="Votre première livraison apparaîtra ici." /></details></div></MobileShell>;
}

export function NewDeliveryScreen() {
  const navigate = useNavigate();
  const [packageType, setPackageType] = useState('Moyen colis');
  return <MobileShell noNav><AppHeader title="Nouvelle livraison" back /><div className="screen-content delivery-form"><div className="step-indicator"><b>1</b><span /><i>2</i><span /><i>3</i></div><p className="step-label">Informations de livraison</p><section><h2><MapPin /> Trajet</h2><div className="location-inputs"><label><span>Localité de départ</span><select defaultValue="Sacré-Cœur">{localities.map(x => <option key={x}>{x}</option>)}</select></label><TextInput label="Adresse exacte" defaultValue="Rue SC-93, près de la pharmacie" /><label><span>Localité d’arrivée</span><select defaultValue="Almadies">{localities.map(x => <option key={x}>{x}</option>)}</select></label><TextInput label="Adresse exacte" defaultValue="Route des Almadies, immeuble Horizon" /></div></section><section><h2><UserRound /> Destinataire</h2><TextInput label="Nom complet" defaultValue="Fatou Ndiaye" /><TextInput label="Téléphone" defaultValue="+221 77 234 56 78" /></section><section><h2><Package /> Colis</h2><div className="package-grid"><PackageTypeCard label="Petit" size="small" selected={packageType === 'Petit colis'} onClick={() => setPackageType('Petit colis')} /><PackageTypeCard label="Moyen" size="medium" selected={packageType === 'Moyen colis'} onClick={() => setPackageType('Moyen colis')} /><PackageTypeCard label="Gros" size="large" selected={packageType === 'Gros colis'} onClick={() => setPackageType('Gros colis')} /></div><label className="field"><span>Description (optionnelle)</span><textarea defaultValue="Documents dans une pochette scellée" /></label></section><PrimaryButton onClick={() => navigate('/client/quote')}>Voir le tarif <ChevronRight size={18} /></PrimaryButton></div></MobileShell>;
}

export function ClientQuoteScreen() {
  const navigate = useNavigate();
  return <MobileShell noNav><AppHeader title="Votre tarif" back /><div className="screen-content quote-screen"><div className="quote-check"><ShieldCheck /><span><strong>Itinéraire couvert</strong><small>Sacré-Cœur → Almadies</small></span></div><PriceCard /><section className="info-card"><h3>Comment ce tarif est-il calculé ?</h3><p>Jeem’ko identifie les zones associées aux localités choisies. Le tarif Zone B → Zone A est retourné par le backend.</p><strong>La distance GPS ne détermine pas le prix.</strong></section><PrimaryButton onClick={() => navigate('/client/confirmation')}>Continuer</PrimaryButton><SecondaryButton onClick={() => navigate('/client/new-delivery')}>Modifier les informations</SecondaryButton></div></MobileShell>;
}

export function DeliveryConfirmationScreen() {
  const navigate = useNavigate();
  return <MobileShell noNav><AppHeader title="Vérifier et confirmer" back /><div className="screen-content confirmation-screen"><div className="step-indicator step-indicator--final"><b><CheckCircle2 /></b><span /><b><CheckCircle2 /></b><span /><b>3</b></div><p className="step-label">Confirmation</p><section className="summary-card"><LocationField type="pickup" locality="Sacré-Cœur" address="Rue SC-93, près de la pharmacie" /><LocationField type="delivery" locality="Almadies" address="Route des Almadies, immeuble Horizon" /></section><section className="summary-card detail-list"><div><span><UserRound /></span><p><small>Destinataire</small><strong>Fatou Ndiaye</strong><em>+221 77 234 56 78</em></p></div><div><span><Box /></span><p><small>Colis</small><strong>Moyen colis</strong><em>Documents dans une pochette scellée</em></p></div></section><PriceCard /><PrimaryButton onClick={() => navigate('/client/success')}>Confirmer la livraison</PrimaryButton><p className="secure-note"><LockKeyhole /> Le tarif final est enregistré par Jeem’ko.</p></div></MobileShell>;
}

export function ClientSuccessScreen() {
  const navigate = useNavigate();
  return <MobileShell noNav><div className="success-screen"><SuccessVisual /><small>Demande envoyée</small><h1>Votre demande de livraison a été créée.</h1><p>Nous cherchons maintenant le meilleur livreur disponible.</p><div className="tracking-ticket"><span>Numéro de suivi</span><strong>JEX-20260922-A7K9M2</strong><small>Gardez ce numéro pour suivre votre colis</small></div><PrimaryButton onClick={() => navigate('/client/deliveries/1')}>Voir ma livraison</PrimaryButton><SecondaryButton onClick={() => navigate('/client/home')}>Retour à l’accueil</SecondaryButton></div></MobileShell>;
}

export function ClientDeliveriesScreen() {
  const [filter, setFilter] = useState('En cours');
  const shown = filter === 'Terminées' ? deliveries.filter(d => d.status === 'DELIVERED') : filter === 'Toutes' ? deliveries : deliveries.filter(d => d.status !== 'DELIVERED');
  return <MobileShell role="client"><AppHeader title="Mes livraisons" actions={<IconButton label="Rechercher"><span>⌕</span></IconButton>} /><div className="screen-content"><div className="segmented">{['En cours', 'Terminées', 'Toutes'].map(x => <button className={filter === x ? 'active' : ''} onClick={() => setFilter(x)} key={x}>{x}</button>)}</div><div className="delivery-list">{shown.map(d => <DeliveryCard key={d.id} delivery={d} />)}</div></div></MobileShell>;
}

export function ClientDeliveryDetailScreen() {
  const { id } = useParams();
  const delivery = deliveries.find(d => d.id === id) ?? deliveries[0];
  return <MobileShell noNav><AppHeader title="Détail de la livraison" back /><div className="screen-content delivery-detail"><div className="detail-heading"><div><small>Numéro de suivi</small><h2>{delivery.trackingNumber}</h2></div><StatusBadge status={delivery.status} /></div><section className="summary-card"><LocationField type="pickup" locality={delivery.pickup} address={delivery.pickupAddress} /><LocationField type="delivery" locality={delivery.delivery} address={delivery.deliveryAddress} /></section><div className="metric-row"><div><small>Tarif</small><strong>{delivery.price.toLocaleString('fr-FR')} FCFA</strong></div><div><small>Colis</small><strong>{delivery.packageType}</strong></div></div><section className="summary-card"><SectionTitle title="Progression" /> <Timeline status={delivery.status} /></section>{delivery.status === 'IN_TRANSIT' && <Link className="button button--primary" to="/client/tracking">Suivre sur la carte</Link>}</div></MobileShell>;
}

export function ClientTrackingScreen() {
  return <MobileShell noNav className="tracking-stage"><div className="tracking-header"><Link to="/client/deliveries/1">←</Link><span><strong>Suivi en temps réel</strong><small>JEX-20260922-A7K9M2</small></span><button>•••</button></div><MapMock /><section className="tracking-panel"><div className="tracking-panel__handle" /><div className="tracking-status"><span className="pulse" /><div><small>En cours de livraison</small><h2>Votre colis est en route</h2></div><span>12 min</span></div><Timeline status="IN_TRANSIT" compact /><div className="driver-mini"><Avatar initials="MF" /><span><small>Votre livreur</small><strong>Mamadou Fall</strong><em>Dernière mise à jour · maintenant</em></span><button aria-label="Appeler"><Phone /></button></div><Link className="button button--secondary" to="/client/delivered">Simuler la livraison</Link></section></MobileShell>;
}

export function ClientDeliveredScreen() {
  const navigate = useNavigate();
  return <MobileShell noNav><div className="success-screen delivered-screen"><SuccessVisual /><small>Livraison terminée</small><h1>Votre colis a été livré !</h1><p>Le colis a bien été remis à Fatou Ndiaye à Almadies.</p><div className="delivery-receipt"><div><span>Suivi</span><strong>JEX-20260922-A7K9M2</strong></div><div><span>Destination</span><strong>Almadies</strong></div><div><span>Tarif</span><strong>2 000 FCFA</strong></div></div><PrimaryButton onClick={() => navigate('/client/deliveries/1')}>Voir les détails</PrimaryButton><SecondaryButton onClick={() => navigate('/client/home')}>Retour à l’accueil</SecondaryButton></div></MobileShell>;
}

export function ClientNotificationsScreen() {
  const [allRead, setAllRead] = useState(false);
  return <MobileShell role="client"><AppHeader title="Notifications" /><div className="screen-content"><div className="notification-tools"><span>{allRead ? 'Tout est lu' : '2 non lues'}</span><button onClick={() => setAllRead(true)}>Tout marquer comme lu</button></div>{notifications.map(n => <NotificationCard key={n.type} {...n} unread={!allRead && n.unread} time={n.time} />)}</div></MobileShell>;
}

export function ClientProfileScreen() {
  return <MobileShell role="client"><AppHeader title="Mon profil" /><div className="screen-content profile-screen"><div className="profile-card"><Avatar initials="AD" size="large" /><h2>Awa Diallo</h2><p>Cliente depuis septembre 2026</p></div><section className="profile-details"><div><UserRound /><span><small>Nom complet</small><strong>Awa Diallo</strong></span></div><div><Phone /><span><small>Téléphone</small><strong>+221 77 234 56 78</strong></span></div><div><Mail /><span><small>Email</small><strong>awa.diallo@exemple.sn</strong></span></div></section><SecondaryButton><CircleUserRound /> Modifier le profil</SecondaryButton><Link className="logout-link" to="/client/welcome"><LogOut /> Se déconnecter</Link></div></MobileShell>;
}
