import { NotFoundException } from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Test, type TestingModule } from '@nestjs/testing';

import {
  Notification,
  NotificationType,
} from './entities/notification.entity.js';
import { NotificationsService } from './notifications.service.js';

describe('NotificationsService', () => {
  const userId = '30000000-0000-4000-8000-000000000001';
  const notificationId = '60000000-0000-4000-8000-000000000001';
  const deliveryId = '40000000-0000-4000-8000-000000000001';
  let service: NotificationsService;

  const repository = {
    create: vi.fn(),
    save: vi.fn(),
    find: vi.fn(),
    count: vi.fn(),
    findOne: vi.fn(),
    update: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    repository.create.mockImplementation((data) => data);
    repository.save.mockImplementation(async (data) => data);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        NotificationsService,
        { provide: getRepositoryToken(Notification), useValue: repository },
      ],
    }).compile();

    service = module.get(NotificationsService);
  });

  it('creates a typed delivery notification using the transaction manager', async () => {
    const transactionalRepository = {
      create: vi.fn((data) => data),
      save: vi.fn(async (data) => data),
    };
    const manager = {
      getRepository: vi.fn().mockReturnValue(transactionalRepository),
    };

    await service.createDeliveryNotificationWithManager(
      manager as never,
      userId,
      deliveryId,
      NotificationType.DELIVERY_ACCEPTED,
    );

    expect(manager.getRepository).toHaveBeenCalledWith(Notification);
    expect(transactionalRepository.create).toHaveBeenCalledWith({
      userId,
      deliveryId,
      type: NotificationType.DELIVERY_ACCEPTED,
      title: 'Livraison acceptée',
      message: 'Un livreur a accepté votre livraison.',
      isRead: false,
      readAt: null,
    });
    expect(transactionalRepository.save).toHaveBeenCalledOnce();
  });

  it('lists only current user notifications ordered newest first', async () => {
    repository.find.mockResolvedValue([]);

    await expect(service.findMine(userId)).resolves.toEqual([]);
    expect(repository.find).toHaveBeenCalledWith({
      where: { userId },
      order: { createdAt: 'DESC' },
    });
  });

  it('filters unread notifications for the current user', async () => {
    repository.find.mockResolvedValue([]);

    await service.findMine(userId, true);

    expect(repository.find).toHaveBeenCalledWith({
      where: { userId, isRead: false },
      order: { createdAt: 'DESC' },
    });
  });

  it('counts only unread notifications for the current user', async () => {
    repository.count.mockResolvedValue(3);

    await expect(service.unreadCount(userId)).resolves.toEqual({ count: 3 });
    expect(repository.count).toHaveBeenCalledWith({
      where: { userId, isRead: false },
    });
  });

  it('marks an owned notification as read with readAt', async () => {
    const notification = {
      id: notificationId,
      userId,
      deliveryId,
      type: NotificationType.DELIVERY_ACCEPTED,
      title: 'Livraison acceptée',
      message: 'Message',
      isRead: false,
      createdAt: new Date(),
      readAt: null,
    };
    repository.findOne.mockResolvedValue(notification);

    const result = await service.markRead(notificationId, userId);

    expect(repository.findOne).toHaveBeenCalledWith({
      where: { id: notificationId, userId },
    });
    expect(notification.isRead).toBe(true);
    expect(notification.readAt).toBeInstanceOf(Date);
    expect(repository.save).toHaveBeenCalledWith(notification);
    expect(result.read).toBe(true);
  });

  it.each(['unknown', 'another user'])(
    'returns 404 for an %s notification',
    async () => {
      repository.findOne.mockResolvedValue(null);

      await expect(
        service.markRead(notificationId, userId),
      ).rejects.toBeInstanceOf(NotFoundException);
    },
  );

  it('marks only current user unread notifications as read', async () => {
    repository.update.mockResolvedValue({ affected: 4 });

    await expect(service.markAllRead(userId)).resolves.toEqual({ updated: 4 });
    expect(repository.update).toHaveBeenCalledWith(
      { userId, isRead: false },
      { isRead: true, readAt: expect.any(Date) },
    );
  });
});
