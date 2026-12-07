import { ConfigService } from '@nestjs/config';
import { Test, type TestingModule } from '@nestjs/testing';

import type { RealtimeTrackingLocation } from './interfaces/realtime-tracking-location.interface.js';
import { TRACKING_REDIS_CLIENT } from './tracking-redis.constants.js';
import { TrackingRedisService } from './tracking-redis.service.js';

describe('TrackingRedisService', () => {
  const deliveryId = '40000000-0000-4000-8000-000000000001';
  const location: RealtimeTrackingLocation = {
    deliveryId,
    driverId: '50000000-0000-4000-8000-000000000001',
    latitude: 14.7167,
    longitude: -17.4677,
    recordedAt: '2026-09-22T10:00:00.000Z',
  };

  const client = {
    isOpen: true,
    connect: vi.fn(),
    quit: vi.fn(),
    set: vi.fn(),
    get: vi.fn(),
    del: vi.fn(),
  };

  async function createService(ttl?: string) {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TrackingRedisService,
        { provide: TRACKING_REDIS_CLIENT, useValue: client },
        {
          provide: ConfigService,
          useValue: {
            get: vi.fn().mockReturnValue(ttl),
          },
        },
      ],
    }).compile();

    return module.get(TrackingRedisService);
  }

  beforeEach(() => {
    vi.clearAllMocks();
    client.isOpen = true;
    client.set.mockResolvedValue('OK');
    client.get.mockResolvedValue(JSON.stringify(location));
    client.del.mockResolvedValue(1);
  });

  it('stores only the latest location with the configured TTL', async () => {
    const service = await createService('120');

    await service.setLatestLocation(location);

    expect(client.set).toHaveBeenCalledWith(
      `tracking:delivery:${deliveryId}:latest`,
      JSON.stringify(location),
      { expiration: { type: 'EX', value: 120 } },
    );
  });

  it('uses a 300 second TTL by default', async () => {
    const service = await createService();

    await service.setLatestLocation(location);

    expect(client.set).toHaveBeenCalledWith(
      expect.any(String),
      expect.any(String),
      { expiration: { type: 'EX', value: 300 } },
    );
  });

  it('rejects an invalid TTL configuration', async () => {
    await expect(createService('0')).rejects.toThrow(
      'TRACKING_REDIS_TTL_SECONDS',
    );
  });

  it('returns the latest valid location', async () => {
    const service = await createService();

    await expect(service.getLatestLocation(deliveryId)).resolves.toEqual(
      location,
    );
  });

  it('returns null on cache miss', async () => {
    client.get.mockResolvedValue(null);
    const service = await createService();

    await expect(service.getLatestLocation(deliveryId)).resolves.toBeNull();
  });

  it.each(['not-json', JSON.stringify({ deliveryId, latitude: 'invalid' })])(
    'ignores and deletes a corrupted value',
    async (value) => {
      client.get.mockResolvedValue(value);
      const service = await createService();

      await expect(service.getLatestLocation(deliveryId)).resolves.toBeNull();
      expect(client.del).toHaveBeenCalledWith(
        `tracking:delivery:${deliveryId}:latest`,
      );
    },
  );

  it('deletes the latest location', async () => {
    const service = await createService();

    await service.deleteLatestLocation(deliveryId);

    expect(client.del).toHaveBeenCalledWith(
      `tracking:delivery:${deliveryId}:latest`,
    );
  });

  it('connects lazily when the client is closed', async () => {
    client.isOpen = false;
    client.connect.mockImplementation(async () => {
      client.isOpen = true;
    });
    const service = await createService();

    await service.getLatestLocation(deliveryId);

    expect(client.connect).toHaveBeenCalledOnce();
  });
});
