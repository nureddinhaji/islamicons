# @islamicons/react

[العربية](#العربية) | [English](#english)

<div dir="rtl">

## العربية

أيقونات مكتبة الأيقونات الإسلامية مكوّناتٍ لـ React: لكل أيقونة مكوّن يحمل اسمها بصيغة PascalCase، فـ&#x2066;`prayer-beads`&#x2069; تصير
&#x2066;`PrayerBeads`&#x2069;، ولا يدخل في مشروعك إلا ما تستورده.

### التثبيت

<div dir="ltr">

```sh
pnpm add @islamicons/react
```

</div>

### الاستعمال

<div dir="ltr">

```jsx
import {Mosque, Kaaba, Quran} from '@islamicons/react'

export function Toolbar() {
    return (
        <nav>
            <Mosque />
            <Kaaba size={32} color="#1f6b55" />
            <Quran strokeWidth={1.4} className="text-amber-700" />
        </nav>
    )
}
```

</div>

ويمكنك أن تستورد كل أيقونة من ملفها، فيسرع خادم التطوير حين تكثر الأيقونات في مشروعك:

<div dir="ltr">

```js
import Mosque from '@islamicons/react/icons/mosque'
```

</div>

### الخصائص

| الخاصية                               | الافتراضي                      | الوصف                                                                                                                                                               |
| ------------------------------------- | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| &#x2066;`size`&#x2069;                | &#x2066;`24`&#x2069;           | العرض والارتفاع، رقماً بالبكسل أو أي قيمة CSS.                                                                                                                      |
| &#x2066;`color`&#x2069;               | &#x2066;`currentColor`&#x2069; | لون الخط والأجزاء المصمتة.                                                                                                                                          |
| &#x2066;`strokeWidth`&#x2069;         | &#x2066;`1.5`&#x2069;          | سُمك الخط بالبكسل حين يكون حجم الأيقونة ٢٤. يُكبَّر الرسم أو يُصغَّر قليلاً على قدر الخط، فيبقى على بُعد وحدة من حدود اللوحة.                                       |
| &#x2066;`absoluteStrokeWidth`&#x2069; | &#x2066;`false`&#x2069;        | يُبقي سُمك الخط بالبكسل ثابتاً مهما كبرت الأيقونة أو صغرت. يحتاج قيمة رقمية لـ&#x2066;`size`&#x2069;.                                                               |
| &#x2066;`className`&#x2069;           |                                | فئات CSS تُضاف إلى عنصر &#x2066;`svg`&#x2069;.                                                                                                                      |
| &#x2066;`...`&#x2069;                 |                                | بقية الخصائص تمرّ إلى عنصر &#x2066;`svg`&#x2069; كما هي، مثل &#x2066;`aria-label`&#x2069; و&#x2066;`role`&#x2069; و&#x2066;`data-*`&#x2069; و&#x2066;`ref`&#x2069;. |

- **إمكانية الوصول:** الأيقونة مخفية عن قارئ الشاشة افتراضياً (&#x2066;`aria-hidden="true"`&#x2069;)، لأن النص بجوارها يقول معناها في
  الغالب. فإن أعطيتها &#x2066;`aria-label`&#x2069; أو &#x2066;`title`&#x2069; صارت &#x2066;`role="img"`&#x2069; يقرؤها قارئ الشاشة.
- **فئة مشتركة:** على كل أيقونة الفئتان &#x2066;`islamicon`&#x2069; و&#x2066;`islamicon-<name>`&#x2069;، فتنسّق الأيقونات كلها من CSS بقاعدة واحدة.
- **مكوّنات الخادم:** لا تستعمل المكوّنات أي hook، فتعمل في React Server Components دون &#x2066;`"use client"`&#x2069;.
- **&#x2066;`ref`&#x2069;:** يصل إلى عنصر &#x2066;`svg`&#x2069; في React 19. أما React 18 فلا يمرّره إلى المكوّن.
- **الحافة:** يترك الرسم هامشاً داخل لوحته بأي سُمك، فلا يقصّ المتصفح حافته في الأحجام المعتادة، حتى الكسرية منها وعند تكبير الصفحة.

**للوكلاء البرمجيين:** في الحزمة ملف &#x2066;`icons.md`&#x2069;، وهو فهرس فيه اسم كل أيقونة وعنواناها العربي والإنجليزي، فيأخذ منه الوكيل الاسم
الصحيح بدل أن يخمّنه. وتجد الفهرس نفسه مع طريقة الاستعمال في [islamicons.org/llms.txt](https://islamicons.org/llms.txt).

دليل الاستخدام كاملاً: [islamicons.org/guide](https://islamicons.org/guide).

### الرخصة

رخصة &#x2066;MIT&#x2069;، وحقوق النشر &#x2066;© 2026 Nureddin Haji&#x2069;. انظر الملف &#x2066;`LICENSE`&#x2069;.

</div>

## English

The Islamicons icons as React components: one component per icon, named after it in PascalCase (`prayer-beads`
becomes `PrayerBeads`). Only what you import reaches your app.

### Install

```sh
pnpm add @islamicons/react
```

### Usage

```jsx
import {Mosque, Kaaba, Quran} from '@islamicons/react'

export function Toolbar() {
    return (
        <nav>
            <Mosque />
            <Kaaba size={32} color="#1f6b55" />
            <Quran strokeWidth={1.4} className="text-amber-700" />
        </nav>
    )
}
```

Each icon can also be imported from its own file, which keeps the dev server fast when a project uses many icons:

```js
import Mosque from '@islamicons/react/icons/mosque'
```

### Props

| Prop                  | Default        | Description                                                                                                 |
| --------------------- | -------------- | ----------------------------------------------------------------------------------------------------------- |
| `size`                | `24`           | Width and height: a number of pixels or any CSS length.                                                     |
| `color`               | `currentColor` | Colour of the strokes and the solid parts.                                                                  |
| `strokeWidth`         | `1.5`          | Stroke width in pixels at size 24. The drawing grows or shrinks slightly with it, keeping a unit of margin. |
| `absoluteStrokeWidth` | `false`        | Keeps the stroke the same number of pixels at any size. Needs a numeric `size`.                             |
| `className`           |                | CSS classes added to the `svg` element.                                                                     |
| `...`                 |                | Every other prop reaches the `svg` element as is, such as `aria-label`, `role`, `data-*` and `ref`.         |

- **Accessibility:** icons are hidden from screen readers by default (`aria-hidden="true"`), because the text beside
  them usually says what they mean. Give one an `aria-label` or a `title` and it becomes `role="img"`, which screen
  readers announce.
- **A shared class:** every icon carries `islamicon` and `islamicon-<name>`, so one CSS rule can style them all.
- **Server Components:** the components use no hooks, so they render in React Server Components without
  `"use client"`.
- **`ref`:** reaches the `svg` element on React 19. React 18 does not pass it to the component.
- **Edge:** at any stroke the drawing keeps a margin inside its box, so browsers do not shave its edge at the usual
  sizes, fractional ones and page zoom included.

**For coding agents:** the package holds `icons.md`, an index of every icon's name with its Arabic and English titles, so
an agent takes the right name instead of guessing it. The same index, with usage, is at
[islamicons.org/llms.txt](https://islamicons.org/llms.txt).

The full guide: [islamicons.org/en/guide](https://islamicons.org/en/guide).

### License

MIT, © 2026 Nureddin Haji. See `LICENSE`.
