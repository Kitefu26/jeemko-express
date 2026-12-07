import 'package:flutter/material.dart';
import '../../app/theme/app_tokens.dart';

class AppLoader extends StatelessWidget {
  const AppLoader({
    super.key,
    this.size = AppLoaderSize.md,
    this.color,
    this.strokeWidth = 3,
  });

  final AppLoaderSize size;
  final Color? color;
  final double strokeWidth;

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: _sizeDimension(size),
      height: _sizeDimension(size),
      child: CircularProgressIndicator(
        strokeWidth: strokeWidth,
        valueColor: AlwaysStoppedAnimation<Color>(color ?? AppTokens.primary),
      ),
    );
  }

  double _sizeDimension(AppLoaderSize size) {
    switch (size) {
      case AppLoaderSize.sm:
        return 16;
      case AppLoaderSize.md:
        return 24;
      case AppLoaderSize.lg:
        return 32;
      case AppLoaderSize.xl:
        return 48;
    }
  }
}

class AppLoaderOverlay extends StatelessWidget {
  const AppLoaderOverlay({
    super.key,
    required this.isLoading,
    required this.child,
    this.message,
  });

  final bool isLoading;
  final Widget child;
  final String? message;

  @override
  Widget build(BuildContext context) {
    return Stack(
      children: [
        child,
        if (isLoading)
          Container(
            color: Colors.black.withValues(alpha: 0.3),
            child: Center(
              child: Container(
                padding: EdgeInsets.all(AppTokens.spacingLg),
                decoration: BoxDecoration(
                  color: AppTokens.surface,
                  borderRadius: BorderRadius.circular(AppTokens.radiusMd),
                ),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    AppLoader(size: AppLoaderSize.lg),
                    if (message != null) ...[
                      SizedBox(height: AppTokens.spacingMd),
                      Text(
                        message!,
                        style: TextStyle(
                          fontSize: AppTokens.fontSizeBase,
                          color: AppTokens.text,
                        ),
                      ),
                    ],
                  ],
                ),
              ),
            ),
          ),
      ],
    );
  }
}

enum AppLoaderSize { sm, md, lg, xl }