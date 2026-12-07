import 'package:flutter/material.dart';
import '../../app/theme/app_tokens.dart';

class AppDialog extends StatelessWidget {
  const AppDialog({
    super.key,
    required this.child,
    this.title,
    this.subtitle,
    this.actions,
    this.maxWidth = 610,
    this.padding = const EdgeInsets.all(24),
  });

  final Widget child;
  final String? title;
  final String? subtitle;
  final List<Widget>? actions;
  final double maxWidth;
  final EdgeInsetsGeometry padding;

  @override
  Widget build(BuildContext context) {
    return Dialog(
      backgroundColor: AppTokens.surface,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(26),
      ),
      insetPadding: EdgeInsets.symmetric(
        horizontal: AppTokens.spacingMd,
        vertical: AppTokens.spacingLg,
      ),
      child: ConstrainedBox(
        constraints: BoxConstraints(maxWidth: maxWidth),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            if (title != null || subtitle != null) ...[
              Padding(
                padding: padding,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    if (title != null)
                      Text(
                        title!,
                        style: TextStyle(
                          fontSize: AppTokens.fontSizeXl,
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
              Divider(height: 1, color: AppTokens.border),
            ],
            Flexible(
              child: SingleChildScrollView(
                padding: padding,
                child: child,
              ),
            ),
            if (actions != null && actions!.isNotEmpty) ...[
              Divider(height: 1, color: AppTokens.border),
              Padding(
                padding: padding,
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.end,
                  children: actions!
                      .expand((widget) => [
                            widget,
                            SizedBox(width: AppTokens.spacingSm),
                          ])
                      .take(actions!.length * 2 - 1)
                      .toList(),
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }
}

class AppDialogAction {
  const AppDialogAction._();

  static Widget primary({
    required String label,
    required VoidCallback onPressed,
    bool isLoading = false,
  }) {
    return FilledButton(
      onPressed: isLoading ? null : onPressed,
      style: FilledButton.styleFrom(
        minimumSize: Size.fromHeight(AppTokens.buttonHeightMd),
        backgroundColor: AppTokens.primary,
        foregroundColor: Colors.white,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(AppTokens.radiusSm),
        ),
        textStyle: TextStyle(
          fontSize: AppTokens.fontSizeBase,
          fontWeight: FontWeight.w700,
        ),
      ),
      child: isLoading
          ? SizedBox(
              width: 20,
              height: 20,
              child: CircularProgressIndicator(
                strokeWidth: 2,
                valueColor: AlwaysStoppedAnimation<Color>(Colors.white),
              ),
            )
          : Text(label),
    );
  }

  static Widget secondary({
    required String label,
    required VoidCallback onPressed,
  }) {
    return OutlinedButton(
      onPressed: onPressed,
      style: OutlinedButton.styleFrom(
        minimumSize: Size.fromHeight(AppTokens.buttonHeightMd),
        foregroundColor: AppTokens.primary,
        side: BorderSide(color: AppTokens.border),
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(AppTokens.radiusSm),
        ),
        textStyle: TextStyle(
          fontSize: AppTokens.fontSizeBase,
          fontWeight: FontWeight.w700,
        ),
      ),
      child: Text(label),
    );
  }
}