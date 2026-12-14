/**
 * poe2scout currency categories that hold crafting materials, with the label
 * the Materials page shows. One list for the snapshot script and live prices.
 */
export const MATERIAL_CATEGORIES = [
  { apiId: 'currency', label: 'Currency' },
  { apiId: 'fragments', label: 'Fragments' },
  { apiId: 'runes', label: 'Runes & Soul Cores' },
  { apiId: 'essences', label: 'Essences' },
  { apiId: 'verisium', label: 'Verisium & Alloys' },
  { apiId: 'ultimatum', label: 'Ultimatum' },
  { apiId: 'expedition', label: 'Expedition' },
  { apiId: 'ritual', label: 'Ritual' },
  { apiId: 'vaultkeys', label: 'Vault Keys' },
  { apiId: 'breach', label: 'Breach' },
  { apiId: 'abyss', label: 'Abyss' },
  { apiId: 'uncutgems', label: 'Uncut Gems' },
  { apiId: 'lineagesupportgems', label: 'Lineage Support Gems' },
  { apiId: 'delirium', label: 'Delirium' },
  { apiId: 'incursion', label: 'Incursion' },
  { apiId: 'idol', label: 'Idols' },
  { apiId: 'vaal', label: 'Vaal / Corruption' },
] as const;
