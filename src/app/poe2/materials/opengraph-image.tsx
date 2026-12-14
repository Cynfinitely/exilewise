import { OG_SIZE, renderOgImage } from '@/lib/seo/ogImage';
import { seoPage } from '@/lib/seo/pages';

export const alt = seoPage('/poe2/materials').ogImageAlt;
export const size = OG_SIZE;
export const contentType = 'image/png';

export default function Image() {
  return renderOgImage({
    eyebrow: 'Path of Exile 2 · Materials',
    title: 'Crafting materials and prices',
    subtitle:
      'Currency, essences, runes, omens and alloys: what each one does and what it costs today.',
  });
}
