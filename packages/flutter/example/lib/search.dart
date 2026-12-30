import 'catalog.dart';

final RegExp _marks = RegExp('[\u064B-\u0652\u0670]');

const Map<String, String> _letters = {
  'أ': 'ا',
  'إ': 'ا',
  'آ': 'ا',
  'ى': 'ي',
  'ة': 'ه',
  'ؤ': 'و',
  'ئ': 'ي',
};

/// Letters that people write for one another become one, and marks are dropped.
String normalize(String text) => text
    .toLowerCase()
    .replaceAll(_marks, '')
    .split('')
    .map((letter) => _letters[letter] ?? letter)
    .join();

/// The icons whose name or titles hold every word of [query].
List<CatalogIcon> searchIcons(String query) {
  final words = normalize(query).split(RegExp(r'\s+'));
  return [
    for (final icon in catalog)
      if (words.every(
        normalize('${icon.name} ${icon.title} ${icon.titleEn}').contains,
      ))
        icon,
  ];
}
