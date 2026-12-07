import 'package:flutter/material.dart';
import '../../app/theme/app_tokens.dart';

class AppAvatar extends StatelessWidget {
  const AppAvatar({
    super.key,
    this.imageUrl,
    this.name,
    this.size = AppAvatarSize.md,
    this.shape = AppAvatarShape.circle,
    this.borderWidth = 0,
    this.borderColor,
  });

  final String? imageUrl;
  final String? name;
  final AppAvatarSize size;
  final AppAvatarShape shape;
  final double borderWidth;
  final Color? borderColor;

  @override
  Widget build(BuildContext context) {
    final dimension = _sizeDimension(size);
    final fontSize = _sizeFontSize(size);
    final borderRadius = shape == AppAvatarShape.circle
        ? BorderRadius.circular(9999)
        : BorderRadius.circular(AppTokens.radiusSm);

    final backgroundColor = name != null
        ? _stringToColor(name!)
        : AppTokens.primary;

    final initials = name != null
        ? _getInitials(name!)
        : '?';

    return Container(
      width: dimension,
      height: dimension,
      decoration: BoxDecoration(
        shape: shape == AppAvatarShape.circle ? BoxShape.circle : BoxShape.rectangle,
        borderRadius: shape == AppAvatarShape.circle ? null : borderRadius,
        border: borderWidth > 0
            ? Border.all(
                color: borderColor ?? Colors.white,
                width: borderWidth,
              )
            : null,
      ),
      child: ClipRRect(
        borderRadius: borderRadius,
        child: imageUrl != null && imageUrl!.isNotEmpty
            ? Image.network(
                imageUrl!,
                width: dimension,
                height: dimension,
                fit: BoxFit.cover,
                errorBuilder: (context, error, stackTrace) => _fallback(backgroundColor, fontSize, initials),
              )
            : _fallback(backgroundColor, fontSize, initials),
      ),
    );
  }

  Widget _fallback(Color backgroundColor, double fontSize, String initials) {
    return Container(
      color: backgroundColor,
      alignment: Alignment.center,
      child: Text(
        initials,
        style: TextStyle(
          fontSize: fontSize,
          fontWeight: FontWeight.w900,
          color: Colors.white,
        ),
      ),
    );
  }

  double _sizeDimension(AppAvatarSize size) {
    switch (size) {
      case AppAvatarSize.sm:
        return 34;
      case AppAvatarSize.md:
        return 40;
      case AppAvatarSize.lg:
        return 46;
      case AppAvatarSize.xl:
        return 76;
    }
  }

  double _sizeFontSize(AppAvatarSize size) {
    switch (size) {
      case AppAvatarSize.sm:
        return 10;
      case AppAvatarSize.md:
        return 12;
      case AppAvatarSize.lg:
        return 14;
      case AppAvatarSize.xl:
        return 21;
    }
  }

  String _getInitials(String name) {
    return name
        .split(' ')
        .where((s) => s.isNotEmpty)
        .map((s) => s[0].toUpperCase())
        .take(2)
        .join();
  }

  Color _stringToColor(String str) {
    int hash = 0;
    for (int i = 0; i < str.length; i++) {
      hash = str.codeUnitAt(i) + ((hash << 5) - hash);
    }
    final hue = hash % 360;
    return HSLColor.fromAHSL(1.0, hue.toDouble(), 0.55, 0.45).toColor();
  }
}

enum AppAvatarSize { sm, md, lg, xl }
enum AppAvatarShape { circle, square }

class AppAvatarGroup extends StatelessWidget {
  const AppAvatarGroup({
    super.key,
    required this.avatars,
    this.max = 5,
    this.overlap = true,
    this.size = AppAvatarSize.md,
  });

  final List<AppAvatarData> avatars;
  final int max;
  final bool overlap;
  final AppAvatarSize size;

  @override
  Widget build(BuildContext context) {
    final visible = avatars.take(max).toList();
    final remaining = avatars.length - max;
    final dimension = _sizeDimension(size);
    final overlapOffset = overlap ? dimension * 0.3 : 0.0;

    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        ...visible.asMap().entries.map((entry) {
          final index = entry.key;
          final avatar = entry.value;
          return Padding(
            padding: EdgeInsets.only(left: index == 0 ? 0 : -overlapOffset),
            child: AppAvatar(
              imageUrl: avatar.imageUrl,
              name: avatar.name,
              size: size,
              borderWidth: overlap && index > 0 ? 2 : 0,
              borderColor: Colors.white,
            ),
          );
        }),
        if (remaining > 0)
          Padding(
            padding: EdgeInsets.only(left: -overlapOffset),
            child: AppAvatar(
              name: '+$remaining',
              size: size,
              borderWidth: overlap ? 2 : 0,
              borderColor: Colors.white,
            ),
          ),
      ],
    );
  }

  double _sizeDimension(AppAvatarSize size) {
    switch (size) {
      case AppAvatarSize.sm:
        return 34;
      case AppAvatarSize.md:
        return 40;
      case AppAvatarSize.lg:
        return 46;
      case AppAvatarSize.xl:
        return 76;
    }
  }
}

class AppAvatarData {
  const AppAvatarData({this.imageUrl, this.name});
  final String? imageUrl;
  final String? name;
}