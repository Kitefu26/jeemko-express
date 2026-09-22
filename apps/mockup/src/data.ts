import type { Delivery, DeliveryStatus, Driver } from './types';

export const localities = [
  'Almadies', 'Ngor', 'Ouakam', 'Liberté 6', 'Mermoz',
  'Sacré-Cœur', 'Pikine', 'Guédiawaye', 'Thiaroye',
];

export const statusLabels: Record<DeliveryStatus, string> = {
  PENDING: 'En attente', CONFIRMED: 'Confirmée', ASSIGNED: 'Livreur affecté',
  ACCEPTED: 'Acceptée', PICKED_UP: 'Colis récupéré', IN_TRANSIT: 'En cours de livraison',
  DELIVERED: 'Livrée', CANCELLED: 'Annulée', FAILED: 'Échec',
};

export const deliveries: Delivery[] = [
  {
    id: '1', trackingNumber: 'JEX-20260922-A7K9M2', customer: 'Awa Diallo',
    pickup: 'Sacré-Cœur', pickupAddress: 'Rue SC-93, près de la pharmacie',
    delivery: 'Almadies', deliveryAddress: 'Route des Almadies, immeuble Horizon',
    recipient: 'Fatou Ndiaye', recipientPhone: '+221 77 234 56 78',
    packageType: 'Moyen colis', description: 'Documents dans une pochette scellée',
    price: 2000, status: 'IN_TRANSIT', driver: 'Mamadou Fall', date: 'Aujourd’hui, 10:24',
  },
  {
    id: '2', trackingNumber: 'JEX-20260921-R4P8L1', customer: 'Awa Diallo',
    pickup: 'Ouakam', pickupAddress: 'Cité Avion, villa 18', delivery: 'Ngor',
    deliveryAddress: 'Ngor village, quai 4', recipient: 'Sokhna Ba',
    recipientPhone: '+221 76 456 78 90', packageType: 'Petit colis',
    description: 'Clés dans une enveloppe', price: 1500, status: 'DELIVERED',
    driver: 'Ibrahima Sarr', date: 'Hier, 16:45',
  },
  {
    id: '3', trackingNumber: 'JEX-20260920-H2N6Q8', customer: 'Cheikh Kane',
    pickup: 'Pikine', pickupAddress: 'Tally Bou Mack, lot 12', delivery: 'Mermoz',
    deliveryAddress: 'Mermoz Pyrotechnie, porte 6', recipient: 'Marième Diop',
    recipientPhone: '+221 78 111 22 33', packageType: 'Gros colis',
    description: 'Petit équipement électroménager', price: 2500, status: 'ASSIGNED',
    driver: 'Mamadou Fall', date: '20 sept., 09:10',
  },
  {
    id: '4', trackingNumber: 'JEX-20260919-V3C5T7', customer: 'Ndeye Sow',
    pickup: 'Guédiawaye', pickupAddress: 'Cité Gadaye, bloc C', delivery: 'Thiaroye',
    deliveryAddress: 'Route nationale, marché central', recipient: 'Ousmane Sy',
    recipientPhone: '+221 70 999 11 22', packageType: 'Moyen colis',
    description: 'Vêtements emballés', price: 1500, status: 'PENDING',
    date: '19 sept., 14:32',
  },
];

export const drivers: Driver[] = [
  { id: 'd1', name: 'Mamadou Fall', initials: 'MF', phone: '+221 77 321 45 67', vehicle: 'Scooter', registration: 'DK-1234-AB', availability: 'AVAILABLE', userStatus: 'ACTIVE' },
  { id: 'd2', name: 'Ibrahima Sarr', initials: 'IS', phone: '+221 76 555 23 45', vehicle: 'Moto', registration: 'DK-5842-CD', availability: 'BUSY', userStatus: 'ACTIVE' },
  { id: 'd3', name: 'Oumar Diallo', initials: 'OD', phone: '+221 78 765 43 21', vehicle: 'Scooter', registration: 'DK-9012-EF', availability: 'OFFLINE', userStatus: 'ACTIVE' },
];

export const notifications = [
  { type: 'DELIVERY_IN_TRANSIT', title: 'Votre colis est en route', message: 'Mamadou se dirige vers Almadies.', time: 'Il y a 4 min', unread: true },
  { type: 'DELIVERY_PICKED_UP', title: 'Colis récupéré', message: 'Votre colis a bien été récupéré à Sacré-Cœur.', time: 'Il y a 22 min', unread: true },
  { type: 'DELIVERY_ACCEPTED', title: 'Course acceptée', message: 'Un livreur a accepté votre demande.', time: 'Il y a 35 min', unread: false },
  { type: 'DELIVERY_DELIVERED', title: 'Livraison effectuée', message: 'Le colis JEX-20260921-R4P8L1 a été livré.', time: 'Hier', unread: false },
];
