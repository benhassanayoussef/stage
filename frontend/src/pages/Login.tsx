import { useState, FormEvent } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import './Auth.css';

export default function Login() {
  const { login } = useAuth();
  const { t } = useTranslation();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    setSubmitting(true);
    try {
      await login(username, password);
      navigate('/deprotat');
    } catch (err: any) {
      setError(t('login.loginError') ?? 'Connexion impossible.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <main className="auth-card">
        <header className="auth-head">
          <p className="auth-eyebrow">{t('login.eyebrow')}</p>
          <h1 className="auth-title">{t('login.title')}</h1>
          <p className="auth-sub">{t('login.subtitle')}</p>
        </header>

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          {error && (
            <p className="auth-error" role="alert">
              {error}
            </p>
          )}

          <label className="auth-field">
            <span className="auth-label">{t('login.username')}</span>
            <input
              className="auth-input"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              autoFocus
              required
            />
          </label>

          <label className="auth-field">
            <span className="auth-label">{t('login.password')}</span>
            <input
              className="auth-input"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />
          </label>

          <button className="auth-submit" type="submit" disabled={submitting}>
            {submitting ? t('login.loginBtnSubmitting') : t('login.loginBtn')}
          </button>
        </form>

        <p className="auth-switch">
          {t('login.notAccount')} {' '}
          <Link className="auth-link" to="/signup">
            {t('login.createAccount')}
          </Link>
        </p>
      </main>
    </div>
  );
}