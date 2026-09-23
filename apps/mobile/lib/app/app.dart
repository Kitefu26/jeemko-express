import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import 'router/app_router.dart';
import 'theme/app_theme.dart';

class JeemkoApp extends ConsumerWidget {
  const JeemkoApp({super.key, this.router});

  final GoRouter? router;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return MaterialApp.router(
      title: "Jeem'ko Express",
      debugShowCheckedModeBanner: false,
      theme: AppTheme.light,
      routerConfig: router ?? ref.watch(appRouterProvider),
    );
  }
}
