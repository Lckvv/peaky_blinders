import { NextRequest, NextResponse } from 'next/server';
import { authFromCookie } from '@/lib/auth';
import { startNewPhase } from '@/lib/phases';
import { onManualPhaseStart } from '@/lib/titan-phases';

// POST /api/admin/start-phase — uruchom fazę dla potwora (admin lub koordynator)
export async function POST(request: NextRequest) {
  try {
    const user = await authFromCookie();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (user.role !== 'admin' && user.role !== 'koordynator' && user.role !== 'super_admin') {
      return NextResponse.json({ error: 'Forbidden - admin or koordynator only' }, { status: 403 });
    }

    const { monsterName } = await request.json();
    if (!monsterName) {
      return NextResponse.json({ error: 'monsterName is required' }, { status: 400 });
    }

    const started = await startNewPhase(monsterName);
    if (started.alreadyActive) {
      return NextResponse.json(
        { error: `Faza dla ${monsterName} jest już uruchomiona` },
        { status: 400 }
      );
    }

    await onManualPhaseStart(monsterName).catch((e) =>
      console.error('[Start Phase] schedule sync', e)
    );

    return NextResponse.json({
      success: true,
      phase: {
        id: started.phase.id,
        name: started.phase.name,
        phaseNumber: started.phase.phaseNumber,
        startedAt: started.phase.startedAt,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error('[Start Phase] Error:', message, error);
    // Częsta przyczyna: baza bez aktualnej schemy (brak migracji / db push na Railway)
    if (typeof message === 'string' && (message.includes('Unknown column') || message.includes('null value') || message.includes('column') || message.includes('isActive') || message.includes('startedAt'))) {
      return NextResponse.json(
        { error: 'Błąd bazy – prawdopodobnie brak aktualnej schemy. Na Railway uruchom raz: prisma db push (lub dodaj do startu).' },
        { status: 500 }
      );
    }
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
