import { randomBytes } from 'node:crypto';

import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DataSource } from 'typeorm';

import { DriversService } from '../drivers/drivers.service.js';
import {
  Driver,
  DriverAvailability,
} from '../drivers/entities/driver.entity.js';
import { NotificationType } from '../notifications/entities/notification.entity.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { PricingService } from '../pricing/pricing.service.js';
import { TrackingGateway } from '../tracking/tracking.gateway.js';
import { TrackingService } from '../tracking/tracking.service.js';
import type { CreateDeliveryDto } from './dto/create-delivery.dto.js';
import { DeliveryStatusHistory } from './entities/delivery-status-history.entity.js';
import { Delivery, DeliveryStatus } from './entities/delivery.entity.js';

@Injectable()
export class DeliveriesService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly pricingService: PricingService,
    private readonly driversService: DriversService,
    private readonly notificationsService: NotificationsService,
    private readonly trackingService: TrackingService,
    private readonly trackingGateway: TrackingGateway,
  ) {}

  async create(customerId: string, dto: CreateDeliveryDto): Promise<Delivery> {
    const quote = await this.pricingService.calculatePrice(
      dto.pickupLocalityId,
      dto.deliveryLocalityId,
    );

    return this.dataSource.transaction(async (manager) => {
      const deliveriesRepository = manager.getRepository(Delivery);
      const historyRepository = manager.getRepository(DeliveryStatusHistory);

      const delivery = deliveriesRepository.create({
        trackingNumber: this.generateTrackingNumber(),
        customerId,
        driverId: null,
        pickupLocalityId: dto.pickupLocalityId,
        pickupAddress: dto.pickupAddress,
        pickupLatitude: dto.pickupLatitude.toString(),
        pickupLongitude: dto.pickupLongitude.toString(),
        deliveryLocalityId: dto.deliveryLocalityId,
        deliveryAddress: dto.deliveryAddress,
        deliveryLatitude: dto.deliveryLatitude.toString(),
        deliveryLongitude: dto.deliveryLongitude.toString(),
        recipientName: dto.recipientName,
        recipientPhone: dto.recipientPhone,
        packageType: dto.packageType ?? null,
        packageDescription: dto.packageDescription ?? null,
        packageWeight: dto.packageWeight?.toString() ?? null,
        distanceKm: null,
        estimatedDurationMinutes: null,
        price: quote.price.toFixed(2),
        status: DeliveryStatus.PENDING,
        customerNotes: dto.customerNotes ?? null,
        assignedAt: null,
        pickedUpAt: null,
        deliveredAt: null,
        cancelledAt: null,
      });

      const savedDelivery = await deliveriesRepository.save(delivery);

      const initialHistory = historyRepository.create({
        deliveryId: savedDelivery.id,
        status: DeliveryStatus.PENDING,
        changedBy: customerId,
        note: null,
      });

      await historyRepository.save(initialHistory);

      return savedDelivery;
    });
  }

  findMine(customerId: string): Promise<Delivery[]> {
    return this.dataSource.getRepository(Delivery).find({
      where: {
        customerId,
      },
      order: {
        createdAt: 'DESC',
      },
    });
  }

  async findOneForCustomer(id: string, customerId: string): Promise<Delivery> {
    const delivery = await this.dataSource.getRepository(Delivery).findOne({
      where: {
        id,
        customerId,
      },
    });

    if (!delivery) {
      throw new NotFoundException('Livraison introuvable');
    }

    return delivery;
  }

  findForAdmin(status?: DeliveryStatus): Promise<Delivery[]> {
    return this.dataSource.getRepository(Delivery).find({
      where: status ? { status } : {},
      order: { createdAt: 'DESC' },
    });
  }

  async assignDriver(
    deliveryId: string,
    driverId: string,
    adminUserId: string,
  ): Promise<Delivery> {
    return this.dataSource.transaction(async (manager) => {
      const deliveriesRepository = manager.getRepository(Delivery);
      const historyRepository = manager.getRepository(DeliveryStatusHistory);

      const delivery = await deliveriesRepository.findOne({
        where: { id: deliveryId },
        lock: { mode: 'pessimistic_write' },
      });

      if (!delivery) {
        throw new NotFoundException('Livraison introuvable');
      }

      if (
        delivery.status !== DeliveryStatus.PENDING &&
        delivery.status !== DeliveryStatus.CONFIRMED
      ) {
        throw new ConflictException(
          'Cette livraison ne peut plus être affectée',
        );
      }

      const driver = await this.driversService.findAvailableForAssignment(
        driverId,
        manager,
      );

      delivery.driverId = driver.id;
      delivery.status = DeliveryStatus.ASSIGNED;
      delivery.assignedAt = new Date();

      const savedDelivery = await deliveriesRepository.save(delivery);
      const history = historyRepository.create({
        deliveryId: delivery.id,
        status: DeliveryStatus.ASSIGNED,
        changedBy: adminUserId,
        note: null,
      });

      await historyRepository.save(history);
      await this.notificationsService.createDeliveryNotificationWithManager(
        manager,
        driver.userId,
        delivery.id,
        NotificationType.DELIVERY_ASSIGNED,
      );

      return savedDelivery;
    });
  }

  async findForDriver(userId: string) {
    const driver = await this.driversService.findByUserId(userId);
    const deliveries = await this.dataSource.getRepository(Delivery).find({
      where: { driverId: driver.id },
      relations: {
        pickupLocality: true,
        deliveryLocality: true,
      },
      order: { createdAt: 'DESC' },
    });

    return deliveries.map((delivery) => this.toDriverDelivery(delivery));
  }

  async findOneForDriver(deliveryId: string, userId: string) {
    const driver = await this.driversService.findByUserId(userId);
    const delivery = await this.dataSource.getRepository(Delivery).findOne({
      where: { id: deliveryId, driverId: driver.id },
      relations: {
        pickupLocality: true,
        deliveryLocality: true,
      },
    });

    if (!delivery) {
      throw new NotFoundException('Livraison introuvable');
    }

    return this.toDriverDelivery(delivery);
  }

  async acceptByDriver(deliveryId: string, driverUserId: string) {
    return this.dataSource.transaction(async (manager) => {
      const deliveriesRepository = manager.getRepository(Delivery);
      const driversRepository = manager.getRepository(Driver);
      const historyRepository = manager.getRepository(DeliveryStatusHistory);
      const driver = await this.driversService.findByUserIdInTransaction(
        driverUserId,
        manager,
      );
      const delivery = await deliveriesRepository.findOne({
        where: { id: deliveryId },
        lock: { mode: 'pessimistic_write' },
      });

      this.assertDriverCanTransition(delivery, driver.id);

      const lockedDriver = await this.driversService.findByUserIdInTransaction(
        driverUserId,
        manager,
        true,
      );

      if (lockedDriver.availability !== DriverAvailability.AVAILABLE) {
        throw new ConflictException('Le livreur n’est pas disponible');
      }

      delivery.status = DeliveryStatus.ACCEPTED;
      lockedDriver.availability = DriverAvailability.BUSY;

      const savedDelivery = await deliveriesRepository.save(delivery);
      await driversRepository.save(lockedDriver);
      const history = historyRepository.create({
        deliveryId: delivery.id,
        status: DeliveryStatus.ACCEPTED,
        changedBy: driverUserId,
        note: null,
      });
      await historyRepository.save(history);
      await this.notificationsService.createDeliveryNotificationWithManager(
        manager,
        delivery.customerId,
        delivery.id,
        NotificationType.DELIVERY_ACCEPTED,
      );

      return this.toDriverTransitionResult(savedDelivery);
    });
  }

  async refuseByDriver(deliveryId: string, driverUserId: string) {
    return this.dataSource.transaction(async (manager) => {
      const deliveriesRepository = manager.getRepository(Delivery);
      const historyRepository = manager.getRepository(DeliveryStatusHistory);
      const driver = await this.driversService.findByUserIdInTransaction(
        driverUserId,
        manager,
      );
      const delivery = await deliveriesRepository.findOne({
        where: { id: deliveryId },
        lock: { mode: 'pessimistic_write' },
      });

      this.assertDriverCanTransition(delivery, driver.id);

      delivery.status = DeliveryStatus.PENDING;
      delivery.driverId = null;
      delivery.assignedAt = null;

      const savedDelivery = await deliveriesRepository.save(delivery);
      const history = historyRepository.create({
        deliveryId: delivery.id,
        status: DeliveryStatus.PENDING,
        changedBy: driverUserId,
        note: 'Delivery refused by assigned driver',
      });
      await historyRepository.save(history);
      await this.notificationsService.createDeliveryNotificationWithManager(
        manager,
        delivery.customerId,
        delivery.id,
        NotificationType.DELIVERY_REFUSED,
      );

      return this.toDriverTransitionResult(savedDelivery);
    });
  }

  pickUpByDriver(deliveryId: string, driverUserId: string) {
    return this.progressByDriver(
      deliveryId,
      driverUserId,
      DeliveryStatus.ACCEPTED,
      DeliveryStatus.PICKED_UP,
    );
  }

  startTransitByDriver(deliveryId: string, driverUserId: string) {
    return this.progressByDriver(
      deliveryId,
      driverUserId,
      DeliveryStatus.PICKED_UP,
      DeliveryStatus.IN_TRANSIT,
    );
  }

  async deliverByDriver(deliveryId: string, driverUserId: string) {
    const result = await this.progressByDriver(
      deliveryId,
      driverUserId,
      DeliveryStatus.IN_TRANSIT,
      DeliveryStatus.DELIVERED,
    );

    await this.trackingService.deleteLatestLocationBestEffort(deliveryId);
    this.trackingGateway.broadcastEnded(deliveryId);

    return result;
  }

  private async progressByDriver(
    deliveryId: string,
    driverUserId: string,
    expectedStatus: DeliveryStatus,
    nextStatus: DeliveryStatus,
  ) {
    return this.dataSource.transaction(async (manager) => {
      const deliveriesRepository = manager.getRepository(Delivery);
      const driversRepository = manager.getRepository(Driver);
      const historyRepository = manager.getRepository(DeliveryStatusHistory);
      const driver = await this.driversService.findByUserIdInTransaction(
        driverUserId,
        manager,
      );
      const delivery = await deliveriesRepository.findOne({
        where: { id: deliveryId },
        lock: { mode: 'pessimistic_write' },
      });

      this.assertDriverOwnsDelivery(delivery, driver.id);

      if (delivery.status !== expectedStatus) {
        throw new ConflictException(
          `Transition ${delivery.status} vers ${nextStatus} non autorisée`,
        );
      }

      const lockedDriver = await this.driversService.findByUserIdInTransaction(
        driverUserId,
        manager,
        true,
      );

      if (lockedDriver.availability !== DriverAvailability.BUSY) {
        throw new ConflictException(
          'Le livreur doit être occupé pour effectuer cette transition',
        );
      }

      const transitionedAt = new Date();
      delivery.status = nextStatus;

      if (nextStatus === DeliveryStatus.PICKED_UP) {
        delivery.pickedUpAt = transitionedAt;
      }

      if (nextStatus === DeliveryStatus.DELIVERED) {
        delivery.deliveredAt = transitionedAt;
        lockedDriver.availability = DriverAvailability.AVAILABLE;
      }

      const savedDelivery = await deliveriesRepository.save(delivery);

      if (nextStatus === DeliveryStatus.DELIVERED) {
        await driversRepository.save(lockedDriver);
      }

      const history = historyRepository.create({
        deliveryId: delivery.id,
        status: nextStatus,
        changedBy: driverUserId,
        note: null,
      });
      await historyRepository.save(history);
      await this.notificationsService.createDeliveryNotificationWithManager(
        manager,
        delivery.customerId,
        delivery.id,
        this.notificationTypeForStatus(nextStatus),
      );

      return this.toDriverTransitionResult(savedDelivery);
    });
  }

  private notificationTypeForStatus(status: DeliveryStatus): NotificationType {
    switch (status) {
      case DeliveryStatus.PICKED_UP:
        return NotificationType.DELIVERY_PICKED_UP;
      case DeliveryStatus.IN_TRANSIT:
        return NotificationType.DELIVERY_IN_TRANSIT;
      case DeliveryStatus.DELIVERED:
        return NotificationType.DELIVERY_DELIVERED;
      default:
        throw new Error(`Aucun type de notification pour le statut ${status}`);
    }
  }

  private assertDriverOwnsDelivery(
    delivery: Delivery | null,
    driverId: string,
  ): asserts delivery is Delivery {
    if (!delivery || delivery.driverId !== driverId) {
      throw new NotFoundException('Livraison introuvable');
    }
  }

  private assertDriverCanTransition(
    delivery: Delivery | null,
    driverId: string,
  ): asserts delivery is Delivery {
    if (!delivery) {
      throw new NotFoundException('Livraison introuvable');
    }

    if (delivery.driverId !== driverId) {
      if (
        delivery.driverId === null &&
        delivery.status !== DeliveryStatus.ASSIGNED
      ) {
        throw new ConflictException(
          'Cette livraison n’est plus en attente de réponse',
        );
      }

      throw new NotFoundException('Livraison introuvable');
    }

    if (delivery.status !== DeliveryStatus.ASSIGNED) {
      throw new ConflictException(
        'Cette livraison n’est plus en attente de réponse',
      );
    }
  }

  private toDriverDelivery(delivery: Delivery) {
    return {
      id: delivery.id,
      trackingNumber: delivery.trackingNumber,
      status: delivery.status,
      pickupLocality: delivery.pickupLocality
        ? {
            id: delivery.pickupLocality.id,
            name: delivery.pickupLocality.name,
          }
        : null,
      pickupAddress: delivery.pickupAddress,
      pickupLatitude: delivery.pickupLatitude,
      pickupLongitude: delivery.pickupLongitude,
      deliveryLocality: delivery.deliveryLocality
        ? {
            id: delivery.deliveryLocality.id,
            name: delivery.deliveryLocality.name,
          }
        : null,
      deliveryAddress: delivery.deliveryAddress,
      deliveryLatitude: delivery.deliveryLatitude,
      deliveryLongitude: delivery.deliveryLongitude,
      recipientName: delivery.recipientName,
      recipientPhone: delivery.recipientPhone,
      packageType: delivery.packageType,
      packageDescription: delivery.packageDescription,
      packageWeight: delivery.packageWeight,
      customerNotes: delivery.customerNotes,
      assignedAt: delivery.assignedAt,
      pickedUpAt: delivery.pickedUpAt,
      deliveredAt: delivery.deliveredAt,
      createdAt: delivery.createdAt,
    };
  }

  private toDriverTransitionResult(delivery: Delivery) {
    return {
      id: delivery.id,
      trackingNumber: delivery.trackingNumber,
      status: delivery.status,
      assignedAt: delivery.assignedAt,
      pickedUpAt: delivery.pickedUpAt,
      deliveredAt: delivery.deliveredAt,
    };
  }

  private generateTrackingNumber(): string {
    const date = new Date().toISOString().slice(0, 10).replaceAll('-', '');
    const randomSuffix = randomBytes(6).toString('hex').toUpperCase();

    return `JEX-${date}-${randomSuffix}`;
  }
}
