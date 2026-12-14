/**
 * Downloads the full PoE2 crafting-material catalog from poe2scout into
 * data/snapshot/materials.json.
 *
 * Run with: npm run data:materials
 *
 * poe2scout exposes structured per-item metadata (effect text, descriptions,
 * stack sizes, icons) that the repoe export lacks. We snapshot every relevant
 * currency category so the Materials page works offline; live prices are still
 * fetched separately at request time.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { cleanModText } from '../src/lib/data/format';
import { MATERIAL_CATEGORIES } from '../src/lib/materials/categories';
import { ESSENCES_URL, parseEssencePage } from './lib/poe2db-essences';
import { augmentsFile, baseItemsFile } from './lib/repoe-schema';

const BASE_URL = 'https://api.poe2scout.com/poe2';
const USER_AGENT = 'exilewise/0.1 (+https://exilewise.com)';

const SNAPSHOT_DIR = path.join(process.cwd(), 'data', 'snapshot');
const PER_PAGE = 200;

interface SourceMaterial {
  apiId: string;
  name: string;
  category: string;
  label: string;
  effect: string[];
  description: string | null;
  iconUrl: string | null;
  stackSize: number | null;
  maxStackSize: number | null;
}

/** poe2scout API shapes, limited to the fields this script reads. */
interface ApiLeague {
  Value: string;
  IsCurrent?: boolean;
}

interface ApiCurrencyPage {
  Pages?: number;
  Items?: {
    ApiId: string;
    Text?: string;
    CategoryApiId?: string;
    IconUrl?: string;
    ItemMetadata?: {
      name?: string;
      effect?: unknown;
      description?: string;
      icon?: string;
      stack_size?: unknown;
      max_stack_size?: unknown;
    };
  }[];
}

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url, {
    headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return (await res.json()) as T;
}

async function getCurrentLeague(): Promise<string> {
  const leagues = await fetchJson<ApiLeague[]>(`${BASE_URL}/Leagues`);
  const sc = leagues.find(
    l => l.IsCurrent && !String(l.Value).startsWith('HC')
  );
  if (sc) return sc.Value;
  const cur = leagues.find(l => l.IsCurrent);
  // Fall back to the first listed league when none is flagged current.
  return cur?.Value ?? leagues[0]?.Value ?? 'Standard';
}

async function fetchCategory(
  league: string,
  cat: { apiId: string; label: string }
): Promise<SourceMaterial[]> {
  const out: SourceMaterial[] = [];
  const base = `${BASE_URL}/Leagues/${encodeURIComponent(
    league
  )}/Currencies/ByCategory?Category=${encodeURIComponent(
    cat.apiId
  )}&PerPage=${PER_PAGE}`;

  let page = 1;
  let pages = 1;
  do {
    const data = await fetchJson<ApiCurrencyPage>(`${base}&Page=${page}`);
    pages = data.Pages ?? 1;
    for (const i of data.Items ?? []) {
      const meta = i.ItemMetadata ?? {};
      out.push({
        apiId: i.ApiId,
        name: i.Text ?? meta.name ?? i.ApiId,
        category: i.CategoryApiId ?? cat.apiId,
        label: cat.label,
        effect: Array.isArray(meta.effect) ? (meta.effect as string[]) : [],
        description: meta.description ?? null,
        iconUrl: i.IconUrl ?? meta.icon ?? null,
        stackSize: typeof meta.stack_size === 'number' ? meta.stack_size : null,
        maxStackSize:
          typeof meta.max_stack_size === 'number' ? meta.max_stack_size : null,
      });
    }
    page += 1;
  } while (page <= pages);

  return out;
}

/**
 * Lines poe2scout still shows with pre-1.0 values, by apiId. Remove an entry
 * once poe2scout catches up (the script stops when its `from` is gone).
 */
const EFFECT_FIXES: Record<string, { from: string; to: string }> = {
  // 1.0 patch notes; the export's AlloyAccuracyCritChanceHybrid1 agrees.
  'celestial-alloy': {
    from: '(5-8)% increased Attack Speed',
    to: '(5-8)% increased Critical Hit Chance',
  },
};

async function readExport(file: string): Promise<unknown> {
  return JSON.parse(await fs.readFile(path.join(SNAPSHOT_DIR, file), 'utf8'));
}

const gameText = (text: string) =>
  cleanModText(text).replace(/\s+/g, ' ').trim();

/** Effect text by item name, from the game export (`npm run data:refresh`). */
interface GameTexts {
  descriptions: Map<string, string>;
  /** Runes, soul cores and idols: one line per item type. */
  augments: Map<string, string[]>;
}

async function loadGameTexts(): Promise<GameTexts> {
  const items = baseItemsFile.parse(await readExport('base_items.json'));
  const augmentData = augmentsFile.parse(await readExport('augments.json'));
  const descriptions = new Map<string, string>();
  const augments = new Map<string, string[]>();
  for (const [id, item] of Object.entries(items)) {
    if (item.release_state !== 'released') continue;
    const text: unknown = item.properties?.description;
    if (typeof text === 'string' && !descriptions.has(item.name)) {
      descriptions.set(item.name, gameText(text));
    }
    const lines = Object.entries(augmentData[id]?.categories ?? {})
      .filter(([, c]) => c.stat_text?.length)
      .map(([type, c]) => {
        // A string is the in-game label ("Wand or Staff"); a list is one class.
        const label = typeof c.target === 'string' ? gameText(c.target) : type;
        return `${label}: ${c.stat_text!.map(gameText).join('; ')}`;
      });
    if (lines.length && !augments.has(item.name)) {
      augments.set(item.name, lines);
    }
  }
  return { descriptions, augments };
}

/**
 * Materials whose effect 1.0 changed while poe2scout still shows the old
 * wording: their first line comes from the game export instead. Only these,
 * because for other items poe2scout's text is the fuller one.
 */
const GAME_TEXT = new Set([
  'fracturing-orb',
  'blazing-flux',
  'chilling-flux',
  'crackling-flux',
  'void-flux',
  'omen-of-dextral-crystallisation',
  'omen-of-sinistral-crystallisation',
  'potent-liquid-contempt',
  'ancient-potent-liquid-contempt',
]);

async function essenceEffects(): Promise<Map<string, string[]>> {
  const res = await fetch(ESSENCES_URL, {
    headers: { 'User-Agent': USER_AGENT },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${ESSENCES_URL}`);
  return parseEssencePage(await res.text());
}

function currentEffect(
  m: SourceMaterial,
  game: GameTexts,
  essences: Map<string, string[]>
): string[] {
  if (m.category === 'essences') {
    const lines = essences.get(m.name);
    if (!lines) throw new Error(`No poe2db entry for ${m.name}`);
    return lines;
  }
  const augment = game.augments.get(m.name);
  if (augment) return augment;
  const effect = [...m.effect];
  if (GAME_TEXT.has(m.apiId)) {
    const text = game.descriptions.get(m.name);
    if (!text) throw new Error(`No game text for ${m.name}`);
    effect[0] = text;
  }
  const fix = EFFECT_FIXES[m.apiId];
  if (!fix) return effect;
  if (!effect.includes(fix.from)) {
    throw new Error(`Outdated EFFECT_FIXES entry: ${m.apiId}`);
  }
  return effect.map(line => (line === fix.from ? fix.to : line));
}

async function main() {
  await fs.mkdir(SNAPSHOT_DIR, { recursive: true });
  console.log('Refreshing PoE2 materials from poe2scout...');
  const league = await getCurrentLeague();
  console.log(`  league: ${league}`);

  const all: SourceMaterial[] = [];
  for (const cat of MATERIAL_CATEGORIES) {
    const items = await fetchCategory(league, cat);
    if (items.length === 0) {
      throw new Error(`poe2scout returned no items for "${cat.apiId}"`);
    }
    all.push(...items);
    console.log(`  ${cat.apiId}: ${items.length}`);
  }

  // De-duplicate by apiId (some items can appear under multiple queries).
  const byId = new Map<string, SourceMaterial>();
  for (const m of all) if (!byId.has(m.apiId)) byId.set(m.apiId, m);
  const game = await loadGameTexts();
  const essences = await essenceEffects();
  const materials = [...byId.values()]
    .map(m => ({ ...m, effect: currentEffect(m, game, essences) }))
    .sort((a, b) => a.name.localeCompare(b.name));

  const payload = {
    source: 'https://poe2scout.com',
    league,
    fetchedAt: new Date().toISOString(),
    count: materials.length,
    materials,
  };
  const outPath = path.join(SNAPSHOT_DIR, 'materials.json');
  await fs.writeFile(outPath, JSON.stringify(payload, null, 2), 'utf8');
  console.log(`Done. ${materials.length} materials -> ${outPath}`);
}

main().catch(err => {
  console.error('\nFailed to refresh materials:', err);
  process.exit(1);
});
