/**
 * Reads essence effect lines from poe2db's essence overview. poe2scout (our
 * material source) keeps showing pre-patch essence values for a while, and
 * the RePoE export does not say which modifiers an essence grants.
 */
export const ESSENCES_URL = 'https://poe2db.tw/us/Essence';

const ENTITIES: Record<string, string> = {
  '&amp;': '&',
  '&quot;': '"',
  '&#39;': "'",
  '&#039;': "'",
  '&nbsp;': ' ',
};

function plainText(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&(?:amp|quot|nbsp|#0?39);/g, e => ENTITIES[e] ?? e)
    .replace(/[—–]/g, '-')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Essence name -> effect lines ("Ring: +(30-39) to maximum Life"). */
export function parseEssencePage(html: string): Map<string, string[]> {
  const out = new Map<string, string[]>();
  // One card per essence: an icon link, then a text link followed by its lines.
  for (const card of html.split('<div class="flex-grow-1 ms-2">').slice(1)) {
    const name = plainText(card.match(/<a [^>]*>(.*?)<\/a>/s)?.[1] ?? '');
    if (!/\bEssence of\b/.test(name) || out.has(name)) continue;
    const lines = [
      ...card.matchAll(/<div class="explicitMod">(.*?)<\/div>/gs),
    ].map(m => plainText(m[1]));
    if (lines.length) out.set(name, lines);
  }
  return out;
}
