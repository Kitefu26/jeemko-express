import {
  UnauthorizedException,
  ValidationPipe,
  type INestApplication,
} from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { DeliveriesService } from '../deliveries/deliveries.service.js';
import { DeliveryStatus } from '../deliveries/entities/delivery.entity.js';
import { DriversService } from '../drivers/drivers.service.js';
import { DriverAvailability } from '../drivers/entities/driver.entity.js';
import { UserRole } from '../users/entities/user.entity.js';
import { AdminController } from './admin.controller.js';
import { AdminGuard } from './guards/admin.guard.js';

describe('AdminController', () => {
  const adminId = '30000000-0000-4000-8000-000000000003';
  const deliveryId = '40000000-0000-4000-8000-000000000001';
  const driverId = '50000000-0000-4000-8000-000000000001';

  let app: INestApplication<App>;

  const deliveriesService = {
    findForAdmin: vi.fn(),
    assignDriver: vi.fn(),
  };
  const driversService = { findAvailable: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [AdminController],
      providers: [
        AdminGuard,
        { provide: DeliveriesService, useValue: deliveriesService },
        { provide: DriversService, useValue: driversService },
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
            authorization === 'Bearer admin'
              ? UserRole.ADMIN
              : authorization === 'Bearer driver'
                ? UserRole.DRIVER
                : UserRole.CLIENT;
          httpRequest.user = {
            id: adminId,
            phone: '+221770000003',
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

    deliveriesService.findForAdmin.mockResolvedValue([]);
    driversService.findAvailable.mockResolvedValue([]);
    deliveriesService.assignDriver.mockResolvedValue({
      id: deliveryId,
      driverId,
      status: DeliveryStatus.ASSIGNED,
    });
  });

  afterEach(async () => {
    await app.close();
  });

  it('lists deliveries with an optional validated status', async () => {
    await request(app.getHttpServer())
      .get(`/admin/deliveries?status=${DeliveryStatus.PENDING}`)
      .set('Authorization', 'Bearer admin')
      .expect(200, []);

    expect(deliveriesService.findForAdmin).toHaveBeenCalledWith(
      DeliveryStatus.PENDING,
    );
  });

  it('rejects an invalid delivery status filter', async () => {
    await request(app.getHttpServer())
      .get('/admin/deliveries?status=UNKNOWN')
      .set('Authorization', 'Bearer admin')
      .expect(400);

    expect(deliveriesService.findForAdmin).not.toHaveBeenCalled();
  });

  it('lists available drivers', async () => {
    driversService.findAvailable.mockResolvedValue([
      { driverId, availability: DriverAvailability.AVAILABLE },
    ]);

    const response = await request(app.getHttpServer())
      .get('/admin/drivers/available')
      .set('Authorization', 'Bearer admin')
      .expect(200);

    expect(response.body).toEqual([
      { driverId, availability: DriverAvailability.AVAILABLE },
    ]);
  });

  it('assigns a driver using the authenticated admin id', async () => {
    const response = await request(app.getHttpServer())
      .patch(`/admin/deliveries/${deliveryId}/assign`)
      .set('Authorization', 'Bearer admin')
      .send({ driverId })
      .expect(200);

    expect(response.body.status).toBe(DeliveryStatus.ASSIGNED);
    expect(deliveriesService.assignDriver).toHaveBeenCalledWith(
      deliveryId,
      driverId,
      adminId,
    );
  });

  it.each([
    [
      'invalid delivery id',
      '/admin/deliveries/not-a-uuid/assign',
      { driverId },
    ],
    [
      'invalid driver id',
      `/admin/deliveries/${deliveryId}/assign`,
      { driverId: 'not-a-uuid' },
    ],
  ])('rejects an %s', async (_label, url, body) => {
    await request(app.getHttpServer())
      .patch(url)
      .set('Authorization', 'Bearer admin')
      .send(body)
      .expect(400);

    expect(deliveriesService.assignDriver).not.toHaveBeenCalled();
  });

  it.each(['Bearer client', 'Bearer driver'])(
    'rejects non-admin identity %s with 403',
    async (authorization) => {
      await request(app.getHttpServer())
        .get('/admin/deliveries')
        .set('Authorization', authorization)
        .expect(403);
    },
  );

  it('rejects a missing JWT with 401', async () => {
    await request(app.getHttpServer()).get('/admin/deliveries').expect(401);
  });
});
