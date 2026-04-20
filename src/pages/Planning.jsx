// ──────────────────────────────────────────
// BNZ Planning System — Planning Page
// ──────────────────────────────────────────
import { useState, useMemo, Fragment } from 'react';
import {
  ChevronLeft, ChevronRight, Wand2,
  AlertTriangle, CheckCircle, XCircle, X, Plus, Clock, Zap,
  Users, ArrowRight,
} from 'lucide-react';
import useStore from '../store';
import {
  OPERATORS, SHIFTS, OVERTIME_SLOTS, MAX_OVERTIME_SLOTS,
  getWeekDates, getOperator, validateSchedule, getOvertimeMap,
} from '../data';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

export default function Planning() {
  const {
    currentWeekStart, nextWeek, prevWeek,
    schedule, generateSchedule, generateCustom, assignShift, removeShift,
    currentUser, validation,
  } = useStore();

  const [showAssignModal, setShowAssignModal] = useState(null);
  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [genMode, setGenMode] = useState('auto'); // 'auto' | 'manual'
  const [selectedOvertime, setSelectedOvertime] = useState(0);
  const [toast, setToast] = useState(null);

  // Manual mode state: which operators are assigned to each shift
  const [manualAssignment, setManualAssignment] = useState({
    matin: [],
    apres_midi: [],
    nuit: [],
  });

  const weekDates = useMemo(
    () => getWeekDates(new Date(currentWeekStart)),
    [currentWeekStart]
  );

  const currentSchedule = schedule[currentWeekStart] || null;
  const isAdmin = currentUser?.role === 'admin';

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  // ── Auto generate ──
  const handleAutoGenerate = () => {
    generateSchedule(selectedOvertime);
    setShowGenerateModal(false);
    showToast(`Planning auto généré (${selectedOvertime * 8}h sup) !`, 'success');
  };

  // ── Manual generate ──
  const handleManualGenerate = () => {
    const totalOps = manualAssignment.matin.length + manualAssignment.apres_midi.length + manualAssignment.nuit.length;
    if (totalOps === 0) {
      showToast('Assignez au moins un opérateur !', 'error');
      return;
    }
    generateCustom(manualAssignment, selectedOvertime);
    setShowGenerateModal(false);
    const totalSup = selectedOvertime * 8;
    showToast(
      totalSup > 0
        ? `Planning manuel généré avec ${totalSup}h sup !`
        : 'Planning manuel généré !',
      'success'
    );
  };

  // ── Toggle operator in manual assignment ──
  const toggleManualOp = (shiftKey, opId) => {
    setManualAssignment(prev => {
      const current = [...prev[shiftKey]];
      const idx = current.indexOf(opId);

      if (idx >= 0) {
        // Remove from this shift
        current.splice(idx, 1);
        return { ...prev, [shiftKey]: current };
      }

      // Remove from any other shift first
      const updated = { ...prev };
      Object.keys(updated).forEach(key => {
        updated[key] = updated[key].filter(id => id !== opId);
      });

      // Add to this shift
      updated[shiftKey] = [...updated[shiftKey], opId];
      return updated;
    });
  };

  // Check if operator is in any manual shift
  const getManualShiftForOp = (opId) => {
    for (const [shift, ops] of Object.entries(manualAssignment)) {
      if (ops.includes(opId)) return shift;
    }
    return null;
  };

  // ── Other handlers ──
  const handleAssign = (operatorId) => {
    if (!showAssignModal) return;
    const { dateStr, shiftType } = showAssignModal;
    assignShift(dateStr, shiftType, operatorId);
    setShowAssignModal(null);
    showToast(`${getOperator(operatorId)?.nom} assigné`);
  };

  const handleRemove = (dateStr, shiftType, operatorId) => {
    removeShift(dateStr, shiftType, operatorId);
    showToast('Opérateur retiré', 'warning');
  };

  const weekLabel = useMemo(() => {
    if (weekDates.length === 0) return '';
    const start = weekDates[0].date;
    const end = weekDates[6].date;
    return `${format(start, 'd MMM', { locale: fr })} — ${format(end, 'd MMM yyyy', { locale: fr })}`;
  }, [weekDates]);

  const currentValidation = currentSchedule ? validateSchedule(currentSchedule) : null;

  const overtimeMap = useMemo(
    () => currentSchedule ? getOvertimeMap(currentSchedule) : new Set(),
    [currentSchedule]
  );

  const getSlotOperators = (dateStr, shiftId) => {
    const slot = currentSchedule?.[dateStr]?.[shiftId];
    if (!slot) return [];
    return Array.isArray(slot) ? slot : [slot];
  };

  const openGenerateModal = () => {
    setSelectedOvertime(0);
    setGenMode('auto');
    setManualAssignment({ matin: [], apres_midi: [], nuit: [] });
    setShowGenerateModal(true);
  };

  return (
    <div className="fade-in">
      {/* ── Header ── */}
      <div className="planning-header">
        <div className="planning-nav">
          <button className="planning-nav-btn" onClick={prevWeek}><ChevronLeft size={18} /></button>
          <div className="planning-week-label">{weekLabel}</div>
          <button className="planning-nav-btn" onClick={nextWeek}><ChevronRight size={18} /></button>
        </div>
        {isAdmin && (
          <div className="planning-actions">
            <button className="btn btn-primary" onClick={openGenerateModal}>
              <Wand2 size={16} /> Générer le planning
            </button>
          </div>
        )}
      </div>

      {/* ── Operator Legend ── */}
      <div className="operator-legend">
        {OPERATORS.map(op => (
          <div key={op.id} className="legend-item">
            <div className="legend-dot" style={{ background: op.couleur }} />
            <span>{op.nom}</span>
          </div>
        ))}
      </div>

      {/* ── Calendar ── */}
      {currentSchedule ? (
        <div className="calendar-container slide-up">
          <div className="calendar-grid">
            <div className="calendar-header-cell" style={{ background: 'var(--surface-container-low, #f2f4f6)' }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>SHIFT</div>
            </div>
            {weekDates.map(day => {
              const isToday = day.dateStr === format(new Date(), 'yyyy-MM-dd');
              return (
                <div key={day.dateStr}
                  className={`calendar-header-cell ${day.isWeekend ? 'weekend' : ''} ${isToday ? 'today' : ''}`}>
                  <div className="calendar-header-day">{day.dayShort}</div>
                  <div className="calendar-header-date">{day.dayNum}</div>
                </div>
              );
            })}
            {SHIFTS.map(shift => (
              <Fragment key={shift.id}>
                <div className="calendar-shift-label">
                  <div className="calendar-shift-name">{shift.icon} {shift.label}</div>
                  <div className="calendar-shift-time">{shift.horaire}</div>
                </div>
                {weekDates.map(day => {
                  const opIds = getSlotOperators(day.dateStr, shift.id);
                  return (
                    <div key={`${day.dateStr}-${shift.id}`} className="calendar-cell"
                      onClick={() => {
                        if (isAdmin) setShowAssignModal({
                          dateStr: day.dateStr, shiftType: shift.id,
                          dayName: day.dayName, shiftLabel: shift.label,
                        });
                      }}>
                      {opIds.length > 0 ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 4, width: '100%' }}>
                          {opIds.map(opId => {
                            const operator = getOperator(opId);
                            if (!operator) return null;
                            const isOT = overtimeMap.has(`${day.dateStr}|${shift.id}|${opId}`);
                            return (
                              <div key={opId} className="operator-chip" style={{ background: operator.couleur, position: 'relative' }}>
                                {operator.nom}
                                {isOT && (
                                  <span style={{
                                    background: '#1a1a1a', color: '#fff',
                                    fontSize: '0.5rem', fontWeight: 800,
                                    padding: '1px 5px', borderRadius: '4px',
                                    marginLeft: 4, letterSpacing: '0.5px',
                                    textTransform: 'uppercase', lineHeight: 1.4,
                                  }}>SUP</span>
                                )}
                                {isAdmin && (
                                  <button className="remove-btn" onClick={(e) => {
                                    e.stopPropagation();
                                    handleRemove(day.dateStr, shift.id, opId);
                                  }}>×</button>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="empty-slot" title={isAdmin ? 'Cliquer pour assigner' : ''}>
                          {isAdmin ? <Plus size={14} /> : '—'}
                        </div>
                      )}
                    </div>
                  );
                })}
              </Fragment>
            ))}
          </div>
        </div>
      ) : (
        <div className="calendar-container">
          <div className="empty-state">
            <div className="empty-state-icon"><Wand2 size={32} /></div>
            <h3>Aucun planning pour cette semaine</h3>
            <p>{isAdmin ? 'Choisissez le mode automatique ou manuel.' : 'Le planning n\'a pas encore été généré.'}</p>
            {isAdmin && (
              <button className="btn btn-primary" onClick={openGenerateModal}>
                <Wand2 size={16} /> Générer le planning
              </button>
            )}
          </div>
        </div>
      )}

      {/* ── Validation Panel ── */}
      {currentValidation && (
        <div className="validation-panel slide-up">
          <div className="section-card">
            <div className="section-card-header">
              <div className="section-card-title"><CheckCircle size={16} /> Heures par opérateur</div>
            </div>
            <div className="section-card-body">
              <div className="hours-grid">
                {OPERATORS.map(op => {
                  const h = currentValidation.hours[op.id] || 0;
                  const ot = currentValidation.overtimeHours?.[op.id] || 0;
                  const isValid = h === 40;
                  const pct = Math.min((h / 40) * 100, 100);
                  return (
                    <div key={op.id} className="hours-card">
                      <div className="hours-avatar" style={{ background: op.couleur }}>{op.avatar}</div>
                      <div className="hours-info">
                        <div className="hours-name">{op.nom}</div>
                        <div className={`hours-value ${isValid ? 'valid' : 'invalid'}`}>
                          {h}h / 40h {isValid ? '✓' : '⚠'}
                          {ot > 0 && (
                            <span style={{ color: 'var(--warning)', marginLeft: 6, fontSize: '0.7rem' }}>+{ot}h sup</span>
                          )}
                        </div>
                        <div className="hours-bar">
                          <div className="hours-bar-fill" style={{
                            width: `${pct}%`,
                            background: isValid ? 'var(--success)' : h > 40 ? 'var(--danger)' : 'var(--warning)',
                          }} />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="section-card">
            <div className="section-card-header">
              <div className="section-card-title"><AlertTriangle size={16} /> Validation</div>
              <span className={`header-badge ${currentValidation.isValid ? 'live' : ''}`}
                style={!currentValidation.isValid ? {
                  background: 'var(--danger-bg, rgba(239,68,68,0.08))', color: 'var(--danger)',
                } : {}}>
                {currentValidation.isValid ? 'Valide' : 'Erreurs'}
              </span>
            </div>
            <div className="section-card-body">
              <div className="validation-messages">
                {currentValidation.errors.map((err, i) => (
                  <div key={`e-${i}`} className="validation-msg error"><XCircle size={14} /> {err}</div>
                ))}
                {currentValidation.warnings.map((warn, i) => (
                  <div key={`w-${i}`} className="validation-msg warning"><AlertTriangle size={14} /> {warn}</div>
                ))}
                {currentValidation.isValid && currentValidation.warnings.length === 0 && (
                  <div className="validation-msg success"><CheckCircle size={14} /> Toutes les contraintes respectées ✓</div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════
           GENERATE MODAL — Auto + Manual Tabs
         ══════════════════════════════════════════ */}
      {showGenerateModal && (
        <div className="modal-overlay" onClick={() => setShowGenerateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ minWidth: 560, maxWidth: 620 }}>
            <div className="modal-header">
              <div className="modal-title">
                <Wand2 size={18} style={{ color: 'var(--primary)', marginRight: 8 }} />
                Générer le planning
              </div>
              <button className="modal-close" onClick={() => setShowGenerateModal(false)}>
                <X size={16} />
              </button>
            </div>

            {/* ── Mode Tabs ── */}
            <div style={{
              display: 'flex', gap: 4, marginBottom: 24,
              background: 'var(--surface-container-low, #f2f4f6)',
              padding: 4, borderRadius: 'var(--radius-lg, 16px)',
            }}>
              {[
                { key: 'auto', label: 'Automatique', icon: <Wand2 size={14} /> },
                { key: 'manual', label: 'Manuel', icon: <Users size={14} /> },
              ].map(tab => (
                <button key={tab.key} onClick={() => setGenMode(tab.key)}
                  style={{
                    flex: 1, padding: '10px 16px', borderRadius: 'var(--radius-md, 12px)',
                    border: 'none', cursor: 'pointer', fontWeight: 600, fontSize: '0.82rem',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                    background: genMode === tab.key ? 'white' : 'transparent',
                    color: genMode === tab.key ? 'var(--primary, #4F46E5)' : 'var(--text-muted)',
                    boxShadow: genMode === tab.key ? '0 1px 4px rgba(0,0,0,0.08)' : 'none',
                    transition: 'all 150ms ease',
                  }}>
                  {tab.icon} {tab.label}
                </button>
              ))}
            </div>

            {/* ══ AUTO MODE ══ */}
            {genMode === 'auto' && (
              <>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-tertiary)', marginBottom: 20 }}>
                  Choisissez combien d'heures sup à répartir entre les opérateurs.
                </div>

                {/* Overtime buttons */}
                <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
                  {Array.from({ length: MAX_OVERTIME_SLOTS + 1 }, (_, i) => (
                    <button key={i} onClick={() => setSelectedOvertime(i)}
                      style={{
                        flex: 1, padding: '14px 8px', borderRadius: 'var(--radius-lg, 16px)',
                        border: selectedOvertime === i ? '2px solid var(--primary, #4F46E5)' : '2px solid var(--surface-container, #eceef0)',
                        background: selectedOvertime === i ? 'var(--primary-dim, rgba(79,70,229,0.06))' : 'var(--surface-container-lowest, #fff)',
                        cursor: 'pointer', transition: 'all 150ms ease', textAlign: 'center',
                      }}>
                      <div style={{ fontSize: '1.4rem', fontWeight: 800, lineHeight: 1,
                        color: selectedOvertime === i ? 'var(--primary, #4F46E5)' : 'var(--on-surface, #191c1e)',
                      }}>{i * 8}h</div>
                      <div style={{ fontSize: '0.62rem', color: 'var(--text-muted)', marginTop: 4 }}>
                        {i === 0 ? 'Aucune' : `${i} slot${i > 1 ? 's' : ''}`}
                      </div>
                    </button>
                  ))}
                </div>

                {/* Detail */}
                {selectedOvertime > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 20 }}>
                    {OVERTIME_SLOTS.slice(0, selectedOvertime).map((slot, idx) => {
                      const op = OPERATORS.find(o => o.id === slot.operatorId);
                      return (
                        <div key={slot.id} style={{
                          display: 'flex', alignItems: 'center', gap: 10,
                          padding: '10px 14px', borderRadius: 'var(--radius-md, 12px)',
                          background: 'var(--surface-container-low, #f2f4f6)',
                          fontSize: '0.8rem',
                        }}>
                          <div style={{
                            width: 22, height: 22, borderRadius: '50%', minWidth: 22,
                            background: 'var(--warning, #d97706)', color: 'white',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            fontWeight: 800, fontSize: '0.65rem',
                          }}>{idx + 1}</div>
                          <div style={{ flex: 1, fontWeight: 500 }}>{slot.label}</div>
                          <div style={{
                            width: 20, height: 20, borderRadius: '50%',
                            background: op?.couleur, color: 'white',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            fontWeight: 700, fontSize: '0.55rem',
                          }}>{op?.avatar}</div>
                          <span style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--warning, #d97706)' }}>
                            {op?.nom} +8h
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}

                <button className="btn btn-primary" onClick={handleAutoGenerate}
                  style={{ width: '100%', justifyContent: 'center', padding: '14px', fontSize: '0.88rem' }}>
                  <Zap size={18} /> Générer avec {selectedOvertime * 8}h sup
                </button>
              </>
            )}

            {/* ══ MANUAL MODE ══ */}
            {genMode === 'manual' && (
              <>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-tertiary)', marginBottom: 20 }}>
                  Cliquez sur un opérateur pour l'assigner à un shift. Le système distribue les jours.
                </div>

                {/* 3 Shift Columns */}
                <div style={{ display: 'flex', gap: 12, marginBottom: 20 }}>
                  {SHIFTS.map(shift => {
                    const assignedOps = manualAssignment[shift.id] || [];
                    const isNight = shift.id === 'nuit';

                    return (
                      <div key={shift.id} style={{
                        flex: 1, borderRadius: 'var(--radius-lg, 16px)',
                        background: 'var(--surface-container-low, #f2f4f6)',
                        padding: 14, minHeight: 200,
                      }}>
                        {/* Shift header */}
                        <div style={{
                          textAlign: 'center', marginBottom: 12,
                          paddingBottom: 10,
                          borderBottom: '1px solid var(--surface-container, #eceef0)',
                        }}>
                          <div style={{ fontSize: '1.3rem', marginBottom: 2 }}>{shift.icon}</div>
                          <div style={{ fontWeight: 700, fontSize: '0.85rem', color: 'var(--on-surface, #191c1e)' }}>
                            {shift.label}
                          </div>
                          <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>{shift.horaire}</div>
                          {isNight && (
                            <div style={{
                              fontSize: '0.62rem', color: 'var(--warning, #d97706)',
                              marginTop: 4, fontWeight: 600,
                            }}>⚠ Max 1 opérateur</div>
                          )}
                        </div>

                        {/* Operator chips — click to assign */}
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                          {OPERATORS.map(op => {
                            const isInThisShift = assignedOps.includes(op.id);
                            const currentShift = getManualShiftForOp(op.id);
                            const isInOtherShift = currentShift && currentShift !== shift.id;
                            const nightFull = isNight && assignedOps.length >= 1 && !isInThisShift;

                            return (
                              <button key={op.id}
                                onClick={() => {
                                  if (!nightFull || isInThisShift) {
                                    toggleManualOp(shift.id, op.id);
                                  }
                                }}
                                style={{
                                  display: 'flex', alignItems: 'center', gap: 8,
                                  padding: '8px 10px', borderRadius: 'var(--radius-md, 12px)',
                                  border: isInThisShift
                                    ? `2px solid ${op.couleur}`
                                    : '2px solid transparent',
                                  background: isInThisShift
                                    ? op.couleur + '15'
                                    : nightFull
                                      ? 'var(--surface-container, #eceef0)'
                                      : 'var(--surface-container-lowest, #fff)',
                                  cursor: nightFull && !isInThisShift ? 'not-allowed' : 'pointer',
                                  opacity: (isInOtherShift || nightFull) && !isInThisShift ? 0.35 : 1,
                                  transition: 'all 150ms ease',
                                  width: '100%', textAlign: 'left',
                                }}>
                                <div style={{
                                  width: 24, height: 24, borderRadius: '50%', minWidth: 24,
                                  background: op.couleur, color: 'white',
                                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                                  fontWeight: 700, fontSize: '0.6rem',
                                }}>{op.avatar}</div>
                                <div style={{
                                  fontSize: '0.78rem', fontWeight: isInThisShift ? 700 : 500,
                                  color: isInThisShift ? 'var(--on-surface, #191c1e)' : 'var(--text-tertiary, #6b7280)',
                                }}>{op.nom}</div>
                                {isInThisShift && (
                                  <CheckCircle size={14} style={{
                                    marginLeft: 'auto', color: op.couleur,
                                  }} />
                                )}
                              </button>
                            );
                          })}
                        </div>

                        {/* Count */}
                        <div style={{
                          textAlign: 'center', marginTop: 10, fontSize: '0.7rem',
                          color: assignedOps.length > 0 ? 'var(--success, #059669)' : 'var(--text-muted)',
                          fontWeight: 600,
                        }}>
                          {assignedOps.length} opérateur{assignedOps.length !== 1 ? 's' : ''}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Preview summary */}
                <div style={{
                  padding: '14px 18px', borderRadius: 'var(--radius-md, 12px)',
                  background: 'var(--surface-container-low, #f2f4f6)',
                  marginBottom: 16,
                }}>
                  <div style={{
                    fontSize: '0.72rem', fontWeight: 600, color: 'var(--text-muted)',
                    textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 8,
                  }}>Aperçu de la distribution</div>

                  {SHIFTS.map(shift => {
                    const ops = manualAssignment[shift.id] || [];
                    if (ops.length === 0) return null;

                    let distribution = '';
                    if (ops.length === 1) distribution = `${getOperator(ops[0])?.nom} → Lun–Ven`;
                    else if (ops.length === 2) distribution = `${getOperator(ops[0])?.nom} Lun–Ven + ${getOperator(ops[1])?.nom} Mer–Dim`;
                    else if (ops.length >= 3) distribution = `${getOperator(ops[0])?.nom} Lun–Ven, ${getOperator(ops[1])?.nom} Mer–Dim, ${getOperator(ops[2])?.nom} Mar–Sam`;

                    return (
                      <div key={shift.id} style={{
                        display: 'flex', alignItems: 'center', gap: 8,
                        fontSize: '0.78rem', marginBottom: 4,
                      }}>
                        <span style={{ minWidth: 24 }}>{shift.icon}</span>
                        <span style={{ fontWeight: 600, color: 'var(--on-surface, #191c1e)', minWidth: 75 }}>
                          {shift.label}:
                        </span>
                        <span style={{ color: 'var(--text-tertiary, #6b7280)' }}>{distribution}</span>
                      </div>
                    );
                  })}

                  {Object.values(manualAssignment).every(a => a.length === 0) && (
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', textAlign: 'center' }}>
                      Cliquez sur les opérateurs ci-dessus pour les assigner
                    </div>
                  )}
                </div>

                {/* ── Overtime Selector (shared with auto) ── */}
                <div style={{
                  padding: '14px 18px', borderRadius: 'var(--radius-md, 12px)',
                  background: 'var(--surface-container-low, #f2f4f6)',
                  marginBottom: 16,
                }}>
                  <div style={{
                    fontSize: '0.72rem', fontWeight: 600, color: 'var(--text-muted)',
                    textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 10,
                  }}>
                    Heures supplémentaires
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    {Array.from({ length: MAX_OVERTIME_SLOTS + 1 }, (_, i) => (
                      <button key={i} onClick={() => setSelectedOvertime(i)}
                        style={{
                          flex: 1, padding: '10px 4px', borderRadius: 'var(--radius-md, 12px)',
                          border: selectedOvertime === i ? '2px solid var(--primary, #4F46E5)' : '2px solid var(--surface-container, #eceef0)',
                          background: selectedOvertime === i ? 'var(--primary-dim, rgba(79,70,229,0.06))' : 'var(--surface-container-lowest, #fff)',
                          cursor: 'pointer', transition: 'all 150ms ease', textAlign: 'center',
                        }}>
                        <div style={{
                          fontSize: '1.1rem', fontWeight: 800, lineHeight: 1,
                          color: selectedOvertime === i ? 'var(--primary, #4F46E5)' : 'var(--on-surface, #191c1e)',
                        }}>{i * 8}h</div>
                        <div style={{ fontSize: '0.58rem', color: 'var(--text-muted)', marginTop: 3 }}>
                          {i === 0 ? 'Aucune' : `${i} slot${i > 1 ? 's' : ''}`}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                <button className="btn btn-primary" onClick={handleManualGenerate}
                  disabled={Object.values(manualAssignment).every(a => a.length === 0)}
                  style={{
                    width: '100%', justifyContent: 'center', padding: '14px', fontSize: '0.88rem',
                    opacity: Object.values(manualAssignment).every(a => a.length === 0) ? 0.5 : 1,
                  }}>
                  <ArrowRight size={18} /> Générer avec {selectedOvertime * 8}h sup
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* ── Assign Modal ── */}
      {showAssignModal && (
        <div className="modal-overlay" onClick={() => setShowAssignModal(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">Assigner un opérateur</div>
              <button className="modal-close" onClick={() => setShowAssignModal(null)}><X size={16} /></button>
            </div>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-tertiary)', marginBottom: 20 }}>
              {showAssignModal.dayName} — {showAssignModal.shiftLabel}
            </div>
            <div className="modal-body">
              <div className="operator-select-list">
                {OPERATORS.map(op => {
                  const slotOps = getSlotOperators(showAssignModal.dateStr, showAssignModal.shiftType);
                  const alreadyInSlot = slotOps.includes(op.id);
                  return (
                    <button key={op.id}
                      className={`operator-select-item ${alreadyInSlot ? 'disabled' : ''}`}
                      onClick={() => { if (!alreadyInSlot) handleAssign(op.id); }}
                      disabled={alreadyInSlot}>
                      <div className="operator-select-avatar" style={{ background: op.couleur }}>{op.avatar}</div>
                      <div>
                        <div className="operator-select-name">{op.nom}</div>
                        {alreadyInSlot && (
                          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Déjà dans ce shift</div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Toast ── */}
      {toast && (
        <div className="toast-container">
          <div className={`toast ${toast.type}`}>
            {toast.type === 'success' && <CheckCircle size={16} />}
            {toast.type === 'warning' && <AlertTriangle size={16} />}
            {toast.type === 'error' && <XCircle size={16} />}
            {toast.message}
          </div>
        </div>
      )}
    </div>
  );
}
