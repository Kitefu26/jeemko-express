import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

import type { Relation } from 'typeorm';
import type { DeliveryZone } from './delivery-zone.entity.js';

@Entity({ name: 'localities' })
export class Locality {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({
    name: 'zone_id',
    type: 'uuid',
  })
  zoneId: string;

  @Column({
    type: 'varchar',
    length: 150,
    unique: true,
  })
  name: string;

  @Column({
    name: 'is_active',
    type: 'boolean',
    default: true,
  })
  isActive: boolean;

  @CreateDateColumn({
    name: 'created_at',
    type: 'timestamptz',
  })
  createdAt: Date;

  @UpdateDateColumn({
    name: 'updated_at',
    type: 'timestamptz',
  })
  updatedAt: Date;

  @ManyToOne(
    'DeliveryZone',
    'localities',
    {
      nullable: false,
    },
  )
  @JoinColumn({
    name: 'zone_id',
  })
  zone: Relation<DeliveryZone>;
}