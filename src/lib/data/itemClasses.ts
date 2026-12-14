/**
 * Item class ids as the game export names them, grouped the way essences,
 * alloys and bones refer to them. Client-safe and used by the data scripts.
 */

/** 1.0 split the old "Shield" class into tower, targe and crest shields. */
export const SHIELD_CLASSES: ReadonlySet<string> = new Set([
  'TowerShield',
  'Targe',
  'CrestShield',
  'Buckler',
]);

export const ARMOUR_PIECE_CLASSES: ReadonlySet<string> = new Set([
  'Body Armour',
  'Helmet',
  'Gloves',
  'Boots',
]);

/** Equippable gear shown in the base browser; every other class is hidden. */
const CRAFTABLE_CLASSES: ReadonlySet<string> = new Set([
  'One Hand Mace',
  'Two Hand Mace',
  'One Hand Sword',
  'Two Hand Sword',
  'One Hand Axe',
  'Two Hand Axe',
  'Dagger',
  'Claw',
  'Bow',
  'Crossbow',
  'Wand',
  'Sceptre',
  'Staff',
  'Warstaff',
  'Spear',
  'Flail',
  'Talisman',
  'TrapTool',
  ...ARMOUR_PIECE_CLASSES,
  ...SHIELD_CLASSES,
  'Focus',
  'Ring',
  'Amulet',
  'Belt',
  'Quiver',
]);

/** In-game names where the export's class id reads differently. */
const CLASS_LABELS: Record<string, string> = {
  TowerShield: 'Tower Shield',
  CrestShield: 'Crest Shield',
  TrapTool: 'Trap',
  Warstaff: 'Quarterstaff',
};

export function classLabel(itemClass: string): string {
  return CLASS_LABELS[itemClass] ?? itemClass;
}

/**
 * Released, equippable gear. Skips the unfinished "[DNT] …" items the
 * developers left in the data files.
 */
export function isCraftableBase(base: {
  name: string;
  item_class: string;
  release_state?: string;
}): boolean {
  return (
    CRAFTABLE_CLASSES.has(base.item_class) &&
    (base.release_state ?? 'released') === 'released' &&
    !/^\[DNT/i.test(base.name)
  );
}
