// package:material_ui replaces it, but needs a newer Flutter than the oldest one supported here.
// ignore: deprecated_member_use
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:islamicons/islamicons.dart';

import 'catalog.dart';
import 'search.dart';

void main() => runApp(const GalleryApp());

const Color _brand = Color(0xFF1F6B55);
const List<Color> _colors = [_brand, Color(0xFFB45309), Color(0xFF1D4ED8)];
const List<double> _strokes = [1, 1.25, 1.5, 2, 2.5];
const List<double> _sampleSizes = [16, 20, 24, 48];

/// The icons hardest to draw: writing, tight gaps, slashes and solid parts.
const List<IconData> _sample = [
  Islamicons.dhuhr,
  Islamicons.masjidAlHaram,
  Islamicons.adhanOff,
  Islamicons.porkOff,
  Islamicons.allah,
  Islamicons.muhammad,
  Islamicons.hadith,
  Islamicons.tajweed,
  Islamicons.quranOrnate,
  Islamicons.ihramFilled,
  Islamicons.prophetsMosqueFilled,
  Islamicons.alAqsaMosque,
  Islamicons.endOfAyah,
  Islamicons.rubElHizb,
  Islamicons.prayerBeads,
  Islamicons.tawaf,
  Islamicons.islamicHistory,
  Islamicons.pauseMarks,
  Islamicons.ramadan,
];

/// The [Icon.weight] that draws the stroke width of the web packages.
double weightOf(double stroke) => (stroke - 0.5) * 400;

class GalleryApp extends StatefulWidget {
  const GalleryApp({super.key});

  @override
  State<GalleryApp> createState() => _GalleryAppState();
}

class _GalleryAppState extends State<GalleryApp> {
  bool _isDark = false;
  bool _isArabic = true;

  ThemeData _theme(Brightness brightness) => ThemeData(
        useMaterial3: true,
        colorScheme: ColorScheme.fromSeed(
          seedColor: _brand,
          brightness: brightness,
        ),
      );

  @override
  Widget build(BuildContext context) => MaterialApp(
        title: 'Islamicons',
        debugShowCheckedModeBanner: false,
        theme: _theme(Brightness.light),
        darkTheme: _theme(Brightness.dark),
        themeMode: _isDark ? ThemeMode.dark : ThemeMode.light,
        builder: (context, child) => Directionality(
          textDirection: _isArabic ? TextDirection.rtl : TextDirection.ltr,
          child: child!,
        ),
        home: GalleryPage(
          isArabic: _isArabic,
          isDark: _isDark,
          onDirectionPressed: () => setState(() => _isArabic = !_isArabic),
          onThemePressed: () => setState(() => _isDark = !_isDark),
        ),
      );
}

class GalleryPage extends StatefulWidget {
  const GalleryPage({
    required this.isArabic,
    required this.isDark,
    required this.onDirectionPressed,
    required this.onThemePressed,
    super.key,
  });

  final bool isArabic;
  final bool isDark;
  final VoidCallback onDirectionPressed;
  final VoidCallback onThemePressed;

  @override
  State<GalleryPage> createState() => _GalleryPageState();
}

class _GalleryPageState extends State<GalleryPage> {
  int _tab = 0;
  String _query = '';
  double _stroke = 1.5;
  double _size = 32;
  Color? _color;

  String _text(String arabic, String english) =>
      widget.isArabic ? arabic : english;

  @override
  Widget build(BuildContext context) {
    final icons = searchIcons(_query);
    return Scaffold(
      appBar: AppBar(
        backgroundColor: Theme.of(context).colorScheme.surface,
        scrolledUnderElevation: 0,
        title: Text(_text('الأيقونات الإسلامية', 'Islamicons')),
        actions: [
          IconButton(
            tooltip: _text('اتجاه الصفحة', 'Page direction'),
            onPressed: widget.onDirectionPressed,
            icon: Icon(
              widget.isArabic
                  ? Icons.format_textdirection_r_to_l
                  : Icons.format_textdirection_l_to_r,
            ),
          ),
          IconButton(
            tooltip: _text('السمة', 'Theme'),
            onPressed: widget.onThemePressed,
            icon: Icon(widget.isDark ? Icons.light_mode : Icons.dark_mode),
          ),
        ],
      ),
      body: SafeArea(
        child: IconTheme.merge(
          data: IconThemeData(
            color: _color ?? Theme.of(context).colorScheme.onSurface,
            weight: weightOf(_stroke),
          ),
          child: Column(
            children: [
              if (_tab == 0) _searchField(icons.length),
              _strokePicker(),
              if (_tab == 0) _sizeSlider(),
              _colorPicker(),
              const Divider(height: 1),
              Expanded(
                child: _tab == 0
                    ? _IconGrid(
                        icons: icons,
                        size: _size,
                        isArabic: widget.isArabic,
                        emptyText: _text('لا توجد أيقونة', 'No icon found'),
                      )
                    : _SampleList(
                        translucentText: _text('شبه شفاف', 'Translucent'),
                      ),
              ),
            ],
          ),
        ),
      ),
      bottomNavigationBar: NavigationBar(
        selectedIndex: _tab,
        onDestinationSelected: (tab) => setState(() => _tab = tab),
        destinations: [
          NavigationDestination(
            icon: const Icon(Islamicons.mosque),
            label: _text('الأيقونات', 'Icons'),
          ),
          NavigationDestination(
            icon: const Icon(Islamicons.quran),
            label: _text('الأحجام', 'Sizes'),
          ),
        ],
      ),
    );
  }

  Widget _searchField(int count) => Padding(
        padding: const EdgeInsets.fromLTRB(16, 4, 16, 8),
        child: TextField(
          onChanged: (query) => setState(() => _query = query),
          decoration: InputDecoration(
            isDense: true,
            border: const OutlineInputBorder(),
            prefixIcon: const Icon(Icons.search),
            hintText:
                _text('ابحث بالاسم أو العنوان', 'Search names and titles'),
            suffixText: '$count',
          ),
        ),
      );

  Widget _strokePicker() => _ControlRow(
        label: _text('السُّمك', 'Stroke'),
        child: SegmentedButton<double>(
          showSelectedIcon: false,
          style: const ButtonStyle(
            visualDensity: VisualDensity.compact,
          ),
          segments: [
            for (final stroke in _strokes)
              ButtonSegment(
                value: stroke,
                label: Text(
                  stroke.toString().replaceFirst(RegExp(r'\.0$'), ''),
                ),
              ),
          ],
          selected: {_stroke},
          onSelectionChanged: (strokes) =>
              setState(() => _stroke = strokes.single),
        ),
      );

  Widget _sizeSlider() => _ControlRow(
        label: _text('الحجم', 'Size'),
        child: Row(
          children: [
            Expanded(
              child: Slider(
                min: 16,
                max: 64,
                divisions: 12,
                value: _size,
                label: '${_size.round()}',
                onChanged: (size) => setState(() => _size = size),
              ),
            ),
            SizedBox(width: 24, child: Text('${_size.round()}')),
          ],
        ),
      );

  Widget _colorPicker() => _ControlRow(
        label: _text('اللون', 'Colour'),
        child: Row(
          children: [
            for (final color in [null, ..._colors])
              IconButton(
                tooltip: color == null
                    ? _text('لون السمة', 'Theme colour')
                    : _text('لون', 'Colour'),
                isSelected: _color == color,
                onPressed: () => setState(() => _color = color),
                icon: const Icon(Icons.circle_outlined),
                selectedIcon: const Icon(Icons.check_circle),
                color: color ?? Theme.of(context).colorScheme.onSurface,
                style: IconButton.styleFrom(
                  foregroundColor:
                      color ?? Theme.of(context).colorScheme.onSurface,
                ),
              ),
          ],
        ),
      );
}

class _ControlRow extends StatelessWidget {
  const _ControlRow({required this.label, required this.child});

  final String label;
  final Widget child;

  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.symmetric(horizontal: 16),
        child: Row(
          children: [
            SizedBox(width: 56, child: Text(label)),
            Expanded(child: child),
          ],
        ),
      );
}

class _IconGrid extends StatelessWidget {
  const _IconGrid({
    required this.icons,
    required this.size,
    required this.isArabic,
    required this.emptyText,
  });

  final List<CatalogIcon> icons;
  final double size;
  final bool isArabic;
  final String emptyText;

  @override
  Widget build(BuildContext context) {
    if (icons.isEmpty) return Center(child: Text(emptyText));
    return GridView.builder(
      padding: const EdgeInsets.all(8),
      gridDelegate: SliverGridDelegateWithMaxCrossAxisExtent(
        maxCrossAxisExtent: 116,
        mainAxisExtent: size + 60,
      ),
      itemCount: icons.length,
      itemBuilder: (context, index) {
        final icon = icons[index];
        return InkWell(
          borderRadius: BorderRadius.circular(12),
          onTap: () => _showDetails(context, icon),
          child: Padding(
            padding: const EdgeInsets.fromLTRB(4, 12, 4, 0),
            child: Column(
              children: [
                Icon(icon.icon, size: size),
                const SizedBox(height: 8),
                Text(
                  isArabic ? icon.title : icon.titleEn,
                  maxLines: 2,
                  textAlign: TextAlign.center,
                  overflow: TextOverflow.ellipsis,
                  style: Theme.of(context)
                      .textTheme
                      .labelSmall
                      ?.copyWith(height: 1.3),
                ),
              ],
            ),
          ),
        );
      },
    );
  }

  void _showDetails(BuildContext context, CatalogIcon icon) {
    final iconTheme = IconTheme.of(context);
    showModalBottomSheet<void>(
      context: context,
      showDragHandle: true,
      builder: (context) => SafeArea(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(24, 0, 24, 24),
          child: SizedBox(
            width: double.infinity,
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                IconTheme(
                  data: iconTheme,
                  child: Icon(icon.icon, size: 144),
                ),
                const SizedBox(height: 16),
                Text(icon.title, style: Theme.of(context).textTheme.titleLarge),
                Text(icon.titleEn),
                const SizedBox(height: 12),
                SelectableText(
                  icon.name,
                  textDirection: TextDirection.ltr,
                  style: const TextStyle(fontFamily: 'monospace'),
                ),
                const SizedBox(height: 8),
                TextButton.icon(
                  onPressed: () =>
                      Clipboard.setData(ClipboardData(text: icon.name)),
                  icon: const Icon(Icons.copy),
                  label: Text(isArabic ? 'نسخ الاسم' : 'Copy name'),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _SampleList extends StatelessWidget {
  const _SampleList({required this.translucentText});

  final String translucentText;

  @override
  Widget build(BuildContext context) {
    final color = IconTheme.of(context).color!;
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        for (final size in _sampleSizes) ...[
          Text('${size.round()}'),
          const SizedBox(height: 8),
          _SampleRow(size: size, color: color),
          const SizedBox(height: 12),
          Text('${size.round()} · $translucentText'),
          const SizedBox(height: 8),
          _SampleRow(size: size, color: color.withAlpha(97)),
          const Divider(height: 32),
        ],
      ],
    );
  }
}

class _SampleRow extends StatelessWidget {
  const _SampleRow({required this.size, required this.color});

  final double size;
  final Color color;

  @override
  Widget build(BuildContext context) => Wrap(
        spacing: 8,
        runSpacing: 8,
        children: [
          for (final icon in _sample) Icon(icon, size: size, color: color),
        ],
      );
}
