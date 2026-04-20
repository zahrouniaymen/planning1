// ──────────────────────────────────────────
// BNZ Planning System — Login Page
// ──────────────────────────────────────────
import { useState } from 'react';
import { Lock, User } from 'lucide-react';
import useStore from '../store';

export default function Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const login = useStore(s => s.login);

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    const success = login(username.toLowerCase().trim(), password);
    if (!success) {
      setError('Identifiant ou mot de passe incorrect');
    }
  };

  return (
    <div className="login-page">
      <div className="login-bg-grid" />
      <div className="login-bg-glow" />

      <div className="login-card slide-up">
        <div className="login-logo">
          <div className="login-logo-icon">BZ</div>
          <h1>BNZ Planning</h1>
          <p>Système de gestion industrielle</p>
        </div>

        <form className="login-form" onSubmit={handleSubmit}>
          {error && <div className="login-error">{error}</div>}

          <div className="form-group">
            <label>Identifiant</label>
            <input
              type="text"
              className="form-input"
              placeholder="admin / nizar / souhail ..."
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoFocus
            />
          </div>

          <div className="form-group">
            <label>Mot de passe</label>
            <input
              type="password"
              className="form-input"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button type="submit" className="login-btn">
            Se connecter
          </button>
        </form>

        <div className="login-hint">
          <p>🔑 Identifiant: admin | Mot de passe: bnz2026</p>
          <p style={{ marginTop: 4, opacity: 0.7 }}>
            Opérateurs: nizar, souhail, yassine, khalil, amine
          </p>
        </div>
      </div>
    </div>
  );
}
