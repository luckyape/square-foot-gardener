import 'package:flutter_test/flutter_test.dart';
import 'package:golden_toolkit/golden_toolkit.dart';

import 'package:sfg_mobile_app/screens/beds_screen.dart';

void main() {
  testGoldens('BedsScreen renders correctly', (tester) async {
    await loadAppFonts();

    await tester.pumpWidgetBuilder(const BedsScreen());

    await screenMatchesGolden(tester, 'beds_screen');
  });
}

