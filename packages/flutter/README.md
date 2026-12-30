# islamicons

[العربية](#arabic) | [English](#english)

<div dir="rtl" id="arabic">

## العربية

أيقونات مكتبة الأيقونات الإسلامية لتطبيقات Flutter: لكل أيقونة ثابت يحمل اسمها بصيغة camelCase، فـ<span dir="ltr">`prayer-beads`</span> تصير
<span dir="ltr">`prayerBeads`</span>، وتعمل مع <span dir="ltr">`Icon`</span> كأي أيقونة أخرى. خط واحد متغيّر السُّمك، بلا اعتماد على حزم أخرى.

### التثبيت

<div dir="ltr">

```sh
flutter pub add islamicons
```

</div>

تعمل الحزمة على Flutter 3.10 وما بعده.

### الاستعمال

<div dir="ltr">

```dart
import 'package:flutter/widgets.dart';
import 'package:islamicons/islamicons.dart';

const Icon(Islamicons.mosque)
const Icon(Islamicons.kaaba, size: 32, color: Color(0xFF1F6B55))
const Icon(Islamicons.quran, weight: 300)
```

</div>

تأخذ الأيقونة لونها وحجمها وسُمكها من سمة التطبيق إن لم تكتبها. وهذا سُمك واحد للتطبيق كله:

<div dir="ltr">

```dart
MaterialApp(
  builder: (context, child) => IconTheme.merge(
    data: const IconThemeData(weight: 300),
    child: child!,
  ),
)
```

</div>

ولا تكتب السُّمك وحده في <span dir="ltr">`ThemeData(iconTheme: ...)`</span>، فذلك يُسقط لون الأيقونات الافتراضي، فتصير سوداء في السمة الداكنة.

### السُّمك

السُّمك هو <span dir="ltr">`weight`</span> في <span dir="ltr">`Icon`</span>، من 200 إلى 800. ويقابل خاصية السُّمك في حزم الويب هكذا:

| السُّمك في حزم الويب            | 1   | 1.25 | 1.5 (الافتراضي) | 2   | 2.5 |
| ------------------------------- | --- | ---- | --------------- | --- | --- |
| <span dir="ltr">`weight`</span> | 200 | 300  | 400             | 600 | 800 |

والمعادلة لأي قيمة بينها: <span dir="ltr">`weight = (stroke - 0.5) * 400`</span>. يُكبَّر الرسم أو يُصغَّر قليلاً على قدر الخط، فيبقى على بُعد وحدة من حدود
اللوحة.

### إمكانية الوصول والاتجاه

- **الوصف الصوتي:** الأيقونة صامتة لقارئ الشاشة ما لم تعطها وصفاً، لأن النص بجوارها يقول معناها في الغالب. فإن كانت وحدها فاكتب
  <span dir="ltr">`semanticLabel`</span>:

<div dir="ltr">

```dart
const Icon(Islamicons.qiblaCompass, semanticLabel: 'اتجاه القبلة')
```

</div>

- **الاتجاه:** لا تنعكس أي أيقونة في الصفحات التي تبدأ من اليمين، لأن فيها كتابة عربية واتجاهات لها معنى، كالطواف. وإن أردت عكس
  أيقونة بعينها فلفّها بـ<span dir="ltr">`Transform.flip(flipX: true)`</span>.

### حجم التطبيق

لا يدخل في نسخة الإصدار إلا ما تستعمله من الأيقونات، ويحذف Flutter الباقي من الخط وحده. وينتبه لأمرين:

- **إن أضفت الحزمة ولم تستعمل منها أي أيقونة** دخل الخط كاملاً في تطبيقك، نحو نصف ميغابايت. فاحذف الحزمة إن لم تعد تحتاجها.
- يعرف Flutter ما تستعمله من الثوابت المكتوبة في شيفرتك. فلا تُنشئ <span dir="ltr">`IconData`</span> برقم محسوب وقت التشغيل.

الدليل وكل الأيقونات مع البحث: [islamicons.org](https://islamicons.org).

### الرخصة

رخصة <span dir="ltr">MIT</span>، وحقوق النشر <span dir="ltr">© 2026 Nureddin Haji</span>. انظر الملف <span dir="ltr">`LICENSE`</span>.

</div>

## English

The Islamicons icons for Flutter: one constant per icon, named after it in camelCase (`prayer-beads` becomes
`prayerBeads`), for Flutter's own `Icon` widget. One font with a variable stroke, and no dependencies.

### Install

```sh
flutter pub add islamicons
```

The package works on Flutter 3.10 and later.

### Usage

```dart
import 'package:flutter/widgets.dart';
import 'package:islamicons/islamicons.dart';

const Icon(Islamicons.mosque)
const Icon(Islamicons.kaaba, size: 32, color: Color(0xFF1F6B55))
const Icon(Islamicons.quran, weight: 300)
```

An icon takes its colour, size and stroke from the app's theme when you leave them out. One stroke for the whole app:

```dart
MaterialApp(
  builder: (context, child) => IconTheme.merge(
    data: const IconThemeData(weight: 300),
    child: child!,
  ),
)
```

Do not put the weight alone in `ThemeData(iconTheme: ...)`: that drops the default icon colour, and icons turn black in a
dark theme.

### Stroke

The stroke is the `weight` of `Icon`, from 200 to 800. It matches the stroke width of the web packages like this:

| Stroke width in the web packages | 1   | 1.25 | 1.5 (default) | 2   | 2.5 |
| -------------------------------- | --- | ---- | ------------- | --- | --- |
| `weight`                         | 200 | 300  | 400           | 600 | 800 |

For any value between: `weight = (stroke - 0.5) * 400`. The drawing grows or shrinks slightly with the stroke, keeping a
unit of margin.

### Accessibility and direction

- **Screen readers:** an icon is silent unless you describe it, because the text beside it usually says what it means.
  Give an icon that stands alone a `semanticLabel`:

```dart
const Icon(Islamicons.qiblaCompass, semanticLabel: 'Qibla direction')
```

- **Direction:** no icon is mirrored in right-to-left pages, because the set holds Arabic writing and directions that
  carry meaning, such as tawaf. To mirror one yourself, wrap it in `Transform.flip(flipX: true)`.

### App size

Only the icons you use reach a release build: Flutter removes the rest from the font by itself. Two things to know:

- **If you add the package and use none of its icons**, the whole font enters your app, about half a megabyte. Remove
  the package when you no longer need it.
- Flutter finds the icons you use from the constants in your code, so do not make an `IconData` from a number worked out
  at run time.

The guide, and every icon with search: [islamicons.org](https://islamicons.org/en).

### License

MIT, © 2026 Nureddin Haji. See `LICENSE`.
