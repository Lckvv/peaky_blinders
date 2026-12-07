import { NextRequest, NextResponse } from 'next/server';
import { authFromCookie } from '@/lib/auth';
import {
  clearTitanRespawnMultiplier,
  getTitanRespawnMultiplier,
  setTitanRespawnMultiplier,
} from '@/lib/titan-phases';
import { TITANS, effectiveRespawnWindow, formatRespawnMinutes } from '@/lib/titans';

function canManage(role: string) {
  return role === 'admin' || role === 'koordynator' || role === 'super_admin';
}

export async function GET() {
  try {
    const user = await authFromCookie();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    if (!canManage(user.role)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

    const multiplier = await getTitanRespawnMultiplier();
    return NextResponse.json({
      multiplier,
      windows: TITANS.map((t) => {
        const effective = effectiveRespawnWindow(t, multiplier);
        return {
          monsterName: t.monsterName,
          label: t.label,
          gameName: t.gameName,
          baseMin: formatRespawnMinutes(t.respawnMinMin),
          baseMax: formatRespawnMinutes(t.respawnMaxMin),
          effectiveMin: formatRespawnMinutes(effective.minMin),
          effectiveMax: formatRespawnMinutes(effective.maxMin),
        };
      }),
    });
  } catch (error) {
    console.error('[GET titan-respawn-settings]', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const user = await authFromCookie();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    if (!canManage(user.role)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

    const body = await request.json().catch(() => ({}));
    const multiplier = Number(body?.multiplier);
    const saved = await setTitanRespawnMultiplier(multiplier);
    return NextResponse.json({ success: true, multiplier: saved });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Internal server error';
    const status = message.startsWith('Mnożnik') ? 400 : 500;
    console.error('[PUT titan-respawn-settings]', error);
    return NextResponse.json({ error: message }, { status });
  }
}

export async function DELETE() {
  try {
    const user = await authFromCookie();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    if (!canManage(user.role)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

    const saved = await clearTitanRespawnMultiplier();
    return NextResponse.json({ success: true, multiplier: saved });
  } catch (error) {
    console.error('[DELETE titan-respawn-settings]', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
