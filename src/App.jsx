// ──────────────────────────────────────────
// BNZ Planning System — Main App (No Auth)
// ──────────────────────────────────────────
import useStore from './store';
import Dashboard from './pages/Dashboard';
import Planning from './pages/Planning';
import Maintenance from './pages/Maintenance';
import Layout from './components/Layout';

function App() {
  const { activeTab } = useStore();

  const renderPage = () => {
    switch (activeTab) {
      case 'planning':
        return <Planning />;
      case 'maintenance':
        return <Maintenance />;
      case 'dashboard':
      default:
        return <Dashboard />;
    }
  };

  return (
    <Layout>
      {renderPage()}
    </Layout>
  );
}

export default App;
