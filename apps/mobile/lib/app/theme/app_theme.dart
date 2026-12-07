import 'package:flutter/material.dart';

import 'app_tokens.dart';

abstract final class AppTheme {
  static ThemeData get light {
    final scheme = ColorScheme.fromSeed(
      seedColor: AppTokens.primary,
      brightness: Brightness.light,
      primary: AppTokens.primary,
      secondary: AppTokens.secondary,
      surface: AppTokens.surface,
      error: AppTokens.error,
    );
    final inputBorder = OutlineInputBorder(
      borderRadius: BorderRadius.circular(AppTokens.radiusSm),
      borderSide: BorderSide(color: AppTokens.border),
    );

    return ThemeData(
      useMaterial3: true,
      colorScheme: scheme,
      scaffoldBackgroundColor: AppTokens.background,
      fontFamily: AppTokens.fontFamilyMobile,
      textTheme: _textTheme(AppTokens.text),
      appBarTheme: AppBarTheme(
        backgroundColor: AppTokens.background,
        foregroundColor: AppTokens.text,
        centerTitle: false,
        elevation: 0,
        scrolledUnderElevation: 0,
      ),
      filledButtonTheme: FilledButtonThemeData(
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
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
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
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: AppTokens.surface,
        contentPadding: EdgeInsets.symmetric(
          horizontal: AppTokens.spacingMd,
          vertical: AppTokens.spacingMd,
        ),
        border: inputBorder,
        enabledBorder: inputBorder,
        focusedBorder: inputBorder.copyWith(
          borderSide: BorderSide(
            color: AppTokens.primarySoft,
            width: 1.5,
          ),
        ),
        errorBorder: inputBorder.copyWith(
          borderSide: BorderSide(color: AppTokens.error),
        ),
      ),
      cardTheme: CardThemeData(
        color: AppTokens.surface,
        elevation: 0,
        margin: EdgeInsets.zero,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(AppTokens.radiusMd),
          side: BorderSide(color: AppTokens.border),
        ),
      ),
      navigationBarTheme: NavigationBarThemeData(
        backgroundColor: AppTokens.surface,
        indicatorColor: AppTokens.secondaryLight,
        labelTextStyle: WidgetStatePropertyAll(
          TextStyle(
            fontSize: AppTokens.fontSizeXs,
            fontWeight: FontWeight.w600,
          ),
        ),
      ),
      dialogTheme: DialogThemeData(
        backgroundColor: AppTokens.surface,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(AppTokens.radiusLg),
        ),
      ),
      badgeTheme: BadgeThemeData(
        backgroundColor: AppTokens.error,
        textColor: Colors.white,
      ),
    );
  }

  static ThemeData get dark {
    final scheme = ColorScheme.fromSeed(
      seedColor: AppTokens.primary,
      brightness: Brightness.dark,
      primary: AppTokens.primary,
      secondary: AppTokens.secondary,
      surface: AppTokens.surfaceDark,
      error: AppTokens.error,
    );
    final inputBorder = OutlineInputBorder(
      borderRadius: BorderRadius.circular(AppTokens.radiusSm),
      borderSide: BorderSide(color: AppTokens.borderDark),
    );

    return ThemeData(
      useMaterial3: true,
      colorScheme: scheme,
      scaffoldBackgroundColor: AppTokens.backgroundDark,
      fontFamily: AppTokens.fontFamilyMobile,
      textTheme: _textTheme(AppTokens.textDark),
      appBarTheme: AppBarTheme(
        backgroundColor: AppTokens.backgroundDark,
        foregroundColor: AppTokens.textDark,
        centerTitle: false,
        elevation: 0,
        scrolledUnderElevation: 0,
      ),
      filledButtonTheme: FilledButtonThemeData(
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
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          minimumSize: Size.fromHeight(AppTokens.buttonHeightMd),
          foregroundColor: AppTokens.primary,
          side: BorderSide(color: AppTokens.borderDark),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(AppTokens.radiusSm),
          ),
          textStyle: TextStyle(
            fontSize: AppTokens.fontSizeBase,
            fontWeight: FontWeight.w700,
          ),
        ),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: AppTokens.surfaceDark,
        contentPadding: EdgeInsets.symmetric(
          horizontal: AppTokens.spacingMd,
          vertical: AppTokens.spacingMd,
        ),
        border: inputBorder,
        enabledBorder: inputBorder,
        focusedBorder: inputBorder.copyWith(
          borderSide: BorderSide(
            color: AppTokens.primarySoft,
            width: 1.5,
          ),
        ),
        errorBorder: inputBorder.copyWith(
          borderSide: BorderSide(color: AppTokens.error),
        ),
      ),
      cardTheme: CardThemeData(
        color: AppTokens.surfaceDark,
        elevation: 0,
        margin: EdgeInsets.zero,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(AppTokens.radiusMd),
          side: BorderSide(color: AppTokens.borderDark),
        ),
      ),
      navigationBarTheme: NavigationBarThemeData(
        backgroundColor: AppTokens.surfaceDark,
        indicatorColor: AppTokens.warningBgDark,
        labelTextStyle: WidgetStatePropertyAll(
          TextStyle(
            fontSize: AppTokens.fontSizeXs,
            fontWeight: FontWeight.w600,
          ),
        ),
      ),
      dialogTheme: DialogThemeData(
        backgroundColor: AppTokens.surfaceDark,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(AppTokens.radiusLg),
        ),
      ),
      badgeTheme: BadgeThemeData(
        backgroundColor: AppTokens.error,
        textColor: Colors.white,
      ),
    );
  }

  static TextTheme _textTheme(Color color) {
    return const TextTheme(
      displayLarge: TextStyle(fontSize: 43, fontWeight: FontWeight.w800, height: 1.05),
      headlineLarge: TextStyle(fontSize: 28, fontWeight: FontWeight.w800, height: 1.15),
      headlineMedium: TextStyle(fontSize: 23, fontWeight: FontWeight.w800, height: 1.2),
      titleLarge: TextStyle(fontSize: 21, fontWeight: FontWeight.w800),
      titleMedium: TextStyle(fontSize: 16, fontWeight: FontWeight.w700),
      bodyLarge: TextStyle(fontSize: 16, height: 1.5),
      bodyMedium: TextStyle(fontSize: 14, height: 1.45),
      bodySmall: TextStyle(fontSize: 12, height: 1.4),
      labelLarge: TextStyle(fontSize: 14, fontWeight: FontWeight.w700),
      labelMedium: TextStyle(fontSize: 12, fontWeight: FontWeight.w700),
      labelSmall: TextStyle(fontSize: 10, fontWeight: FontWeight.w600),
    ).apply(bodyColor: color, displayColor: color);
  }
}
