import {
  NotFoundException,
  UnauthorizedException,
  ValidationPipe,
  type INestApplication,
} from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { DriverGuard } from '../drivers/guards/driver.guard.js';
import { UserRole } from '../users/entities/user.entity.js';
import { DeliveriesService } from './deliveries.service.js';
import { DeliveryStatus } from './entities/delivery.entity.js';
import { DriverDeliveriesController } from './driver-deliveries.controller.js';

describe('DriverDeliveriesController', () => {
  const driverUserId = '30000000-0000-4000-8000-000000000001';
  const deliveryId = '40000000-0000-4000-8000-000000000001';
  let app: INestApplication<App>;

  const deliveriesService = {
    findForDriver: vi.fn(),
    findOneForDriver: vi.fn(),
    acceptByDriver: vi.fn(),
    refuseByDriver: vi.fn(),
    pickUpByDriver: vi.fn(),
    startTransitByDriver: vi.fn(),
    deliverByDriver: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [DriverDeliveriesController],
      providers: [
        DriverGuard,
        { provide: DeliveriesService, useValue: deliveriesService },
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
          httpRequest.user = {
            id: driverUserId,
            phone: '+221770000000',
            role,
          };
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

    deliveriesService.findForDriver.mockResolvedValue([]);
    deliveriesService.findOneForDriver.mockResolvedValue({ id: deliveryId });
    deliveriesService.acceptByDriver.mockResolvedValue({
      id: deliveryId,
      status: DeliveryStatus.ACCEPTED,
    });
    deliveriesService.refuseByDriver.mockResolvedValue({
      id: deliveryId,
      status: DeliveryStatus.PENDING,
      driverId: null,
      assignedAt: null,
    });
    deliveriesService.pickUpByDriver.mockResolvedValue({
      id: deliveryId,
      status: DeliveryStatus.PICKED_UP,
    });
    deliveriesService.startTransitByDriver.mockResolvedValue({
      id: deliveryId,
      status: DeliveryStatus.IN_TRANSIT,
    });
    deliveriesService.deliverByDriver.mockResolvedValue({
      id: deliveryId,
      status: DeliveryStatus.DELIVERED,
    });
  });

  afterEach(async () => {
    await app.close();
  });

  it('lists only deliveries scoped to the authenticated driver', async () => {
    await request(app.getHttpServer())
      .get('/drivers/deliveries')
      .set('Authorization', 'Bearer driver')
      .expect(200, []);

    expect(deliveriesService.findForDriver).toHaveBeenCalledWith(driverUserId);
  });

  it('returns an assigned delivery detail', async () => {
    await request(app.getHttpServer())
      .get(`/drivers/deliveries/${deliveryId}`)
      .set('Authorization', 'Bearer driver')
      .expect(200, { id: deliveryId });

    expect(deliveriesService.findOneForDriver).toHaveBeenCalledWith(
      deliveryId,
      driverUserId,
    );
  });

  it('returns 404 without exposing another driver delivery', async () => {
    deliveriesService.findOneForDriver.mockRejectedValue(
      new NotFoundException('Livraison introuvable'),
    );

    await request(app.getHttpServer())
      .get(`/drivers/deliveries/${deliveryId}`)
      .set('Authorization', 'Bearer driver')
      .expect(404);
  });

  it('accepts an assigned delivery without a client-supplied driver id', async () => {
    await request(app.getHttpServer())
      .patch(`/drivers/deliveries/${deliveryId}/accept`)
      .set('Authorization', 'Bearer driver')
      .send({})
      .expect(200);

    expect(deliveriesService.acceptByDriver).toHaveBeenCalledWith(
      deliveryId,
      driverUserId,
    );
  });

  it('refuses an assigned delivery without a client-supplied status', async () => {
    await request(app.getHttpServer())
      .patch(`/drivers/deliveries/${deliveryId}/refuse`)
      .set('Authorization', 'Bearer driver')
      .send({})
      .expect(200);

    expect(deliveriesService.refuseByDriver).toHaveBeenCalledWith(
      deliveryId,
      driverUserId,
    );
  });

  it.each([
    ['pick-up', 'pickUpByDriver', DeliveryStatus.PICKED_UP],
    ['start-transit', 'startTransitByDriver', DeliveryStatus.IN_TRANSIT],
    ['deliver', 'deliverByDriver', DeliveryStatus.DELIVERED],
  ] as const)(
    'PATCH %s delegates the transition using JWT identity',
    async (action, method, status) => {
      const response = await request(app.getHttpServer())
        .patch(`/drivers/deliveries/${deliveryId}/${action}`)
        .set('Authorization', 'Bearer driver')
        .send({})
        .expect(200);

      expect(response.body.status).toBe(status);
      expect(deliveriesService[method]).toHaveBeenCalledWith(
        deliveryId,
        driverUserId,
      );
    },
  );

  it.each(['accept', 'refuse', 'pick-up', 'start-transit', 'deliver'])(
    'rejects forbidden body fields on %s',
    async (action) => {
      const response = await request(app.getHttpServer())
        .patch(`/drivers/deliveries/${deliveryId}/${action}`)
        .set('Authorization', 'Bearer driver')
        .send({ driverId: '50000000-0000-4000-8000-000000000001' })
        .expect(400);

      expect(response.body.message).toContain(
        'property driverId should not exist',
      );
    },
  );

  it.each(['status', 'userId', 'availability', 'changedBy'])(
    'rejects the forbidden field %s on an operational transition',
    async (field) => {
      const response = await request(app.getHttpServer())
        .patch(`/drivers/deliveries/${deliveryId}/pick-up`)
        .set('Authorization', 'Bearer driver')
        .send({ [field]: 'CLIENT_VALUE' })
        .expect(400);

      expect(response.body.message).toContain(
        `property ${field} should not exist`,
      );
    },
  );

  it.each(['Bearer client', 'Bearer admin'])(
    'rejects non-driver identity %s with 403',
    async (authorization) => {
      await request(app.getHttpServer())
        .get('/drivers/deliveries')
        .set('Authorization', authorization)
        .expect(403);
    },
  );

  it('rejects a missing JWT with 401', async () => {
    await request(app.getHttpServer()).get('/drivers/deliveries').expect(401);
  });

  it('rejects an invalid delivery UUID with 400', async () => {
    await request(app.getHttpServer())
      .patch('/drivers/deliveries/not-a-uuid/pick-up')
      .set('Authorization', 'Bearer driver')
      .send({})
      .expect(400);
  });
});
