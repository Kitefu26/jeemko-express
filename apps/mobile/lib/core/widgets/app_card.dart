import 'package:flutter/material.dart';
import '../../app/theme/app_tokens.dart';

class AppCard extends StatelessWidget {
  const AppCard({
    super.key,
    required this.child,
    this.onTap,
    this.padding,
    this.margin = EdgeInsets.zero,
    this.border = true,
    this.elevation = false,
    this.color,
    this.borderRadius,
    this.shape,
  });

  final Widget child;
  final VoidCallback? onTap;
  final EdgeInsetsGeometry? padding;
  final EdgeInsetsGeometry margin;
  final bool border;
  final bool elevation;
  final Color? color;
  final double? borderRadius;
  final ShapeBorder? shape;

  @override
  Widget build(BuildContext context) {
    final card = AnimatedContainer(
      duration: const Duration(milliseconds: 180),
      curve: Curves.easeOut,
      margin: margin,
      decoration: ShapeDecoration(
        color: color ?? AppTokens.surface,
        shape: shape ??
            RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(borderRadius ?? AppTokens.radiusMd),
              side: border
                  ? BorderSide(color: AppTokens.border, width: AppTokens.cardBorderWidth)
                  : BorderSide.none,
            ),
        shadows: elevation
            ? [
                BoxShadow(
                  color: AppTokens.surfaceDark.withValues(alpha: 0.1),
                  offset: const Offset(0, 9),
                  blurRadius: 30,
                ),
              ]
            : null,
      ),
      child: Padding(
        padding: padding ?? EdgeInsets.all(AppTokens.spacingLg),
        child: child,
      ),
    );

    if (onTap != null) {
      return InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(borderRadius ?? AppTokens.radiusMd),
        child: card,
      );
    }

    return card;
  }
}

class AppCardHeader extends StatelessWidget {
  const AppCardHeader({
    super.key,
    required this.title,
    this.subtitle,
    this.action,
  });

  final String title;
  final String? subtitle;
  final Widget? action;

  @override
  Widget build(BuildContext context) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                title,
                style: TextStyle(
                  fontSize: AppTokens.fontSizeLg,
                  fontWeight: FontWeight.w700,
                  color: AppTokens.text,
                ),
              ),
              if (subtitle != null) ...[
                SizedBox(height: AppTokens.spacingXs),
                Text(
                  subtitle!,
                  style: TextStyle(
                    fontSize: AppTokens.fontSizeSm,
                    color: AppTokens.muted,
                  ),
                ),
              ],
            ],
          ),
        ),
        if (action != null) action!,
      ],
    );
  }
}

class AppCardContent extends StatelessWidget {
  const AppCardContent({
    super.key,
    required this.child,
  });

  final Widget child;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: EdgeInsets.only(top: AppTokens.spacingLg),
      child: child,
    );
  }
}

class AppCardFooter extends StatelessWidget {
  const AppCardFooter({
    super.key,
    required this.children,
    this.spacing = AppTokens.spacingMd,
  });

  final List<Widget> children;
  final double spacing;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: EdgeInsets.only(top: AppTokens.spacingLg),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.end,
        children: children
            .expand((widget) => [widget, SizedBox(width: spacing)])
            .take(children.length * 2 - 1)
            .toList(),
      ),
    );
  }
}