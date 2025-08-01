import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../data/local_db.dart';

final _dbProvider = Provider<AppDatabase>((ref) => AppDatabase());

class JournalScreen extends ConsumerWidget {
  const JournalScreen({required this.cellId, super.key});

  final String cellId;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final db = ref.watch(_dbProvider);

    return Scaffold(
      appBar: AppBar(title: Text('Journal – $cellId')),
      body: FutureBuilder(
        future: db.entriesForCell(cellId),
        builder: (context, snapshot) {
          final entries = snapshot.data ?? [];
          return ListView.builder(
            itemCount: entries.length,
            itemBuilder: (context, index) {
              final e = entries[index];
              return ListTile(
                leading: e.photoPath != null ? Image.file(File(e.photoPath!)) : null,
                title: Text(e.note ?? '-'),
                subtitle: Text(e.timestamp.toIso8601String()),
              );
            },
          );
        },
      ),
      floatingActionButton: FloatingActionButton(
        onPressed: () async {
          await _showAddDialog(context, ref.read(_dbProvider), cellId);
        },
        child: const Icon(Icons.add),
      ),
    );
  }

  Future<void> _showAddDialog(BuildContext context, AppDatabase db, String cellId) async {
    final noteCtrl = TextEditingController();
    await showDialog<void>(
      context: context,
      builder: (context) {
        return AlertDialog(
          title: const Text('New Journal Entry'),
          content: TextField(
            controller: noteCtrl,
            decoration: const InputDecoration(labelText: 'Note'),
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(context),
              child: const Text('Cancel'),
            ),
            ElevatedButton(
              onPressed: () async {
                await db.addEntry(cellId: cellId, note: noteCtrl.text);
                // ignore: use_build_context_synchronously
                Navigator.pop(context);
              },
              child: const Text('Save'),
            ),
          ],
        );
      },
    );
  }
}
