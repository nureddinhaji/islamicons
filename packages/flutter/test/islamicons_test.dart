import 'dart:io';
// The oldest supported Flutter does not export it from its widgets.
// ignore: unnecessary_import
import 'dart:ui' show FontVariation;

// package:material_ui replaces it, but needs a newer Flutter than the oldest one supported here.
// ignore: deprecated_member_use
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:islamicons/islamicons.dart';

final String library = File('lib/islamicons.dart').readAsStringSync();

Widget app(Widget child, {TextDirection direction = TextDirection.ltr}) =>
    MaterialApp(
      home: Directionality(
        textDirection: direction,
        child: Material(child: Center(child: child)),
      ),
    );

/// The style [Icon] hands to the text engine.
TextStyle drawnStyle(WidgetTester tester) {
  final richText = tester.widget<RichText>(
    find.descendant(of: find.byType(Icon), matching: find.byType(RichText)),
  );
  return (richText.text as TextSpan).style!;
}

int mirroredCount(WidgetTester tester) => tester
    .widgetList<Transform>(
      find.descendant(of: find.byType(Icon), matching: find.byType(Transform)),
    )
    .where((transform) => transform.transform.storage[0] == -1)
    .length;

void main() {
  test('one constant for each icon, named after it', () {
    final names = Directory('../../icons')
        .listSync()
        .map((entry) => entry.uri.pathSegments.last)
        .where((file) => file.endsWith('.svg'))
        .map((file) => file.substring(0, file.length - '.svg'.length));
    final expected = names.map((name) {
      final [first, ...rest] = name.split('-');
      return [
        first,
        for (final word in rest) word[0].toUpperCase() + word.substring(1),
      ].join();
    }).toSet();
    final constants = RegExp(r'static const IconData (\w+) =')
        .allMatches(library)
        .map((match) => match[1]!)
        .toList();
    expect(constants, hasLength(expected.length));
    expect(constants.toSet(), expected);
  });

  test('every constant spells out its number, font and package', () {
    final constants = RegExp('static const IconData').allMatches(library);
    final literals = RegExp(
      r"IconData\(\n    0x[0-9a-f]{4},\n    fontFamily: 'Islamicons',\n    fontPackage: 'islamicons',\n  \);",
    ).allMatches(library);
    expect(literals, hasLength(constants.length));
  });

  test('nothing in the package asks to be mirrored', () {
    final sources = Directory('lib')
        .listSync(recursive: true)
        .whereType<File>()
        .where((file) => file.path.endsWith('.dart'));
    expect(sources, isNotEmpty);
    for (final source in sources) {
      expect(source.readAsStringSync(), isNot(contains('matchTextDirection')));
    }
  });

  testWidgets('an icon is not mirrored in a right-to-left page',
      (tester) async {
    await tester.pumpWidget(
      app(const Icon(Islamicons.allah), direction: TextDirection.rtl),
    );
    expect(mirroredCount(tester), 0);

    const mirrored = IconData(
      0xe000,
      fontFamily: 'Islamicons',
      fontPackage: 'islamicons',
      matchTextDirection: true,
    );
    await tester.pumpWidget(
      app(const Icon(mirrored), direction: TextDirection.rtl),
    );
    expect(mirroredCount(tester), 1,
        reason: 'the count can see a mirrored icon');
  });

  testWidgets('without a weight the published stroke is asked for', (
    tester,
  ) async {
    await tester.pumpWidget(app(const Icon(Islamicons.mosque)));
    expect(
      drawnStyle(tester).fontVariations,
      contains(const FontVariation('wght', 400)),
    );
    expect(drawnStyle(tester).fontFamily, 'packages/islamicons/Islamicons');
  });

  testWidgets('colour, size and stroke come from the theme', (tester) async {
    const green = Color(0xFF1F6B55);
    await tester.pumpWidget(
      MaterialApp(
        theme: ThemeData(
          iconTheme: const IconThemeData(color: green, size: 40, weight: 300),
        ),
        home: const Center(child: Icon(Islamicons.mosque)),
      ),
    );
    final style = drawnStyle(tester);
    expect(style.color, green);
    expect(style.fontSize, 40);
    expect(style.fontVariations, contains(const FontVariation('wght', 300)));
    expect(tester.getSize(find.byType(Icon)), const Size(40, 40));
  });

  testWidgets('the one-stroke example of the README keeps a dark theme light', (
    tester,
  ) async {
    await tester.pumpWidget(
      MaterialApp(
        theme: ThemeData(brightness: Brightness.dark),
        builder: (context, child) => IconTheme.merge(
          data: const IconThemeData(weight: 300),
          child: child!,
        ),
        home: const Scaffold(body: Icon(Islamicons.mosque)),
      ),
    );
    final style = drawnStyle(tester);
    expect(style.color, Colors.white);
    expect(style.fontVariations, contains(const FontVariation('wght', 300)));
  });

  testWidgets('a semantic label is read out, and only when given', (
    tester,
  ) async {
    final semantics = tester.ensureSemantics();
    await tester.pumpWidget(app(const Icon(Islamicons.qiblaCompass)));
    expect(tester.getSemantics(find.byType(Icon)).label, isEmpty);
    await tester.pumpWidget(
      app(const Icon(Islamicons.qiblaCompass, semanticLabel: 'اتجاه القبلة')),
    );
    expect(find.bySemanticsLabel('اتجاه القبلة'), findsOneWidget);
    semantics.dispose();
  });
}
