import React, { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { BarChart3, User, LogIn } from 'lucide-react';
import { API_URL } from '../services/api';
import { setAuthenticated } from './authConfig';
import './Login.css';

const Login = ({ onLogin }) => {
  const [username, setUsername] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const pending = useRef(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (pending.current) return;
    pending.current = true;
    setError('');
    setSubmitting(true);
    try {
      const response = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        signal: AbortSignal.timeout(15000),
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username })
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.token) throw new Error(result.error || 'No fue posible iniciar sesión.');
      setAuthenticated(result.token);
      setError('');
      onLogin();
    } catch (err) {
      setError(err.name === 'TimeoutError'
        ? 'El servidor tardó demasiado. Inténtalo de nuevo.'
        : err.message || 'No fue posible iniciar sesión.');
    } finally {
      pending.current = false;
      setSubmitting(false);
    }
  };

  return (
    <main className="login-container">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="login-card"
      >
        <div className="login-logo">
          <div className="logo-icon">
            <BarChart3 className="icon" />
          </div>
          <h1>ZoomTV CMS</h1>
          <p>Panel de Administración</p>
        </div>

        <form onSubmit={handleSubmit} className="login-form" aria-busy={submitting}>
          <div className="form-group">
            <label htmlFor="cms-username">Usuario</label>
            <div className="login-input-wrapper">
              <User className="login-input-icon" />
              <input
                id="cms-username"
                name="username"
                type="text"
                maxLength={100}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? 'cms-login-error' : undefined}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="form-input"
                placeholder="admin"
                autoFocus
                autoComplete="username"
                required
              />
            </div>
          </div>

          {error && <div id="cms-login-error" className="login-error" role="alert">{error}</div>}

          <button type="submit" className="primary-btn login-submit" disabled={submitting}>
            <LogIn className="icon" />
            {submitting ? 'Verificando…' : 'Ingresar'}
          </button>
        </form>
      </motion.div>
    </main>
  );
};

export default Login;
