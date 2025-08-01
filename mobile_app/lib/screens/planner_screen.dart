import 'package:flutter/material.dart';

class PlannerScreen extends StatelessWidget {
  const PlannerScreen({required this.bedId, super.key});

  final String bedId;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text('Planner – $bedId')),
      body: Center(
        child: Text('Planner view for bed $bedId'),
      ),
    );
  }
}

