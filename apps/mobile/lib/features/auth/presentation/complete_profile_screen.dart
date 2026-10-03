import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/widgets/app_buttons.dart';
import '../../../core/widgets/app_layout.dart';
import '../../../core/widgets/app_text_field.dart';
import 'controllers/otp_flow_controller.dart';

class CompleteProfileScreen extends ConsumerStatefulWidget {
  const CompleteProfileScreen({super.key});

  @override
  ConsumerState<CompleteProfileScreen> createState() =>
      _CompleteProfileScreenState();
}

class _CompleteProfileScreenState extends ConsumerState<CompleteProfileScreen> {
  final _formKey = GlobalKey<FormState>();
  final _firstName = TextEditingController();
  final _lastName = TextEditingController();
  final _email = TextEditingController();

  @override
  void dispose() {
    _firstName.dispose();
    _lastName.dispose();
    _email.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;
    FocusScope.of(context).unfocus();
    await ref
        .read(otpFlowControllerProvider.notifier)
        .completeProfile(
          firstName: _firstName.text.trim(),
          lastName: _lastName.text.trim(),
          email: _email.text.trim().isEmpty ? null : _email.text.trim(),
        );
  }

  @override
  Widget build(BuildContext context) {
    final flow = ref.watch(otpFlowControllerProvider);
    final loading = flow.status == OtpFlowStatus.completing;
    return MobileScaffold(
      title: 'Votre profil',
      showBackButton: false,
      body: SingleChildScrollView(
        padding: const EdgeInsets.fromLTRB(20, 20, 20, 30),
        child: Form(
          key: _formKey,
          child: Column(
            children: [
              const Icon(Icons.person_outline_rounded, size: 52),
              const SizedBox(height: 12),
              Text(
                'Finalisez votre compte',
                style: Theme.of(context).textTheme.headlineMedium,
              ),
              const SizedBox(height: 8),
              Text(
                'Votre num\u00e9ro est v\u00e9rifi\u00e9. Ajoutez simplement votre identit\u00e9.',
                style: Theme.of(context).textTheme.bodySmall,
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: 24),
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Expanded(
                    child: AppTextField(
                      label: 'Pr\u00e9nom',
                      controller: _firstName,
                      validator: _required,
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: AppTextField(
                      label: 'Nom',
                      controller: _lastName,
                      validator: _required,
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 15),
              AppTextField(
                label: 'Email (optionnel)',
                controller: _email,
                keyboardType: TextInputType.emailAddress,
                textInputAction: TextInputAction.done,
                validator: (value) {
                  final email = value?.trim() ?? '';
                  if (email.isEmpty) return null;
                  return RegExp(r'^[^@\s]+@[^@\s]+\.[^@\s]+$').hasMatch(email)
                      ? null
                      : 'Adresse email invalide.';
                },
              ),
              if (flow.errorMessage != null) ...[
                const SizedBox(height: 14),
                Text(
                  flow.errorMessage!,
                  style: TextStyle(color: Theme.of(context).colorScheme.error),
                  textAlign: TextAlign.center,
                ),
              ],
              const SizedBox(height: 22),
              PrimaryButton(
                label: loading ? 'Cr\u00e9ation\u2026' : 'Continuer',
                onPressed: loading ? null : _submit,
              ),
            ],
          ),
        ),
      ),
    );
  }

  String? _required(String? value) =>
      value == null || value.trim().isEmpty ? 'Champ obligatoire.' : null;
}
