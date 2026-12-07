import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authFromCookie } from '@/lib/auth';
import {
  ensureTitanPhaseTicker,
  getTitanRespawnMultiplier,
  getTitanScheduleMap,
  processTitanSchedules,
} from '@/lib/titan-phases';
import { TITANS, effectiveRespawnWindow, formatRespawnMinutes } from '@/lib/titans';

const ADMIN_MONSTERS = TITANS.map((t) => ({
  key: t.slug,
  label: t.shortLabel,
  name: t.monsterName,
}));

// GET /api/admin/phase-status — lista potworów i status faz (admin lub koordynator)
export async function GET() {
  try {
    const user = await authFromCookie();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (user.role !== 'admin' && user.role !== 'koordynator' && user.role !== 'super_admin') {
      return NextResponse.json({ error: 'Forbidden - admin or koordynator only' }, { status: 403 });
    }

    ensureTitanPhaseTicker();
    await processTitanSchedules().catch((e) => console.error('[Phase Status] tick', e));

    const [multiplier, schedules] = await Promise.all([
      getTitanRespawnMultiplier(),
      getTitanScheduleMap(),
    ]);

    const result = await Promise.all(
      ADMIN_MONSTERS.map(async (m) => {
        let monster = await prisma.monster.findUnique({
          where: { name: m.name },
          include: {
            phases: {
              where: { isActive: true },
              take: 1,
              orderBy: { startedAt: 'desc' },
            },
          },
        });
        if (!monster) {
          monster = await prisma.monster.create({
            data: { name: m.name, mapName: m.name },
            include: {
              phases: {
                where: { isActive: true },
                take: 1,
              },
            },
          });
        }
        const activePhase = monster.phases[0] ?? null;
        const titan = TITANS.find((t) => t.monsterName === m.name);
        const schedule = schedules.get(m.name) ?? null;
        const window = titan ? effectiveRespawnWindow(titan, multiplier) : null;
        return {
          key: m.key,
          label: m.label,
          monsterName: m.name,
          gameName: titan?.gameName ?? m.name,
          hasActivePhase: !!activePhase,
          startedAt: activePhase?.startedAt ?? null,
          phaseName: activePhase?.name ?? null,
          respawn: window && titan
            ? {
                baseMin: formatRespawnMinutes(titan.respawnMinMin),
                baseMax: formatRespawnMinutes(titan.respawnMaxMin),
                effectiveMin: formatRespawnMinutes(window.minMin),
                effectiveMax: formatRespawnMinutes(window.maxMin),
              }
            : null,
          schedule: schedule
            ? {
                status: schedule.status,
                autoManaged: schedule.autoManaged,
                lastKilledAt: schedule.lastKilledAt?.toISOString() ?? null,
                lastKilledByNick: schedule.lastKilledByNick,
                scheduledOpenAt: schedule.scheduledOpenAt?.toISOString() ?? null,
                maxRespawnAt: schedule.maxRespawnAt?.toISOString() ?? null,
                openedAt: schedule.openedAt?.toISOString() ?? null,
                multiplierUsed: schedule.multiplierUsed,
              }
            : null,
        };
      })
    );

    return NextResponse.json({ monsters: result, multiplier });
  } catch (error) {
    console.error('[Phase Status] Error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
