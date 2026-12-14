import { ARMOUR_PIECE_CLASSES, SHIELD_CLASSES } from "@/lib/data/itemClasses";

/** Ancient bone used for Abyss desecration, by item class. */
const BONE_BY_CLASS: { test: (ic: string) => boolean; apiId: string }[] = [
  {
    test: (ic) => ic === "Ring" || ic === "Amulet" || ic === "Belt",
    apiId: "ancient-collarbone",
  },
  {
    test: (ic) =>
      ic === "Quiver" ||
      /Mace|Sword|Axe|Dagger|Claw|Bow|Crossbow|Wand|Sceptre|Staff|Warstaff|Spear|Flail|Talisman|Trap/.test(ic),
    apiId: "ancient-jawbone",
  },
  {
    test: (ic) =>
      ARMOUR_PIECE_CLASSES.has(ic) || SHIELD_CLASSES.has(ic) || ic === "Focus",
    apiId: "ancient-rib",
  },
];

export function boneForClass(itemClass: string): string | null {
  return BONE_BY_CLASS.find((b) => b.test(itemClass))?.apiId ?? null;
}
