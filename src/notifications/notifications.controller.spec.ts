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
import { UserRole } from '../users/entities/user.entity.js';
import { NotificationsController } from './notifications.controller.js';
import { NotificationsService } from './notifications.service.js';

describe('NotificationsController', () => {
  const userId = '30000000-0000-4000-8000-000000000001';
  const notificationId = '60000000-0000-4000-8000-000000000001';
  let app: INestApplication<App>;

  const notificationsService = {
    findMine: vi.fn(),
    unreadCount: vi.fn(),
    markRead: vi.fn(),
    markAllRead: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [NotificationsController],
      providers: [
        { provide: NotificationsService, useValue: notificationsService },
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

    notificationsService.findMine.mockResolvedValue([]);
    notificationsService.unreadCount.mockResolvedValue({ count: 2 });
    notificationsService.markRead.mockResolvedValue({
      id: notificationId,
      read: true,
    });
    notificationsService.markAllRead.mockResolvedValue({ updated: 2 });
  });

  afterEach(async () => {
    await app.close();
  });

  it.each(['Bearer client', 'Bearer driver', 'Bearer admin'])(
    'allows %s to list only its own notifications',
    async (authorization) => {
      await request(app.getHttpServer())
        .get('/notifications')
        .set('Authorization', authorization)
        .expect(200, []);

      expect(notificationsService.findMine).toHaveBeenCalledWith(
        userId,
        undefined,
      );
    },
  );

  it('supports the strict unread filter', async () => {
    await request(app.getHttpServer())
      .get('/notifications?unread=true')
      .set('Authorization', 'Bearer client')
      .expect(200);

    expect(notificationsService.findMine).toHaveBeenCalledWith(userId, true);
  });

  it('rejects an invalid unread filter', async () => {
    await request(app.getHttpServer())
      .get('/notifications?unread=yes')
      .set('Authorization', 'Bearer client')
      .expect(400);
  });

  it('returns the current user unread count', async () => {
    await request(app.getHttpServer())
      .get('/notifications/unread-count')
      .set('Authorization', 'Bearer client')
      .expect(200, { count: 2 });

    expect(notificationsService.unreadCount).toHaveBeenCalledWith(userId);
  });

  it('marks an owned notification as read', async () => {
    await request(app.getHttpServer())
      .patch(`/notifications/${notificationId}/read`)
      .set('Authorization', 'Bearer client')
      .send({})
      .expect(200);

    expect(notificationsService.markRead).toHaveBeenCalledWith(
      notificationId,
      userId,
    );
  });

  it('returns 404 for a notification not owned by the current user', async () => {
    notificationsService.markRead.mockRejectedValue(
      new NotFoundException('Notification introuvable'),
    );

    await request(app.getHttpServer())
      .patch(`/notifications/${notificationId}/read`)
      .set('Authorization', 'Bearer client')
      .send({})
      .expect(404);
  });

  it('routes /read-all without interpreting it as a UUID', async () => {
    await request(app.getHttpServer())
      .patch('/notifications/read-all')
      .set('Authorization', 'Bearer client')
      .send({})
      .expect(200, { updated: 2 });

    expect(notificationsService.markAllRead).toHaveBeenCalledWith(userId);
  });

  it.each([
    ['/notifications/read-all', { userId }],
    [`/notifications/${notificationId}/read`, { read: true }],
  ])('rejects forbidden fields on %s', async (path, body) => {
    await request(app.getHttpServer())
      .patch(path)
      .set('Authorization', 'Bearer client')
      .send(body)
      .expect(400);
  });

  it('rejects an invalid notification UUID', async () => {
    await request(app.getHttpServer())
      .patch('/notifications/not-a-uuid/read')
      .set('Authorization', 'Bearer client')
      .send({})
      .expect(400);
  });

  it('requires a JWT', async () => {
    await request(app.getHttpServer()).get('/notifications').expect(401);
  });

  it('does not expose a public notification creation endpoint', async () => {
    await request(app.getHttpServer())
      .post('/notifications')
      .set('Authorization', 'Bearer client')
      .send({ type: 'DELIVERY_ACCEPTED', userId })
      .expect(404);
  });
});
