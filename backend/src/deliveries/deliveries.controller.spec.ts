import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { UserRole } from '../users/entities/user.entity.js';
import { DeliveriesController } from './deliveries.controller.js';
import { DeliveriesService } from './deliveries.service.js';
import { DeliveryStatus } from './entities/delivery.entity.js';
import { ClientGuard } from './guards/client.guard.js';

describe('DeliveriesController', () => {
  const customerId = '30000000-0000-4000-8000-000000000001';
  const deliveryId = '40000000-0000-4000-8000-000000000001';

  const validBody = {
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
  };

  let app: INestApplication<App>;

  const deliveriesService = {
    create: vi.fn(),
    findMine: vi.fn(),
    findOneForCustomer: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [DeliveriesController],
      providers: [
        {
          provide: DeliveriesService,
          useValue: deliveriesService,
        },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({
        canActivate: (context: {
          switchToHttp: () => {
            getRequest: () => { user?: unknown };
          };
        }) => {
          const httpRequest = context.switchToHttp().getRequest();
          httpRequest.user = {
            id: customerId,
            phone: '+221770000000',
            role: UserRole.CLIENT,
          };
          return true;
        },
      })
      .overrideGuard(ClientGuard)
      .useValue({ canActivate: () => true })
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

    deliveriesService.create.mockResolvedValue({
      id: deliveryId,
      trackingNumber: 'JEX-20260919-ABCDEF123456',
      customerId,
      status: DeliveryStatus.PENDING,
      price: '2000.00',
    });
  });

  afterEach(async () => {
    await app.close();
  });

  it('POST /deliveries returns 201 for a valid delivery', async () => {
    const response = await request(app.getHttpServer())
      .post('/deliveries')
      .send(validBody)
      .expect(201);

    expect(response.body).toMatchObject({
      trackingNumber: 'JEX-20260919-ABCDEF123456',
      status: DeliveryStatus.PENDING,
      price: '2000.00',
    });
    expect(deliveriesService.create).toHaveBeenCalledWith(
      customerId,
      validBody,
    );
  });

  it.each([
    ['price', 1],
    ['status', DeliveryStatus.DELIVERED],
    ['customerId', '30000000-0000-4000-8000-000000000099'],
    ['driverId', '50000000-0000-4000-8000-000000000001'],
    ['trackingNumber', 'CLIENT-VALUE'],
  ])('rejects the forbidden field %s', async (field, value) => {
    const response = await request(app.getHttpServer())
      .post('/deliveries')
      .send({ ...validBody, [field]: value })
      .expect(400);

    expect(response.body.message).toContain(
      `property ${field} should not exist`,
    );
    expect(deliveriesService.create).not.toHaveBeenCalled();
  });

  it('GET /deliveries/me uses the authenticated customer id', async () => {
    deliveriesService.findMine.mockResolvedValue([]);

    await request(app.getHttpServer()).get('/deliveries/me').expect(200, []);
    expect(deliveriesService.findMine).toHaveBeenCalledWith(customerId);
  });

  it('GET /deliveries/:id scopes the lookup to the authenticated customer', async () => {
    deliveriesService.findOneForCustomer.mockResolvedValue({ id: deliveryId });

    await request(app.getHttpServer())
      .get(`/deliveries/${deliveryId}`)
      .expect(200, { id: deliveryId });
    expect(deliveriesService.findOneForCustomer).toHaveBeenCalledWith(
      deliveryId,
      customerId,
    );
  });
});
