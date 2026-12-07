import {
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, type Repository } from 'typeorm';

import {
  Delivery,
  DeliveryStatus,
} from '../deliveries/entities/delivery.entity.js';
import { DriverAvailability } from '../drivers/entities/driver.entity.js';
import { DriversService } from '../drivers/drivers.service.js';
import type { UpdateDriverLocationDto } from './dto/update-driver-location.dto.js';
import { DriverLocation } from './entities/driver-location.entity.js';
import type {
  PublicTrackingLocation,
  RealtimeTrackingLocation,
} from './interfaces/realtime-tracking-location.interface.js';
import { TrackingRedisService } from './tracking-redis.service.js';

const TRACKABLE_DELIVERY_STATUSES = [
  DeliveryStatus.ACCEPTED,
  DeliveryStatus.PICKED_UP,
  DeliveryStatus.IN_TRANSIT,
] as const;

@Injectable()
export class TrackingService {
  private readonly logger = new Logger(TrackingService.name);

  constructor(
    @InjectRepository(DriverLocation)
    private readonly locationsRepository: Repository<DriverLocation>,
    @InjectRepository(Delivery)
    private readonly deliveriesRepository: Repository<Delivery>,
    private readonly driversService: DriversService,
    private readonly trackingRedisService: TrackingRedisService,
  ) {}

  async recordLocation(userId: string, dto: UpdateDriverLocationDto) {
    const driver = await this.driversService.findByUserId(userId);

    if (driver.availability !== DriverAvailability.BUSY) {
      throw new ConflictException(
        'Le livreur doit être occupé pour publier sa position',
      );
    }

    const delivery = await this.deliveriesRepository.findOne({
      where: {
        driverId: driver.id,
        status: In([...TRACKABLE_DELIVERY_STATUSES]),
      },
      order: { createdAt: 'DESC' },
    });

    if (!delivery) {
      throw new ConflictException(
        'Aucune livraison active ne permet le suivi GPS',
      );
    }

    const location = this.locationsRepository.create({
      driverId: driver.id,
      deliveryId: delivery.id,
      latitude: dto.latitude.toString(),
      longitude: dto.longitude.toString(),
    });
    const savedLocation = await this.locationsRepository.save(location);

    const realtimeLocation: RealtimeTrackingLocation = {
      deliveryId: delivery.id,
      driverId: driver.id,
      ...this.toLocationResponse(savedLocation),
      recordedAt: savedLocation.recordedAt.toISOString(),
    };

    try {
      await this.trackingRedisService.setLatestLocation(realtimeLocation);
    } catch (error) {
      this.logRedisFailure('écriture', delivery.id, error);
    }

    return this.toPublicRealtimeLocation(realtimeLocation);
  }

  findLatestByDriverId(
    driverId: string,
    deliveryId?: string,
  ): Promise<DriverLocation | null> {
    return this.locationsRepository.findOne({
      where: {
        driverId,
        ...(deliveryId ? { deliveryId } : {}),
      },
      order: { recordedAt: 'DESC', id: 'DESC' },
    });
  }

  async getDeliveryTracking(deliveryId: string, customerId: string) {
    const delivery = await this.deliveriesRepository.findOne({
      where: { id: deliveryId, customerId },
    });

    if (!delivery) {
      throw new NotFoundException('Livraison introuvable');
    }

    if (!this.isTrackableStatus(delivery.status)) {
      throw new ConflictException(
        'Le suivi GPS n’est pas actif pour cette livraison',
      );
    }

    if (!delivery.driverId) {
      throw new ConflictException(
        'Aucun livreur n’est affecté à cette livraison',
      );
    }

    let realtimeLocation: RealtimeTrackingLocation | null = null;

    try {
      realtimeLocation = await this.trackingRedisService.getLatestLocation(
        delivery.id,
      );
    } catch (error) {
      this.logRedisFailure('lecture', delivery.id, error);
    }

    const persistedLocation = realtimeLocation
      ? null
      : await this.findLatestByDriverId(delivery.driverId, delivery.id);

    return {
      deliveryId: delivery.id,
      trackingNumber: delivery.trackingNumber,
      status: delivery.status,
      location: realtimeLocation
        ? this.toLocationResponseFromRedis(realtimeLocation)
        : persistedLocation
          ? this.toLocationResponse(persistedLocation)
          : null,
    };
  }

  async deleteLatestLocationBestEffort(deliveryId: string): Promise<void> {
    try {
      await this.trackingRedisService.deleteLatestLocation(deliveryId);
    } catch (error) {
      this.logRedisFailure('suppression', deliveryId, error);
    }
  }

  private isTrackableStatus(status: DeliveryStatus): boolean {
    return TRACKABLE_DELIVERY_STATUSES.includes(
      status as (typeof TRACKABLE_DELIVERY_STATUSES)[number],
    );
  }

  private toLocationResponse(location: DriverLocation) {
    return {
      latitude: Number(location.latitude),
      longitude: Number(location.longitude),
      recordedAt: location.recordedAt,
    };
  }

  private toLocationResponseFromRedis(location: RealtimeTrackingLocation) {
    return {
      latitude: location.latitude,
      longitude: location.longitude,
      recordedAt: location.recordedAt,
    };
  }

  private toPublicRealtimeLocation(
    location: RealtimeTrackingLocation,
  ): PublicTrackingLocation {
    return {
      deliveryId: location.deliveryId,
      latitude: location.latitude,
      longitude: location.longitude,
      recordedAt: location.recordedAt,
    };
  }

  private logRedisFailure(
    operation: string,
    deliveryId: string,
    error: unknown,
  ): void {
    this.logger.error(
      `Échec Redis (${operation}) pour la livraison ${deliveryId} ; fallback PostgreSQL actif`,
      error instanceof Error ? error.stack : undefined,
    );
  }
}
