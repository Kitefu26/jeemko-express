import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/constants/app_routes.dart';
import '../../../core/widgets/app_buttons.dart';
import '../../../core/widgets/app_layout.dart';
import '../../../core/widgets/app_text_field.dart';
import '../domain/auth_state.dart';
import 'controllers/auth_controller.dart';

class RegisterScreen extends ConsumerStatefulWidget {
  const RegisterScreen({super.key});

  @override
  ConsumerState<RegisterScreen> createState() => _RegisterScreenState();
}

class _RegisterScreenState extends ConsumerState<RegisterScreen> {
  final _formKey = GlobalKey<FormState>();
  final _firstName = TextEditingController();
  final _lastName = TextEditingController();
  final _phone = TextEditingController();
  final _email = TextEditingController();
  final _password = TextEditingController();
  final _confirmation = TextEditingController();
  bool _showPassword = false;

  @override
  void dispose() {
    for (final controller in [
      _firstName,
      _lastName,
      _phone,
      _email,
      _password,
      _confirmation,
    ]) {
      controller.dispose();
    }
    super.dispose();
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;
    FocusScope.of(context).unfocus();
    final error = await ref
        .read(authControllerProvider.notifier)
        .register(
          firstName: _firstName.text.trim(),
          lastName: _lastName.text.trim(),
          phone: _phone.text.trim(),
          email: _email.text.trim(),
          password: _password.text,
        );
    _password.clear();
    _confirmation.clear();
    if (!mounted || error != null) return;
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(
        content: Text('Compte créé. Vous pouvez maintenant vous connecter.'),
      ),
    );
    context.go(AppRoutes.authPhone);
  }

  @override
  Widget build(BuildContext context) {
    final auth = ref.watch(authControllerProvider);
    final loading = auth.status == AuthStatus.authenticating;
    return MobileScaffold(
      title: 'Créer un compte',
      showBackButton: true,
      body: SingleChildScrollView(
        padding: const EdgeInsets.fromLTRB(20, 10, 20, 30),
        child: Form(
          key: _formKey,
          child: Column(
            children: [
              const Icon(Icons.auto_awesome_rounded, size: 42),
              const SizedBox(height: 10),
              Text(
                'Bienvenue chez Jeem’ko',
                style: Theme.of(context).textTheme.titleLarge,
              ),
              const SizedBox(height: 6),
              Text(
                'Quelques informations et votre compte sera prêt.',
                style: Theme.of(context).textTheme.bodySmall,
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: 24),
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Expanded(
                    child: AppTextField(
                      label: 'Prénom',
                      hint: 'Awa',
                      controller: _firstName,
                      validator: _required,
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: AppTextField(
                      label: 'Nom',
                      hint: 'Diallo',
                      controller: _lastName,
                      validator: _required,
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 15),
              AppTextField(
                label: 'Téléphone',
                hint: '+221 77 000 00 00',
                controller: _phone,
                keyboardType: TextInputType.phone,
                validator: _required,
              ),
              const SizedBox(height: 15),
              AppTextField(
                label: 'Email (optionnel)',
                hint: 'awa@exemple.sn',
                controller: _email,
                keyboardType: TextInputType.emailAddress,
                validator: (value) {
                  final email = value?.trim() ?? '';
                  if (email.isEmpty) return null;
                  return RegExp(r'^[^@\s]+@[^@\s]+\.[^@\s]+$').hasMatch(email)
                      ? null
                      : 'Adresse email invalide.';
                },
              ),
              const SizedBox(height: 15),
              AppTextField(
                label: 'Mot de passe',
                controller: _password,
                obscureText: !_showPassword,
                validator: (value) => value == null || value.length < 8
                    ? 'Au moins 8 caractères.'
                    : null,
                suffixIcon: IconButton(
                  onPressed: () =>
                      setState(() => _showPassword = !_showPassword),
                  icon: Icon(
                    _showPassword
                        ? Icons.visibility_off_outlined
                        : Icons.visibility_outlined,
                  ),
                ),
              ),
              const SizedBox(height: 15),
              AppTextField(
                label: 'Confirmation',
                controller: _confirmation,
                obscureText: !_showPassword,
                validator: (value) => value != _password.text
                    ? 'Les mots de passe ne correspondent pas.'
                    : null,
              ),
              if (auth.errorMessage != null) ...[
                const SizedBox(height: 14),
                Text(
                  auth.errorMessage!,
                  style: TextStyle(color: Theme.of(context).colorScheme.error),
                  textAlign: TextAlign.center,
                ),
              ],
              const SizedBox(height: 22),
              PrimaryButton(
                label: loading ? 'Création…' : 'Créer mon compte',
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
