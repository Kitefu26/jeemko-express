import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/widgets/app_feedback.dart';
import '../../tracking/application/driver_tracking_controller.dart';
import '../../tracking/presentation/driver_tracking_card.dart';
import '../data/driver_api.dart';
import 'driver_delivery_detail_screen.dart';
import 'widgets/driver_delivery_widgets.dart';

class DriverActiveScreen extends ConsumerStatefulWidget {
  const DriverActiveScreen({super.key});

  @override
  ConsumerState<DriverActiveScreen> createState() => _DriverActiveScreenState();
}

class _DriverActiveScreenState extends ConsumerState<DriverActiveScreen>
    with WidgetsBindingObserver {
  bool _isForeground = true;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    switch (state) {
      case AppLifecycleState.resumed:
        _isForeground = true;
        ref.invalidate(driverDeliveriesProvider);
      case AppLifecycleState.inactive ||
          AppLifecycleState.hidden ||
          AppLifecycleState.paused ||
          AppLifecycleState.detached:
        _isForeground = false;
        unawaited(
          ref.read(driverTrackingControllerProvider.notifier).stopTracking(),
        );
    }
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final active = ref.watch(activeDriverDeliveryProvider);
    active.when(
      data: (delivery) => Future.microtask(() async {
        if (!mounted || !_isForeground) return;
        await ref
            .read(driverTrackingControllerProvider.notifier)
            .syncDelivery(delivery?.id, delivery?.status);
      }),
      error: (_, _) => Future.microtask(() async {
        if (!mounted) return;
        await ref
            .read(driverTrackingControllerProvider.notifier)
            .stopTracking();
      }),
      loading: () {},
    );
    return Column(
      children: [
        const Padding(
          padding: EdgeInsets.fromLTRB(20, 12, 20, 8),
          child: DriverTrackingCard(),
        ),
        Expanded(
          child: active.when(
            loading: () => const AppLoadingIndicator(),
            error: (_, _) => AppErrorView(
              message: 'Impossible de charger la course active.',
              onRetry: () => ref.invalidate(driverDeliveriesProvider),
            ),
            data: (delivery) => delivery == null
                ? RefreshIndicator(
                    onRefresh: () =>
                        ref.refresh(driverDeliveriesProvider.future),
                    child: const DriverDeliveryEmpty(
                      message: 'Vous n’avez aucune course active.',
                    ),
                  )
                : DriverDeliveryDetailScreen(
                    deliveryId: delivery.id,
                    embedded: true,
                  ),
          ),
        ),
      ],
    );
  }
}
