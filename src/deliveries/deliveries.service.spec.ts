import { NotFoundException } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';
import { DataSource } from 'typeorm';

import { PricingService } from '../pricing/pricing.service.js';
import type { CreateDeliveryDto } from './dto/create-delivery.dto.js';
import { DeliveriesService } from './deliveries.service.js';
import { DeliveryStatusHistory } from './entities/delivery-status-history.entity.js';
import { Delivery, DeliveryStatus } from './entities/delivery.entity.js';

describe('DeliveriesService', () => {
  const customerId = '30000000-0000-4000-8000-000000000001';
  const deliveryId = '40000000-0000-4000-8000-000000000001';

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

  beforeEach(async () => {
    vi.clearAllMocks();

    manager.getRepository.mockImplementation((entity) =>
      entity === Delivery ? deliveriesRepository : historyRepository,
    );
    dataSource.transaction.mockImplementation((callback) => callback(manager));
    dataSource.getRepository.mockReturnValue(deliveriesRepository);
    deliveriesRepository.create.mockImplementation((data) => data);
    deliveriesRepository.save.mockImplementation(async (delivery) => ({
      ...delivery,
      id: deliveryId,
    }));
    historyRepository.create.mockImplementation((data) => data);
    historyRepository.save.mockResolvedValue({});
    pricingService.calculatePrice.mockResolvedValue({ price: 2000 });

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
});
