import { useState } from 'react';
import { Bell, Bike, Box, CheckCircle2, ChevronDown, CircleDot, Clock3, MapPin, PackageCheck, PackageOpen, Search, Truck, UsersRound } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { AdminShell, AvailabilityBadge, Avatar, DriverCard, Logo, Modal, PrimaryButton, StatusBadge } from './components';
import { deliveries, drivers } from './data';

function AdminHeader({ eyebrow, title }: { eyebrow: string; title: string }) {
  return <header className="admin-header"><div><small>{eyebrow}</small><h1>{title}</h1></div><div><label className="admin-search"><Search /><input aria-label="Rechercher" placeholder="Rechercher…" /></label><button className="admin-notifications" aria-label="Notifications"><Bell /><i>3</i></button><Avatar initials="PD" size="small" /></div></header>;
}

function DeliveryTable({ full = false }: { full?: boolean }) {
  return <div className="table-wrap"><table><thead><tr><th>Tracking</th><th>Client</th>{full && <th>Départ</th>}<th>Trajet</th><th>Tarif</th><th>Statut</th><th>Livreur</th>{full && <th>Date</th>}<th /></tr></thead><tbody>{deliveries.map(d => <tr key={d.id}><td><code>{d.trackingNumber}</code></td><td><strong>{d.customer}</strong></td>{full && <td>{d.pickup}</td>}<td><span className="table-route"><MapPin />{d.pickup}<b>→</b>{d.delivery}</span></td><td><strong>{d.price.toLocaleString('fr-FR')} F</strong></td><td><StatusBadge status={d.status} /></td><td>{d.driver ?? <em>Non affecté</em>}</td>{full && <td>{d.date}</td>}<td><Link to={d.driver ? '/admin/deliveries' : '/admin/assign'}>{d.driver ? 'Voir' : 'Affecter'}</Link></td></tr>)}</tbody></table></div>;
}

export function AdminDashboard() {
  // MOCKUP ONLY: illustrative operational statistics, not backend analytics.
  const stats = [
    { label: 'Livraisons', value: '124', note: '+12 cette semaine', Icon: PackageOpen, tone: 'brown' },
    { label: 'En cours', value: '18', note: '6 en transit', Icon: Clock3, tone: 'amber' },
    { label: 'Livreurs disponibles', value: '12', note: 'sur 21 actifs', Icon: Bike, tone: 'blue' },
    { label: 'Terminées', value: '96', note: 'ce mois-ci', Icon: PackageCheck, tone: 'green' },
  ];
  return <AdminShell active="dashboard"><AdminHeader eyebrow="Mardi 22 septembre" title="Tableau de bord" /><div className="admin-content"><section className="admin-welcome"><div><small>Vue d’ensemble</small><h2>Bonjour Penda, l’activité est fluide aujourd’hui.</h2><p>18 livraisons sont actuellement prises en charge dans Dakar.</p></div><span><Truck /><i /></span></section><div className="stats-grid">{stats.map(({label, value, note, Icon, tone}) => <article key={label}><span className={`stat-icon stat-icon--${tone}`}><Icon /></span><div><small>{label}</small><strong>{value}</strong><p>{note}</p></div></article>)}</div><section className="admin-card"><div className="admin-card__head"><div><h2>Livraisons récentes</h2><p>Dernières demandes et leur progression</p></div><Link to="/admin/deliveries">Voir tout →</Link></div><DeliveryTable /></section><div className="admin-bottom-grid"><section className="admin-card"><div className="admin-card__head"><div><h2>Répartition des statuts</h2><p>Livraisons du jour</p></div></div><div className="status-bars">{[['En attente', 24, 'pending'], ['Affectées', 18, 'assigned'], ['En route', 38, 'transit'], ['Livrées', 72, 'delivered']].map(([label, value, id]) => <div key={id}><span>{label}</span><i><b className={`bar--${id}`} style={{width: `${value}%`}} /></i><strong>{value}%</strong></div>)}</div></section><section className="admin-card"><div className="admin-card__head"><div><h2>Livreurs terrain</h2><p>Disponibilité actuelle</p></div></div><div className="availability-overview"><div><span className="available-ring">12</span><strong>Disponibles</strong></div><ul><li><i className="dot dot--available" /> Disponibles <b>12</b></li><li><i className="dot dot--busy" /> En livraison <b>6</b></li><li><i className="dot dot--offline" /> Hors ligne <b>3</b></li></ul></div></section></div></div></AdminShell>;
}

export function AdminDeliveriesScreen() {
  const [filter, setFilter] = useState('Tous les statuts');
  return <AdminShell active="deliveries"><AdminHeader eyebrow="Opérations" title="Livraisons" /><div className="admin-content"><div className="page-tools"><div className="filter-search"><Search /><input placeholder="Tracking, client ou localité" /></div><label><CircleDot /><select value={filter} onChange={e => setFilter(e.target.value)}>{['Tous les statuts', 'En attente', 'Livreur affecté', 'En transit', 'Livrée'].map(x => <option key={x}>{x}</option>)}</select><ChevronDown /></label></div><section className="admin-card deliveries-table"><div className="admin-card__head"><div><h2>Toutes les livraisons</h2><p>124 résultats · triées par date récente</p></div></div><DeliveryTable full /></section></div></AdminShell>;
}

export function AdminAssignDriverScreen() {
  const navigate = useNavigate();
  const [assigned, setAssigned] = useState(false);
  return <AdminShell active="deliveries"><AdminHeader eyebrow="Livraisons / Affectation" title="Affecter un livreur" /><div className="admin-content assign-layout"><section className="admin-card assign-delivery"><div className="admin-card__head"><div><h2>Livraison à affecter</h2><p>JEX-20260919-V3C5T7</p></div><StatusBadge status="PENDING" /></div><div className="assign-route"><span><MapPin /></span><div><small>Départ</small><strong>Guédiawaye</strong><p>Cité Gadaye, bloc C</p></div><i /><span><MapPin /></span><div><small>Destination</small><strong>Thiaroye</strong><p>Route nationale, marché central</p></div></div><div className="assign-facts"><div><Box /><span><small>Colis</small><strong>Moyen colis</strong></span></div><div><strong>1 500 FCFA</strong><small>Tarif par zones</small></div></div></section><section className="admin-card available-drivers"><div className="admin-card__head"><div><h2>Livreurs disponibles</h2><p>Seuls les profils AVAILABLE sont proposés</p></div><span className="count-pill">1 disponible</span></div>{drivers.filter(d => d.availability === 'AVAILABLE').map(driver => <DriverCard key={driver.id} driver={driver} onAssign={() => setAssigned(true)} />)}</section></div>{assigned && <Modal title="Livreur affecté" onClose={() => setAssigned(false)}><div className="modal-success"><CheckCircle2 /><h3>Mamadou Fall est affecté</h3><p>La livraison passe au statut « Livreur affecté » et le livreur reçoit une notification.</p><PrimaryButton onClick={() => navigate('/admin/deliveries')}>Retour aux livraisons</PrimaryButton></div></Modal>}</AdminShell>;
}

export function AdminDriversScreen() {
  return <AdminShell active="drivers"><AdminHeader eyebrow="Équipe terrain" title="Livreurs" /><div className="admin-content"><div className="stats-grid stats-grid--compact"><article><span className="stat-icon stat-icon--green"><Bike /></span><div><small>Disponibles</small><strong>12</strong></div></article><article><span className="stat-icon stat-icon--amber"><Truck /></span><div><small>En livraison</small><strong>6</strong></div></article><article><span className="stat-icon"><Clock3 /></span><div><small>Hors ligne</small><strong>3</strong></div></article></div><section className="admin-card driver-admin-list"><div className="admin-card__head"><div><h2>Tous les livreurs</h2><p>Disponibilité et état du compte</p></div></div>{drivers.map(d => <article key={d.id}><Avatar initials={d.initials} /><div><strong>{d.name}</strong><small>{d.phone}</small></div><span><Bike />{d.vehicle}</span><code>{d.registration}</code><AvailabilityBadge availability={d.availability} /><span className="user-active"><i /> Actif</span></article>)}</section></div></AdminShell>;
}

export function AdminClientsScreen() {
  const clients = [['AD', 'Awa Diallo', '+221 77 234 56 78', 'awa.diallo@exemple.sn'], ['CK', 'Cheikh Kane', '+221 76 333 22 11', 'cheikh.kane@exemple.sn'], ['NS', 'Ndeye Sow', '+221 78 111 44 55', 'ndeye.sow@exemple.sn']];
  return <AdminShell active="clients"><AdminHeader eyebrow="Utilisateurs" title="Clients" /><div className="admin-content"><section className="admin-card driver-admin-list client-admin-list"><div className="admin-card__head"><div><h2>Clients actifs</h2><p>Vue en lecture seule des comptes CLIENT</p></div><span className="count-pill"><UsersRound /> 86 clients</span></div>{clients.map(c => <article key={c[1]}><Avatar initials={c[0]} /><div><strong>{c[1]}</strong><small>Client</small></div><span>{c[2]}</span><span>{c[3]}</span><span className="user-active"><i /> Actif</span></article>)}</section></div></AdminShell>;
}

export function AdminNotFound() {
  return <div className="not-found"><Logo /><h1>Page introuvable</h1><Link to="/admin">Retour au tableau de bord</Link></div>;
}
