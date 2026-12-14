import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { boneForClass } from '../src/lib/craft/data/bones';
import { labelAppliesToClass } from '../src/lib/craft/data/essences';
import { FALLBACK_LEAGUES } from '../src/lib/games/leagues';
import { classLabel, isCraftableBase } from '../src/lib/data/itemClasses';
import { getEssences, getMaterials } from '../src/lib/materials/source';
import { normalizeStat } from '../src/lib/data/format';
import type { ReforgingSnapshot } from '../src/lib/poe2/reforging/types';
import { BLOODVIALS, FORGEMARK_ROWS } from '../src/lib/poe2/reforging/content';
import { parseEssencePage } from '../scripts/lib/poe2db-essences';

/** Guards for the PoE 2 1.0 data: what changed in the game export and how we read it. */

interface RawBase {
  name: string;
  item_class: string;
  release_state?: string;
}
const read = <T>(file: string): T =>
  JSON.parse(readFileSync(`data/snapshot/${file}`, 'utf8')) as T;

const craftable = Object.values(
  read<Record<string, RawBase>>('base_items.json')
).filter(isCraftableBase);

test('the snapshot is from 1.0 or later', () => {
  const { gameVersion } = read<{ gameVersion: string }>('_meta.json');
  assert.ok(Number(gameVersion.split('.')[0]) >= 1, gameVersion);
});

test('every gear class has bases, including the split shields and traps', () => {
  const classes = new Set(craftable.map(b => b.item_class));
  for (const c of [
    'TowerShield',
    'Targe',
    'CrestShield',
    'Buckler',
    'TrapTool',
    'Talisman',
    'Two Hand Sword',
    'Dagger',
  ])
    assert.ok(classes.has(c), `no craftable ${c}`);
  assert.equal(classLabel('CrestShield'), 'Crest Shield');
});

test('unfinished [DNT] items are never craftable', () => {
  assert.deepEqual(
    craftable.filter(b => b.name.includes('DNT')),
    []
  );
});

test('essence and bone rules cover the new shield classes', () => {
  for (const c of ['TowerShield', 'Targe', 'CrestShield', 'Buckler']) {
    assert.ok(labelAppliesToClass('Shield', c), c);
    assert.ok(labelAppliesToClass('Armour or Belt', c), c);
    assert.equal(boneForClass(c), 'ancient-rib');
  }
  assert.ok(labelAppliesToClass('Quarterstaff', 'Warstaff'));
  assert.ok(!labelAppliesToClass('Shield', 'Focus'));
});

test('materials carry the alloys and the 1.0 effect text', () => {
  const byId = new Map(getMaterials().map(m => [m.apiId, m]));
  const alloys = [...byId.keys()].filter(id => id.endsWith('-alloy'));
  assert.equal(alloys.length, 13);
  for (const id of alloys)
    assert.equal(byId.get(id)?.label, 'Verisium & Alloys');
  const text = (id: string) => byId.get(id)?.effect.join(' ') ?? '';
  for (const id of ['blazing', 'chilling', 'crackling', 'void'])
    assert.match(text(`${id}-flux`), /Transforms a random/);
  assert.match(text('fracturing-orb'), /4 Fracturable modifiers/);
  assert.match(text('celestial-alloy'), /Critical Hit Chance/);
  assert.doesNotMatch(text('celestial-alloy'), /Attack Speed/);
});

test('runes and essences carry 1.0 values', () => {
  const byId = new Map(getMaterials().map(m => [m.apiId, m.effect.join(' ')]));
  assert.match(byId.get('body-rune') ?? '', /Leeches 6% of Physical Damage/);
  assert.match(byId.get('essence-of-sorcery') ?? '', /% more Spell Damage/);
});

test('essence lines describe modifiers that exist in the game data', () => {
  const mods =
    read<Record<string, { domain: string; text?: string | null }>>('mods.json');
  const known = new Set(
    Object.values(mods)
      .filter(m => m.domain === 'item')
      .map(m => normalizeStat(m.text))
  );
  // Not plain modifiers: attribute choice, notable and Abyss mark.
  const special = /Strength, Dexterity or Intelligence|Allocates|Mark of/;
  const unknown = getEssences().flatMap(e =>
    e.effect
      .filter(line => line.includes(':') && !special.test(line))
      .filter(line => !known.has(normalizeStat(line.split(':')[1])))
      .map(line => `${e.name}: ${line}`)
  );
  assert.deepEqual(unknown, []);
});

test('every class named by an essence is understood', () => {
  const classes = [...new Set(craftable.map(b => b.item_class))];
  const labels = getEssences().flatMap(e =>
    e.effect.filter(l => l.includes(':')).map(l => l.split(':')[0])
  );
  const tokens = new Set(labels.flatMap(l => l.split(/, | or /)));
  for (const t of tokens)
    assert.ok(
      classes.some(c => labelAppliesToClass(t, c)),
      `label "${t}"`
    );
});

test('the poe2db essence page parser reads names and lines', () => {
  const card = (body: string) =>
    `<div class="flex-shrink-0"></div><div class="flex-grow-1 ms-2">${body}</div>`;
  const html =
    card('<a href="x"><img />Orb of Chance</a>') +
    card(
      '<a href="y"><img />Essence of Ice</a><div><div class="explicitMod">' +
        'Upgrades a <span>Magic</span> item</div><div class="explicitMod">' +
        "<span>Ring</span>: +<span>(1<span class='ndash'>—</span>2)</span>% to Cold</div></div>"
    );
  assert.deepEqual(
    [...parseEssencePage(html)],
    [['Essence of Ice', ['Upgrades a Magic item', 'Ring: +(1-2)% to Cold']]]
  );
});

test('the reforging snapshot matches what the page says about it', () => {
  const snap = read<ReforgingSnapshot>('poe2-reforging.json');
  const { gameVersion } = read<{ gameVersion: string }>('_meta.json');
  assert.equal(snap.gameVersion, gameVersion, 'run npm run data:reforging');
  const ids = new Set(snap.materials.map(m => m.id));
  for (const r of FORGEMARK_ROWS)
    for (const tier of ['Low', '', 'High', 'ModTier'])
      assert.ok(ids.has(r.id + tier), r.id + tier);
  assert.equal(snap.materials.length, 18);

  const items = (b: string) =>
    new Set(
      snap.bloodvialMods
        .filter(m => m.bloodlines.some(x => x === b))
        .flatMap(m => m.items)
    );
  for (const v of BLOODVIALS) {
    assert.ok(ids.has(v.id), v.id);
    assert.ok(items(v.bloodline).size > 0, v.bloodline);
  }
  assert.ok(!items('karui').has('Quiver'));
  assert.ok(!items('ezomyte').has('Belt'));
  assert.deepEqual([...items('maraketh')].sort(), ['Amulet', 'Ring']);
  assert.deepEqual([...items('vampire')].sort(), ['Amulet', 'Belt']);
  for (const m of snap.bloodvialMods) {
    assert.ok(m.bloodlines.length > 0, m.text);
    assert.equal(m.level, 65);
  }
});

test('the offline league list names the 1.0 league', () => {
  assert.equal(FALLBACK_LEAGUES.poe2[0].id, 'Conquerors of Wraeclast');
});

const hasDb = existsSync('data/poe2.db') || !!process.env.LIBSQL_URL;

test(
  'spell skill levels on wands are prefixes since 1.0',
  { skip: !hasDb && 'no data/poe2.db' },
  async () => {
    const { searchBases, getModPool } = await import('../src/lib/data/queries');
    const [wand] = await searchBases({ itemClass: 'Wand', limit: 1 });
    const pool = await getModPool(wand.id, 82);
    assert.ok(pool);
    const levels = (mods: typeof pool.prefixes) =>
      mods.filter(m => /to Level of all .*Spell/.test(m.text ?? '')).length;
    assert.ok(levels(pool.prefixes) > 0);
    assert.equal(levels(pool.suffixes), 0);
  }
);
