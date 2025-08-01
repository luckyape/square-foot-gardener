import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import 'screens/beds_screen.dart';
import 'screens/planner_screen.dart';
import 'screens/journal_screen.dart';

final router = GoRouter(
  routes: [
    GoRoute(
      path: '/beds',
      builder: (context, state) => const BedsScreen(),
    ),
    GoRoute(
      path: '/planner/:bedId',
      builder: (context, state) => PlannerScreen(bedId: state.pathParameters['bedId']!),
    ),
    GoRoute(
      path: '/journal/:cellId',
      builder: (context, state) => JournalScreen(cellId: state.pathParameters['cellId']!),
    ),
  ],
  initialLocation: '/beds',
);

