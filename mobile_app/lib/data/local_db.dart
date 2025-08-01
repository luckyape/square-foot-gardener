import 'dart:io';

import 'package:drift/drift.dart';
import 'package:drift_flutter/drift_flutter.dart';
import 'package:path/path.dart' as p;
import 'package:path_provider/path_provider.dart';

part 'local_db.g.dart';

// ---------------------------- Table definition -----------------------------

class JournalEntries extends Table {
  IntColumn get id => integer().autoIncrement()();
  TextColumn get cellId => text()();
  DateTimeColumn get timestamp => dateTime().withDefault(currentDateAndTime)();
  TextColumn get note => text().nullable()();
  TextColumn get photoPath => text().nullable()();
}

// ----------------------------- Database class ------------------------------

@DriftDatabase(tables: [JournalEntries])
class AppDatabase extends _$AppDatabase {
  AppDatabase() : super(_open());

  @override
  int get schemaVersion => 1;

  Future<int> addEntry({required String cellId, String? note, String? photoPath}) {
    return into(journalEntries).insert(
      JournalEntriesCompanion.insert(cellId: cellId, note: Value(note), photoPath: Value(photoPath)),
    );
  }

  Future<List<JournalEntry>> entriesForCell(String cellId) {
    return (select(journalEntries)..where((tbl) => tbl.cellId.equals(cellId))).get();
  }
}

LazyDatabase _open() {
  return LazyDatabase(() async {
    final dir = await getApplicationDocumentsDirectory();
    final file = File(p.join(dir.path, 'sfg.sqlite3'));
    return FlutterQueryExecutor(path: file.path, logStatements: false);
  });
}

