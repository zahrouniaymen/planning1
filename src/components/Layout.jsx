// ──────────────────────────────────────────
// BNZ Planning System — Layout Component
// ──────────────────────────────────────────
import { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  Calendar,
  Wrench,
  Menu,
  ChevronLeft,
} from 'lucide-react';
import useStore from '../store';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Tableau de bord', icon: LayoutDashboard },
  { id: 'planning',  label: 'Planning',        icon: Calendar },
  { id: 'maintenance', label: 'Maintenance',   icon: Wrench },
];

export default function Layout({ children }) {
  const {
    currentUser,
    sidebarOpen, toggleSidebar,
    activeTab, setActiveTab,
  } = useStore();

  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const formatTime = (d) =>
    d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

  const formatDate = (d) =>
    d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  const getCurrentShift = () => {
    const h = time.getHours();
    if (h >= 6 && h < 14) return 'Matin';
    if (h >= 14 && h < 22) return 'Après-midi';
    return 'Nuit';
  };

  const pageTitle = {
    dashboard: { title: 'Tableau de Bord', subtitle: 'Vue d\'ensemble du système' },
    planning: { title: 'Planning Hebdomadaire', subtitle: 'Gestion des shifts 24/7' },
    maintenance: { title: 'Maintenance', subtitle: 'Suivi des machines & pannes' },
  };

  const current = pageTitle[activeTab] || pageTitle.dashboard;

  return (
    <div className="app-layout">
      {/* ── Sidebar ── */}
      <aside className={`sidebar ${sidebarOpen ? '' : 'collapsed'}`}>
        <div className="sidebar-brand">
          <div className="sidebar-brand-icon">BZ</div>
          <div className="sidebar-brand-text">
            <h2>BNZ Planning</h2>
            <span>Système Industriel</span>
          </div>
        </div>

        <nav className="sidebar-nav">
          {NAV_ITEMS.map(item => (
            <button
              key={item.id}
              className={`sidebar-nav-item ${activeTab === item.id ? 'active' : ''}`}
              onClick={() => setActiveTab(item.id)}
              title={item.label}
            >
              <item.icon size={20} />
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-user">
            <div className="sidebar-user-avatar">R</div>
            <div className="sidebar-user-info">
              <div className="sidebar-user-name">Responsable</div>
              <div className="sidebar-user-role">Administrateur</div>
            </div>
          </div>
        </div>
      </aside>

      {/* ── Main ── */}
      <main className={`main-content ${sidebarOpen ? '' : 'collapsed'}`}>
        <header className="main-header">
          <div className="header-left">
            <button className="toggle-sidebar-btn" onClick={toggleSidebar}>
              {sidebarOpen ? <ChevronLeft size={18} /> : <Menu size={18} />}
            </button>
            <div className="header-title">
              <h1>{current.title}</h1>
              <p>{current.subtitle}</p>
            </div>
          </div>

          <div className="header-right">
            <div className="header-badge live">
              Shift {getCurrentShift()}
            </div>
            <div className="header-time">
              {formatTime(time)}
            </div>
          </div>
        </header>

        <div className="page-content fade-in" key={activeTab}>
          {children}
        </div>
      </main>
    </div>
  );
}
