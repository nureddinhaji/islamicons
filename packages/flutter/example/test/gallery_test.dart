import 'dart:convert';
import 'dart:ui' as ui;

// package:material_ui replaces it, but needs a newer Flutter than the oldest one supported here.
// ignore: deprecated_member_use
import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:islamicons/islamicons.dart';
import 'package:islamicons_example/catalog.dart';
import 'package:islamicons_example/main.dart';
import 'package:islamicons_example/search.dart';

/// Widget tests draw boxes until the fonts the app declares are loaded.
Future<void> loadAppFonts() async {
  final manifest = jsonDecode(await rootBundle.loadString('FontManifest.json'));
  for (final family in manifest as List<dynamic>) {
    final loader = FontLoader(family['family'] as String);
    for (final font in family['fonts'] as List<dynamic>) {
      loader.addFont(rootBundle.load(font['asset'] as String));
    }
    await loader.load();
  }
}

/// The alpha of every pixel of [icon] drawn at 96 px.
Future<Uint8List> draw(
  WidgetTester tester,
  IconData icon, {
  double? weight,
}) async {
  await tester.pumpWidget(
    Center(
      child: RepaintBoundary(
        child: Directionality(
          textDirection: TextDirection.ltr,
          child: Icon(icon, size: 96, weight: weight),
        ),
      ),
    ),
  );
  final boundary = tester.renderObject<RenderRepaintBoundary>(
    find.byType(RepaintBoundary).first,
  );
  final data = await tester.runAsync(() async {
    final image = await boundary.toImage();
    return image.toByteData(format: ui.ImageByteFormat.rawRgba);
  });
  final pixels = data!.buffer.asUint8List();
  return Uint8List.fromList([
    for (var i = 3; i < pixels.length; i += 4) pixels[i],
  ]);
}

int inkOf(Uint8List alphas) => alphas.fold(0, (sum, alpha) => sum + alpha);

void main() {
  setUpAll(loadAppFonts);

  testWidgets('the font is found, and its stroke follows the weight', (
    tester,
  ) async {
    final mosque = await draw(tester, Islamicons.mosque);
    expect(mosque, isNot(await draw(tester, Islamicons.kaaba)));
    expect(mosque, await draw(tester, Islamicons.mosque, weight: 400));
    final thin = await draw(tester, Islamicons.mosque, weight: 200);
    final thick = await draw(tester, Islamicons.mosque, weight: 800);
    expect(inkOf(thin), lessThan(inkOf(mosque)));
    expect(inkOf(mosque), lessThan(inkOf(thick)));
  });

  testWidgets('no two icons of the catalogue are drawn alike', (tester) async {
    final drawings = <String>{};
    for (final icon in catalog) {
      final alphas = await draw(tester, icon.icon);
      expect(inkOf(alphas), greaterThan(0), reason: icon.name);
      drawings.add(base64Encode(alphas));
    }
    expect(drawings, hasLength(catalog.length));
  });

  test('search finds a name, an English title and an Arabic one', () {
    List<String> names(String query) =>
        [for (final icon in searchIcons(query)) icon.name];
    expect(names(''), hasLength(catalog.length));
    expect(names('prayer-beads'), contains('prayer-beads'));
    expect(names('KAABA'), contains('kaaba'));
    expect(names('الاذان'), contains('adhan'));
    expect(names('الأَذان'), contains('adhan'));
    expect(names('zzz'), isEmpty);
  });

  testWidgets('the gallery works on a narrow phone in both directions', (
    tester,
  ) async {
    tester.view
      ..physicalSize = const Size(360, 740)
      ..devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    await tester.pumpWidget(const GalleryApp());
    for (var i = 0; i < 2; i++) {
      await tester.enterText(find.byType(TextField), 'kaaba');
      await tester.pumpAndSettle();
      expect(find.byIcon(Islamicons.kaaba), findsOneWidget);
      await tester.tap(find.text('2.5'));
      await tester.pumpAndSettle();
      final context = tester.element(find.byIcon(Islamicons.kaaba));
      expect(IconTheme.of(context).weight, 800);
      await tester.tap(find.byIcon(Islamicons.kaaba));
      await tester.pumpAndSettle();
      expect(find.text('Kaaba'), findsWidgets);
      await tester.tapAt(const Offset(180, 20));
      await tester.pumpAndSettle();
      await tester.tap(find.byIcon(Islamicons.quran));
      await tester.pumpAndSettle();
      expect(find.byIcon(Islamicons.pauseMarks), findsWidgets);
      await tester.tap(find.byIcon(Islamicons.mosque).last);
      await tester.tap(find.byType(IconButton).at(0));
      await tester.tap(find.byType(IconButton).at(1));
      await tester.pumpAndSettle();
    }
  });
}
