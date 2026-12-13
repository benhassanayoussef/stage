import { useState, useEffect, useCallback, FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import ConfirmDialog from '../components/ConfirmDialog';
import NoticeToast, { ToastNotice } from '../components/NoticeToast';
import './Profile.css';

interface ScopeRequestItem {
  id: string;
  type: 'account_create' | 'scope_change';
  currentDeccent: number | null;
  currentDecagenc: number | null;
  requestedDeccent: number | null;
  requestedDecagenc: number | null;
  status: 'pending' | 'approved' | 'rejected';
  reason: string | null;
  createdAt: string;
}

export default function Profile() {
  const { user, isAdmin, refreshUser } = useAuth();
  const { t } = useTranslation();

  const [deccent, setDeccent] = useState<string>(String(user?.deccent ?? ''));
  const [decagenc, setDecagenc] = useState<string>(String(user?.decagenc ?? ''));
  const [detailsMsg, setDetailsMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(
    null,
  );
  const [detailsSaving, setDetailsSaving] = useState(false);

  const [requests, setRequests] = useState<ScopeRequestItem[]>([]);
  const [requestsLoading, setRequestsLoading] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordMsg, setPasswordMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(
    null,
  );
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [confirmAction, setConfirmAction] = useState<'scope' | 'password' | null>(null);
  const [toast, setToast] = useState<ToastNotice | null>(null);

  const loadMyRequests = useCallback(async () => {
    if (isAdmin) return;
    setRequestsLoading(true);
    try {
      const { data } = await api.get<ScopeRequestItem[]>('/requests/me');
      setRequests(Array.isArray(data) ? data : []);
    } catch {
      setRequests([]);
    } finally {
      setRequestsLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    setDeccent(String(user?.deccent ?? ''));
    setDecagenc(String(user?.decagenc ?? ''));
  }, [user?.deccent, user?.decagenc]);

  useEffect(() => {
    loadMyRequests();
  }, [loadMyRequests]);

  const hasPendingScopeRequest = requests.some((r) => r.status === 'pending');

  const handleDetailsSubmit = (e: FormEvent) => {
    e.preventDefault();
    setDetailsMsg(null);

    const center = Number(deccent);
    const agency = Number(decagenc);
    if (!Number.isInteger(center) || center <= 0) {
      setDetailsMsg({ kind: 'err', text: t('profile.centerError') });
      return;
    }
    if (!Number.isInteger(agency) || agency <= 0) {
      setDetailsMsg({ kind: 'err', text: t('profile.agencyError') });
      return;
    }

    setConfirmAction('scope');
  };

  const executeScopeRequest = async () => {
    const center = Number(deccent);
    const agency = Number(decagenc);
    setDetailsSaving(true);
    try {
      await api.post('/requests/scope', { deccent: center, decagenc: agency });
      await Promise.all([loadMyRequests(), refreshUser()]);
      const okNotice: ToastNotice = { kind: 'ok', text: t('profile.scopeRequestSent') };
      setDetailsMsg(okNotice);
      setToast(okNotice);
      setConfirmAction(null);
    } catch (err: any) {
      const apiMsg = err.response?.data?.message;
      const text = (Array.isArray(apiMsg) ? apiMsg.join(' — ') : apiMsg) ?? t('profile.saveImpossible');
      const errNotice: ToastNotice = { kind: 'err', text };
      setDetailsMsg(errNotice);
      setToast(errNotice);
      setConfirmAction(null);
    } finally {
      setDetailsSaving(false);
    }
  };

  const handlePasswordSubmit = (e: FormEvent) => {
    e.preventDefault();
    setPasswordMsg(null);

    if (!currentPassword) {
      setPasswordMsg({ kind: 'err', text: t('profile.enterCurrentPassword') });
      return;
    }
    if (newPassword.length < 8) {
      setPasswordMsg({
        kind: 'err',
        text: t('profile.newPasswordMin'),
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordMsg({ kind: 'err', text: t('profile.passwordsDontMatch') });
      return;
    }

    setConfirmAction('password');
  };

  const executePasswordChange = async () => {
    setPasswordSaving(true);
    try {
      await api.post('/users/me/change-password', {
        currentPassword,
        newPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      const okNotice: ToastNotice = { kind: 'ok', text: t('profile.passwordChanged') };
      setPasswordMsg(okNotice);
      setToast(okNotice);
      setConfirmAction(null);
    } catch (err: any) {
      const apiMsg = err.response?.data?.message;
      const text = (Array.isArray(apiMsg) ? apiMsg.join(' — ') : apiMsg) ?? t('profile.changeImpossible');
      const errNotice: ToastNotice = { kind: 'err', text };
      setPasswordMsg(errNotice);
      setToast(errNotice);
      setConfirmAction(null);
    } finally {
      setPasswordSaving(false);
    }
  };

  return (
    <div className="profile-page">
      <header className="profile-header">
        <div>
          <p className="profile-eyebrow">{t('profile.eyebrow')}</p>
          <h1>{t('profile.title')}</h1>
          <div className="profile-sub-row">
            <p className="profile-sub">{user?.username ?? ''}</p>
            {user?.role && (
              <span
                className={`profile-role-badge profile-role-${user.role}`}
              >
                {user.role === 'admin'
                  ? t('roles.admin')
                  : t('roles.user')}
              </span>
            )}
          </div>
        </div>
      </header>

      <div className="profile-body">
        <section className="profile-card">
          <h2 className="profile-card-title">{t('profile.centerAndAgency')}</h2>
          {isAdmin ? (
            <div className="profile-form">
              <p className="profile-scope-note">{t('profile.adminAllScopes')}</p>
              <div className="profile-scope-current">
                <div>
                  <span className="profile-label">{t('profile.centerDec')}</span>
                  <strong className="profile-scope-value">
                    {user?.deccent ?? t('profile.allScopesShort')}
                  </strong>
                </div>
                <div>
                  <span className="profile-label">{t('profile.agencyDec')}</span>
                  <strong className="profile-scope-value">
                    {user?.decagenc ?? t('profile.allScopesShort')}
                  </strong>
                </div>
              </div>
            </div>
          ) : (
            <div className="profile-form">
              <div className="profile-scope-current">
                <div>
                  <span className="profile-label">{t('profile.currentCenter')}</span>
                  <strong className="profile-scope-value">
                    {user?.deccent ?? '—'}
                  </strong>
                </div>
                <div>
                  <span className="profile-label">{t('profile.currentAgency')}</span>
                  <strong className="profile-scope-value">
                    {user?.decagenc ?? '—'}
                  </strong>
                </div>
              </div>

              <form className="profile-subform" onSubmit={handleDetailsSubmit} noValidate>
                <p className="profile-scope-note">{t('profile.scopeRequestHint')}</p>

                {detailsMsg && (
                  <p
                    className={`profile-notice profile-notice-${detailsMsg.kind}`}
                    role={detailsMsg.kind === 'err' ? 'alert' : 'status'}
                  >
                    {detailsMsg.text}
                  </p>
                )}

                {hasPendingScopeRequest && (
                  <p className="profile-notice profile-notice-ok" role="status">
                    {t('profile.pendingScopeNotice')}
                  </p>
                )}

                <label className="profile-field">
                  <span className="profile-label">{t('profile.centerDec')}</span>
                  <input
                    className="profile-input profile-input-num"
                    type="number"
                    min="1"
                    step="1"
                    value={deccent}
                    onChange={(e) => setDeccent(e.target.value)}
                    disabled={hasPendingScopeRequest}
                    required
                  />
                </label>

                <label className="profile-field">
                  <span className="profile-label">{t('profile.agencyDec')}</span>
                  <input
                    className="profile-input profile-input-num"
                    type="number"
                    min="1"
                    step="1"
                    value={decagenc}
                    onChange={(e) => setDecagenc(e.target.value)}
                    disabled={hasPendingScopeRequest}
                    required
                  />
                </label>

                <button
                  className="profile-submit"
                  type="submit"
                  disabled={detailsSaving || hasPendingScopeRequest}
                >
                  {detailsSaving
                    ? t('profile.sendingRequest')
                    : t('profile.requestChangeBtn')}
                </button>
              </form>

              <div className="profile-requests">
                <h3 className="profile-requests-title">{t('profile.myRequests')}</h3>
                {requestsLoading ? (
                  <p className="profile-requests-empty">{t('profile.loadingRequests')}</p>
                ) : requests.length === 0 ? (
                  <p className="profile-requests-empty">{t('profile.noRequests')}</p>
                ) : (
                  <ul className="profile-requests-list">
                    {requests.map((req) => (
                      <li key={req.id} className="profile-request-item">
                        <div className="profile-request-top">
                          <span className="profile-request-scope">
                            {t('profile.centerShort')} {req.requestedDeccent ?? '—'} ·{' '}
                            {t('profile.agencyShort')} {req.requestedDecagenc ?? '—'}
                          </span>
                          <span
                            className={`profile-status-badge profile-status-${req.status}`}
                          >
                            {t(`requests.status.${req.status}`)}
                          </span>
                        </div>
                        {req.reason && (
                          <p className="profile-request-reason">
                            {t('requests.reasonLabel')}: {req.reason}
                          </p>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </section>

        <section className="profile-card">
          <h2 className="profile-card-title">{t('profile.password')}</h2>
          <form className="profile-form" onSubmit={handlePasswordSubmit} noValidate>
            {passwordMsg && (
              <p
                className={`profile-notice profile-notice-${passwordMsg.kind}`}
                role={passwordMsg.kind === 'err' ? 'alert' : 'status'}
              >
                {passwordMsg.text}
              </p>
            )}

            <label className="profile-field">
              <span className="profile-label">{t('profile.currentPassword')}</span>
              <input
                className="profile-input"
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
            </label>

            <label className="profile-field">
              <span className="profile-label">{t('profile.newPassword')}</span>
              <input
                className="profile-input"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                autoComplete="new-password"
                minLength={8}
                required
              />
            </label>

            <label className="profile-field">
              <span className="profile-label">{t('profile.confirmPassword')}</span>
              <input
                className="profile-input"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                autoComplete="new-password"
                minLength={8}
                required
              />
            </label>

            <button className="profile-submit" type="submit" disabled={passwordSaving}>
              {passwordSaving ? t('profile.modifying') : t('profile.modifyBtn')}
            </button>
          </form>
        </section>
      </div>
      <ConfirmDialog
        open={confirmAction !== null}
        title={
          confirmAction === 'password'
            ? t('profile.confirmPasswordTitle')
            : t('profile.confirmScopeTitle')
        }
        message={
          confirmAction === 'password'
            ? t('profile.confirmPasswordMessage')
            : t('profile.confirmScopeMessage', { center: deccent, agency: decagenc })
        }
        busy={detailsSaving || passwordSaving}
        onConfirm={() => {
          if (confirmAction === 'scope') {
            void executeScopeRequest();
          } else if (confirmAction === 'password') {
            void executePasswordChange();
          }
        }}
        onCancel={() => setConfirmAction(null)}
      />
      <NoticeToast notice={toast} onClose={() => setToast(null)} />
    </div>
  );
}
