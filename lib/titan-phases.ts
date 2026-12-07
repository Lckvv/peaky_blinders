import { prisma } from './prisma';
import { closeActivePhase, startNewPhase } from './phases';
import { TITANS, effectiveRespawnWindow, titanByGameName } from './titans';

const SAME_KILL_WINDOW_MS = 10 * 60 * 1000;
const TICK_INTERVAL_MS = 30_000;
const SETTINGS_ID = 'default';

export type TitanScheduleStatus = 'idle' | 'waiting_open' | 'open' | 'manual';

let tickerStarted = false;

export function ensureTitanPhaseTicker() {
  if (tickerStarted) return;
  if (typeof setInterval !== 'function') return;
  tickerStarted = true;
  processTitanSchedules().catch((e) => console.error('[titan-phases] initial tick', e));
  setInterval(() => {
    processTitanSchedules().catch((e) => console.error('[titan-phases] tick', e));
  }, TICK_INTERVAL_MS);
}

export async function getTitanRespawnMultiplier(): Promise<number> {
  const row = await prisma.titanRespawnSettings.findUnique({ where: { id: SETTINGS_ID } });
  const m = row?.multiplier ?? 1;
  return Number.isFinite(m) && m > 0 ? m : 1;
}

export async function setTitanRespawnMultiplier(multiplier: number) {
  const m = Number(multiplier);
  if (!Number.isFinite(m) || m < 0.01 || m > 5) {
    throw new Error('Mnożnik musi być liczbą z zakresu 0.01–5');
  }
  const rounded = Math.round(m * 10000) / 10000;

  await prisma.titanRespawnSettings.upsert({
    where: { id: SETTINGS_ID },
    create: { id: SETTINGS_ID, multiplier: rounded },
    update: { multiplier: rounded },
  });

  await recalculateWaitingSchedules(rounded);
  await processTitanSchedules();
  return rounded;
}

export async function clearTitanRespawnMultiplier() {
  return setTitanRespawnMultiplier(1);
}

async function recalculateWaitingSchedules(multiplier: number) {
  const waiting = await prisma.titanPhaseSchedule.findMany({
    where: { status: 'waiting_open', lastKilledAt: { not: null } },
  });

  for (const row of waiting) {
    const titan = TITANS.find((t) => t.monsterName === row.monsterName);
    if (!titan || !row.lastKilledAt) continue;
    const window = effectiveRespawnWindow(titan, multiplier);
    const killedAt = row.lastKilledAt.getTime();
    await prisma.titanPhaseSchedule.update({
      where: { id: row.id },
      data: {
        scheduledOpenAt: new Date(killedAt + window.minMin * 60_000),
        maxRespawnAt: new Date(killedAt + window.maxMin * 60_000),
        multiplierUsed: multiplier,
      },
    });
  }
}

/**
 * Zabicie tytana przez klan (log walki): zamyka aktywną fazę i planuje auto-otwarcie po min. respie.
 * Istniejących faz nie rusza, dopóki nie przyjdzie zabicie.
 */
export async function handleTitanKill(opts: {
  nick: string;
  reporterNick?: string;
  userId?: string;
}) {
  const titan = titanByGameName(opts.nick);
  if (!titan) return { handled: false as const };

  const existing = await prisma.titanPhaseSchedule.findUnique({
    where: { monsterName: titan.monsterName },
  });
  if (existing?.lastKilledAt && Date.now() - existing.lastKilledAt.getTime() < SAME_KILL_WINDOW_MS) {
    return { handled: true as const, duplicate: true, monsterName: titan.monsterName };
  }

  const closed = await closeActivePhase(titan.monsterName, opts.userId || 'auto');
  const multiplier = await getTitanRespawnMultiplier();
  const window = effectiveRespawnWindow(titan, multiplier);
  const now = new Date();

  const data = {
    lastKilledAt: now,
    lastKilledByNick: (opts.reporterNick || '').slice(0, 80) || null,
    scheduledOpenAt: new Date(now.getTime() + window.minMin * 60_000),
    maxRespawnAt: new Date(now.getTime() + window.maxMin * 60_000),
    openedAt: null as Date | null,
    autoManaged: true,
    status: 'waiting_open',
    multiplierUsed: multiplier,
  };

  await prisma.titanPhaseSchedule.upsert({
    where: { monsterName: titan.monsterName },
    create: { monsterName: titan.monsterName, ...data },
    update: data,
  });

  console.log(
    `[titan-phases] ${titan.monsterName} zbity — faza ${closed ? 'zamknięta' : 'nie była aktywna'}, auto-otwarcie ${data.scheduledOpenAt.toISOString()} (×${multiplier})`
  );

  return { handled: true as const, duplicate: false, monsterName: titan.monsterName, closed: !!closed };
}

export async function onManualPhaseStart(monsterName: string) {
  const schedule = await prisma.titanPhaseSchedule.findUnique({ where: { monsterName } });
  if (!schedule) return;
  if (schedule.status === 'waiting_open' || schedule.status === 'manual' || schedule.status === 'idle') {
    await prisma.titanPhaseSchedule.update({
      where: { id: schedule.id },
      data: {
        status: 'open',
        openedAt: new Date(),
      },
    });
  }
}

export async function onManualPhaseEnd(monsterName: string) {
  const schedule = await prisma.titanPhaseSchedule.findUnique({ where: { monsterName } });
  if (!schedule) return;
  // Ręczne zamknięcie bez zabicia klanu = cykl utracony, sterowanie ręczne.
  if (schedule.status === 'open' || schedule.status === 'idle') {
    await prisma.titanPhaseSchedule.update({
      where: { id: schedule.id },
      data: {
        autoManaged: false,
        status: 'manual',
      },
    });
  }
}

export async function processTitanSchedules() {
  const now = new Date();
  let due: Awaited<ReturnType<typeof prisma.titanPhaseSchedule.findMany>> = [];
  try {
    due = await prisma.titanPhaseSchedule.findMany({
      where: {
        OR: [
          { status: 'waiting_open', scheduledOpenAt: { lte: now } },
          { status: 'open', autoManaged: true, maxRespawnAt: { lte: now } },
        ],
      },
    });
  } catch (e) {
    const code = e && typeof e === 'object' && 'code' in e ? String((e as { code: string }).code) : '';
    if (code === 'P2021') {
      console.warn('[titan-phases] tabela TitanPhaseSchedule jeszcze nie istnieje — pomijam tick');
      return;
    }
    throw e;
  }

  for (const row of due) {
    try {
      if (row.status === 'waiting_open') {
        if (row.maxRespawnAt && now.getTime() >= row.maxRespawnAt.getTime()) {
          await prisma.titanPhaseSchedule.updateMany({
            where: { id: row.id, status: 'waiting_open' },
            data: { autoManaged: false, status: 'manual' },
          });
          console.log(`[titan-phases] ${row.monsterName}: minął max respawn zanim otwarto fazę — sterowanie ręczne`);
          continue;
        }

        const claimed = await prisma.titanPhaseSchedule.updateMany({
          where: { id: row.id, status: 'waiting_open' },
          data: { status: 'open', openedAt: now },
        });
        if (claimed.count === 0) continue;

        const started = await startNewPhase(row.monsterName);
        console.log(
          `[titan-phases] ${row.monsterName}: auto-otwarto fazę ${started.phase.name}${started.alreadyActive ? ' (już była aktywna)' : ''}`
        );
        continue;
      }

      if (row.status === 'open' && row.autoManaged) {
        await prisma.titanPhaseSchedule.updateMany({
          where: { id: row.id, status: 'open', autoManaged: true },
          data: { autoManaged: false, status: 'manual' },
        });
        console.log(
          `[titan-phases] ${row.monsterName}: minął max respawn bez zabicia klanu — sterowanie ręczne (faza zostaje)`
        );
      }
    } catch (e) {
      console.error(`[titan-phases] ${row.monsterName}`, e);
    }
  }
}

export async function getTitanScheduleMap() {
  const rows = await prisma.titanPhaseSchedule.findMany();
  return new Map(rows.map((r) => [r.monsterName, r]));
}
