// ──────────────────────────────────────────
// BNZ Planning System — Dashboard Page
// ──────────────────────────────────────────
import { useMemo } from 'react';
import {
  Users, Calendar, Wrench, AlertTriangle,
  Clock, Activity, CheckCircle, XCircle,
} from 'lucide-react';
import useStore from '../store';
import { OPERATORS, SHIFTS, MACHINES, getWeekDates } from '../data';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

export default function Dashboard() {
  const {
    schedule, currentWeekStart,
    machineStatus, panneHistory,
    setActiveTab,
  } = useStore();

  const weekDates = useMemo(() => getWeekDates(new Date(currentWeekStart)), [currentWeekStart]);
  const currentSchedule = schedule[currentWeekStart] || null;

  const activePannes = panneHistory.filter(p => p.status === 'active').length;
  const machinesOk = Object.values(machineStatus).filter(s => s === 'OK').length;

  const getCurrentShiftInfo = () => {
    const h = new Date().getHours();
    if (h >= 6 && h < 14) return SHIFTS[0];
    if (h >= 14 && h < 22) return SHIFTS[1];
    return SHIFTS[2];
  };

  const currentShift = getCurrentShiftInfo();

  // Who's working now?
  const todayStr = format(new Date(), 'yyyy-MM-dd');
  const todayShifts = currentSchedule?.[todayStr] || {};
  const currentSlot = todayShifts[currentShift.id];
  const currentOperatorIds = Array.isArray(currentSlot) ? currentSlot : (currentSlot ? [currentSlot] : []);
  const currentOperators = currentOperatorIds.map(id => OPERATORS.find(o => o.id === id)).filter(Boolean);

  return (
    <div className="fade-in">
      {/* ── Current Shift Bar ── */}
      <div className="current-shift-bar stagger">
        {SHIFTS.map(shift => (
          <div
            key={shift.id}
            className={`current-shift-item ${shift.id === currentShift.id ? 'active' : ''}`}
          >
            <div className="shift-icon-box">{shift.icon}</div>
            <div className="shift-details">
              <div className="shift-label">{shift.label}</div>
              <div className="shift-time">{shift.horaire}</div>
            </div>
            {shift.id === currentShift.id && (
              <div className="header-badge live" style={{ marginLeft: 'auto' }}>
                En cours
              </div>
            )}
          </div>
        ))}
      </div>

      {/* ── Stats Grid ── */}
      <div className="dashboard-grid stagger">
        <div className="stat-card">
          <div className="stat-card-header">
            <div className="stat-card-icon purple"><Users size={20} /></div>
            <span className="stat-card-label">Opérateurs</span>
          </div>
          <div className="stat-card-value">{OPERATORS.length}</div>
          <div className="stat-card-desc">Personnel actif</div>
        </div>

        <div className="stat-card">
          <div className="stat-card-header">
            <div className="stat-card-icon green"><CheckCircle size={20} /></div>
            <span className="stat-card-label">Machines OK</span>
          </div>
          <div className="stat-card-value">{machinesOk}/{MACHINES.length}</div>
          <div className="stat-card-desc">En fonctionnement</div>
        </div>

        <div className="stat-card">
          <div className="stat-card-header">
            <div className="stat-card-icon amber"><Clock size={20} /></div>
            <span className="stat-card-label">Shift Actuel</span>
          </div>
          <div className="stat-card-value" style={{ fontSize: '1.5rem' }}>
            {currentShift.label}
          </div>
          <div className="stat-card-desc">{currentShift.horaire}</div>
        </div>

        <div className="stat-card">
          <div className="stat-card-header">
            <div className="stat-card-icon red"><AlertTriangle size={20} /></div>
            <span className="stat-card-label">Pannes Actives</span>
          </div>
          <div className="stat-card-value">{activePannes}</div>
          <div className="stat-card-desc">
            {activePannes === 0 ? 'Aucune panne' : 'Intervention requise'}
          </div>
        </div>
      </div>

      {/* ── Sections ── */}
      <div className="dashboard-sections">
        {/* Current Shift Detail */}
        <div className="section-card slide-up">
          <div className="section-card-header">
            <div className="section-card-title">
              <Activity size={18} />
              Situation Actuelle
            </div>
            <button className="btn btn-sm btn-outline" onClick={() => setActiveTab('planning')}>
              Voir le planning
            </button>
          </div>
          <div className="section-card-body">
            {currentOperators.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {currentOperators.map(op => (
                  <div key={op.id} style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                    <div
                      className="hours-avatar"
                      style={{ background: op.couleur, width: 48, height: 48, fontSize: '1.1rem' }}
                    >
                      {op.avatar}
                    </div>
                    <div>
                      <div style={{ fontSize: '1.1rem', fontWeight: 700 }}>
                        {op.nom}
                      </div>
                      <div style={{ color: 'var(--text-tertiary)', fontSize: '0.85rem' }}>
                        En poste — {currentShift.label} ({currentShift.horaire})
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ color: 'var(--text-tertiary)', padding: '20px 0', textAlign: 'center' }}>
                <Calendar size={32} style={{ opacity: 0.3, marginBottom: 8 }} /><br />
                Aucun planning généré pour aujourd'hui.
                <br />
                <button
                  className="btn btn-primary btn-sm"
                  style={{ marginTop: 12 }}
                  onClick={() => setActiveTab('planning')}
                >
                  Générer le planning
                </button>
              </div>
            )}

            {/* Machines mini status */}
            <div style={{
              display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)',
              gap: 10, marginTop: 20
            }}>
              {MACHINES.map(machine => {
                const status = machineStatus[machine.id];
                return (
                  <div key={machine.id} style={{
                    padding: '14px',
                    background: status === 'OK' ? 'var(--success-dim)' : 'var(--danger-dim)',
                    borderRadius: 'var(--radius-md)',
                    border: `1px solid ${status === 'OK' ? 'rgba(16,185,129,0.15)' : 'rgba(239,68,68,0.15)'}`,
                    display: 'flex', alignItems: 'center', gap: 10,
                  }}>
                    <div className={`machine-status-dot ${status === 'OK' ? 'ok' : 'panne'}`} />
                    <div>
                      <div style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: '0.9rem',
                        color: status === 'OK' ? 'var(--success)' : 'var(--danger)'
                      }}>
                        {machine.id}
                      </div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-tertiary)' }}>
                        {status === 'OK' ? 'Opérationnel' : 'En panne'}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Recent Activity */}
        <div className="section-card slide-up">
          <div className="section-card-header">
            <div className="section-card-title">
              <Clock size={18} />
              Historique Récent
            </div>
            <button className="btn btn-sm btn-outline" onClick={() => setActiveTab('maintenance')}>
              Voir tout
            </button>
          </div>
          <div className="section-card-body">
            {panneHistory.length === 0 ? (
              <div style={{ color: 'var(--text-tertiary)', textAlign: 'center', padding: '30px 0', fontSize: '0.85rem' }}>
                Aucune activité récente
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {panneHistory.slice(0, 5).map(entry => (
                  <div key={entry.id} style={{
                    display: 'flex', alignItems: 'center', gap: 12,
                    padding: '10px 14px',
                    background: 'var(--bg-medium)',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--border-subtle)',
                  }}>
                    <div style={{
                      width: 8, height: 8, borderRadius: '50%',
                      background: entry.status === 'active' ? 'var(--danger)' : 'var(--success)',
                      boxShadow: entry.status === 'active'
                        ? '0 0 8px rgba(239,68,68,0.5)'
                        : '0 0 8px rgba(16,185,129,0.5)',
                    }} />
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: '0.82rem', fontWeight: 600 }}>
                        <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--accent-primary-light)' }}>
                          {entry.machineId}
                        </span>
                        {' — '}
                        {entry.status === 'active' ? 'Panne signalée' : 'Résolue'}
                      </div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-tertiary)' }}>
                        {entry.auteur} • {format(new Date(entry.date), 'dd MMM HH:mm', { locale: fr })}
                      </div>
                    </div>
                    <span className={`history-status ${entry.status}`}>
                      {entry.status === 'active' ? 'Active' : 'Résolue'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
