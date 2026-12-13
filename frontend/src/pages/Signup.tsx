import { useState, FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import ConfirmDialog from '../components/ConfirmDialog';
import NoticeToast from '../components/NoticeToast';
import './Auth.css';

export default function Signup() {
  const { requestAccount } = useAuth();
  const { t } = useTranslation();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [center, setCenter] = useState('');
  const [agency, setAgency] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (username.trim().length < 3) {
      setError(t('signup.usernameError'));
      return;
    }
    if (password.length < 8) {
      setError(t('signup.passwordError'));
      return;
    }

    const centerNum = Number(center);
    const agencyNum = Number(agency);
    if (!Number.isInteger(centerNum) || centerNum <= 0) {
      setError(t('signup.centerError') ?? 'Entrez un numéro centre valide.');
      return;
    }
    if (!Number.isInteger(agencyNum) || agencyNum <= 0) {
      setError(t('signup.agencyError') ?? 'Entrez un numéro agence valide.');
      return;
    }

    setConfirmOpen(true);
  };

  const executeRequestAccount = async () => {
    const centerNum = Number(center);
    const agencyNum = Number(agency);
    setSubmitting(true);
    try {
      await requestAccount(username.trim(), password, centerNum, agencyNum);
      setConfirmOpen(false);
      setSubmitted(true);
    } catch (err: any) {
      const apiMsg = err?.response?.data?.message;
      const text = Array.isArray(apiMsg) ? apiMsg.join(' — ') : apiMsg;
      setConfirmOpen(false);
      setError(text ?? t('signup.signupError') ?? 'Inscription impossible.');
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="auth-page">
        <main className="auth-card">
          <header className="auth-head">
            <p className="auth-eyebrow">{t('signup.eyebrow')}</p>
            <h1 className="auth-title">{t('signup.requestSentTitle')}</h1>
            <p className="auth-sub">{t('signup.requestSentSubtitle')}</p>
          </header>

          <div className="auth-form">
            <p className="auth-success" role="status">
              {t('signup.requestPendingInfo', { username: username.trim() })}
            </p>
            <Link className="auth-submit auth-submit-link" to="/login">
              {t('signup.backToLogin')}
            </Link>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="auth-page">
      <main className="auth-card">
        <header className="auth-head">
          <p className="auth-eyebrow">{t('signup.eyebrow')}</p>
          <h1 className="auth-title">{t('signup.title')}</h1>
          <p className="auth-sub">{t('signup.subtitle')}</p>
        </header>

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          {error && (
            <p className="auth-error" role="alert">
              {error}
            </p>
          )}

          <label className="auth-field">
            <span className="auth-label">{t('signup.username')}</span>
            <input
              className="auth-input"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              autoFocus
              required
              minLength={3}
            />
          </label>

          <label className="auth-field">
            <span className="auth-label">{t('signup.password')}</span>
            <input
              className="auth-input"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
              required
              minLength={8}
            />
          </label>

          <div className="auth-grid">
            <label className="auth-field">
              <span className="auth-label">{t('signup.center')}</span>
              <input
                className="auth-input auth-input-num"
                type="number"
                inputMode="numeric"
                min={1}
                step={1}
                value={center}
                onChange={(e) => setCenter(e.target.value)}
                placeholder="ex. 2"
                required
              />
            </label>
            <label className="auth-field">
              <span className="auth-label">{t('signup.agency')}</span>
              <input
                className="auth-input auth-input-num"
                type="number"
                inputMode="numeric"
                min={1}
                step={1}
                value={agency}
                onChange={(e) => setAgency(e.target.value)}
                placeholder="ex. 1"
                required
              />
            </label>
          </div>

          <button className="auth-submit" type="submit" disabled={submitting}>
            {submitting ? t('signup.createAccountSubmitting') : t('signup.createAccountBtn')}
          </button>
        </form>

        <p className="auth-switch">
          {t('signup.alreadyAccount')} {' '}
          <Link className="auth-link" to="/login">
            {t('signup.loginLink')}
          </Link>
        </p>
      </main>
      <ConfirmDialog
        open={confirmOpen}
        title={t('signup.confirmTitle')}
        message={t('signup.confirmMessage', {
          username: username.trim(),
          center,
          agency,
        })}
        busy={submitting}
        onConfirm={() => void executeRequestAccount()}
        onCancel={() => setConfirmOpen(false)}
      />
      <NoticeToast
        notice={error ? { kind: 'err', text: error } : null}
        onClose={() => setError(null)}
      />
    </div>
  );
}