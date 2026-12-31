import {variant_difference} from './icon-family.js'

// Both languages are written here: a later build step reads this in node, where no translation runs.
export const SITE = {
    ar: {
        name: 'مكتبة الأيقونات الإسلامية',
        // The label under the home-screen icon, where iOS cuts the full name short.
        short_name: 'أيقونات إسلامية',
        description:
            'أيقونات إسلامية مفتوحة المصدر ومجانية، مرسومة بعناية على شبكة ٢٤×٢٤ بخط واحد متّسق. انسخها SVG أو نزّلها بالحجم واللون الذي تريد.',
    },
    en: {
        name: 'Islamicons',
        short_name: 'Islamicons',
        description:
            'Free, open-source Islamic icons, carefully drawn on a 24×24 grid with one consistent line. Copy them as SVG or download them at the size and colour you want.',
    },
}

export const PAGES = {
    '/guide': {
        ar: {
            title: 'دليل الاستخدام',
            description:
                'كيف تستعمل مكتبة الأيقونات الإسلامية: النسخ والتنزيل، وحزم Svelte وReact وVue وFlutter، والتنسيق وإمكانية الوصول، ومعايير الرسم وإضافة أيقونة.',
        },
        en: {
            title: 'Guide',
            description:
                'How to use Islamicons: copying and downloading, the Svelte, React, Vue and Flutter packages, styling and accessibility, the drawing standard, and adding an icon.',
        },
    },
}

// Seo.svelte writes the same title in the browser.
export const page_title = (title, language) => (title ? `${title} | ${SITE[language].name}` : SITE[language].name)

// Takes names already in `language`: the build and the app hold differently shaped icon records.
export function icon_page_meta(name, category_title, language, about = '', base_title = '') {
    const difference = base_title ? variant_difference(name, base_title) : ''
    return language === 'ar'
        ? {
              title: `أيقونة ${name} بصيغة SVG`,
              description:
                  about ||
                  `${base_title ? `نسخة من أيقونة «${base_title}» (${difference})` : `أيقونة «${name}» من تصنيف ${category_title}`}، مجانية ومفتوحة المصدر: انسخها SVG أو نزّلها PNG، أو استعملها في React وSvelte وVue وFlutter.`,
          }
        : {
              title: `${name} icon, free SVG`,
              description:
                  about ||
                  `${base_title ? `A version of the ${base_title} icon (${difference})` : `The ${name} icon from ${category_title}`}, free and open source. Copy the SVG, download a PNG, or use it in React, Svelte, Vue and Flutter.`,
          }
}

export const NOT_FOUND = {
    ar: {title: 'الصفحة غير موجودة'},
    en: {title: 'Page not found'},
}
