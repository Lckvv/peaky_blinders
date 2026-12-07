/**
 * Tytani: monsterName = Monster.name w bazie (fazy / sesje).
 * gameName = nick NPC z gry (angielski, jak w oknie walki).
 * respawnMinMin / respawnMaxMin = bazowe okno respawnu w minutach.
 */
export const TITANS = [
  { slug: 'orla', monsterName: 'Orla', label: 'Dziewicza Orlica', shortLabel: 'Orla', gameName: 'Virgin Eagless', respawnMinMin: 36 * 60, respawnMaxMin: 60 * 60 },
  { slug: 'kic', monsterName: 'Kic', label: 'Zabójczy Królik', shortLabel: 'Kic', gameName: 'Killer Rabbit', respawnMinMin: 36 * 60 + 45, respawnMaxMin: 61 * 60 + 15 },
  { slug: 'renegat', monsterName: 'Renegat', label: 'Renegat Baulus', shortLabel: 'Rene', gameName: 'Renegade Baulus', respawnMinMin: 37 * 60 + 30, respawnMaxMin: 62 * 60 + 30 },
  { slug: 'arcy', monsterName: 'Arcy', label: 'Piekielny Arcymag', shortLabel: 'Arcy', gameName: 'Infernal Archmage', respawnMinMin: 38 * 60 + 15, respawnMaxMin: 63 * 60 + 45 },
  { slug: 'zoons', monsterName: 'Zoons', label: 'Versus Zoons', shortLabel: 'Zoons', gameName: 'Versus Zoons', respawnMinMin: 39 * 60, respawnMaxMin: 65 * 60 },
  { slug: 'lowczyni', monsterName: 'Łowczyni', label: 'Łowczyni Wspomnień', shortLabel: 'Lowka', gameName: 'Huntress of Memories', respawnMinMin: 39 * 60 + 45, respawnMaxMin: 66 * 60 + 15 },
  { slug: 'przyzywacz', monsterName: 'Przyzywacz', label: 'Przyzywacz Demonów', shortLabel: 'Przyzy', gameName: 'Daemons Summoner', respawnMinMin: 40 * 60 + 30, respawnMaxMin: 67 * 60 + 30 },
  { slug: 'magua', monsterName: 'Magua', label: 'Maddok Magua', shortLabel: 'Magua', gameName: 'Maddok Magua', respawnMinMin: 41 * 60 + 15, respawnMaxMin: 68 * 60 + 45 },
  { slug: 'teza', monsterName: 'Teza', label: 'Tezcatlipoca', shortLabel: 'Teza', gameName: 'Tezcatlipoca', respawnMinMin: 42 * 60, respawnMaxMin: 70 * 60 },
  { slug: 'barbatos', monsterName: 'Barbatos', label: 'Barbatos Smoczy Strażnik', shortLabel: 'Barba', gameName: 'Dragon Guardian Barbatos', respawnMinMin: 42 * 60 + 45, respawnMaxMin: 71 * 60 + 15 },
  { slug: 'tanroth', monsterName: 'Tanroth', label: 'Tanroth', shortLabel: 'Tanro', gameName: 'Tanroth', respawnMinMin: 43 * 60 + 30, respawnMaxMin: 72 * 60 + 30 },
] as const;

export type TitanSlug = (typeof TITANS)[number]['slug'];

export function titanBySlug(slug: string) {
  return TITANS.find((t) => t.slug === slug.toLowerCase()) ?? null;
}

export function titanLabel(slug: string) {
  return titanBySlug(slug)?.label ?? slug;
}

export function titanMonsterName(slug: string) {
  return titanBySlug(slug)?.monsterName ?? null;
}

function normalizeTitanName(name: string): string {
  return String(name || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

/** Rozpoznaje tytana po nicku z gry, nazwie w bazie albo polskiej etykiecie. */
export function titanByGameName(name: string) {
  const n = normalizeTitanName(name);
  if (!n) return null;
  return (
    TITANS.find(
      (t) =>
        normalizeTitanName(t.gameName) === n ||
        normalizeTitanName(t.monsterName) === n ||
        normalizeTitanName(t.label) === n
    ) ?? null
  );
}

export function formatRespawnMinutes(totalMin: number): string {
  const rounded = Math.max(0, Math.round(totalMin));
  const h = Math.floor(rounded / 60);
  const m = rounded % 60;
  if (h === 0) return `${m} min`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}min`;
}

export function effectiveRespawnWindow(titan: (typeof TITANS)[number], multiplier: number) {
  const mult = Number.isFinite(multiplier) && multiplier > 0 ? multiplier : 1;
  return {
    minMin: titan.respawnMinMin * mult,
    maxMin: titan.respawnMaxMin * mult,
  };
}
