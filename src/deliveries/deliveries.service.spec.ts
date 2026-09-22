import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';
import { DataSource } from 'typeorm';

import { PricingService } from '../pricing/pricing.service.js';
import { DriversService } from '../drivers/drivers.service.js';
import {
  Driver,
  DriverAvailability,
} from '../drivers/entities/driver.entity.js';
import { NotificationType } from '../notifications/entities/notification.entity.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { TrackingGateway } from '../tracking/tracking.gateway.js';
import { TrackingService } from '../tracking/tracking.service.js';
import type { CreateDeliveryDto } from './dto/create-delivery.dto.js';
import { DeliveriesService } from './deliveries.service.js';
import { DeliveryStatusHistory } from './entities/delivery-status-history.entity.js';
import { Delivery, DeliveryStatus } from './entities/delivery.entity.js';

describe('DeliveriesService', () => {
  const customerId = '30000000-0000-4000-8000-000000000001';
  const deliveryId = '40000000-0000-4000-8000-000000000001';
  const driverId = '50000000-0000-4000-8000-000000000001';
  const driverUserId = '30000000-0000-4000-8000-000000000002';
  const adminId = '30000000-0000-4000-8000-000000000003';

  const dto: CreateDeliveryDto = {
    pickupLocalityId: '20000000-0000-4000-8000-000000000002',
    pickupAddress: 'Liberté 6 Extension',
    pickupLatitude: 14.716677,
    pickupLongitude: -17.467686,
    deliveryLocalityId: '20000000-0000-4000-8000-000000000001',
    deliveryAddress: 'Route des Almadies',
    deliveryLatitude: 14.744927,
    deliveryLongitude: -17.525482,
    recipientName: 'Awa Ndiaye',
    recipientPhone: '+221770000000',
    packageType: 'Document',
    packageWeight: 1.5,
    customerNotes: 'Appeler à l’arrivée',
  };

  let service: DeliveriesService;

  const deliveriesRepository = {
    create: vi.fn(),
    save: vi.fn(),
    find: vi.fn(),
    findOne: vi.fn(),
  };

  const historyRepository = {
    create: vi.fn(),
    save: vi.fn(),
  };

  const driversRepository = {
    save: vi.fn(),
  };

  const manager = {
    getRepository: vi.fn(),
  };

  const dataSource = {
    transaction: vi.fn(),
    getRepository: vi.fn(),
  };

  const pricingService = {
    calculatePrice: vi.fn(),
  };

  const driversService = {
    findByUserId: vi.fn(),
    findByUserIdInTransaction: vi.fn(),
    findAvailableForAssignment: vi.fn(),
  };

  const notificationsService = {
    createDeliveryNotificationWithManager: vi.fn(),
  };
  const trackingService = {
    deleteLatestLocationBestEffort: vi.fn(),
  };
  const trackingGateway = {
    broadcastEnded: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    manager.getRepository.mockImplementation((entity) => {
      if (entity === Delivery) return deliveriesRepository;
      if (entity === Driver) return driversRepository;
      return historyRepository;
    });
    dataSource.transaction.mockImplementation((callback) => callback(manager));
    dataSource.getRepository.mockReturnValue(deliveriesRepository);
    deliveriesRepository.create.mockImplementation((data) => data);
    deliveriesRepository.save.mockImplementation(async (delivery) => ({
      ...delivery,
      id: deliveryId,
    }));
    historyRepository.create.mockImplementation((data) => data);
    historyRepository.save.mockResolvedValue({});
    driversRepository.save.mockImplementation(async (driver) => driver);
    pricingService.calculatePrice.mockResolvedValue({ price: 2000 });
    driversService.findByUserId.mockResolvedValue({ id: driverId });
    driversService.findByUserIdInTransaction.mockResolvedValue({
      id: driverId,
      userId: driverUserId,
      availability: DriverAvailability.AVAILABLE,
    });
    driversService.findAvailableForAssignment.mockResolvedValue({
      id: driverId,
      userId: driverUserId,
      availability: DriverAvailability.AVAILABLE,
    });
    notificationsService.createDeliveryNotificationWithManager.mockResolvedValue(
      {},
    );
    trackingService.deleteLatestLocationBestEffort.mockResolvedValue(undefined);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DeliveriesService,
        {
          provide: DataSource,
          useValue: dataSource,
        },
        {
          provide: PricingService,
          useValue: pricingService,
        },
        {
          provide: DriversService,
          useValue: driversService,
        },
        {
          provide: NotificationsService,
          useValue: notificationsService,
        },
        { provide: TrackingService, useValue: trackingService },
        { provide: TrackingGateway, useValue: trackingGateway },
      ],
    }).compile();

    service = module.get<DeliveriesService>(DeliveriesService);
  });

  it('creates a pending delivery with the backend price and initial history', async () => {
    const delivery = await service.create(customerId, dto);

    expect(pricingService.calculatePrice).toHaveBeenCalledWith(
      dto.pickupLocalityId,
      dto.deliveryLocalityId,
    );
    expect(delivery).toMatchObject({
      id: deliveryId,
      customerId,
      driverId: null,
      status: DeliveryStatus.PENDING,
      price: '2000.00',
    });
    expect(delivery.trackingNumber).toMatch(/^JEX-\d{8}-[A-F0-9]{12}$/);
    expect(historyRepository.create).toHaveBeenCalledWith({
      deliveryId,
      status: DeliveryStatus.PENDING,
      changedBy: customerId,
      note: null,
    });
    expect(dataSource.transaction).toHaveBeenCalledOnce();
  });

  it('does not start the transaction when locality pricing fails', async () => {
    pricingService.calculatePrice.mockRejectedValue(
      new NotFoundException(
        'La localité de départ est introuvable ou inactive',
      ),
    );

    await expect(service.create(customerId, dto)).rejects.toThrow(
      'La localité de départ est introuvable ou inactive',
    );
    expect(dataSource.transaction).not.toHaveBeenCalled();
  });

  it('propagates an initial history failure from the transaction', async () => {
    historyRepository.save.mockRejectedValue(new Error('history failure'));

    await expect(service.create(customerId, dto)).rejects.toThrow(
      'history failure',
    );
    expect(dataSource.transaction).toHaveBeenCalledOnce();
  });

  it('returns only deliveries belonging to the authenticated customer', async () => {
    deliveriesRepository.find.mockResolvedValue([]);

    await expect(service.findMine(customerId)).resolves.toEqual([]);
    expect(deliveriesRepository.find).toHaveBeenCalledWith({
      where: { customerId },
      order: { createdAt: 'DESC' },
    });
  });

  it('returns a delivery belonging to the authenticated customer', async () => {
    const ownedDelivery = { id: deliveryId, customerId };
    deliveriesRepository.findOne.mockResolvedValue(ownedDelivery);

    await expect(
      service.findOneForCustomer(deliveryId, customerId),
    ).resolves.toBe(ownedDelivery);
    expect(deliveriesRepository.findOne).toHaveBeenCalledWith({
      where: { id: deliveryId, customerId },
    });
  });

  it('does not expose a delivery belonging to another customer', async () => {
    deliveriesRepository.findOne.mockResolvedValue(null);

    await expect(
      service.findOneForCustomer(deliveryId, customerId),
    ).rejects.toThrow('Livraison introuvable');
  });

  it('uses the transaction repositories for delivery and history writes', async () => {
    await service.create(customerId, dto);

    expect(manager.getRepository).toHaveBeenNthCalledWith(1, Delivery);
    expect(manager.getRepository).toHaveBeenNthCalledWith(
      2,
      DeliveryStatusHistory,
    );
    expect(deliveriesRepository.save).toHaveBeenCalledOnce();
    expect(historyRepository.save).toHaveBeenCalledOnce();
  });

  it('lists all deliveries for admin ordered by newest first', async () => {
    deliveriesRepository.find.mockResolvedValue([]);

    await expect(service.findForAdmin()).resolves.toEqual([]);
    expect(deliveriesRepository.find).toHaveBeenCalledWith({
      where: {},
      order: { createdAt: 'DESC' },
    });
  });

  it('filters the admin delivery list by status', async () => {
    deliveriesRepository.find.mockResolvedValue([]);

    await service.findForAdmin(DeliveryStatus.PENDING);

    expect(deliveriesRepository.find).toHaveBeenCalledWith({
      where: { status: DeliveryStatus.PENDING },
      order: { createdAt: 'DESC' },
    });
  });

  it.each([DeliveryStatus.PENDING, DeliveryStatus.CONFIRMED])(
    'atomically assigns an available driver to a %s delivery',
    async (status) => {
      const assignableDelivery = {
        id: deliveryId,
        driverId: null,
        status,
        assignedAt: null,
      };
      deliveriesRepository.findOne.mockResolvedValue(assignableDelivery);

      const result = await service.assignDriver(deliveryId, driverId, adminId);

      expect(deliveriesRepository.findOne).toHaveBeenCalledWith({
        where: { id: deliveryId },
        lock: { mode: 'pessimistic_write' },
      });
      expect(driversService.findAvailableForAssignment).toHaveBeenCalledWith(
        driverId,
        manager,
      );
      expect(result).toMatchObject({
        id: deliveryId,
        driverId,
        status: DeliveryStatus.ASSIGNED,
      });
      expect(result.assignedAt).toBeInstanceOf(Date);
      expect(historyRepository.create).toHaveBeenCalledWith({
        deliveryId,
        status: DeliveryStatus.ASSIGNED,
        changedBy: adminId,
        note: null,
      });
      expect(
        notificationsService.createDeliveryNotificationWithManager,
      ).toHaveBeenCalledWith(
        manager,
        driverUserId,
        deliveryId,
        NotificationType.DELIVERY_ASSIGNED,
      );
      expect(dataSource.transaction).toHaveBeenCalledOnce();
    },
  );

  it('returns 404 when the delivery to assign does not exist', async () => {
    deliveriesRepository.findOne.mockResolvedValue(null);

    await expect(
      service.assignDriver(deliveryId, driverId, adminId),
    ).rejects.toThrow('Livraison introuvable');
    expect(driversService.findAvailableForAssignment).not.toHaveBeenCalled();
  });

  it.each([DeliveryStatus.ASSIGNED, DeliveryStatus.DELIVERED])(
    'rejects assignment when delivery status is %s',
    async (status) => {
      deliveriesRepository.findOne.mockResolvedValue({
        id: deliveryId,
        status,
      });

      await expect(
        service.assignDriver(deliveryId, driverId, adminId),
      ).rejects.toBeInstanceOf(ConflictException);
      expect(driversService.findAvailableForAssignment).not.toHaveBeenCalled();
    },
  );

  it('propagates an unavailable driver business error', async () => {
    deliveriesRepository.findOne.mockResolvedValue({
      id: deliveryId,
      status: DeliveryStatus.PENDING,
    });
    driversService.findAvailableForAssignment.mockRejectedValue(
      new ConflictException('Le livreur n’est pas disponible'),
    );

    await expect(
      service.assignDriver(deliveryId, driverId, adminId),
    ).rejects.toThrow('Le livreur n’est pas disponible');
    expect(deliveriesRepository.save).not.toHaveBeenCalled();
  });

  it('propagates assignment history failure so the transaction can roll back', async () => {
    deliveriesRepository.findOne.mockResolvedValue({
      id: deliveryId,
      status: DeliveryStatus.PENDING,
    });
    historyRepository.save.mockRejectedValue(new Error('history failure'));

    await expect(
      service.assignDriver(deliveryId, driverId, adminId),
    ).rejects.toThrow('history failure');
    expect(dataSource.transaction).toHaveBeenCalledOnce();
  });

  it('propagates assignment notification failure for transaction rollback', async () => {
    deliveriesRepository.findOne.mockResolvedValue({
      id: deliveryId,
      driverId: null,
      status: DeliveryStatus.PENDING,
      assignedAt: null,
    });
    notificationsService.createDeliveryNotificationWithManager.mockRejectedValue(
      new Error('notification failure'),
    );

    await expect(
      service.assignDriver(deliveryId, driverId, adminId),
    ).rejects.toThrow('notification failure');
    expect(historyRepository.save).toHaveBeenCalledOnce();
    expect(dataSource.transaction).toHaveBeenCalledOnce();
  });

  it('lists only deliveries assigned to the authenticated driver', async () => {
    deliveriesRepository.find.mockResolvedValue([]);

    await expect(service.findForDriver(driverUserId)).resolves.toEqual([]);
    expect(driversService.findByUserId).toHaveBeenCalledWith(driverUserId);
    expect(deliveriesRepository.find).toHaveBeenCalledWith({
      where: { driverId },
      relations: { pickupLocality: true, deliveryLocality: true },
      order: { createdAt: 'DESC' },
    });
  });

  it('returns a safe delivery detail belonging to the driver', async () => {
    deliveriesRepository.findOne.mockResolvedValue({
      id: deliveryId,
      trackingNumber: 'JEX-20260919-ABCDEF123456',
      status: DeliveryStatus.ASSIGNED,
      pickupLocality: { id: dto.pickupLocalityId, name: 'Liberté 6' },
      pickupAddress: dto.pickupAddress,
      pickupLatitude: dto.pickupLatitude.toString(),
      pickupLongitude: dto.pickupLongitude.toString(),
      deliveryLocality: { id: dto.deliveryLocalityId, name: 'Almadies' },
      deliveryAddress: dto.deliveryAddress,
      deliveryLatitude: dto.deliveryLatitude.toString(),
      deliveryLongitude: dto.deliveryLongitude.toString(),
      recipientName: dto.recipientName,
      recipientPhone: dto.recipientPhone,
      packageType: dto.packageType,
      packageDescription: null,
      packageWeight: dto.packageWeight?.toString(),
      customerNotes: dto.customerNotes,
      assignedAt: new Date(),
      createdAt: new Date(),
    });

    const result = await service.findOneForDriver(deliveryId, driverUserId);

    expect(result).toMatchObject({
      id: deliveryId,
      trackingNumber: 'JEX-20260919-ABCDEF123456',
      pickupLocality: { name: 'Liberté 6' },
      deliveryLocality: { name: 'Almadies' },
    });
    expect(result).not.toHaveProperty('customerId');
    expect(result).not.toHaveProperty('driverId');
    expect(deliveriesRepository.findOne).toHaveBeenCalledWith({
      where: { id: deliveryId, driverId },
      relations: { pickupLocality: true, deliveryLocality: true },
    });
  });

  it('does not expose another driver delivery detail', async () => {
    deliveriesRepository.findOne.mockResolvedValue(null);

    await expect(
      service.findOneForDriver(deliveryId, driverUserId),
    ).rejects.toThrow('Livraison introuvable');
  });

  it('atomically accepts an assigned delivery and marks the driver busy', async () => {
    const delivery = {
      id: deliveryId,
      customerId,
      driverId,
      status: DeliveryStatus.ASSIGNED,
    };
    const driver = {
      id: driverId,
      userId: driverUserId,
      availability: DriverAvailability.AVAILABLE,
    };
    deliveriesRepository.findOne.mockResolvedValue(delivery);
    driversService.findByUserIdInTransaction.mockResolvedValue(driver);

    const result = await service.acceptByDriver(deliveryId, driverUserId);

    expect(deliveriesRepository.findOne).toHaveBeenCalledWith({
      where: { id: deliveryId },
      lock: { mode: 'pessimistic_write' },
    });
    expect(driversService.findByUserIdInTransaction).toHaveBeenLastCalledWith(
      driverUserId,
      manager,
      true,
    );
    expect(result.status).toBe(DeliveryStatus.ACCEPTED);
    expect(driver.availability).toBe(DriverAvailability.BUSY);
    expect(driversRepository.save).toHaveBeenCalledWith(driver);
    expect(historyRepository.create).toHaveBeenCalledWith({
      deliveryId,
      status: DeliveryStatus.ACCEPTED,
      changedBy: driverUserId,
      note: null,
    });
    expect(
      notificationsService.createDeliveryNotificationWithManager,
    ).toHaveBeenCalledWith(
      manager,
      customerId,
      deliveryId,
      NotificationType.DELIVERY_ACCEPTED,
    );
  });

  it('rejects acceptance when the assigned driver is not available', async () => {
    deliveriesRepository.findOne.mockResolvedValue({
      id: deliveryId,
      driverId,
      status: DeliveryStatus.ASSIGNED,
    });
    driversService.findByUserIdInTransaction.mockResolvedValue({
      id: driverId,
      availability: DriverAvailability.OFFLINE,
    });

    await expect(
      service.acceptByDriver(deliveryId, driverUserId),
    ).rejects.toThrow('Le livreur n’est pas disponible');
    expect(deliveriesRepository.save).not.toHaveBeenCalled();
  });

  it('rejects a second assigned delivery when the driver is already busy', async () => {
    deliveriesRepository.findOne.mockResolvedValue({
      id: deliveryId,
      driverId,
      status: DeliveryStatus.ASSIGNED,
    });
    driversService.findByUserIdInTransaction.mockResolvedValue({
      id: driverId,
      availability: DriverAvailability.BUSY,
    });

    await expect(
      service.acceptByDriver(deliveryId, driverUserId),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(deliveriesRepository.save).not.toHaveBeenCalled();
  });

  it('atomically refuses and releases an assigned delivery', async () => {
    const delivery = {
      id: deliveryId,
      customerId,
      driverId,
      status: DeliveryStatus.ASSIGNED,
      assignedAt: new Date(),
    };
    deliveriesRepository.findOne.mockResolvedValue(delivery);

    const result = await service.refuseByDriver(deliveryId, driverUserId);

    expect(result).toMatchObject({
      status: DeliveryStatus.PENDING,
      assignedAt: null,
    });
    expect(delivery).toMatchObject({
      status: DeliveryStatus.PENDING,
      driverId: null,
      assignedAt: null,
    });
    expect(driversRepository.save).not.toHaveBeenCalled();
    expect(historyRepository.create).toHaveBeenCalledWith({
      deliveryId,
      status: DeliveryStatus.PENDING,
      changedBy: driverUserId,
      note: 'Delivery refused by assigned driver',
    });
    expect(
      notificationsService.createDeliveryNotificationWithManager,
    ).toHaveBeenCalledWith(
      manager,
      customerId,
      deliveryId,
      NotificationType.DELIVERY_REFUSED,
    );
  });

  it('returns 404 when a transition targets an unknown delivery', async () => {
    deliveriesRepository.findOne.mockResolvedValue(null);

    await expect(
      service.acceptByDriver(deliveryId, driverUserId),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('returns 404 when the delivery belongs to another driver', async () => {
    deliveriesRepository.findOne.mockResolvedValue({
      id: deliveryId,
      driverId: '50000000-0000-4000-8000-000000000099',
      status: DeliveryStatus.ASSIGNED,
    });

    await expect(
      service.refuseByDriver(deliveryId, driverUserId),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it.each([DeliveryStatus.ACCEPTED, DeliveryStatus.PENDING])(
    'returns 409 when delivery status is already %s',
    async (status) => {
      deliveriesRepository.findOne.mockResolvedValue({
        id: deliveryId,
        driverId: status === DeliveryStatus.PENDING ? null : driverId,
        status,
      });

      await expect(
        service.acceptByDriver(deliveryId, driverUserId),
      ).rejects.toBeInstanceOf(ConflictException);
    },
  );

  it('rejects a second accept attempt with 409', async () => {
    const delivery = {
      id: deliveryId,
      customerId,
      driverId,
      status: DeliveryStatus.ASSIGNED,
    };
    deliveriesRepository.findOne.mockImplementation(async () => delivery);

    await service.acceptByDriver(deliveryId, driverUserId);

    await expect(
      service.acceptByDriver(deliveryId, driverUserId),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('rejects a second refuse attempt with 409', async () => {
    const delivery = {
      id: deliveryId,
      driverId,
      status: DeliveryStatus.ASSIGNED,
      assignedAt: new Date(),
    };
    deliveriesRepository.findOne.mockImplementation(async () => delivery);

    await service.refuseByDriver(deliveryId, driverUserId);

    await expect(
      service.refuseByDriver(deliveryId, driverUserId),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('returns 404 when the authenticated user has no driver profile', async () => {
    driversService.findByUserIdInTransaction.mockRejectedValue(
      new NotFoundException('Profil livreur introuvable'),
    );

    await expect(
      service.acceptByDriver(deliveryId, driverUserId),
    ).rejects.toThrow('Profil livreur introuvable');
    expect(deliveriesRepository.findOne).not.toHaveBeenCalled();
  });

  it.each(['accept', 'refuse'])(
    'propagates history failure during %s for transaction rollback',
    async (action) => {
      deliveriesRepository.findOne.mockResolvedValue({
        id: deliveryId,
        driverId,
        status: DeliveryStatus.ASSIGNED,
        assignedAt: new Date(),
      });
      historyRepository.save.mockRejectedValue(new Error('history failure'));

      const transition =
        action === 'accept'
          ? service.acceptByDriver(deliveryId, driverUserId)
          : service.refuseByDriver(deliveryId, driverUserId);
      await expect(transition).rejects.toThrow('history failure');
      expect(dataSource.transaction).toHaveBeenCalledOnce();
    },
  );

  it.each(['accept', 'refuse'] as const)(
    'propagates notification failure during %s for transaction rollback',
    async (action) => {
      deliveriesRepository.findOne.mockResolvedValue({
        id: deliveryId,
        customerId,
        driverId,
        status: DeliveryStatus.ASSIGNED,
        assignedAt: new Date(),
      });
      notificationsService.createDeliveryNotificationWithManager.mockRejectedValue(
        new Error('notification failure'),
      );

      const transition =
        action === 'accept'
          ? service.acceptByDriver(deliveryId, driverUserId)
          : service.refuseByDriver(deliveryId, driverUserId);

      await expect(transition).rejects.toThrow('notification failure');
      expect(historyRepository.save).toHaveBeenCalledOnce();
      expect(dataSource.transaction).toHaveBeenCalledOnce();
    },
  );

  it('transitions ACCEPTED to PICKED_UP with timestamp and history while keeping BUSY', async () => {
    const delivery = {
      id: deliveryId,
      customerId,
      driverId,
      status: DeliveryStatus.ACCEPTED,
      pickedUpAt: null,
    };
    const driver = {
      id: driverId,
      availability: DriverAvailability.BUSY,
    };
    deliveriesRepository.findOne.mockResolvedValue(delivery);
    driversService.findByUserIdInTransaction.mockResolvedValue(driver);

    const result = await service.pickUpByDriver(deliveryId, driverUserId);

    expect(result.status).toBe(DeliveryStatus.PICKED_UP);
    expect(delivery.pickedUpAt).toBeInstanceOf(Date);
    expect(driver.availability).toBe(DriverAvailability.BUSY);
    expect(driversRepository.save).not.toHaveBeenCalled();
    expect(historyRepository.create).toHaveBeenCalledWith({
      deliveryId,
      status: DeliveryStatus.PICKED_UP,
      changedBy: driverUserId,
      note: null,
    });
    expect(
      notificationsService.createDeliveryNotificationWithManager,
    ).toHaveBeenCalledWith(
      manager,
      customerId,
      deliveryId,
      NotificationType.DELIVERY_PICKED_UP,
    );
  });

  it('transitions PICKED_UP to IN_TRANSIT with history while keeping BUSY', async () => {
    const delivery = {
      id: deliveryId,
      customerId,
      driverId,
      status: DeliveryStatus.PICKED_UP,
    };
    const driver = {
      id: driverId,
      availability: DriverAvailability.BUSY,
    };
    deliveriesRepository.findOne.mockResolvedValue(delivery);
    driversService.findByUserIdInTransaction.mockResolvedValue(driver);

    const result = await service.startTransitByDriver(deliveryId, driverUserId);

    expect(result.status).toBe(DeliveryStatus.IN_TRANSIT);
    expect(driver.availability).toBe(DriverAvailability.BUSY);
    expect(driversRepository.save).not.toHaveBeenCalled();
    expect(historyRepository.create).toHaveBeenCalledWith({
      deliveryId,
      status: DeliveryStatus.IN_TRANSIT,
      changedBy: driverUserId,
      note: null,
    });
    expect(
      notificationsService.createDeliveryNotificationWithManager,
    ).toHaveBeenCalledWith(
      manager,
      customerId,
      deliveryId,
      NotificationType.DELIVERY_IN_TRANSIT,
    );
  });

  it('transitions IN_TRANSIT to DELIVERED and releases the driver', async () => {
    const delivery = {
      id: deliveryId,
      customerId,
      driverId,
      status: DeliveryStatus.IN_TRANSIT,
      deliveredAt: null,
    };
    const driver = {
      id: driverId,
      availability: DriverAvailability.BUSY,
    };
    deliveriesRepository.findOne.mockResolvedValue(delivery);
    driversService.findByUserIdInTransaction.mockResolvedValue(driver);

    const result = await service.deliverByDriver(deliveryId, driverUserId);

    expect(result.status).toBe(DeliveryStatus.DELIVERED);
    expect(delivery.deliveredAt).toBeInstanceOf(Date);
    expect(driver.availability).toBe(DriverAvailability.AVAILABLE);
    expect(driversRepository.save).toHaveBeenCalledWith(driver);
    expect(historyRepository.create).toHaveBeenCalledWith({
      deliveryId,
      status: DeliveryStatus.DELIVERED,
      changedBy: driverUserId,
      note: null,
    });
    expect(
      notificationsService.createDeliveryNotificationWithManager,
    ).toHaveBeenCalledWith(
      manager,
      customerId,
      deliveryId,
      NotificationType.DELIVERY_DELIVERED,
    );
    expect(trackingService.deleteLatestLocationBestEffort).toHaveBeenCalledWith(
      deliveryId,
    );
    expect(trackingGateway.broadcastEnded).toHaveBeenCalledWith(deliveryId);
  });

  it.each([
    ['pick-up', DeliveryStatus.ASSIGNED],
    ['start-transit', DeliveryStatus.ACCEPTED],
    ['deliver', DeliveryStatus.PICKED_UP],
  ] as const)(
    'rejects invalid %s status transition with 409',
    async (action, status) => {
      deliveriesRepository.findOne.mockResolvedValue({
        id: deliveryId,
        driverId,
        status,
      });
      driversService.findByUserIdInTransaction.mockResolvedValue({
        id: driverId,
        availability: DriverAvailability.BUSY,
      });

      const transition =
        action === 'pick-up'
          ? service.pickUpByDriver(deliveryId, driverUserId)
          : action === 'start-transit'
            ? service.startTransitByDriver(deliveryId, driverUserId)
            : service.deliverByDriver(deliveryId, driverUserId);

      await expect(transition).rejects.toBeInstanceOf(ConflictException);
      expect(historyRepository.save).not.toHaveBeenCalled();
    },
  );

  it.each(['pick-up', 'start-transit', 'deliver'] as const)(
    'returns 404 when %s targets another driver delivery',
    async (action) => {
      deliveriesRepository.findOne.mockResolvedValue({
        id: deliveryId,
        driverId: '50000000-0000-4000-8000-000000000099',
        status:
          action === 'pick-up'
            ? DeliveryStatus.ACCEPTED
            : action === 'start-transit'
              ? DeliveryStatus.PICKED_UP
              : DeliveryStatus.IN_TRANSIT,
      });

      const transition =
        action === 'pick-up'
          ? service.pickUpByDriver(deliveryId, driverUserId)
          : action === 'start-transit'
            ? service.startTransitByDriver(deliveryId, driverUserId)
            : service.deliverByDriver(deliveryId, driverUserId);

      await expect(transition).rejects.toBeInstanceOf(NotFoundException);
    },
  );

  it.each(['pick-up', 'start-transit', 'deliver'] as const)(
    'rejects %s when the driver is not BUSY',
    async (action) => {
      deliveriesRepository.findOne.mockResolvedValue({
        id: deliveryId,
        driverId,
        status:
          action === 'pick-up'
            ? DeliveryStatus.ACCEPTED
            : action === 'start-transit'
              ? DeliveryStatus.PICKED_UP
              : DeliveryStatus.IN_TRANSIT,
      });
      driversService.findByUserIdInTransaction.mockResolvedValue({
        id: driverId,
        availability: DriverAvailability.AVAILABLE,
      });

      const transition =
        action === 'pick-up'
          ? service.pickUpByDriver(deliveryId, driverUserId)
          : action === 'start-transit'
            ? service.startTransitByDriver(deliveryId, driverUserId)
            : service.deliverByDriver(deliveryId, driverUserId);

      await expect(transition).rejects.toBeInstanceOf(ConflictException);
      expect(deliveriesRepository.save).not.toHaveBeenCalled();
    },
  );

  it.each(['pick-up', 'start-transit', 'deliver'] as const)(
    'rejects a double %s with 409',
    async (action) => {
      const delivery = {
        id: deliveryId,
        driverId,
        status:
          action === 'pick-up'
            ? DeliveryStatus.ACCEPTED
            : action === 'start-transit'
              ? DeliveryStatus.PICKED_UP
              : DeliveryStatus.IN_TRANSIT,
        pickedUpAt: null,
        deliveredAt: null,
      };
      const driver = {
        id: driverId,
        availability: DriverAvailability.BUSY,
      };
      deliveriesRepository.findOne.mockImplementation(async () => delivery);
      driversService.findByUserIdInTransaction.mockResolvedValue(driver);

      const runTransition = () =>
        action === 'pick-up'
          ? service.pickUpByDriver(deliveryId, driverUserId)
          : action === 'start-transit'
            ? service.startTransitByDriver(deliveryId, driverUserId)
            : service.deliverByDriver(deliveryId, driverUserId);
      await runTransition();
      await expect(runTransition()).rejects.toBeInstanceOf(ConflictException);
    },
  );

  it.each([
    ['pick-up', DeliveryStatus.ACCEPTED],
    ['start-transit', DeliveryStatus.PICKED_UP],
    ['deliver', DeliveryStatus.IN_TRANSIT],
  ] as const)(
    'propagates %s history failure for rollback',
    async (action, status) => {
      deliveriesRepository.findOne.mockResolvedValue({
        id: deliveryId,
        driverId,
        status,
      });
      driversService.findByUserIdInTransaction.mockResolvedValue({
        id: driverId,
        availability: DriverAvailability.BUSY,
      });
      historyRepository.save.mockRejectedValue(new Error('history failure'));

      const transition =
        action === 'pick-up'
          ? service.pickUpByDriver(deliveryId, driverUserId)
          : action === 'start-transit'
            ? service.startTransitByDriver(deliveryId, driverUserId)
            : service.deliverByDriver(deliveryId, driverUserId);

      await expect(transition).rejects.toThrow('history failure');
      expect(dataSource.transaction).toHaveBeenCalledOnce();
    },
  );

  it.each([
    ['pick-up', DeliveryStatus.ACCEPTED],
    ['start-transit', DeliveryStatus.PICKED_UP],
    ['deliver', DeliveryStatus.IN_TRANSIT],
  ] as const)(
    'propagates notification failure during %s for transaction rollback',
    async (action, status) => {
      deliveriesRepository.findOne.mockResolvedValue({
        id: deliveryId,
        customerId,
        driverId,
        status,
      });
      driversService.findByUserIdInTransaction.mockResolvedValue({
        id: driverId,
        availability: DriverAvailability.BUSY,
      });
      notificationsService.createDeliveryNotificationWithManager.mockRejectedValue(
        new Error('notification failure'),
      );

      const transition =
        action === 'pick-up'
          ? service.pickUpByDriver(deliveryId, driverUserId)
          : action === 'start-transit'
            ? service.startTransitByDriver(deliveryId, driverUserId)
            : service.deliverByDriver(deliveryId, driverUserId);

      await expect(transition).rejects.toThrow('notification failure');
      expect(historyRepository.save).toHaveBeenCalledOnce();
      expect(dataSource.transaction).toHaveBeenCalledOnce();
    },
  );
});
