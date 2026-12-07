import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../../app/theme/app_colors.dart';
import '../../../core/constants/app_routes.dart';
import '../../../core/widgets/app_buttons.dart';
import '../../../core/widgets/delivery_mark.dart';

class WelcomeScreen extends StatelessWidget {
  const WelcomeScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.surface,
      body: SafeArea(
        child: LayoutBuilder(
          builder: (context, constraints) => Column(
            children: [
              SizedBox(
                height: constraints.maxHeight * .42,
                width: double.infinity,
                child: const _WelcomeIllustration(),
              ),
              Expanded(
                child: Transform.translate(
                  offset: const Offset(0, -24),
                  child: Container(
                    width: double.infinity,
                    padding: const EdgeInsets.fromLTRB(25, 22, 25, 12),
                    decoration: const BoxDecoration(
                      color: AppColors.surface,
                      borderRadius: BorderRadius.vertical(
                        top: Radius.circular(30),
                      ),
                    ),
                    child: SingleChildScrollView(
                      child: Column(
                        children: [
                          const JeemkoLogo(),
                          const SizedBox(height: 21),
                          Text(
                            'Vos livraisons,',
                            style: Theme.of(context).textTheme.headlineMedium,
                            textAlign: TextAlign.center,
                          ),
                          Text(
                            'en toute confiance.',
                            style: Theme.of(context).textTheme.headlineMedium
                                ?.copyWith(color: AppColors.primary),
                            textAlign: TextAlign.center,
                          ),
                          const SizedBox(height: 10),
                          Text(
                            'Envoyez vos colis partout à Dakar, simplement et sereinement.',
                            style: Theme.of(context).textTheme.bodySmall,
                            textAlign: TextAlign.center,
                          ),
                          const SizedBox(height: 22),
                          PrimaryButton(
                            label: 'Continuer avec mon numéro',
                            onPressed: () => context.go(AppRoutes.authPhone),
                          ),
                          if (kDebugMode) ...[
                            const SizedBox(height: 8),
                            TextButton(
                              onPressed: () => context.go(AppRoutes.devClient),
                              child: const Text(
                                'Tester l’espace Client (sans OTP)',
                              ),
                            ),
                            TextButton(
                              onPressed: () => context.go(AppRoutes.devDriver),
                              child: const Text(
                                'Tester l’espace Livreur (sans OTP)',
                              ),
                            ),
                          ],
                          const SizedBox(height: 16),
                          Text(
                            'Rapide  •  Fiable  •  Partout à Dakar',
                            style: Theme.of(context).textTheme.labelSmall
                                ?.copyWith(color: AppColors.muted),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _WelcomeIllustration extends StatelessWidget {
  const _WelcomeIllustration();

  @override
  Widget build(BuildContext context) {
    return ColoredBox(
      color: const Color(0xFFF4DEC2),
      child: Stack(
        children: [
          const Positioned(
            right: 38,
            top: 45,
            child: DecoratedBox(
              decoration: BoxDecoration(
                color: Color(0xFFFFDCA6),
                shape: BoxShape.circle,
              ),
              child: SizedBox.square(dimension: 90),
            ),
          ),
          Positioned(
            left: 22,
            bottom: 0,
            child: Transform.rotate(
              angle: -.08,
              child: const ColoredBox(
                color: Color(0x66B87743),
                child: SizedBox(width: 64, height: 145),
              ),
            ),
          ),
          const Positioned(
            right: 10,
            bottom: 0,
            child: ColoredBox(
              color: Color(0x66B87743),
              child: SizedBox(width: 100, height: 118),
            ),
          ),
          const Positioned(
            left: 0,
            right: 0,
            bottom: 34,
            child: Center(child: DeliveryMark(size: 86)),
          ),
        ],
      ),
    );
  }
}
