/** Which Bloodvial a modifier pool belongs to, named as in the game files. */
export const BLOODLINES = ['karui', 'ezomyte', 'maraketh', 'vampire'] as const;
export type Bloodline = (typeof BLOODLINES)[number];

export interface ReforgeMaterial {
  /** Item id suffix in the game files, e.g. "ConquerorsReforgeWeaponLow". */
  id: string;
  name: string;
  /** In-game effect text. */
  effect: string;
}

export interface BloodvialMod {
  text: string;
  level: number;
  bloodlines: Bloodline[];
  /** Item types it can land on, e.g. "Spear" or "Armour with Evasion". */
  items: string[];
}

/** data/snapshot/poe2-reforging.json, from `npm run data:reforging`. */
export interface ReforgingSnapshot {
  gameVersion: string;
  materials: ReforgeMaterial[];
  bloodvialMods: BloodvialMod[];
}
