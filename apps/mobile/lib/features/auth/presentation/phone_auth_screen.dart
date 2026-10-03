import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../app/theme/app_colors.dart';
import '../../../core/constants/app_routes.dart';
import '../../../core/widgets/app_buttons.dart';
import '../../../core/widgets/app_text_field.dart';
import '../../../core/widgets/delivery_mark.dart';
import 'controllers/otp_flow_controller.dart';

class PhoneAuthScreen extends ConsumerStatefulWidget {
  const PhoneAuthScreen({super.key});

  @override
  ConsumerState<PhoneAuthScreen> createState() => _PhoneAuthScreenState();
}

class _PhoneAuthScreenState extends ConsumerState<PhoneAuthScreen> {
  final _formKey = GlobalKey<FormState>();
  final _phoneController = TextEditingController();

  @override
  void dispose() {
    _phoneController.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;
    FocusScope.of(context).unfocus();
    final success = await ref
        .read(otpFlowControllerProvider.notifier)
        .requestOtp(_phoneController.text.trim());
    if (success && mounted) context.go(AppRoutes.authOtp);
  }

  @override
  Widget build(BuildContext context) {
    final flow = ref.watch(otpFlowControllerProvider);
    final loading = flow.status == OtpFlowStatus.requesting;
    return Scaffold(
      body: SafeArea(
        child: SingleChildScrollView(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Container(
                padding: const EdgeInsets.fromLTRB(20, 12, 28, 62),
                decoration: const BoxDecoration(
                  gradient: LinearGradient(
                    colors: [AppColors.primary, AppColors.primaryDark],
                    begin: Alignment.topLeft,
                    end: Alignment.bottomRight,
                  ),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    IconButton(
                      onPressed: loading
                          ? null
                          : () => context.go(AppRoutes.welcome),
                      color: Colors.white,
                      tooltip: 'Retour',
                      icon: const Icon(Icons.arrow_back_rounded),
                    ),
                    const SizedBox(height: 12),
                    const JeemkoLogo(light: true),
                    const SizedBox(height: 30),
                    Text(
                      'Votre num\u00e9ro suffit.',
                      style: Theme.of(context).textTheme.headlineLarge
                          ?.copyWith(color: Colors.white),
                    ),
                    const SizedBox(height: 8),
                    const Text(
                      'Nous vous enverrons un code de connexion \u00e0 6 chiffres.',
                      style: TextStyle(color: Color(0xFFEAD8CC), fontSize: 13),
                    ),
                  ],
                ),
              ),
              Transform.translate(
                offset: const Offset(0, -34),
                child: Container(
                  margin: const EdgeInsets.symmetric(horizontal: 17),
                  padding: const EdgeInsets.all(22),
                  decoration: BoxDecoration(
                    color: AppColors.surface,
                    borderRadius: BorderRadius.circular(25),
                    boxShadow: const [
                      BoxShadow(
                        color: Color(0x183B1D12),
                        blurRadius: 24,
                        offset: Offset(0, 10),
                      ),
                    ],
                  ),
                  child: Form(
                    key: _formKey,
                    child: Column(
                      children: [
                        AppTextField(
                          label: 'T\u00e9l\u00e9phone',
                          hint: '+221 77 000 00 00',
                          controller: _phoneController,
                          keyboardType: TextInputType.phone,
                          textInputAction: TextInputAction.done,
                          autofocus: true,
                          onFieldSubmitted: (_) {
                            if (!loading) _submit();
                          },
                          validator: (value) =>
                              value == null || value.trim().isEmpty
                              ? 'Le t\u00e9l\u00e9phone est obligatoire.'
                              : null,
                        ),
                        if (flow.errorMessage != null) ...[
                          const SizedBox(height: 14),
                          Text(
                            flow.errorMessage!,
                            style: TextStyle(
                              color: Theme.of(context).colorScheme.error,
                            ),
                            textAlign: TextAlign.center,
                          ),
                        ],
                        const SizedBox(height: 20),
                        PrimaryButton(
                          label: loading ? 'Envoi\u2026' : 'Continuer',
                          onPressed: loading ? null : _submit,
                        ),
                      ],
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
