/**
 * Mapowanie: nazwa mapy (z gry) → nazwa tytana/herosa w systemie (Monster.name).
 * Skrypt Tampermonkey wysyła pole "map"; na tej podstawie przypisujemy sesję do fazy danego tytana.
 */
export const MAP_NAME_TO_MONSTER: Record<string, string> = {
  // Kic
  "Caerbannog's Grotto - 1st Chamber": 'Kic',
  "Caerbannog's Grotto - 2nd Chamber": 'Kic',
  "Caerbannog's Grotto - 3rd Chamber": 'Kic',
  // Orla
  'Shimmering Cavern': 'Orla',
  // Renegat
  "Bandits' Hideout - Vault": 'Renegat',
  // Arcy (Arcymag)
  'Politraka Volcano - Infernal Abyss': 'Arcy',
  // Zoons
  'Goblin Dwelling - Forge': 'Zoons',
  // Łowczyni
  'Source of Memories': 'Łowczyni',
  // Przyzywacz
  'Chamber of Bloody Rites': 'Przyzywacz',
  // Magua (Maddok)
  'Den of Lizard Nightmares - Spring': 'Magua',
  // Przyzywacz
  'Teotihuacan - Main Chamber': 'Teza',
  // Barbatos
  'Hall of Ruined Temple': 'Barbatos',
  // Tanroth
  'Ice Throne Room': 'Tanroth',

  // Easter 2026 — heros 41: Grim Blackcluck
  'Fort Eder': 'Grim Blackcluck',
  'Goblin Forest': 'Grim Blackcluck',
  'Mulberry Passage': 'Grim Blackcluck',
  'Marshy Valley': 'Grim Blackcluck',
  'Marshlands': 'Grim Blackcluck',
  'Brigand Vale': 'Grim Blackcluck',
  'Stony Hideout': 'Grim Blackcluck',
  'Desecrated Graveyard': 'Grim Blackcluck',
  'Defiled Tomb - 1st Level': 'Grim Blackcluck',
  'Defiled Tomb - 2nd Level': 'Grim Blackcluck',
  'Defiled Tomb - 3nd Level': 'Grim Blackcluck',
  'Defiled Tomb - 3rd Level': 'Grim Blackcluck',
  'Defiled Tomb - 4nd Level': 'Grim Blackcluck',
  'Defiled Tomb - 4th Level': 'Grim Blackcluck',
  'Defiled Tomb - 5nd Level': 'Grim Blackcluck',
  'Defiled Tomb - 5th Level': 'Grim Blackcluck',

  // Easter 2026 — heros 81: Hotblood Capon
  'Andarum Ilami': 'Hotblood Capon',
  'Rocks of Cold Songs': 'Hotblood Capon',
  'Ice Crevasse - 1st Level - 1st Chamber': 'Hotblood Capon',
  'Ice Crevasse - 2nd Level - 1st Chamber': 'Hotblood Capon',
  'Ice Crevasse - 2nd Level': 'Hotblood Capon',
  'Icespire Chamber': 'Hotblood Capon',
  'Firn Cave - 2nd Level': 'Hotblood Capon',
  'Firn Cave - 1st Level': 'Hotblood Capon',
  'Hermitage of the Black Sun - 1st Level - North': 'Hotblood Capon',
  'Hermitage of the Black Sun - 2nd Level': 'Hotblood Capon',
  'Hermitage of the Black Sun - 3rd Level': 'Hotblood Capon',
  'Hermitage of the Black Sun - 4th Level - 1st Chamber': 'Hotblood Capon',
  'Hermitage of the Black Sun - 4th Level - 2nd Chamber': 'Hotblood Capon',
  'Hermitage of the Black Sun - 3rd Level - South': 'Hotblood Capon',
  'Andarum Temple - Warehouse 2nd Level': 'Hotblood Capon',
  'Andarum Temple - Armory': 'Hotblood Capon',
  'Andarum Temple - Warehouse 1st Level': 'Hotblood Capon',

  // Halloween 2026 — heros 132: Doppelganger
  'Rem Island': 'Doppelganger',
  'Yellow Ore Mine - 1st Level - 2nd Chamber': 'Doppelganger',
  'Yellow Ore Mine - 1st Level - 1st Chamber': 'Doppelganger',
  'Yellow Ore Mine - 2nd Level - 1st Chamber': 'Doppelganger',
  'Lighthouse Coast': 'Doppelganger',
  'Corsair Den - 1st Chamber': 'Doppelganger',
  'Corsair Den - 2nd Chamber': 'Doppelganger',
  'Corsair Den - 3rd Chamber': 'Doppelganger',
  'Corsair Den - 4th Chamber': 'Doppelganger',
  'Corsair Den - 5th Chamber': 'Doppelganger',
  'Corsair Den - 6th Chamber': 'Doppelganger',
  'Hidden Grotto of Sea Devils - Corridor': 'Doppelganger',
  'Hidden Sea Devil Grotto - Arsenal': 'Doppelganger',
  'Hidden Sea Devil Grotto': 'Doppelganger',
  'Magradit Island': 'Doppelganger',
  'Politraka Volcano - 2nd Level - 1st Chamber': 'Doppelganger',
  'Politraka Volcano - 1st Level - 1st Chamber': 'Doppelganger',
  'Politraka Volcano - 1st Level - 2nd Chamber': 'Doppelganger',
  'Politraka Volcano - 2nd Level - 2nd Chamber': 'Doppelganger',
  'Politraka Volcano - 1st Level - 3rd Chamber': 'Doppelganger',

  // Halloween 2026 — heros 190: Drude
  'Ogre Cavern - 3rd Level': 'Drude',
  'Ogre Cavern - 2nd Level': 'Drude',
  'Ogre Cavern - 1st Level': 'Drude',
  'Suicide Pass': 'Drude',
  'Valmirs Hamlet': 'Drude',
  'Blizzard Forest': 'Drude',
  'Flowery Pass': 'Drude',
  'Thick Woods': 'Drude',
  'Three Words Escarpment': 'Drude',
  'Forlorn Path': 'Drude',
  'Crypts of the Sleepless - 1st Level - 1st Chamber': 'Drude',
  'Crypts of the Sleepless - 2nd Level - 1st Chamber': 'Drude',
  'Crypts of the Sleepless - 3rd Level': 'Drude',
  'Crypts of the Sleepless - 2nd Level - 2nd Chamber': 'Drude',
  'Crypts of the Sleepless - 1st Level - 2nd Chamber': 'Drude',

  // Halloween 2026 — heros 243: Nosferatu
  'Forested Steppe': 'Nosferatu',
  'Broken Branch Hump': 'Nosferatu',
  'Rotting Moss Gorge - 1st Level': 'Nosferatu',
  'Rotting Moss Gorge - 2nd Level': 'Nosferatu',
  'Mossy Meadow': 'Nosferatu',
  'Overgrown Fissures - 2nd Level': 'Nosferatu',
  'Overgrown Fissures - 3rd Level': 'Nosferatu',
  'Tangled Thicket': 'Nosferatu',
  'Xiuh Atl Rift': 'Nosferatu',
  'Oztotl Tzacua - 5th Level': 'Nosferatu',
  'Oztotl Tzacua - 3rd Level - 2nd Chamber': 'Nosferatu',
  'Oztotl Tzacua - 4th Level - 1st Chamber': 'Nosferatu',
  'Oztotl Tzacua - 3rd Level - 1st Chamber': 'Nosferatu',
  'Vale of Clouds': 'Nosferatu',
  'Golden Mountain - 1st Level - 1st Chamber': 'Nosferatu',
  'Golden Mountain - 1st Level - 2nd Chamber': 'Nosferatu',
  'Golden Mountain - 1st Level - 3rd Chamber': 'Nosferatu',
  'Golden Mountain - 1st Level - 4th Chamber': 'Nosferatu',
  'Golden Mountain - 2nd Level - 1st Chamber': 'Nosferatu',
  'Golden Mountain - 2nd Level - 2nd Chamber': 'Nosferatu',
};

/**
 * Zwraca nazwę tytana (Monster.name) dla danej nazwy mapy.
 * Jeśli map nie jest w mapowaniu, zwraca undefined.
 */
export function getMonsterNameFromMap(mapName: string): string | undefined {
  if (!mapName || typeof mapName !== 'string') return undefined;
  const trimmed = mapName.trim();
  return MAP_NAME_TO_MONSTER[trimmed];
}
