import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import 'router/app_router.dart';
import 'theme/app_theme.dart';

class JeemkoApp extends StatefulWidget {
  const JeemkoApp({super.key, this.router});

  final GoRouter? router;

  @override
  State<JeemkoApp> createState() => _JeemkoAppState();
}

class _JeemkoAppState extends State<JeemkoApp> {
  late final GoRouter _router = widget.router ?? createAppRouter();

  @override
  Widget build(BuildContext context) {
    return MaterialApp.router(
      title: "Jeem'ko Express",
      debugShowCheckedModeBanner: false,
      theme: AppTheme.light,
      routerConfig: _router,
    );
  }
}
