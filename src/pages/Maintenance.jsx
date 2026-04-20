// ──────────────────────────────────────────
// BNZ Planning System — Maintenance Page
// ──────────────────────────────────────────
import { useState } from 'react';
import {
  Wrench, AlertTriangle, CheckCircle, XCircle,
  X, Send, Clock, Activity, Shield,
} from 'lucide-react';
import useStore from '../store';
import { MACHINES } from '../data';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

export default function Maintenance() {
  const {
    machineStatus, panneHistory,
    reportPanne, resolvePanne,
    currentUser,
  } = useStore();

  const [showReportModal, setShowReportModal] = useState(null);
  const [description, setDescription] = useState('');
  const [toast, setToast] = useState(null);

  const isAdmin = currentUser?.role === 'admin';

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleReport = () => {
    if (!showReportModal || !description.trim()) return;
    reportPanne(showReportModal, description, currentUser?.nom || 'Inconnu');
    setShowReportModal(null);
    setDescription('');
    showToast('Panne signalée avec succès', 'error');
  };

  const handleResolve = (panneId, machineId) => {
    resolvePanne(panneId, machineId);
    showToast('Panne résolue ✓', 'success');
  };

  return (
    <div className="fade-in">
      {/* ── Machine Cards ── */}
      <div className="maintenance-grid stagger">
        {MACHINES.map(machine => {
          const status = machineStatus[machine.id];
          const isPanne = status === 'Panne';

          return (
            <div key={machine.id} className={`machine-card ${isPanne ? 'panne' : ''}`}>
              <div className="machine-card-header">
                <div className="machine-card-info">
                  <div className={`machine-icon ${isPanne ? 'panne' : 'ok'}`}>
                    {isPanne ? '⚠️' : '⚙️'}
                  </div>
                  <div>
                    <div className="machine-name">{machine.id}</div>
                    <div className="machine-type">{machine.type}</div>
                  </div>
                </div>
                <div className={`machine-status-badge ${isPanne ? 'panne' : 'ok'}`}>
                  <div className={`machine-status-dot ${isPanne ? 'panne' : 'ok'}`} />
                  {isPanne ? 'Panne' : 'OK'}
                </div>
              </div>

              <div className="machine-card-body">
                <div className="machine-card-desc">
                  {machine.description}
                </div>
                <div className="machine-card-actions">
                  {!isPanne ? (
                    <button
                      className="btn btn-sm btn-danger"
                      onClick={() => setShowReportModal(machine.id)}
                    >
                      <AlertTriangle size={14} />
                      Signaler une panne
                    </button>
                  ) : (
                    <>
                      {isAdmin && (() => {
                        const activePanne = panneHistory.find(
                          p => p.machineId === machine.id && p.status === 'active'
                        );
                        return activePanne ? (
                          <button
                            className="btn btn-sm btn-success"
                            onClick={() => handleResolve(activePanne.id, machine.id)}
                          >
                            <CheckCircle size={14} />
                            Résoudre la panne
                          </button>
                        ) : null;
                      })()}
                      <span style={{
                        fontSize: '0.78rem',
                        color: 'var(--danger)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        animation: 'panneBadge 1.5s ease-in-out infinite',
                      }}>
                        <AlertTriangle size={14} />
                        Intervention requise
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* ── History ── */}
      <div className="section-card slide-up">
        <div className="section-card-header">
          <div className="section-card-title">
            <Clock size={18} />
            Historique des pannes
          </div>
          <span style={{
            fontSize: '0.78rem',
            color: 'var(--text-tertiary)',
            fontFamily: 'var(--font-mono)',
          }}>
            {panneHistory.length} entrée{panneHistory.length > 1 ? 's' : ''}
          </span>
        </div>
        <div className="section-card-body" style={{ padding: 0 }}>
          {panneHistory.length === 0 ? (
            <div className="empty-state" style={{ padding: '40px 20px' }}>
              <div className="empty-state-icon">
                <Shield size={28} />
              </div>
              <h3>Aucune panne enregistrée</h3>
              <p>
                Toutes les machines fonctionnent normalement.
                Les pannes signalées apparaîtront ici.
              </p>
            </div>
          ) : (
            <table className="history-table">
              <thead>
                <tr>
                  <th>Machine</th>
                  <th>Description</th>
                  <th>Signalé par</th>
                  <th>Date</th>
                  <th>Statut</th>
                  {isAdmin && <th>Action</th>}
                </tr>
              </thead>
              <tbody>
                {panneHistory.map(entry => (
                  <tr key={entry.id}>
                    <td>
                      <span className="history-machine">{entry.machineId}</span>
                    </td>
                    <td style={{ maxWidth: 250, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {entry.description}
                    </td>
                    <td>{entry.auteur}</td>
                    <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem' }}>
                      {format(new Date(entry.date), 'dd MMM yyyy HH:mm', { locale: fr })}
                    </td>
                    <td>
                      <span className={`history-status ${entry.status}`}>
                        {entry.status === 'active' ? '⚠ Active' : '✓ Résolue'}
                      </span>
                    </td>
                    {isAdmin && (
                      <td>
                        {entry.status === 'active' && (
                          <button
                            className="btn btn-sm btn-success"
                            onClick={() => handleResolve(entry.id, entry.machineId)}
                          >
                            Résoudre
                          </button>
                        )}
                        {entry.status === 'resolved' && entry.resolvedAt && (
                          <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                            {format(new Date(entry.resolvedAt), 'dd MMM HH:mm', { locale: fr })}
                          </span>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* ── Report Modal ── */}
      {showReportModal && (
        <div className="modal-overlay" onClick={() => setShowReportModal(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">
                ⚠️ Signaler une panne — {showReportModal}
              </div>
              <button className="modal-close" onClick={() => setShowReportModal(null)}>
                <X size={16} />
              </button>
            </div>

            <div className="modal-body">
              <div className="panne-form">
                <div className="form-group">
                  <label>Machine</label>
                  <div style={{
                    padding: '12px 16px',
                    background: 'var(--bg-medium)',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--border-light)',
                    fontFamily: 'var(--font-mono)',
                    fontWeight: 700,
                    fontSize: '1.1rem',
                    color: 'var(--danger)',
                  }}>
                    {showReportModal}
                    <span style={{ fontSize: '0.8rem', fontWeight: 400, marginLeft: 10, color: 'var(--text-tertiary)' }}>
                      {MACHINES.find(m => m.id === showReportModal)?.type}
                    </span>
                  </div>
                </div>

                <div className="form-group">
                  <label>Description de la panne</label>
                  <textarea
                    placeholder="Décrivez le problème observé..."
                    value={description}
                    onChange={e => setDescription(e.target.value)}
                    autoFocus
                  />
                </div>

                <div className="form-group">
                  <label>Signalé par</label>
                  <input
                    type="text"
                    className="form-input"
                    value={currentUser?.nom || ''}
                    disabled
                    style={{ opacity: 0.6 }}
                  />
                </div>
              </div>
            </div>

            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => setShowReportModal(null)}>
                Annuler
              </button>
              <button
                className="btn btn-danger"
                onClick={handleReport}
                disabled={!description.trim()}
              >
                <Send size={14} />
                Signaler la panne
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Toast ── */}
      {toast && (
        <div className="toast-container">
          <div className={`toast ${toast.type}`}>
            {toast.type === 'success' && <CheckCircle size={16} />}
            {toast.type === 'error' && <AlertTriangle size={16} />}
            {toast.message}
          </div>
        </div>
      )}
    </div>
  );
}
