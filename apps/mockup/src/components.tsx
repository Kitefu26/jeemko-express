import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from 'react';
import { Bell, Bike, Box, Check, ChevronLeft, CircleUserRound, Clock3, Home, Inbox, LayoutGrid, MapPin, Navigation, PackageCheck, PackageOpen, Route, Truck, UserRound } from 'lucide-react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { statusLabels } from './data';
import type { Delivery, DeliveryStatus, Driver, DriverAvailability } from './types';

const cx = (...classes: Array<string | false | undefined>) => classes.filter(Boolean).join(' ');

export function DeliveryMark({ size = 'medium', className = '' }: { size?: 'small' | 'medium' | 'large'; className?: string }) {
  const iconSize = size === 'small' ? 22 : size === 'large' ? 76 : 34;
  return <i className={`delivery-mark delivery-mark--${size} ${className}`} aria-hidden="true"><Bike size={iconSize} strokeWidth={2.4} /><Box className="delivery-mark__parcel" /></i>;
}

export function Logo({ compact = false, tone = 'default' }: { compact?: boolean; tone?: 'default' | 'light' }) {
  return (
    <div className={cx('logo', compact && 'logo--compact', tone === 'light' && 'logo--light')} aria-label="Jeem'ko Express">
      <DeliveryMark size={compact ? 'small' : 'medium'} />
      <span><strong>Jeem’ko</strong><small>Express</small></span>
    </div>
  );
}

export function PrimaryButton({ children, className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button className={`button button--primary ${className}`} {...props}>{children}</button>;
}

export function SecondaryButton({ children, className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button className={`button button--secondary ${className}`} {...props}>{children}</button>;
}

export function IconButton({ label, children, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return <button className="icon-button" aria-label={label} title={label} {...props}>{children}</button>;
}

export function TextInput({ label, hint, ...props }: InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string }) {
  return <label className="field"><span>{label}</span><input {...props} />{hint && <small>{hint}</small>}</label>;
}

export function SelectInput({ label, children, ...props }: SelectHTMLAttributes<HTMLSelectElement> & { label: string; children: ReactNode }) {
  return <label className="field"><span>{label}</span><select {...props}>{children}</select></label>;
}

export function AppHeader({ title, back, actions }: { title: string; back?: boolean; actions?: ReactNode }) {
  const navigate = useNavigate();
  return <header className="app-header">{back ? <IconButton label="Retour" onClick={() => navigate(-1)}><ChevronLeft /></IconButton> : <Logo compact />}<h1>{title}</h1><div className="app-header__actions">{actions}</div></header>;
}

type NavRole = 'client' | 'driver';
export function BottomNavigation({ role }: { role: NavRole }) {
  const items = role === 'client'
    ? [['Accueil', '/client/home', Home], ['Livraisons', '/client/deliveries', PackageOpen], ['Notifications', '/client/notifications', Bell], ['Profil', '/client/profile', CircleUserRound]] as const
    : [['Courses', '/driver/courses', Inbox], ['Course active', '/driver/active', Navigation], ['Notifications', '/driver/notifications', Bell], ['Profil', '/driver/profile', CircleUserRound]] as const;
  return <nav className="bottom-nav" aria-label="Navigation principale">{items.map(([label, path, Icon]) => <NavLink key={path} to={path}><Icon size={20} /><span>{label}</span>{label === 'Notifications' && <i>2</i>}</NavLink>)}</nav>;
}

export function MobileShell({ children, role, noNav = false, className = '' }: { children: ReactNode; role?: NavRole; noNav?: boolean; className?: string }) {
  return <div className={`mobile-stage ${className}`}><main className="phone-shell"><div className="phone-content">{children}</div>{role && !noNav && <BottomNavigation role={role} />}</main></div>;
}

export function StatusBadge({ status }: { status: DeliveryStatus }) {
  return <span className={`status status--${status.toLowerCase()}`}><span />{statusLabels[status]}</span>;
}

const availabilityLabels: Record<DriverAvailability, string> = { OFFLINE: 'Hors ligne', AVAILABLE: 'Disponible', BUSY: 'En livraison' };
export function AvailabilityBadge({ availability }: { availability: DriverAvailability }) {
  return <span className={`status status--${availability.toLowerCase()}`}><span />{availabilityLabels[availability]}</span>;
}

export function DeliveryCard({ delivery, href = `/client/deliveries/${delivery.id}`, action }: { delivery: Delivery; href?: string; action?: string }) {
  return <Link className="delivery-card" to={href}>
    <div className="delivery-card__head"><code>{delivery.trackingNumber}</code><StatusBadge status={delivery.status} /></div>
    <div className="route-row"><div><MapPin size={16} /><span><small>Départ</small>{delivery.pickup}</span></div><div className="route-line" /><div><Navigation size={16} /><span><small>Destination</small>{delivery.delivery}</span></div></div>
    <div className="delivery-card__foot"><strong>{delivery.price.toLocaleString('fr-FR')} FCFA</strong><span>{delivery.date}</span>{action && <b>{action} →</b>}</div>
  </Link>;
}

export function NotificationCard({ title, message, time, unread = false }: { title: string; message: string; time: string; unread?: boolean }) {
  return <article className={cx('notification-card', unread && 'notification-card--unread')}><span className="notification-card__icon"><Bell size={18} /></span><div><h3>{title}</h3><p>{message}</p><small>{time}</small></div>{unread && <i aria-label="Non lue" />}</article>;
}

export function EmptyState({ title = 'Rien à afficher', message = 'Les éléments apparaîtront ici.' }: { title?: string; message?: string }) {
  return <div className="empty-state"><span><PackageOpen /></span><h3>{title}</h3><p>{message}</p></div>;
}

export function LoadingState() {
  return <div className="loading-state" aria-label="Chargement"><i /><i /><i /><p>Chargement en cours…</p></div>;
}

export function Modal({ title, children, onClose }: { title: string; children: ReactNode; onClose?: () => void }) {
  return <div className="modal-backdrop" role="presentation"><section className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div className="modal__handle" /><div className="modal__head"><h2 id="modal-title">{title}</h2>{onClose && <button onClick={onClose} aria-label="Fermer">×</button>}</div>{children}</section></div>;
}

export function PriceCard({ price = 2000, pickup = 'Sacré-Cœur', delivery = 'Almadies' }: { price?: number; pickup?: string; delivery?: string }) {
  return <article className="price-card"><small>Tarif de livraison</small><strong>{price.toLocaleString('fr-FR')} <em>FCFA</em></strong><div><span><MapPin size={15} />{pickup}</span><Route size={20} /><span><Navigation size={15} />{delivery}</span></div><p>Tarif calculé selon les zones de livraison.</p></article>;
}

export function Timeline({ status = 'IN_TRANSIT', compact = false }: { status?: DeliveryStatus; compact?: boolean }) {
  const steps: Array<[DeliveryStatus, string]> = [['PENDING', 'Demande créée'], ['ASSIGNED', 'Livreur affecté'], ['ACCEPTED', 'Acceptée'], ['PICKED_UP', 'Colis récupéré'], ['IN_TRANSIT', 'En route'], ['DELIVERED', 'Livrée']];
  const current = Math.max(0, steps.findIndex(([key]) => key === status));
  return <ol className={cx('timeline', compact && 'timeline--compact')}>{steps.map(([key, label], index) => <li className={cx(index <= current && 'done', index === current && 'current')} key={key}><span>{index < current ? <Check size={13} /> : index + 1}</span><div><strong>{label}</strong>{!compact && <small>{index <= current ? ['Aujourd’hui, 10:24', '10:31', '10:36', '10:48', '11:02', '—'][index] : 'À venir'}</small>}</div></li>)}</ol>;
}

export function Avatar({ initials, size = 'medium' }: { initials: string; size?: 'small' | 'medium' | 'large' }) {
  return <span className={`avatar avatar--${size}`}>{initials}</span>;
}

export function DriverCard({ driver, onAssign }: { driver: Driver; onAssign?: () => void }) {
  return <article className="driver-card"><Avatar initials={driver.initials} /><div><h3>{driver.name}</h3><p><Bike size={15} />{driver.vehicle} · {driver.registration}</p><AvailabilityBadge availability={driver.availability} /></div>{onAssign && <button onClick={onAssign}>Affecter</button>}</article>;
}

export function LocationField({ type, locality, address }: { type: 'pickup' | 'delivery'; locality: string; address: string }) {
  return <div className="location-field"><span className={type === 'pickup' ? 'location-field--pickup' : 'location-field--delivery'}><MapPin /></span><div><small>{type === 'pickup' ? 'Départ' : 'Destination'}</small><strong>{locality}</strong><p>{address}</p></div></div>;
}

export function PackageTypeCard({ label, size, selected = false, onClick }: { label: string; size: 'small' | 'medium' | 'large'; selected?: boolean; onClick?: () => void }) {
  const iconSize = size === 'small' ? 24 : size === 'medium' ? 32 : 40;
  return <button className={cx('package-type', selected && 'package-type--selected')} onClick={onClick}><Box size={iconSize} /><strong>{label}</strong><small>{size === 'small' ? 'Documents, clés' : size === 'medium' ? 'Chaussures, textile' : 'Équipement léger'}</small></button>;
}

export function MapMock({ driver = true }: { driver?: boolean }) {
  // MOCKUP ONLY: illustrative map; no Maps API, route calculation, live GPS, or real ETA.
  return <div className="map-mock" role="img" aria-label="Carte illustrée du trajet à Dakar">
    <span className="map-mock__water" /><i className="road road--one" /><i className="road road--two" /><i className="road road--three" />
    <svg viewBox="0 0 390 320" preserveAspectRatio="none" aria-hidden="true"><path d="M45 260 C80 215, 70 150, 135 165 S220 240, 263 170 S300 92, 350 70" /></svg>
    <span className="map-pin map-pin--start"><MapPin size={23} /></span><span className="map-pin map-pin--end"><Navigation size={23} /></span>
    {driver && <span className="map-driver"><Bike size={23} /></span>}
    <span className="map-label map-label--one">Sacré-Cœur</span><span className="map-label map-label--two">Almadies</span>
  </div>;
}

export function SuccessVisual({ kind = 'package' }: { kind?: 'package' | 'driver' }) {
  return <div className="success-visual"><span><Check /></span>{kind === 'driver' ? <DeliveryMark size="large" /> : <PackageCheck size={68} />}</div>;
}

export function AdminShell({ children, active }: { children: ReactNode; active: 'dashboard' | 'deliveries' | 'drivers' | 'clients' }) {
  const links = [['dashboard', 'Tableau de bord', '/admin', LayoutGrid], ['deliveries', 'Livraisons', '/admin/deliveries', PackageOpen], ['drivers', 'Livreurs', '/admin/drivers', Truck], ['clients', 'Clients', '/admin/clients', UserRound]] as const;
  return <div className="admin-shell"><aside><Logo /><nav>{links.map(([id, label, href, Icon]) => <NavLink className={active === id ? 'active' : ''} to={href} key={id}><Icon size={19} />{label}</NavLink>)}</nav><div className="admin-profile"><Avatar initials="PD" size="small" /><span><strong>Penda Diop</strong><small>Administratrice</small></span></div></aside><main>{children}</main></div>;
}

export function SectionTitle({ eyebrow, title, action }: { eyebrow?: string; title: string; action?: ReactNode }) {
  return <div className="section-title"><div>{eyebrow && <small>{eyebrow}</small>}<h2>{title}</h2></div>{action}</div>;
}

export function TimeMeta({ children }: { children: ReactNode }) {
  return <span className="time-meta"><Clock3 size={14} />{children}</span>;
}
