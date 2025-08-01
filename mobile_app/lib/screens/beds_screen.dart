import 'package:flutter/material.dart';

/// Displays list of beds – simple placeholder for MVP.
class BedsScreen extends StatelessWidget {
  const BedsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Beds')),
      body: const Center(child: Text('Beds list goes here')),
    );
  }
}

