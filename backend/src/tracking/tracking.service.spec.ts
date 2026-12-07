import { ConflictException, NotFoundException } from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Test, type TestingModule } from '@nestjs/testing';
import { In } from 'typeorm';

import {
  Delivery,
  DeliveryStatus,
} from '../deliveries/entities/delivery.entity.js';
import { DriverAvailability } from '../drivers/entities/driver.entity.js';
import { DriversService } from '../drivers/drivers.service.js';
import { DriverLocation } from './entities/driver-location.entity.js';
import { TrackingRedisService } from './tracking-redis.service.js';
import { TrackingService } from './tracking.service.js';

describe('TrackingService', () => {
  const userId = '30000000-0000-4000-8000-000000000001';
  const customerId = '30000000-0000-4000-8000-000000000002';
  const driverId = '50000000-0000-4000-8000-000000000001';
  const deliveryId = '40000000-0000-4000-8000-000000000001';
  const recordedAt = new Date('2026-09-22T10:00:00.000Z');

  let service: TrackingService;

  const locationsRepository = {
    create: vi.fn(),
    save: vi.fn(),
    findOne: vi.fn(),
  };
  const deliveriesRepository = {
    findOne: vi.fn(),
  };
  const driversService = {
    findByUserId: vi.fn(),
  };
  const trackingRedisService = {
    setLatestLocation: vi.fn(),
    getLatestLocation: vi.fn(),
    deleteLatestLocation: vi.fn(),
  };

  const driver = {
    id: driverId,
    userId,
    vehicleType: 'MOTO',
    vehicleRegistration: 'DK-1234-AB',
    availability: DriverAvailability.BUSY,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
  const activeDelivery = {
    id: deliveryId,
    customerId,
    driverId,
    trackingNumber: 'JEX-20260922-ABCDEF123456',
    status: DeliveryStatus.ACCEPTED,
    price: '2000.00',
    createdAt: new Date(),
  };
  const savedLocation = {
    id: '1',
    driverId,
    deliveryId,
    latitude: '14.716700',
    longitude: '-17.467700',
    recordedAt,
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TrackingService,
        {
          provide: getRepositoryToken(DriverLocation),
          useValue: locationsRepository,
        },
        {
          provide: getRepositoryToken(Delivery),
          useValue: deliveriesRepository,
        },
        { provide: DriversService, useValue: driversService },
        { provide: TrackingRedisService, useValue: trackingRedisService },
      ],
    }).compile();

    service = module.get(TrackingService);
    driversService.findByUserId.mockResolvedValue({ ...driver });
    deliveriesRepository.findOne.mockResolvedValue({ ...activeDelivery });
    locationsRepository.create.mockImplementation((value) => value);
    locationsRepository.save.mockResolvedValue({ ...savedLocation });
    locationsRepository.findOne.mockResolvedValue({ ...savedLocation });
    trackingRedisService.setLatestLocation.mockResolvedValue(undefined);
    trackingRedisService.getLatestLocation.mockResolvedValue(null);
    trackingRedisService.deleteLatestLocation.mockResolvedValue(undefined);
  });

  it('records valid coordinates for a BUSY driver active delivery', async () => {
    await expect(
      service.recordLocation(userId, {
        latitude: 14.7167,
        longitude: -17.4677,
      }),
    ).resolves.toEqual({
      deliveryId,
      latitude: 14.7167,
      longitude: -17.4677,
      recordedAt: recordedAt.toISOString(),
    });

    expect(deliveriesRepository.findOne).toHaveBeenCalledWith({
      where: {
        driverId,
        status: In([
          DeliveryStatus.ACCEPTED,
          DeliveryStatus.PICKED_UP,
          DeliveryStatus.IN_TRANSIT,
        ]),
      },
      order: { createdAt: 'DESC' },
    });
    expect(locationsRepository.create).toHaveBeenCalledWith({
      driverId,
      deliveryId,
      latitude: '14.7167',
      longitude: '-17.4677',
    });
    expect(trackingRedisService.setLatestLocation).toHaveBeenCalledWith({
      deliveryId,
      driverId,
      latitude: 14.7167,
      longitude: -17.4677,
      recordedAt: recordedAt.toISOString(),
    });
    expect(activeDelivery.price).toBe('2000.00');
    expect(activeDelivery.status).toBe(DeliveryStatus.ACCEPTED);
  });

  it.each([DriverAvailability.AVAILABLE, DriverAvailability.OFFLINE])(
    'rejects a %s driver',
    async (availability) => {
      driversService.findByUserId.mockResolvedValue({
        ...driver,
        availability,
      });

      await expect(
        service.recordLocation(userId, {
          latitude: 14.7167,
          longitude: -17.4677,
        }),
      ).rejects.toBeInstanceOf(ConflictException);

      expect(deliveriesRepository.findOne).not.toHaveBeenCalled();
      expect(locationsRepository.save).not.toHaveBeenCalled();
    },
  );

  it('rejects a BUSY driver without an active delivery', async () => {
    deliveriesRepository.findOne.mockResolvedValue(null);

    await expect(
      service.recordLocation(userId, {
        latitude: 14.7167,
        longitude: -17.4677,
      }),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(locationsRepository.save).not.toHaveBeenCalled();
  });

  it('returns 404 when the DRIVER profile does not exist', async () => {
    driversService.findByUserId.mockRejectedValue(
      new NotFoundException('Profil livreur introuvable'),
    );

    await expect(
      service.recordLocation(userId, {
        latitude: 14.7167,
        longitude: -17.4677,
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('queries the latest position by driver and delivery', async () => {
    await service.findLatestByDriverId(driverId, deliveryId);

    expect(locationsRepository.findOne).toHaveBeenCalledWith({
      where: { driverId, deliveryId },
      order: { recordedAt: 'DESC', id: 'DESC' },
    });
  });

  it('returns the latest location for an owned active delivery', async () => {
    await expect(
      service.getDeliveryTracking(deliveryId, customerId),
    ).resolves.toEqual({
      deliveryId,
      trackingNumber: activeDelivery.trackingNumber,
      status: DeliveryStatus.ACCEPTED,
      location: {
        latitude: 14.7167,
        longitude: -17.4677,
        recordedAt,
      },
    });

    expect(deliveriesRepository.findOne).toHaveBeenCalledWith({
      where: { id: deliveryId, customerId },
    });
  });

  it('uses Redis before PostgreSQL when a realtime position exists', async () => {
    trackingRedisService.getLatestLocation.mockResolvedValue({
      deliveryId,
      driverId,
      latitude: 14.72,
      longitude: -17.46,
      recordedAt: '2026-09-22T10:01:00.000Z',
    });

    const result = await service.getDeliveryTracking(deliveryId, customerId);

    expect(result.location).toEqual({
      latitude: 14.72,
      longitude: -17.46,
      recordedAt: '2026-09-22T10:01:00.000Z',
    });
    expect(locationsRepository.findOne).not.toHaveBeenCalled();
  });

  it('falls back to PostgreSQL when Redis is unavailable', async () => {
    trackingRedisService.getLatestLocation.mockRejectedValue(
      new Error('redis unavailable'),
    );

    const result = await service.getDeliveryTracking(deliveryId, customerId);

    expect(result.location).toEqual({
      latitude: 14.7167,
      longitude: -17.4677,
      recordedAt,
    });
  });

  it('keeps the PostgreSQL write when Redis update fails', async () => {
    trackingRedisService.setLatestLocation.mockRejectedValue(
      new Error('redis unavailable'),
    );

    await expect(
      service.recordLocation(userId, {
        latitude: 14.7167,
        longitude: -17.4677,
      }),
    ).resolves.toMatchObject({ deliveryId, latitude: 14.7167 });

    expect(locationsRepository.save).toHaveBeenCalledOnce();
  });

  it('deletes the latest Redis position in best effort mode', async () => {
    trackingRedisService.deleteLatestLocation.mockRejectedValue(
      new Error('redis unavailable'),
    );

    await expect(
      service.deleteLatestLocationBestEffort(deliveryId),
    ).resolves.toBeUndefined();
  });

  it('returns location null before the first position', async () => {
    locationsRepository.findOne.mockResolvedValue(null);

    const result = await service.getDeliveryTracking(deliveryId, customerId);

    expect(result.location).toBeNull();
  });

  it('returns 404 without exposing another customer delivery', async () => {
    deliveriesRepository.findOne.mockResolvedValue(null);

    await expect(
      service.getDeliveryTracking(deliveryId, customerId),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(locationsRepository.findOne).not.toHaveBeenCalled();
  });

  it.each([
    DeliveryStatus.PENDING,
    DeliveryStatus.CONFIRMED,
    DeliveryStatus.ASSIGNED,
    DeliveryStatus.DELIVERED,
    DeliveryStatus.CANCELLED,
    DeliveryStatus.FAILED,
  ])('rejects tracking for status %s', async (status) => {
    deliveriesRepository.findOne.mockResolvedValue({
      ...activeDelivery,
      status,
    });

    await expect(
      service.getDeliveryTracking(deliveryId, customerId),
    ).rejects.toBeInstanceOf(ConflictException);
  });
});
