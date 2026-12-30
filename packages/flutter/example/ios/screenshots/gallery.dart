import 'dart:io';

// package:material_ui replaces it, but needs a newer Flutter than the oldest one supported here.
// ignore: deprecated_member_use
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:islamicons/islamicons.dart';
import 'package:islamicons_example/main.dart';

const String _dir = String.fromEnvironment('SCREENSHOTS_DIR');

/// Walks the gallery and waits on each screen until capture.sh has its picture.
Future<void> main() async {
  runApp(const GalleryApp());
  final gallery = LiveWidgetController(WidgetsBinding.instance);
  await gallery.pumpAndSettle();

  Future<void> tap(Finder finder) async {
    await gallery.tap(finder);
    await gallery.pumpAndSettle();
  }

  await _capture('stroke-1.5');
  await tap(find.text('1'));
  await _capture('stroke-1');
  await tap(find.text('2.5'));
  await _capture('stroke-2.5');
  await tap(find.text('1.5'));
  await tap(find.byIcon(Icons.dark_mode));
  await _capture('dark');
  await tap(find.byIcon(Icons.light_mode));
  await tap(find.byIcon(Islamicons.quran).last);
  await _capture('sizes');
  await gallery.drag(find.byType(ListView), const Offset(0, -5000));
  await gallery.pumpAndSettle();
  await _capture('sizes-end');
}

Future<void> _capture(String name) async {
  File('$_dir/$name.ready').createSync();
  while (!File('$_dir/$name.png').existsSync()) {
    await Future<void>.delayed(const Duration(milliseconds: 200));
  }
}
