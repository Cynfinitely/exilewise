import type { Bloodline } from './types';

/**
 * Hand-written part of the reforging page. Facts that are not in the game
 * files or patch notes come from PoExile's guide and are marked on the page.
 */

export const COMMUNITY_SOURCE = {
  name: 'PoExile’s reforging guide',
  url: 'https://poexile.com/factions/guide/reforging/',
};

/** Forgemark materials by item type: the id gets a Low/High/ModTier suffix. */
export const FORGEMARK_ROWS = [
  { items: 'Weapon or quiver', id: 'ConquerorsReforgeWeapon' },
  { items: 'Armour or belt', id: 'ConquerorsReforgeArmour' },
  { items: 'Amulet or ring', id: 'ConquerorsReforgeJewellery' },
] as const;

export const BLOODVIALS: {
  bloodline: Bloodline;
  id: string;
  /** What the modifier pool covers, next to what the tooltip says. */
  note: string;
}[] = [
  {
    bloodline: 'karui',
    id: 'ConquerorsReforgeKarui',
    note: 'Weapons only. The item’s instructions also mention quivers, but no modifier in its pool can land on one.',
  },
  {
    bloodline: 'ezomyte',
    id: 'ConquerorsReforgeEzomyte',
    note: 'Armour pieces. The item’s instructions also mention belts, but no modifier in its pool can land on one.',
  },
  {
    bloodline: 'maraketh',
    id: 'ConquerorsReforgeMaraketh',
    note: 'Amulets and rings.',
  },
  {
    bloodline: 'vampire',
    id: 'ConquerorsReforgeVampireJewellery',
    note: 'Amulets and belts. The item’s instructions say amulet or ring, but its pool has belt modifiers and none for rings.',
  },
];
