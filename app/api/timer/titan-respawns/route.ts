import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authFromApiKey } from '@/lib/auth';
import { rateLimit } from '@/lib/rate-limit';
import {
  ensureTitanPhaseTicker,
  getTitanScheduleMap,
  processTitanSchedules,
} from '@/lib/titan-phases';
import { TITANS } from '@/lib/titans';

export const dynamic = 'force-dynamic';

// GET /api/timer/titan-respawns — tytani w oknie respawnu (od zabicia do max). X-API-Key.
export async function GET(request: NextRequest) {
  try {
    const user = await authFromApiKey(request);
    if (!user) {
      return NextResponse.json({ error: 'Invalid or missing API key' }, { status: 401 });
    }
    if (!rateLimit(`titan-respawns:${user.id}`, 40, 60_000)) {
      return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
    }

    ensureTitanPhaseTicker();
    let schedules: Awaited<ReturnType<typeof getTitanScheduleMap>> | null = null;
    try {
      await processTitanSchedules();
      schedules = await getTitanScheduleMap();
    } catch (e) {
      console.error('[GET /api/timer/titan-respawns] schedule', e);
    }

    const now = Date.now();
    const activePhases = await prisma.monster.findMany({
      where: { name: { in: TITANS.map((t) => t.monsterName) } },
      include: {
        phases: {
          where: { isActive: true },
          take: 1,
          orderBy: { startedAt: 'desc' },
        },
      },
    });
    const phaseByName = new Map(
      activePhases.filter((m) => m.phases[0]).map((m) => [m.name, m.phases[0]])
    );
    const titans = TITANS.flatMap((titan) => {
      const phase = phaseByName.get(titan.monsterName);
      if (!phase) return [];
      const schedule = schedules?.get(titan.monsterName);
      return [{
        monsterName: titan.monsterName,
        shortLabel: titan.shortLabel,
        label: titan.label,
        status: schedule?.status ?? 'open',
        killedAt: schedule?.lastKilledAt?.getTime() ?? null,
        phaseStartedAt: phase.startedAt.getTime(),
        openAt: schedule?.scheduledOpenAt?.getTime() ?? null,
        maxAt: schedule?.maxRespawnAt?.getTime() ?? null,
      }];
    }).sort((a, b) => {
      const aMax = a.maxAt ?? a.phaseStartedAt;
      const bMax = b.maxAt ?? b.phaseStartedAt;
      return aMax - bMax;
    });

    return NextResponse.json(
      { titans, serverNow: now },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (e) {
    console.error('[GET /api/timer/titan-respawns]', e);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
