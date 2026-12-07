import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/constants/app_routes.dart';
import '../../../core/widgets/app_buttons.dart';
import '../../../core/widgets/app_layout.dart';
import '../../../core/widgets/app_text_field.dart';
import 'controllers/otp_flow_controller.dart';

class OtpVerificationScreen extends ConsumerStatefulWidget {
  const OtpVerificationScreen({super.key});

  @override
  ConsumerState<OtpVerificationScreen> createState() =>
      _OtpVerificationScreenState();
}

class _OtpVerificationScreenState extends ConsumerState<OtpVerificationScreen> {
  final _formKey = GlobalKey<FormState>();
  final _codeController = TextEditingController();

  @override
  void dispose() {
    _codeController.dispose();
    super.dispose();
  }

  Future<void> _verify() async {
    if (!_formKey.currentState!.validate()) return;
    FocusScope.of(context).unfocus();
    final destination = await ref
        .read(otpFlowControllerProvider.notifier)
        .verifyOtp(_codeController.text);
    if (!mounted) return;
    if (destination == OtpVerificationDestination.completeProfile) {
      context.go(AppRoutes.authCompleteProfile);
    }
  }

  void _changePhone() {
    ref.read(otpFlowControllerProvider.notifier).reset();
    context.go(AppRoutes.authPhone);
  }

  @override
  Widget build(BuildContext context) {
    final flow = ref.watch(otpFlowControllerProvider);
    final verifying = flow.status == OtpFlowStatus.verifying;
    final resending = flow.status == OtpFlowStatus.resending;
    return MobileScaffold(
      title: 'V\u00e9rification',
      showBackButton: false,
      body: SingleChildScrollView(
        padding: const EdgeInsets.fromLTRB(20, 24, 20, 30),
        child: Form(
          key: _formKey,
          child: Column(
            children: [
              const Icon(Icons.sms_outlined, size: 52),
              const SizedBox(height: 16),
              Text(
                'Entrez votre code',
                style: Theme.of(context).textTheme.headlineMedium,
              ),
              const SizedBox(height: 8),
              Text(
                'Code envoy\u00e9 au ${flow.phone ?? ''}',
                textAlign: TextAlign.center,
                style: Theme.of(context).textTheme.bodySmall,
              ),
              TextButton(
                onPressed: flow.isBusy ? null : _changePhone,
                child: const Text('Modifier le num\u00e9ro'),
              ),
              const SizedBox(height: 16),
              AppTextField(
                label: 'Code \u00e0 6 chiffres',
                controller: _codeController,
                keyboardType: TextInputType.number,
                textInputAction: TextInputAction.done,
                autofocus: true,
                maxLength: 6,
                inputFormatters: [FilteringTextInputFormatter.digitsOnly],
                onFieldSubmitted: (_) {
                  if (!flow.isBusy) _verify();
                },
                validator: (value) => value?.length == 6
                    ? null
                    : 'Saisissez les 6 chiffres du code.',
              ),
              if (flow.errorMessage != null) ...[
                const SizedBox(height: 10),
                Text(
                  flow.errorMessage!,
                  style: TextStyle(color: Theme.of(context).colorScheme.error),
                  textAlign: TextAlign.center,
                ),
              ],
              const SizedBox(height: 18),
              PrimaryButton(
                label: verifying ? 'V\u00e9rification\u2026' : 'V\u00e9rifier',
                onPressed: flow.isBusy ? null : _verify,
              ),
              if (kDebugMode) ...[
                const SizedBox(height: 8),
                TextButton(
                  onPressed: flow.isBusy
                      ? null
                      : () => context.go(AppRoutes.devClient),
                  child: const Text('Ignorer l’OTP — tester Client'),
                ),
                TextButton(
                  onPressed: flow.isBusy
                      ? null
                      : () => context.go(AppRoutes.devDriver),
                  child: const Text('Ignorer l’OTP — tester Livreur'),
                ),
              ],
              const SizedBox(height: 12),
              if (flow.secondsUntilResend > 0)
                Text(
                  'Renvoyer le code dans ${_countdown(flow.secondsUntilResend)}',
                  style: Theme.of(context).textTheme.bodySmall,
                )
              else
                TextButton(
                  onPressed: flow.canResend
                      ? () => ref
                            .read(otpFlowControllerProvider.notifier)
                            .resendOtp()
                      : null,
                  child: Text(resending ? 'Renvoi\u2026' : 'Renvoyer le code'),
                ),
            ],
          ),
        ),
      ),
    );
  }
}

String _countdown(int seconds) {
  final minutes = seconds ~/ 60;
  final remainder = seconds % 60;
  return '${minutes.toString().padLeft(2, '0')}:${remainder.toString().padLeft(2, '0')}';
}
