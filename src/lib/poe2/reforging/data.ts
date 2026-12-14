import 'server-only';
import fs from 'node:fs';
import path from 'node:path';
import type { ReforgingSnapshot } from './types';

/** Date the guide text was last checked. Feeds the sitemap and JSON-LD. */
export const REFORGING_UPDATED = '2026-12-14';

let cache: ReforgingSnapshot | null = null;

/** data/snapshot/poe2-reforging.json, produced by `npm run data:reforging`. */
export function getReforgingSnapshot(): ReforgingSnapshot {
  cache ??= JSON.parse(
    fs.readFileSync(
      path.join(process.cwd(), 'data', 'snapshot', 'poe2-reforging.json'),
      'utf8'
    )
  ) as ReforgingSnapshot;
  return cache;
}
