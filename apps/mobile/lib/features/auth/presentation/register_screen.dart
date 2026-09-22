import 'package:flutter/material.dart';

import '../../../core/widgets/app_buttons.dart';
import '../../../core/widgets/app_layout.dart';
import '../../../core/widgets/app_text_field.dart';

class RegisterScreen extends StatelessWidget {
  const RegisterScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return MobileScaffold(
      title: 'Créer un compte',
      showBackButton: true,
      body: SingleChildScrollView(
        padding: const EdgeInsets.fromLTRB(20, 10, 20, 30),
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
            const Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Expanded(
                  child: AppTextField(label: 'Prénom', hint: 'Awa'),
                ),
                SizedBox(width: 10),
                Expanded(
                  child: AppTextField(label: 'Nom', hint: 'Diallo'),
                ),
              ],
            ),
            const SizedBox(height: 15),
            const AppTextField(
              label: 'Téléphone',
              hint: '+221 77 000 00 00',
              keyboardType: TextInputType.phone,
            ),
            const SizedBox(height: 15),
            const AppTextField(
              label: 'Email (optionnel)',
              hint: 'awa@exemple.sn',
              keyboardType: TextInputType.emailAddress,
            ),
            const SizedBox(height: 15),
            const AppTextField(label: 'Mot de passe', obscureText: true),
            const SizedBox(height: 15),
            const AppTextField(label: 'Confirmation', obscureText: true),
            const SizedBox(height: 22),
            PrimaryButton(
              label: 'Créer mon compte',
              onPressed: () => ScaffoldMessenger.of(context).showSnackBar(
                const SnackBar(
                  content: Text("L'inscription sera connectée en phase 2."),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
