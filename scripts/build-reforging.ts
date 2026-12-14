/**
 * Extracts the Conquerors of Wraeclast reforging data (materials and the
 * Bloodvial modifier pools) from the RePoE snapshot for /poe2/reforging.
 *
 * Run with: npm run data:reforging (after `npm run data:refresh`)
 */
import fs from 'node:fs';
import path from 'node:path';
import { cleanModText } from '../src/lib/data/format';
import { classLabel } from '../src/lib/data/itemClasses';
import {
  BLOODLINES,
  type BloodvialMod,
  type ReforgeMaterial,
  type ReforgingSnapshot,
} from '../src/lib/poe2/reforging/types';
import { baseItemsFile, modsFile } from './lib/repoe-schema';

const DIR = path.join(process.cwd(), 'data', 'snapshot');
const read = (file: string): unknown =>
  JSON.parse(fs.readFileSync(path.join(DIR, file), 'utf8'));

const MATERIAL_ID = /\/(ConquerorsReforge\w+)$/;
/** Quest copy of Crimson Copper. */
const DUPLICATE = /Quest$/;

/** One line of text; a new sentence on its own line is a second effect. */
const plain = (text: string) =>
  cleanModText(text)
    .replace(/\s*\n\s*(?=[A-Z])/g, '; ')
    .replace(/\s+/g, ' ')
    .trim();

/** Spawn tags whose name differs from the item type players know. */
const TAG_LABELS: Record<string, string> = {
  body_armour: 'Body Armour',
  scepter: 'Sceptre',
  trap: classLabel('TrapTool'),
  warstaff: classLabel('Warstaff'),
};

/** A tag like "str_dex_armour" means armour with that mix of defences. */
const DEFENCES = { str: 'Armour', dex: 'Evasion', int: 'Energy Shield' };

function itemTypes(tags: string[]): string[] {
  const mixed = tags.filter(t => /^(str|dex|int)_.*armour$/.test(t));
  const out = tags
    .filter(t => !mixed.includes(t))
    .map(t => TAG_LABELS[t] ?? t[0].toUpperCase() + t.slice(1));
  // The pools list every mix that contains one defence, so name that one.
  for (const [attr, defence] of Object.entries(DEFENCES)) {
    if (mixed.length && mixed.every(t => t.split('_').includes(attr))) {
      out.push(`Armour pieces with ${defence}`);
      return out;
    }
  }
  if (mixed.length) throw new Error(`Unexpected armour tags: ${mixed}`);
  return out;
}

const meta = read('_meta.json') as { gameVersion: string };

const materials: ReforgeMaterial[] = [];
for (const [key, item] of Object.entries(
  baseItemsFile.parse(read('base_items.json'))
)) {
  const id = key.match(MATERIAL_ID)?.[1];
  if (!id || DUPLICATE.test(id) || item.release_state !== 'released') continue;
  const text: unknown = item.properties?.description;
  materials.push({
    id,
    name: item.name,
    effect: typeof text === 'string' ? plain(text) : '',
  });
}

const bloodvialMods: BloodvialMod[] = [];
let skipped = 0;
for (const mod of Object.values(modsFile.parse(read('mods.json')))) {
  if (mod.domain !== 'conquerors') continue;
  const tags = (mod.spawn_weights ?? [])
    .filter(w => w.weight > 0)
    .map(w => w.tag);
  if (!tags.length) continue; // cannot roll
  const text = plain(mod.text ?? '');
  // The export could not resolve a couple of texts; don't show raw markup.
  if (!text || /[<&]/.test(text)) {
    skipped++;
    continue;
  }
  bloodvialMods.push({
    text,
    level: mod.required_level ?? 1,
    bloodlines: BLOODLINES.filter(b =>
      mod.implicit_tags?.includes(`conquerors_${b}_mod`)
    ),
    items: itemTypes(tags),
  });
}

const snapshot: ReforgingSnapshot = {
  gameVersion: meta.gameVersion,
  materials,
  bloodvialMods,
};
fs.writeFileSync(
  path.join(DIR, 'poe2-reforging.json'),
  `${JSON.stringify(snapshot, null, 2)}\n`
);
console.log(
  `Done. ${materials.length} materials, ${bloodvialMods.length} Bloodvial mods (${skipped} without readable text skipped)`
);
