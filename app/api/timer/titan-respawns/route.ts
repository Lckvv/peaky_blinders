import { NextRequest, NextResponse } from 'next/server';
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
    const titans = TITANS.flatMap((titan) => {
      const schedule = schedules?.get(titan.monsterName);
      if (!schedule?.scheduledOpenAt || !schedule.maxRespawnAt) return [];
      if (schedule.status !== 'waiting_open' && schedule.status !== 'open') return [];
      const openAt = schedule.scheduledOpenAt.getTime();
      const maxAt = schedule.maxRespawnAt.getTime();
      if (maxAt <= now) return [];
      return [{
        monsterName: titan.monsterName,
        shortLabel: titan.shortLabel,
        label: titan.label,
        status: schedule.status,
        killedAt: schedule.lastKilledAt?.getTime() ?? null,
        openAt,
        maxAt,
      }];
    }).sort((a, b) => {
      const aIn = a.openAt <= now ? 0 : 1;
      const bIn = b.openAt <= now ? 0 : 1;
      if (aIn !== bIn) return aIn - bIn;
      return aIn === 0 ? a.maxAt - b.maxAt : a.openAt - b.openAt;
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
