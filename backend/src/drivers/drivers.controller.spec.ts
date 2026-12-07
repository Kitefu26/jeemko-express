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
import { UserRole } from '../users/entities/user.entity.js';
import { DriversController } from './drivers.controller.js';
import { DriversService } from './drivers.service.js';
import { DriverAvailability } from './entities/driver.entity.js';
import { DriverGuard } from './guards/driver.guard.js';

describe('DriversController', () => {
  const userId = '30000000-0000-4000-8000-000000000001';
  const driverId = '50000000-0000-4000-8000-000000000001';
  const profile = {
    id: driverId,
    userId,
    firstName: 'Moussa',
    lastName: 'Diop',
    phone: '+221770000000',
    vehicleType: 'MOTO',
    vehicleRegistration: 'DK-1234-AB',
    availability: DriverAvailability.OFFLINE,
  };

  let app: INestApplication<App>;

  const driversService = {
    getProfile: vi.fn(),
    updateAvailability: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [DriversController],
      providers: [
        DriverGuard,
        {
          provide: DriversService,
          useValue: driversService,
        },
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

          httpRequest.user = {
            id: userId,
            phone: '+221770000000',
            role:
              authorization === 'Bearer client'
                ? UserRole.CLIENT
                : UserRole.DRIVER,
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

    driversService.getProfile.mockResolvedValue(profile);
    driversService.updateAvailability.mockImplementation(
      async (_userId, availability) => ({ ...profile, availability }),
    );
  });

  afterEach(async () => {
    await app.close();
  });

  it('GET /drivers/me returns the safe driver profile', async () => {
    const response = await request(app.getHttpServer())
      .get('/drivers/me')
      .set('Authorization', 'Bearer driver')
      .expect(200);

    expect(response.body).toEqual(profile);
    expect(response.body).not.toHaveProperty('passwordHash');
    expect(driversService.getProfile).toHaveBeenCalledWith(userId);
  });

  it('rejects a client with 403', async () => {
    await request(app.getHttpServer())
      .get('/drivers/me')
      .set('Authorization', 'Bearer client')
      .expect(403);
  });

  it('returns 404 when a DRIVER has no driver profile', async () => {
    driversService.getProfile.mockRejectedValue(
      new NotFoundException('Profil livreur introuvable'),
    );

    const response = await request(app.getHttpServer())
      .get('/drivers/me')
      .set('Authorization', 'Bearer driver')
      .expect(404);

    expect(response.body.message).toBe('Profil livreur introuvable');
  });

  it.each([
    ['AVAILABLE', DriverAvailability.AVAILABLE],
    ['OFFLINE', DriverAvailability.OFFLINE],
  ])('PATCH accepts %s', async (_label, availability) => {
    const response = await request(app.getHttpServer())
      .patch('/drivers/me/availability')
      .set('Authorization', 'Bearer driver')
      .send({ availability })
      .expect(200);

    expect(response.body.availability).toBe(availability);
    expect(driversService.updateAvailability).toHaveBeenCalledWith(
      userId,
      availability,
    );
  });

  it.each([DriverAvailability.BUSY, 'INVALID'])(
    'PATCH rejects availability %s',
    async (availability) => {
      await request(app.getHttpServer())
        .patch('/drivers/me/availability')
        .set('Authorization', 'Bearer driver')
        .send({ availability })
        .expect(400);

      expect(driversService.updateAvailability).not.toHaveBeenCalled();
    },
  );

  it('PATCH rejects an additional userId', async () => {
    const response = await request(app.getHttpServer())
      .patch('/drivers/me/availability')
      .set('Authorization', 'Bearer driver')
      .send({ availability: 'AVAILABLE', userId })
      .expect(400);

    expect(response.body.message).toContain('property userId should not exist');
  });

  it.each([DriverAvailability.AVAILABLE, DriverAvailability.OFFLINE])(
    'returns 409 when a BUSY driver attempts to switch to %s',
    async (availability) => {
      driversService.updateAvailability.mockRejectedValue(
        new ConflictException(
          'Un livreur occupé ne peut pas modifier sa disponibilité',
        ),
      );

      await request(app.getHttpServer())
        .patch('/drivers/me/availability')
        .set('Authorization', 'Bearer driver')
        .send({ availability })
        .expect(409);
    },
  );

  it('rejects a missing JWT with 401', async () => {
    await request(app.getHttpServer()).get('/drivers/me').expect(401);
  });
});
