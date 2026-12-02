// Type-checked by `tsc -p test` (bundler resolution) and `tsc -p test/tsconfig.nodenext.json`; never run.
import {type IconProps, Mosque} from '@islamicons/vue'
import MosqueFile from '@islamicons/vue/icons/mosque'

export const _guide = (
    <Mosque
        size={32}
        color="#1f6b55"
        strokeWidth={1.4}
        absoluteStrokeWidth
        class="text-amber-700"
        aria-label="مسجد"
        data-icon="mosque"
        onClick={() => {}}
    />
)
export const _template_style = <MosqueFile size="2rem" stroke-width={2} />
export const _shared: IconProps = {size: 24, onClick: () => {}}

// @ts-expect-error strokeWidth is a number or a string
export const _wrong_type = <Mosque strokeWidth={{}} />

// @ts-expect-error no such prop
export const _unknown = <Mosque thickness={2} />
