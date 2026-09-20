import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  type Relation,
  UpdateDateColumn,
} from 'typeorm';

import type { Locality } from '../../zones/entities/locality.entity.js';

export enum DeliveryStatus {
  PENDING = 'PENDING',
  CONFIRMED = 'CONFIRMED',
  ASSIGNED = 'ASSIGNED',
  ACCEPTED = 'ACCEPTED',
  PICKED_UP = 'PICKED_UP',
  IN_TRANSIT = 'IN_TRANSIT',
  DELIVERED = 'DELIVERED',
  CANCELLED = 'CANCELLED',
  FAILED = 'FAILED',
}

@Entity({ name: 'deliveries' })
export class Delivery {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({
    name: 'tracking_number',
    type: 'varchar',
    length: 30,
    unique: true,
  })
  trackingNumber: string;

  @Column({ name: 'customer_id', type: 'uuid' })
  customerId: string;

  @Column({ name: 'driver_id', type: 'uuid', nullable: true })
  driverId: string | null;

  @Column({ name: 'pickup_locality_id', type: 'uuid' })
  pickupLocalityId: string;

  @ManyToOne('Locality', { nullable: false })
  @JoinColumn({ name: 'pickup_locality_id' })
  pickupLocality: Relation<Locality>;

  @Column({ name: 'pickup_address', type: 'text' })
  pickupAddress: string;

  @Column({ name: 'pickup_latitude', type: 'numeric', precision: 9, scale: 6 })
  pickupLatitude: string;

  @Column({ name: 'pickup_longitude', type: 'numeric', precision: 9, scale: 6 })
  pickupLongitude: string;

  @Column({ name: 'delivery_locality_id', type: 'uuid' })
  deliveryLocalityId: string;

  @ManyToOne('Locality', { nullable: false })
  @JoinColumn({ name: 'delivery_locality_id' })
  deliveryLocality: Relation<Locality>;

  @Column({ name: 'delivery_address', type: 'text' })
  deliveryAddress: string;

  @Column({
    name: 'delivery_latitude',
    type: 'numeric',
    precision: 9,
    scale: 6,
  })
  deliveryLatitude: string;

  @Column({
    name: 'delivery_longitude',
    type: 'numeric',
    precision: 9,
    scale: 6,
  })
  deliveryLongitude: string;

  @Column({ name: 'recipient_name', type: 'varchar', length: 150 })
  recipientName: string;

  @Column({ name: 'recipient_phone', type: 'varchar', length: 30 })
  recipientPhone: string;

  @Column({
    name: 'package_type',
    type: 'varchar',
    length: 100,
    nullable: true,
  })
  packageType: string | null;

  @Column({ name: 'package_description', type: 'text', nullable: true })
  packageDescription: string | null;

  @Column({
    name: 'package_weight',
    type: 'numeric',
    precision: 8,
    scale: 2,
    nullable: true,
  })
  packageWeight: string | null;

  @Column({
    name: 'distance_km',
    type: 'numeric',
    precision: 8,
    scale: 2,
    nullable: true,
  })
  distanceKm: string | null;

  @Column({
    name: 'estimated_duration_minutes',
    type: 'integer',
    nullable: true,
  })
  estimatedDurationMinutes: number | null;

  @Column({ type: 'numeric', precision: 12, scale: 2 })
  price: string;

  @Column({
    type: 'enum',
    enum: DeliveryStatus,
    enumName: 'delivery_status',
    default: DeliveryStatus.PENDING,
  })
  status: DeliveryStatus;

  @Column({ name: 'customer_notes', type: 'text', nullable: true })
  customerNotes: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;

  @Column({ name: 'assigned_at', type: 'timestamptz', nullable: true })
  assignedAt: Date | null;

  @Column({ name: 'picked_up_at', type: 'timestamptz', nullable: true })
  pickedUpAt: Date | null;

  @Column({ name: 'delivered_at', type: 'timestamptz', nullable: true })
  deliveredAt: Date | null;

  @Column({ name: 'cancelled_at', type: 'timestamptz', nullable: true })
  cancelledAt: Date | null;
}
