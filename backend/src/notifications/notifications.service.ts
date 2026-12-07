import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { EntityManager, Repository } from 'typeorm';

import {
  Notification,
  NotificationType,
} from './entities/notification.entity.js';

const DELIVERY_NOTIFICATION_CONTENT: Record<
  NotificationType,
  { title: string; message: string }
> = {
  [NotificationType.DELIVERY_ASSIGNED]: {
    title: 'Nouvelle livraison affectée',
    message: 'Une nouvelle livraison vous a été affectée.',
  },
  [NotificationType.DELIVERY_ACCEPTED]: {
    title: 'Livraison acceptée',
    message: 'Un livreur a accepté votre livraison.',
  },
  [NotificationType.DELIVERY_REFUSED]: {
    title: 'Livraison en attente',
    message:
      "Le livreur n'a pas accepté la livraison. Elle est de nouveau en attente d'affectation.",
  },
  [NotificationType.DELIVERY_PICKED_UP]: {
    title: 'Colis récupéré',
    message: 'Votre colis a été récupéré par le livreur.',
  },
  [NotificationType.DELIVERY_IN_TRANSIT]: {
    title: 'Livraison en cours',
    message: 'Votre colis est en cours de livraison.',
  },
  [NotificationType.DELIVERY_DELIVERED]: {
    title: 'Livraison effectuée',
    message: 'Votre livraison a été effectuée.',
  },
};

@Injectable()
export class NotificationsService {
  constructor(
    @InjectRepository(Notification)
    private readonly notificationsRepository: Repository<Notification>,
  ) {}

  async createDeliveryNotificationWithManager(
    manager: EntityManager,
    userId: string,
    deliveryId: string,
    type: NotificationType,
  ): Promise<Notification> {
    const repository = manager.getRepository(Notification);
    const content = DELIVERY_NOTIFICATION_CONTENT[type];
    const notification = repository.create({
      userId,
      deliveryId,
      type,
      title: content.title,
      message: content.message,
      isRead: false,
      readAt: null,
    });

    return repository.save(notification);
  }

  async findMine(userId: string, unread?: boolean) {
    const notifications = await this.notificationsRepository.find({
      where: unread === true ? { userId, isRead: false } : { userId },
      order: { createdAt: 'DESC' },
    });

    return notifications.map((notification) => this.toResponse(notification));
  }

  async unreadCount(userId: string) {
    const count = await this.notificationsRepository.count({
      where: { userId, isRead: false },
    });

    return { count };
  }

  async markRead(notificationId: string, userId: string) {
    const notification = await this.notificationsRepository.findOne({
      where: { id: notificationId, userId },
    });

    if (!notification) {
      throw new NotFoundException('Notification introuvable');
    }

    if (!notification.isRead) {
      notification.isRead = true;
      notification.readAt = new Date();
      await this.notificationsRepository.save(notification);
    }

    return this.toResponse(notification);
  }

  async markAllRead(userId: string) {
    const result = await this.notificationsRepository.update(
      { userId, isRead: false },
      { isRead: true, readAt: new Date() },
    );

    return { updated: result.affected ?? 0 };
  }

  private toResponse(notification: Notification) {
    return {
      id: notification.id,
      type: notification.type,
      title: notification.title,
      message: notification.message,
      deliveryId: notification.deliveryId,
      read: notification.isRead,
      createdAt: notification.createdAt,
      readAt: notification.readAt,
    };
  }
}
