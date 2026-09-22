import 'package:flutter/material.dart';

import '../../app/theme/app_colors.dart';

class DeliveryMark extends StatelessWidget {
  const DeliveryMark({
    super.key,
    this.size = 48,
    this.color = AppColors.primaryDark,
  });

  final double size;
  final Color color;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      label: "Marque de livraison Jeem'ko Express",
      image: true,
      child: SizedBox.square(
        dimension: size,
        child: Stack(
          clipBehavior: Clip.none,
          children: [
            Align(
              alignment: Alignment.bottomCenter,
              child: Icon(
                Icons.two_wheeler_rounded,
                size: size * .86,
                color: color,
              ),
            ),
            Positioned(
              top: size * .02,
              left: size * .29,
              child: Icon(
                Icons.inventory_2_rounded,
                size: size * .3,
                color: AppColors.caramel,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class JeemkoLogo extends StatelessWidget {
  const JeemkoLogo({super.key, this.light = false, this.compact = false});

  final bool light;
  final bool compact;

  @override
  Widget build(BuildContext context) {
    final foreground = light ? Colors.white : AppColors.primaryDark;
    final markSize = compact ? 38.0 : 48.0;
    return Semantics(
      label: "Jeem'ko Express",
      header: true,
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Container(
            width: markSize,
            height: markSize,
            padding: EdgeInsets.all(compact ? 6 : 8),
            decoration: BoxDecoration(
              gradient: const LinearGradient(
                colors: [AppColors.primarySoft, AppColors.primaryDark],
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
              ),
              borderRadius: BorderRadius.circular(compact ? 12 : 15),
            ),
            child: DeliveryMark(size: compact ? 27 : 33, color: Colors.white),
          ),
          const SizedBox(width: 11),
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(
                "Jeem'ko",
                style: TextStyle(
                  color: foreground,
                  fontSize: compact ? 16 : 22,
                  height: .95,
                  fontWeight: FontWeight.w800,
                  letterSpacing: -.8,
                ),
              ),
              Text(
                'EXPRESS',
                style: TextStyle(
                  color: light ? AppColors.caramel : AppColors.primarySoft,
                  fontSize: compact ? 9 : 11,
                  height: 1.1,
                  fontWeight: FontWeight.w800,
                  letterSpacing: compact ? 1.5 : 2.2,
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}
