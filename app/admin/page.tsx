'use client';

import { useState, useEffect, useCallback } from 'react';
import { TITANS } from '@/lib/titans';

type ScheduleInfo = {
  status: 'idle' | 'waiting_open' | 'open' | 'manual' | string;
  autoManaged: boolean;
  lastKilledAt: string | null;
  lastKilledByNick: string | null;
  scheduledOpenAt: string | null;
  maxRespawnAt: string | null;
  openedAt: string | null;
  multiplierUsed: number;
};

type TitanStatus = {
  hasActivePhase: boolean;
  startedAt: string | null;
  phaseName: string | null;
  gameName?: string;
  respawn?: {
    baseMin: string;
    baseMax: string;
    effectiveMin: string;
    effectiveMax: string;
  } | null;
  schedule?: ScheduleInfo | null;
};

type ClosedPhase = {
  id: string;
  phaseName: string;
  monsterName: string;
  startedAt: string;
  endedAt: string | null;
};

const s: Record<string, React.CSSProperties> = {
  container: {
    maxWidth: 960,
    margin: '0 auto',
    padding: '32px 24px',
    fontFamily: 'system-ui, sans-serif',
  },
  title: { fontSize: 26, margin: '0 0 8px', color: '#fff' },
  sub: { color: '#8892b0', fontSize: 14, margin: '0 0 24px', lineHeight: 1.5 },
  tabs: {
    display: 'flex',
    gap: 4,
    marginBottom: 24,
    borderBottom: '1px solid #2a2a4a',
  },
  tab: {
    padding: '12px 20px',
    background: 'none',
    border: 'none',
    color: '#8892b0',
    fontSize: 15,
    fontWeight: 600,
    cursor: 'pointer',
    borderBottom: '3px solid transparent',
    marginBottom: -1,
    transition: 'color 0.2s, border-color 0.2s',
  },
  tabActive: {
    color: '#3498db',
    borderBottomColor: '#3498db',
  },
  card: {
    background: '#16213e',
    borderRadius: 12,
    padding: 24,
    marginBottom: 16,
    border: '1px solid #2a2a4a',
  },
  cardTitle: { fontSize: 16, fontWeight: 700, color: '#fff', margin: '0 0 8px' },
  tableHeader: {
    display: 'grid',
    gridTemplateColumns: '1fr 2.4fr 1fr',
    gap: 16,
    padding: '12px 16px',
    background: '#0f0f23',
    borderRadius: 8,
    marginBottom: 12,
    fontSize: 12,
    fontWeight: 700,
    color: '#8892b0',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
  },
  row: {
    display: 'grid',
    gridTemplateColumns: '1fr 2.4fr 1fr',
    gap: 16,
    alignItems: 'center',
    padding: '16px',
    background: '#1a1a2e',
    borderRadius: 8,
    marginBottom: 8,
    border: '1px solid #2a2a4a',
  },
  label: { fontWeight: 700, color: '#e2b714', fontSize: 16 },
  gameName: { fontSize: 11, color: '#8892b0', fontWeight: 500, marginTop: 2 },
  status: { fontSize: 13, color: '#8892b0' },
  statusActive: { color: '#2ecc71', fontWeight: 600 },
  schedule: { fontSize: 12, color: '#8892b0', marginTop: 6, lineHeight: 1.45 },
  actions: { display: 'flex', gap: 10, flexWrap: 'wrap' },
  btn: {
    padding: '10px 18px',
    borderRadius: 8,
    border: 'none',
    cursor: 'pointer',
    fontSize: 14,
    fontWeight: 600,
    whiteSpace: 'nowrap',
  },
  btnStart: { background: '#27ae60', color: '#fff' },
  btnEnd: { background: '#e67e22', color: '#fff' },
  btnGold: {
    background: 'linear-gradient(135deg, #c9a227, #e8d48b)',
    color: '#1c1406',
  },
  btnGhost: {
    background: 'transparent',
    color: '#b8c5d6',
    border: '1px solid #2a2a4a',
  },
  btnDisabled: { background: '#333', color: '#666', cursor: 'not-allowed', opacity: 0.8 },
  forbidden: { textAlign: 'center', padding: 48, color: '#e74c3c', fontSize: 16 },
  closedHeader: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr 1fr 1fr',
    gap: 12,
    padding: '12px 16px',
    background: '#0f0f23',
    borderRadius: 8,
    marginBottom: 8,
    fontSize: 12,
    fontWeight: 700,
    color: '#8892b0',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
  },
  closedRow: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr 1fr 1fr',
    gap: 12,
    alignItems: 'center',
    padding: '14px 16px',
    background: '#1a1a2e',
    borderRadius: 8,
    marginBottom: 8,
    border: '1px solid #2a2a4a',
    fontSize: 14,
    color: '#ccc',
  },
  emptyClosed: { textAlign: 'center', padding: 32, color: '#8892b0', fontSize: 14 },
  multiplierRow: { display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', marginTop: 12 },
  input: {
    width: 110,
    padding: '10px 12px',
    borderRadius: 8,
    border: '1px solid #2a2a4a',
    background: '#0f0f23',
    color: '#fff',
    fontSize: 14,
  },
  badge: {
    display: 'inline-block',
    padding: '4px 10px',
    borderRadius: 999,
    fontSize: 12,
    fontWeight: 700,
    marginBottom: 10,
  },
  windows: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
    gap: 8,
    marginTop: 14,
  },
  windowItem: {
    background: '#0f0f23',
    borderRadius: 8,
    padding: '10px 12px',
    fontSize: 12,
    color: '#b8c5d6',
    border: '1px solid #2a2a4a',
  },
  msg: { marginTop: 10, fontSize: 13 },
};

function formatDate(iso: string) {
  return new Date(iso).toLocaleString('pl-PL', {
    dateStyle: 'short',
    timeStyle: 'short',
  });
}

function formatRemaining(iso: string | null) {
  if (!iso) return '—';
  const ms = new Date(iso).getTime() - Date.now();
  if (ms <= 0) return 'teraz';
  const totalMin = Math.round(ms / 60000);
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  if (h >= 48) {
    const d = Math.floor(h / 24);
    return `${d}d ${h % 24}h`;
  }
  if (h > 0) return `${h}h ${m}min`;
  return `${m} min`;
}

function scheduleText(st: TitanStatus) {
  const sch = st.schedule;
  if (!sch) {
    return 'Auto-fazy: czekają na pierwsze zabicie klanu (istniejące fazy bez zmian).';
  }
  if (sch.status === 'waiting_open') {
    return `Zbity ${sch.lastKilledAt ? formatDate(sch.lastKilledAt) : '—'}${
      sch.lastKilledByNick ? ` (${sch.lastKilledByNick})` : ''
    }. Auto-otwarcie za ${formatRemaining(sch.scheduledOpenAt)} · max respawn za ${formatRemaining(sch.maxRespawnAt)}.`;
  }
  if (sch.status === 'open' && sch.autoManaged) {
    return `Auto-faza otwarta. Max respawn za ${formatRemaining(sch.maxRespawnAt)} — jeśli klan nie zabije, sterowanie przejdzie na ręczne.`;
  }
  if (sch.status === 'manual') {
    return 'Sterowanie ręczne — max respawn minął bez zabicia klanu (ktoś inny zabił). Aktywuj / Zakończ ręcznie.';
  }
  return 'Auto-fazy: czekają na zabicie klanu.';
}

export default function AdminPage() {
  const [activeTab, setActiveTab] = useState<'activate' | 'closed'>('activate');
  const [statusByMonster, setStatusByMonster] = useState<Record<string, TitanStatus>>({});
  const [multiplier, setMultiplier] = useState(1);
  const [multiplierInput, setMultiplierInput] = useState('1');
  const [closedPhases, setClosedPhases] = useState<ClosedPhase[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingClosed, setLoadingClosed] = useState(false);
  const [forbidden, setForbidden] = useState(false);
  const [acting, setActing] = useState<string | null>(null);
  const [savingMult, setSavingMult] = useState(false);
  const [multMsg, setMultMsg] = useState('');

  const loadStatus = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await fetch('/api/admin/phase-status');
      if (res.status === 403 || res.status === 401) {
        setForbidden(true);
        setStatusByMonster({});
        return;
      }
      if (!res.ok) throw new Error('Błąd ładowania');
      const data = await res.json();
      const list = data.monsters || [];
      const byName: Record<string, TitanStatus> = {};
      list.forEach(
        (m: {
          monsterName: string;
          hasActivePhase: boolean;
          startedAt: string | null;
          phaseName: string | null;
          gameName?: string;
          respawn?: TitanStatus['respawn'];
          schedule?: ScheduleInfo | null;
        }) => {
          byName[m.monsterName] = {
            hasActivePhase: m.hasActivePhase,
            startedAt: m.startedAt,
            phaseName: m.phaseName,
            gameName: m.gameName,
            respawn: m.respawn,
            schedule: m.schedule,
          };
        }
      );
      setStatusByMonster(byName);
      if (typeof data.multiplier === 'number') {
        setMultiplier(data.multiplier);
        setMultiplierInput(String(data.multiplier));
      }
    } catch {
      setStatusByMonster({});
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  async function loadClosed() {
    setLoadingClosed(true);
    try {
      const res = await fetch('/api/admin/phases-closed');
      if (res.ok) {
        const data = await res.json();
        setClosedPhases(data.phases || []);
      } else {
        setClosedPhases([]);
      }
    } catch {
      setClosedPhases([]);
    } finally {
      setLoadingClosed(false);
    }
  }

  useEffect(() => {
    loadStatus();
    const id = setInterval(() => loadStatus(true), 30000);
    return () => clearInterval(id);
  }, [loadStatus]);

  useEffect(() => {
    if (activeTab === 'closed') loadClosed();
  }, [activeTab]);

  async function startPhase(monsterName: string) {
    setActing(monsterName);
    try {
      const res = await fetch('/api/admin/start-phase', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ monsterName }),
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || 'Błąd uruchomienia fazy');
        return;
      }
      await loadStatus(true);
    } catch (e) {
      alert('Błąd: ' + e);
    } finally {
      setActing(null);
    }
  }

  async function endPhase(monsterName: string) {
    if (!confirm(`Zakończyć fazę dla ${monsterName}? Odliczanie się zatrzyma, sesje trafią do rankingu.`)) return;
    setActing(monsterName);
    try {
      const res = await fetch('/api/admin/end-phase', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ monsterName }),
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || 'Błąd zakończenia fazy');
        return;
      }
      await loadStatus(true);
      if (activeTab === 'closed') await loadClosed();
    } catch (e) {
      alert('Błąd: ' + e);
    } finally {
      setActing(null);
    }
  }

  async function saveMultiplier() {
    setSavingMult(true);
    setMultMsg('');
    try {
      const res = await fetch('/api/admin/titan-respawn-settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ multiplier: Number(multiplierInput.replace(',', '.')) }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMultMsg(data.error || 'Nie udało się zapisać mnożnika');
        return;
      }
      setMultiplier(data.multiplier);
      setMultiplierInput(String(data.multiplier));
      setMultMsg('Zapisano mnożnik. Oczekujące auto-otwarcia przeliczono.');
      await loadStatus(true);
    } catch (e) {
      setMultMsg('Błąd: ' + e);
    } finally {
      setSavingMult(false);
    }
  }

  async function clearMultiplier() {
    setSavingMult(true);
    setMultMsg('');
    try {
      const res = await fetch('/api/admin/titan-respawn-settings', { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) {
        setMultMsg(data.error || 'Nie udało się usunąć mnożnika');
        return;
      }
      setMultiplier(1);
      setMultiplierInput('1');
      setMultMsg('Mnożnik usunięty — z powrotem pełne czasy respawnu.');
      await loadStatus(true);
    } catch (e) {
      setMultMsg('Błąd: ' + e);
    } finally {
      setSavingMult(false);
    }
  }

  if (loading && Object.keys(statusByMonster).length === 0 && !forbidden) {
    return (
      <div style={s.container}>
        <p style={{ color: '#888' }}>Ładowanie…</p>
      </div>
    );
  }

  if (forbidden) {
    return (
      <div style={s.container}>
        <div style={s.card}>
          <p style={s.forbidden}>Brak dostępu. Tylko administrator lub koordynator może zarządzać fazami.</p>
        </div>
      </div>
    );
  }

  const multiplierActive = Math.abs(multiplier - 1) > 0.0001;

  return (
    <div style={s.container}>
      <h1 style={s.title}>Panel admina — Fazy</h1>
      <p style={s.sub}>
        Zabicie tytana przez klan zamyka fazę i otwiera następną po minimalnym respie. Jeśli klan nie zabije, a minie max respawn — sterowanie wraca na ręczne (ktoś inny zabił). Istniejące fazy nie zmieniają się, dopóki nie przyjdzie zabicie.
      </p>

      <div style={s.card}>
        <span
          style={{
            ...s.badge,
            background: multiplierActive ? 'rgba(230, 126, 34, 0.15)' : 'rgba(46, 204, 113, 0.15)',
            color: multiplierActive ? '#e67e22' : '#2ecc71',
          }}
        >
          {multiplierActive ? `Mnożnik ×${multiplier}` : 'Brak mnożnika'}
        </span>
        <h2 style={s.cardTitle}>Mnożnik respawnu tytanów</h2>
        <p style={{ ...s.sub, marginBottom: 0 }}>
          Obie granice okna (min i max) mnożone są przez ułamek. Np. <strong>0.5</strong> = event skróconych respów o połowę. Usunięcie mnożnika wraca do ×1.
        </p>
        <div style={s.multiplierRow}>
          <input
            style={s.input}
            type="number"
            min={0.01}
            max={5}
            step={0.01}
            value={multiplierInput}
            onChange={(e) => setMultiplierInput(e.target.value)}
          />
          <button type="button" style={{ ...s.btn, ...s.btnGold }} disabled={savingMult} onClick={saveMultiplier}>
            {savingMult ? '…' : 'Zapisz mnożnik'}
          </button>
          <button
            type="button"
            style={{ ...s.btn, ...s.btnGhost, ...(!multiplierActive || savingMult ? s.btnDisabled : {}) }}
            disabled={!multiplierActive || savingMult}
            onClick={clearMultiplier}
          >
            Usuń mnożnik
          </button>
        </div>
        {multMsg ? <p style={{ ...s.msg, color: '#2ecc71' }}>{multMsg}</p> : null}
        <div style={s.windows}>
          {TITANS.map((t) => {
            const st = statusByMonster[t.monsterName];
            const win = st?.respawn;
            return (
              <div key={t.slug} style={s.windowItem}>
                <div style={{ color: '#e2b714', fontWeight: 700, marginBottom: 4 }}>{t.shortLabel}</div>
                <div>
                  {win
                    ? `${win.effectiveMin} – ${win.effectiveMax}`
                    : `${t.respawnMinMin} min – ${t.respawnMaxMin} min`}
                </div>
                {multiplierActive && win ? (
                  <div style={{ color: '#8892b0', marginTop: 2 }}>
                    baza: {win.baseMin} – {win.baseMax}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>

      <div style={s.tabs}>
        <button
          type="button"
          style={{ ...s.tab, ...(activeTab === 'activate' ? s.tabActive : {}) }}
          onClick={() => setActiveTab('activate')}
        >
          Uruchom fazę
        </button>
        <button
          type="button"
          style={{ ...s.tab, ...(activeTab === 'closed' ? s.tabActive : {}) }}
          onClick={() => setActiveTab('closed')}
        >
          Zamknięte fazy
        </button>
      </div>

      {activeTab === 'activate' && (
        <div style={s.card}>
          <div style={s.tableHeader}>
            <span>Tytan</span>
            <span>Status</span>
            <span>Akcje</span>
          </div>
          {TITANS.map((t) => {
            const st = statusByMonster[t.monsterName];
            const hasActive = st?.hasActivePhase ?? false;
            const sch = st?.schedule;
            const waiting = sch?.status === 'waiting_open';
            return (
              <div key={t.slug} style={s.row}>
                <div>
                  <div style={s.label}>{t.shortLabel}</div>
                  <div style={s.gameName}>{t.gameName}</div>
                </div>
                <div style={{ ...s.status, ...(hasActive ? s.statusActive : {}) }}>
                  {hasActive
                    ? `Aktywna od ${st?.startedAt ? formatDate(st.startedAt) : '—'} (${st?.phaseName ?? ''})`
                    : waiting
                      ? `Zamknięta — auto-otwarcie za ${formatRemaining(sch?.scheduledOpenAt ?? null)}`
                      : 'Brak aktywnej fazy — odliczanie od zera po Aktywuj'}
                  <div style={s.schedule}>{scheduleText(st || { hasActivePhase: false, startedAt: null, phaseName: null })}</div>
                </div>
                <div style={s.actions}>
                  <button
                    type="button"
                    style={{
                      ...s.btn,
                      ...s.btnStart,
                      ...(hasActive || acting ? s.btnDisabled : {}),
                    }}
                    disabled={hasActive || !!acting}
                    onClick={() => startPhase(t.monsterName)}
                    title="Uruchom zbieranie sesji od zera"
                  >
                    {acting === t.monsterName ? '…' : 'Aktywuj'}
                  </button>
                  <button
                    type="button"
                    style={{
                      ...s.btn,
                      ...s.btnEnd,
                      ...(!hasActive || acting ? s.btnDisabled : {}),
                    }}
                    disabled={!hasActive || !!acting}
                    onClick={() => endPhase(t.monsterName)}
                    title="Zakończ fazę i zlicz ranking"
                  >
                    {acting === t.monsterName ? '…' : 'Zakończ'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {activeTab === 'closed' && (
        <div style={s.card}>
          <div style={s.closedHeader}>
            <span>Faza</span>
            <span>Potwór</span>
            <span>Od</span>
            <span>Do</span>
          </div>
          {loadingClosed ? (
            <p style={s.emptyClosed}>Ładowanie…</p>
          ) : closedPhases.length === 0 ? (
            <p style={s.emptyClosed}>Brak zamkniętych faz.</p>
          ) : (
            closedPhases.map((p) => (
              <div key={p.id} style={s.closedRow}>
                <span>{p.phaseName}</span>
                <span>{p.monsterName}</span>
                <span>{formatDate(p.startedAt)}</span>
                <span>{p.endedAt ? formatDate(p.endedAt) : '—'}</span>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
