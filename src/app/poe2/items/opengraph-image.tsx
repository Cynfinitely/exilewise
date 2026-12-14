import { OG_SIZE, renderOgImage } from '@/lib/seo/ogImage';
import { seoPage } from '@/lib/seo/pages';

export const alt = seoPage('/poe2/items').ogImageAlt;
export const size = OG_SIZE;
export const contentType = 'image/png';

export default function Image() {
  return renderOgImage({
    eyebrow: 'Path of Exile 2 · Items & mods',
    title: 'Every mod on every base',
    subtitle:
      'All prefixes and suffixes with tiers, values and item levels, updated for 1.0.',
  });
}
