import { OG_SIZE, renderOgImage } from '@/lib/seo/ogImage';
import { seoPage } from '@/lib/seo/pages';

export const alt = seoPage('/poe2/reforging').ogImageAlt;
export const size = OG_SIZE;
export const contentType = 'image/png';

export default function Image() {
  return renderOgImage({
    eyebrow: 'PoE 2 · Conquerors of Wraeclast',
    title: 'Reforging and Bloodvials',
    subtitle:
      'Every Forgemark material, the items it works on and all the modifiers Bloodvials can add.',
  });
}
