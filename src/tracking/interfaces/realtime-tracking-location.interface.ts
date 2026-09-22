export interface RealtimeTrackingLocation {
  deliveryId: string;
  driverId: string;
  latitude: number;
  longitude: number;
  recordedAt: string;
}

export type PublicTrackingLocation = Omit<RealtimeTrackingLocation, 'driverId'>;
