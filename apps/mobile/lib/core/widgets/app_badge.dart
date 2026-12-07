import 'package:flutter/material.dart';
import '../../app/theme/app_tokens.dart';

enum AppBadgeVariant {
  success,
  warning,
  error,
  info,
  muted,
  primary,
}

class AppBadge extends StatelessWidget {
  const AppBadge({
    super.key,
    required this.label,
    this.variant = AppBadgeVariant.muted,
    this.size = AppBadgeSize.md,
    this.showDot = false,
  });

  final String label;
  final AppBadgeVariant variant;
  final AppBadgeSize size;
  final bool showDot;

  @override
  Widget build(BuildContext context) {
    final colors = _variantColors(variant);
    final padding = _sizePadding(size);
    final fontSize = _sizeFontSize(size);
    final minHeight = _sizeMinHeight(size);
    final dotSize = _sizeDotSize(size);

    return Container(
      padding: padding,
      constraints: BoxConstraints(minHeight: minHeight),
      decoration: BoxDecoration(
        color: colors.background,
        borderRadius: BorderRadius.circular(9999),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (showDot) ...[
            Container(
              width: dotSize,
              height: dotSize,
              decoration: BoxDecoration(
                color: colors.foreground,
                shape: BoxShape.circle,
              ),
            ),
            SizedBox(width: AppTokens.spacingXs),
          ],
          Text(
            label,
            style: TextStyle(
              fontSize: fontSize,
              fontWeight: FontWeight.w800,
              color: colors.foreground,
            ),
          ),
        ],
      ),
    );
  }

  _VariantColors _variantColors(AppBadgeVariant variant) {
    switch (variant) {
      case AppBadgeVariant.success:
        return _VariantColors(AppTokens.successBg, AppTokens.success);
      case AppBadgeVariant.warning:
        return _VariantColors(AppTokens.warningBg, AppTokens.warning);
      case AppBadgeVariant.error:
        return _VariantColors(AppTokens.errorBg, AppTokens.error);
      case AppBadgeVariant.info:
        return _VariantColors(AppTokens.infoBg, AppTokens.info);
      case AppBadgeVariant.muted:
        return _VariantColors(AppTokens.border, AppTokens.muted);
      case AppBadgeVariant.primary:
        return _VariantColors(AppTokens.primary.withValues(alpha: 0.1), AppTokens.primary);
    }
  }

  EdgeInsets _sizePadding(AppBadgeSize size) {
    switch (size) {
      case AppBadgeSize.sm:
        return EdgeInsets.symmetric(
          horizontal: AppTokens.spacingSm,
          vertical: AppTokens.spacingXs,
        );
      case AppBadgeSize.md:
        return EdgeInsets.symmetric(
          horizontal: AppTokens.spacingMd,
          vertical: AppTokens.spacingXs,
        );
    }
  }

  double _sizeFontSize(AppBadgeSize size) {
    switch (size) {
      case AppBadgeSize.sm:
        return AppTokens.fontSizeXs;
      case AppBadgeSize.md:
        return AppTokens.fontSizeXs;
    }
  }

  double _sizeMinHeight(AppBadgeSize size) {
    switch (size) {
      case AppBadgeSize.sm:
        return 20;
      case AppBadgeSize.md:
        return 24;
    }
  }

  double _sizeDotSize(AppBadgeSize size) {
    switch (size) {
      case AppBadgeSize.sm:
        return 5;
      case AppBadgeSize.md:
        return 6;
    }
  }
}

class _VariantColors {
  const _VariantColors(this.background, this.foreground);
  final Color background;
  final Color foreground;
}

enum AppBadgeSize { sm, md }

// Status badge matching delivery/driver statuses
class StatusBadge extends StatelessWidget {
  const StatusBadge({super.key, required this.status});

  final String status;

  @override
  Widget build(BuildContext context) {
    final variant = _statusToVariant(status);
    final label = status.replaceAll('_', ' ').toLowerCase();

    return AppBadge(label: label, variant: variant, showDot: true);
  }

  static AppBadgeVariant _statusToVariant(String status) {
    const deliveryStatuses = {
      'PENDING': AppBadgeVariant.warning,
      'CONFIRMED': AppBadgeVariant.warning,
      'ASSIGNED': AppBadgeVariant.warning,
      'ACCEPTED': AppBadgeVariant.info,
      'PICKED_UP': AppBadgeVariant.info,
      'IN_TRANSIT': AppBadgeVariant.info,
      'DELIVERED': AppBadgeVariant.success,
      'CANCELLED': AppBadgeVariant.error,
      'FAILED': AppBadgeVariant.error,
    };

    const driverStatuses = {
      'AVAILABLE': AppBadgeVariant.success,
      'BUSY': AppBadgeVariant.warning,
      'OFFLINE': AppBadgeVariant.muted,
    };

    const userStatuses = {
      'ACTIVE': AppBadgeVariant.success,
      'SUSPENDED': AppBadgeVariant.warning,
      'DISABLED': AppBadgeVariant.muted,
    };

    return deliveryStatuses[status] ??
        driverStatuses[status] ??
        userStatuses[status] ??
        AppBadgeVariant.muted;
  }
}