import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:sfg_mobile_app/widgets/garden_grid.dart';

void main() {
  testWidgets('dragging moves plant and triggers callback', (tester) async {
    Map<int, String>? latest;

    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: GardenGrid(
            rows: 1,
            cols: 2,
            assignments: {0: 'Tomato'},
            onChange: (map) => latest = map,
          ),
        ),
      ),
    );

    final cell0 = find.byKey(const ValueKey('cell-0'));
    final cell1 = find.byKey(const ValueKey('cell-1'));

    expect(cell0, findsOneWidget);
    expect(cell1, findsOneWidget);

    // Long-press drag Tomato from index 0 to 1.
    final gesture = await tester.startGesture(tester.getCenter(cell0));
    await tester.pump(const Duration(milliseconds: 600)); // long-press
    await gesture.moveTo(tester.getCenter(cell1));
    await gesture.up();
    await tester.pumpAndSettle();

    expect(latest, isNotNull);
    expect(latest![1], 'Tomato');
    expect(latest!.containsKey(0), isFalse);
  });
}

