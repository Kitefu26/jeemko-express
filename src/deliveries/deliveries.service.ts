import { randomBytes } from 'node:crypto';

import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DataSource } from 'typeorm';

import { DriversService } from '../drivers/drivers.service.js';
import { PricingService } from '../pricing/pricing.service.js';
import type { CreateDeliveryDto } from './dto/create-delivery.dto.js';
import { DeliveryStatusHistory } from './entities/delivery-status-history.entity.js';
import { Delivery, DeliveryStatus } from './entities/delivery.entity.js';

@Injectable()
export class DeliveriesService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly pricingService: PricingService,
    private readonly driversService: DriversService,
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

      return savedDelivery;
    });
  }

  private generateTrackingNumber(): string {
    const date = new Date().toISOString().slice(0, 10).replaceAll('-', '');
    const randomSuffix = randomBytes(6).toString('hex').toUpperCase();

    return `JEX-${date}-${randomSuffix}`;
  }
}
