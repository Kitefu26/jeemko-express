export type DeliveryStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'ASSIGNED'
  | 'ACCEPTED'
  | 'PICKED_UP'
  | 'IN_TRANSIT'
  | 'DELIVERED'
  | 'CANCELLED'
  | 'FAILED';

export type DriverAvailability = 'OFFLINE' | 'AVAILABLE' | 'BUSY';

export interface Delivery {
  id: string;
  trackingNumber: string;
  customer: string;
  pickup: string;
  pickupAddress: string;
  delivery: string;
  deliveryAddress: string;
  recipient: string;
  recipientPhone: string;
  packageType: string;
  description: string;
  price: number;
  status: DeliveryStatus;
  driver?: string;
  date: string;
}

export interface Driver {
  id: string;
  name: string;
  initials: string;
  phone: string;
  vehicle: string;
  registration: string;
  availability: DriverAvailability;
  userStatus: 'ACTIVE' | 'SUSPENDED';
}
