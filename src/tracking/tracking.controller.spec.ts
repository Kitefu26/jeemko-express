import {
  ConflictException,
  NotFoundException,
  UnauthorizedException,
  ValidationPipe,
  type INestApplication,
} from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { ClientGuard } from '../deliveries/guards/client.guard.js';
import { DriverGuard } from '../drivers/guards/driver.guard.js';
import { UserRole } from '../users/entities/user.entity.js';
import { DeliveryTrackingController } from './delivery-tracking.controller.js';
import { TrackingController } from './tracking.controller.js';
import { TrackingGateway } from './tracking.gateway.js';
import { TrackingService } from './tracking.service.js';

describe('Tracking controllers', () => {
  const userId = '30000000-0000-4000-8000-000000000001';
  const deliveryId = '40000000-0000-4000-8000-000000000001';
  let app: INestApplication<App>;

  const trackingService = {
    recordLocation: vi.fn(),
    getDeliveryTracking: vi.fn(),
  };
  const trackingGateway = {
    broadcastLocation: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [TrackingController, DeliveryTrackingController],
      providers: [
        DriverGuard,
        ClientGuard,
        { provide: TrackingService, useValue: trackingService },
        { provide: TrackingGateway, useValue: trackingGateway },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({
        canActivate: (context: {
          switchToHttp: () => {
            getRequest: () => {
              headers: { authorization?: string };
              user?: unknown;
            };
          };
        }) => {
          const httpRequest = context.switchToHttp().getRequest();
          const authorization = httpRequest.headers.authorization;

          if (!authorization) {
            throw new UnauthorizedException();
          }

          const role =
            authorization === 'Bearer client'
              ? UserRole.CLIENT
              : authorization === 'Bearer admin'
                ? UserRole.ADMIN
                : UserRole.DRIVER;
          httpRequest.user = { id: userId, phone: '+221770000000', role };
          return true;
        },
      })
      .compile();

    app = module.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();

    trackingService.recordLocation.mockResolvedValue({
      deliveryId,
      latitude: 14.7167,
      longitude: -17.4677,
      recordedAt: '2026-09-22T10:00:00.000Z',
    });
    trackingService.getDeliveryTracking.mockResolvedValue({
      deliveryId,
      trackingNumber: 'JEX-20260922-ABCDEF123456',
      status: 'ACCEPTED',
      location: null,
    });
  });

  afterEach(async () => {
    await app.close();
  });

  it('accepts valid numeric coordinates from a DRIVER', async () => {
    await request(app.getHttpServer())
      .post('/tracking/location')
      .set('Authorization', 'Bearer driver')
      .send({ latitude: 14.7167, longitude: -17.4677 })
      .expect(201);

    expect(trackingService.recordLocation).toHaveBeenCalledWith(userId, {
      latitude: 14.7167,
      longitude: -17.4677,
    });
    expect(trackingGateway.broadcastLocation).toHaveBeenCalledWith({
      deliveryId,
      latitude: 14.7167,
      longitude: -17.4677,
      recordedAt: '2026-09-22T10:00:00.000Z',
    });
  });

  it.each([
    [{ latitude: 95, longitude: -17.4 }, 'latitude > 90'],
    [{ latitude: -95, longitude: -17.4 }, 'latitude < -90'],
    [{ latitude: 14.7, longitude: 190 }, 'longitude > 180'],
    [{ latitude: 14.7, longitude: -190 }, 'longitude < -180'],
    [{ latitude: '14.7', longitude: '-17.4' }, 'string coordinates'],
    [{ latitude: null, longitude: -17.4 }, 'null latitude'],
    [{ latitude: 14.7167001, longitude: -17.4 }, 'too many decimals'],
  ])('rejects %s (%s)', async (body, _label) => {
    await request(app.getHttpServer())
      .post('/tracking/location')
      .set('Authorization', 'Bearer driver')
      .send(body)
      .expect(400);

    expect(trackingService.recordLocation).not.toHaveBeenCalled();
  });

  it('rejects an additional driverId', async () => {
    await request(app.getHttpServer())
      .post('/tracking/location')
      .set('Authorization', 'Bearer driver')
      .send({ latitude: 14.7, longitude: -17.4, driverId: userId })
      .expect(400);
  });

  it.each(['NaN', 'Infinity', '-Infinity'])(
    'rejects the non-JSON numeric value %s',
    async (invalidNumber) => {
      await request(app.getHttpServer())
        .post('/tracking/location')
        .set('Authorization', 'Bearer driver')
        .set('Content-Type', 'application/json')
        .send(`{"latitude":${invalidNumber},"longitude":-17.4}`)
        .expect(400);

      expect(trackingService.recordLocation).not.toHaveBeenCalled();
    },
  );

  it.each(['Bearer client', 'Bearer admin'])(
    'rejects position publication by %s',
    async (authorization) => {
      await request(app.getHttpServer())
        .post('/tracking/location')
        .set('Authorization', authorization)
        .send({ latitude: 14.7, longitude: -17.4 })
        .expect(403);
    },
  );

  it('requires JWT for position publication', async () => {
    await request(app.getHttpServer())
      .post('/tracking/location')
      .send({ latitude: 14.7, longitude: -17.4 })
      .expect(401);
  });

  it('returns 404 for a DRIVER without a profile', async () => {
    trackingService.recordLocation.mockRejectedValue(
      new NotFoundException('Profil livreur introuvable'),
    );

    await request(app.getHttpServer())
      .post('/tracking/location')
      .set('Authorization', 'Bearer driver')
      .send({ latitude: 14.7, longitude: -17.4 })
      .expect(404);
  });

  it('returns 409 when the DRIVER cannot publish a position', async () => {
    trackingService.recordLocation.mockRejectedValue(
      new ConflictException('Aucune livraison active'),
    );

    await request(app.getHttpServer())
      .post('/tracking/location')
      .set('Authorization', 'Bearer driver')
      .send({ latitude: 14.7, longitude: -17.4 })
      .expect(409);
  });

  it('allows a CLIENT to track its delivery', async () => {
    await request(app.getHttpServer())
      .get(`/deliveries/${deliveryId}/tracking`)
      .set('Authorization', 'Bearer client')
      .expect(200);

    expect(trackingService.getDeliveryTracking).toHaveBeenCalledWith(
      deliveryId,
      userId,
    );
  });

  it.each(['Bearer driver', 'Bearer admin'])(
    'rejects delivery tracking by %s',
    async (authorization) => {
      await request(app.getHttpServer())
        .get(`/deliveries/${deliveryId}/tracking`)
        .set('Authorization', authorization)
        .expect(403);
    },
  );

  it('requires JWT for delivery tracking', async () => {
    await request(app.getHttpServer())
      .get(`/deliveries/${deliveryId}/tracking`)
      .expect(401);
  });

  it('rejects an invalid delivery UUID', async () => {
    await request(app.getHttpServer())
      .get('/deliveries/not-a-uuid/tracking')
      .set('Authorization', 'Bearer client')
      .expect(400);
  });
});
