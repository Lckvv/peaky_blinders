import { prisma } from './prisma';

export async function getOrCreateMonster(name: string, mapName = name) {
  const existing = await prisma.monster.findUnique({ where: { name } });
  if (existing) return existing;
  return prisma.monster.create({ data: { name, mapName } });
}

export async function startNewPhase(monsterName: string) {
  const monster = await getOrCreateMonster(monsterName);

  const activePhase = await prisma.phase.findFirst({
    where: { monsterId: monster.id, isActive: true },
  });
  if (activePhase) {
    return { alreadyActive: true as const, phase: activePhase, monster };
  }

  const lastPhase = await prisma.phase.findFirst({
    where: { monsterId: monster.id },
    orderBy: { phaseNumber: 'desc' },
  });
  const nextPhaseNumber = (lastPhase?.phaseNumber ?? 0) + 1;
  const phaseName = nextPhaseNumber === 1 ? monster.name : `${monster.name}${nextPhaseNumber}`;

  const phase = await prisma.phase.create({
    data: {
      monsterId: monster.id,
      phaseNumber: nextPhaseNumber,
      name: phaseName,
      isActive: true,
      startedAt: new Date(),
    },
  });

  return { alreadyActive: false as const, phase, monster };
}

export async function closeActivePhase(monsterName: string, endedBy?: string | null) {
  const monster = await prisma.monster.findUnique({ where: { name: monsterName } });
  if (!monster) return null;

  const activePhase = await prisma.phase.findFirst({
    where: { monsterId: monster.id, isActive: true },
  });
  if (!activePhase) return null;

  const sessions = await prisma.mapSession.findMany({
    where: { phaseId: activePhase.id },
  });

  const userStats = new Map<string, { totalTime: number; totalSessions: number }>();
  for (const session of sessions) {
    const existing = userStats.get(session.userId) || { totalTime: 0, totalSessions: 0 };
    existing.totalTime += session.duration;
    existing.totalSessions += 1;
    userStats.set(session.userId, existing);
  }

  const phaseResults = Array.from(userStats.entries()).map(([userId, stats]) => ({
    phaseId: activePhase.id,
    userId,
    totalTime: stats.totalTime,
    totalSessions: stats.totalSessions,
  }));

  if (phaseResults.length > 0) {
    await prisma.phaseResult.createMany({ data: phaseResults });
  }

  const endedAt = new Date();
  await prisma.phase.update({
    where: { id: activePhase.id },
    data: {
      isActive: false,
      endedAt,
      endedBy: endedBy || null,
    },
  });

  return {
    phase: { ...activePhase, isActive: false, endedAt, endedBy: endedBy || null },
    stats: {
      totalUsers: phaseResults.length,
      totalSessions: sessions.length,
    },
  };
}
