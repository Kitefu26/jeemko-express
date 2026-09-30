import 'package:flutter/material.dart';

import '../domain/app_notification.dart';

typedef NotificationCopy = ({String title, String message, IconData icon});

NotificationCopy notificationCopy(AppNotification notification) {
  return switch (notification.type) {
    AppNotificationType.deliveryAssigned => (
      title: 'Nouvelle livraison assignée',
      message: 'Une livraison vous a été assignée.',
      icon: Icons.assignment_turned_in_outlined,
    ),
    AppNotificationType.deliveryAccepted => (
      title: 'Livraison acceptée',
      message: 'Un livreur a accepté votre livraison.',
      icon: Icons.check_circle_outline_rounded,
    ),
    AppNotificationType.deliveryRefused => (
      title: 'Livraison en attente',
      message: 'Le livreur a refusé la livraison. Elle attend une nouvelle affectation.',
      icon: Icons.assignment_return_outlined,
    ),
    AppNotificationType.deliveryPickedUp => (
      title: 'Colis récupéré',
      message: 'Votre colis a été récupéré par le livreur.',
      icon: Icons.inventory_2_outlined,
    ),
    AppNotificationType.deliveryInTransit => (
      title: 'Livraison en cours',
      message: 'Votre colis est en cours de livraison.',
      icon: Icons.delivery_dining_outlined,
    ),
    AppNotificationType.deliveryDelivered => (
      title: 'Livraison effectuée',
      message: 'Votre livraison a été effectuée.',
      icon: Icons.task_alt_rounded,
    ),
    null => (
      title: notification.title,
      message: notification.message,
      icon: Icons.notifications_none_rounded,
    ),
  };
}
