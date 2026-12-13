import { useCallback, useEffect, useState, FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '../api/axios';
import { useAuth, UserRole } from '../context/AuthContext';
import ConfirmDialog from '../components/ConfirmDialog';
import NoticeToast from '../components/NoticeToast';
import './Admin.css';

interface ManagedUser {
  id: string;
  username: string;
  role: UserRole;
  isActive: boolean;
  deccent: number | null;
  decagenc: number | null;
}

interface AccountRequestItem {
  id: string;
  type: 'account_create' | 'scope_change';
  username: string;
  userId: string | null;
  currentDeccent: number | null;
  currentDecagenc: number | null;
  requestedDeccent: number | null;
  requestedDecagenc: number | null;
  status: 'pending' | 'approved' | 'rejected';
  reviewedBy: string | null;
  reviewedAt: string | null;
  reason: string | null;
  createdAt: string;
}

interface Notice {
  kind: 'ok' | 'err';
  text: string;
}

interface PendingConfirm {
  title: string;
  message: string;
  danger?: boolean;
  run: () => Promise<void>;
}

type TabKey = 'requests' | 'users';
type StatusFilter = 'pending' | 'approved' | 'rejected' | 'all';

function extractError(err: any, fallback: string): string {
  const msg = err?.response?.data?.message;
  if (Array.isArray(msg)) return msg.join(' — ');
  if (typeof msg === 'string' && msg.trim()) return msg;
  return fallback;
}

export default function Admin() {
  const { t } = useTranslation();
  const { user: currentUser } = useAuth();
  const [tab, setTab] = useState<TabKey>('requests');
  const [notice, setNotice] = useState<Notice | null>(null);

  // ---- Requests state ----
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('pending');
  const [requests, setRequests] = useState<AccountRequestItem[]>([]);
  const [requestsLoading, setRequestsLoading] = useState(true);
  const [overrideScopes, setOverrideScopes] = useState<
    Record<string, { deccent: string; decagenc: string }>
  >({});
  const [rejectTargetId, setRejectTargetId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [requestBusyId, setRequestBusyId] = useState<string | null>(null);

  // ---- Users state ----
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [usersLoading, setUsersLoading] = useState(true);
  const [userDrafts, setUserDrafts] = useState<
    Record<string, { role: UserRole; deccent: string; decagenc: string }>
  >({});
  const [userBusyId, setUserBusyId] = useState<string | null>(null);

  // ---- Create user form ----
  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRole, setNewRole] = useState<UserRole>('user');
  const [newCenter, setNewCenter] = useState('');
  const [newAgency, setNewAgency] = useState('');
  const [creating, setCreating] = useState(false);

  // ---- Reset password ----
  const [resetUserId, setResetUserId] = useState<string | null>(null);
  const [resetPasswordValue, setResetPasswordValue] = useState('');
  const [resetting, setResetting] = useState(false);

  // ---- Confirmation dialog ----
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirm | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  const loadRequests = useCallback(async () => {
    setRequestsLoading(true);
    try {
      const params = statusFilter === 'all' ? undefined : { status: statusFilter };
      const { data } = await api.get<AccountRequestItem[]>('/requests', { params });
      const list = Array.isArray(data) ? data : [];
      setRequests(list);
      setOverrideScopes((prev) => {
        const next: Record<string, { deccent: string; decagenc: string }> = { ...prev };
        for (const req of list) {
          if (!next[req.id]) {
            next[req.id] = {
              deccent: req.requestedDeccent != null ? String(req.requestedDeccent) : '',
              decagenc: req.requestedDecagenc != null ? String(req.requestedDecagenc) : '',
            };
          }
        }
        return next;
      });
    } catch (err) {
      setNotice({ kind: 'err', text: extractError(err, t('admin.loadRequestsError')) });
    } finally {
      setRequestsLoading(false);
    }
  }, [statusFilter, t]);

  const loadUsers = useCallback(async () => {
    setUsersLoading(true);
    try {
      const { data } = await api.get<ManagedUser[]>('/users');
      const list = Array.isArray(data) ? data : [];
      setUsers(list);
      const drafts: Record<string, { role: UserRole; deccent: string; decagenc: string }> = {};
      for (const u of list) {
        drafts[u.id] = {
          role: u.role,
          deccent: u.deccent != null ? String(u.deccent) : '',
          decagenc: u.decagenc != null ? String(u.decagenc) : '',
        };
      }
      setUserDrafts(drafts);
    } catch (err) {
      setNotice({ kind: 'err', text: extractError(err, t('admin.loadUsersError')) });
    } finally {
      setUsersLoading(false);
    }
  }, [t]);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const notifyRequestsUpdated = () => {
    window.dispatchEvent(new Event('requests-updated'));
  };

  const handleApprove = (req: AccountRequestItem) => {
    setNotice(null);
    const scope = overrideScopes[req.id];
    const deccentNum = scope?.deccent?.trim() ? Number(scope.deccent) : req.requestedDeccent;
    const decagencNum = scope?.decagenc?.trim() ? Number(scope.decagenc) : req.requestedDecagenc;

    if (
      deccentNum == null ||
      !Number.isInteger(deccentNum) ||
      deccentNum <= 0 ||
      decagencNum == null ||
      !Number.isInteger(decagencNum) ||
      decagencNum <= 0
    ) {
      setNotice({ kind: 'err', text: t('admin.invalidScope') });
      return;
    }

    setPendingConfirm({
      title: t('admin.confirmApproveTitle'),
      message: t('admin.confirmApproveMessage', {
        username: req.username,
        center: deccentNum,
        agency: decagencNum,
      }),
      run: async () => {
        setRequestBusyId(req.id);
        try {
          await api.patch(`/requests/${req.id}/approve`, {
            deccent: deccentNum,
            decagenc: decagencNum,
          });
          setNotice({ kind: 'ok', text: t('admin.requestApproved', { username: req.username }) });
          notifyRequestsUpdated();
          await Promise.all([loadRequests(), loadUsers()]);
        } catch (err) {
          setNotice({ kind: 'err', text: extractError(err, t('admin.actionError')) });
        } finally {
          setRequestBusyId(null);
        }
      },
    });
  };

  const handleRejectSubmit = (req: AccountRequestItem) => {
    setNotice(null);
    setPendingConfirm({
      title: t('admin.confirmRejectTitle'),
      message: t('admin.confirmRejectMessage', { username: req.username }),
      danger: true,
      run: async () => {
        setRequestBusyId(req.id);
        try {
          await api.patch(`/requests/${req.id}/reject`, {
            reason: rejectReason.trim() || undefined,
          });
          setRejectTargetId(null);
          setRejectReason('');
          setNotice({ kind: 'ok', text: t('admin.requestRejected') });
          notifyRequestsUpdated();
          await loadRequests();
        } catch (err) {
          setNotice({ kind: 'err', text: extractError(err, t('admin.actionError')) });
        } finally {
          setRequestBusyId(null);
        }
      },
    });
  };

  const handleCreateUser = (e: FormEvent) => {
    e.preventDefault();
    setNotice(null);

    const username = newUsername.trim();
    if (username.length < 3) {
      setNotice({ kind: 'err', text: t('signup.usernameError') });
      return;
    }
    if (newPassword.length < 8) {
      setNotice({ kind: 'err', text: t('signup.passwordError') });
      return;
    }

    const payload: Record<string, unknown> = {
      username,
      password: newPassword,
      role: newRole,
    };

    const hasCenter = newCenter.trim() !== '';
    const hasAgency = newAgency.trim() !== '';
    if (newRole === 'user' || hasCenter || hasAgency) {
      const c = Number(newCenter);
      const a = Number(newAgency);
      if (!Number.isInteger(c) || c <= 0 || !Number.isInteger(a) || a <= 0) {
        setNotice({ kind: 'err', text: t('admin.invalidScope') });
        return;
      }
      payload.deccent = c;
      payload.decagenc = a;
    }

    setPendingConfirm({
      title: t('admin.confirmCreateUserTitle'),
      message: t('admin.confirmCreateUserMessage', {
        username,
        role: t(`roles.${newRole}`),
      }),
      run: async () => {
        setCreating(true);
        try {
          await api.post('/users', payload);
          setNewUsername('');
          setNewPassword('');
          setNewRole('user');
          setNewCenter('');
          setNewAgency('');
          setNotice({ kind: 'ok', text: t('admin.userCreated', { username }) });
          await loadUsers();
        } catch (err) {
          setNotice({ kind: 'err', text: extractError(err, t('admin.actionError')) });
        } finally {
          setCreating(false);
        }
      },
    });
  };

  const handleSaveUser = (u: ManagedUser) => {
    const draft = userDrafts[u.id];
    if (!draft) return;
    setNotice(null);

    const payload: Record<string, unknown> = { role: draft.role };
    const hasCenter = draft.deccent.trim() !== '';
    const hasAgency = draft.decagenc.trim() !== '';

    if (draft.role === 'user' || hasCenter || hasAgency) {
      const c = Number(draft.deccent);
      const a = Number(draft.decagenc);
      if (!Number.isInteger(c) || c <= 0 || !Number.isInteger(a) || a <= 0) {
        setNotice({ kind: 'err', text: t('admin.invalidScope') });
        return;
      }
      payload.deccent = c;
      payload.decagenc = a;
    }

    setPendingConfirm({
      title: t('admin.confirmSaveUserTitle'),
      message: t('admin.confirmSaveUserMessage', { username: u.username }),
      run: async () => {
        setUserBusyId(u.id);
        try {
          await api.patch(`/users/${u.id}`, payload);
          setNotice({ kind: 'ok', text: t('admin.userUpdated', { username: u.username }) });
          await loadUsers();
        } catch (err) {
          setNotice({ kind: 'err', text: extractError(err, t('admin.actionError')) });
        } finally {
          setUserBusyId(null);
        }
      },
    });
  };

  const handleToggleActive = (u: ManagedUser) => {
    setNotice(null);
    setPendingConfirm({
      title: t('admin.confirmToggleActiveTitle'),
      message: u.isActive
        ? t('admin.confirmDeactivateMessage', { username: u.username })
        : t('admin.confirmActivateMessage', { username: u.username }),
      danger: u.isActive,
      run: async () => {
        setUserBusyId(u.id);
        try {
          await api.patch(`/users/${u.id}`, { isActive: !u.isActive });
          setNotice({
            kind: 'ok',
            text: u.isActive
              ? t('admin.userDeactivated', { username: u.username })
              : t('admin.userActivated', { username: u.username }),
          });
          await loadUsers();
        } catch (err) {
          setNotice({ kind: 'err', text: extractError(err, t('admin.actionError')) });
        } finally {
          setUserBusyId(null);
        }
      },
    });
  };

  const handleResetPassword = (e: FormEvent, u: ManagedUser) => {
    e.preventDefault();
    setNotice(null);
    if (resetPasswordValue.length < 8) {
      setNotice({ kind: 'err', text: t('profile.newPasswordMin') });
      return;
    }

    setPendingConfirm({
      title: t('admin.confirmResetPasswordTitle'),
      message: t('admin.confirmResetPasswordMessage', { username: u.username }),
      danger: true,
      run: async () => {
        setResetting(true);
        try {
          await api.post(`/users/${u.id}/reset-password`, {
            newPassword: resetPasswordValue,
          });
          setResetUserId(null);
          setResetPasswordValue('');
          setNotice({ kind: 'ok', text: t('admin.passwordResetDone') });
        } catch (err) {
          setNotice({ kind: 'err', text: extractError(err, t('admin.actionError')) });
        } finally {
          setResetting(false);
        }
      },
    });
  };

  const pendingCount = requests.filter((r) => r.status === 'pending').length;

  return (
    <div className="admin-page">
      <header className="admin-header">
        <div>
          <p className="admin-eyebrow">{t('admin.eyebrow')}</p>
          <h1>{t('admin.title')}</h1>
          <p className="admin-sub">{t('admin.subtitle')}</p>
        </div>

        <div className="admin-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'requests'}
            className={`admin-tab${tab === 'requests' ? ' admin-tab-active' : ''}`}
            onClick={() => setTab('requests')}
          >
            {t('admin.tabs.requests')}
            {statusFilter === 'pending' && pendingCount > 0 && (
              <span className="admin-tab-badge">{pendingCount}</span>
            )}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'users'}
            className={`admin-tab${tab === 'users' ? ' admin-tab-active' : ''}`}
            onClick={() => setTab('users')}
          >
            {t('admin.tabs.users')} ({users.length})
          </button>
        </div>
      </header>

      {notice && (
        <p
          className={`admin-notice admin-notice-${notice.kind}`}
          role={notice.kind === 'err' ? 'alert' : 'status'}
        >
          {notice.text}
        </p>
      )}

      {tab === 'requests' ? (
        <section className="admin-section">
          <div className="admin-toolbar">
            <label className="admin-filter-label" htmlFor="admin-req-status">
              {t('admin.statusFilter')}
            </label>
            <select
              id="admin-req-status"
              className="admin-select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
            >
              <option value="pending">{t('requests.status.pending')}</option>
              <option value="approved">{t('requests.status.approved')}</option>
              <option value="rejected">{t('requests.status.rejected')}</option>
              <option value="all">{t('admin.allStatuses')}</option>
            </select>
            <button type="button" className="admin-btn" onClick={loadRequests}>
              {t('admin.refresh')}
            </button>
          </div>

          {requestsLoading ? (
            <p className="admin-empty">{t('admin.loadingRequests')}</p>
          ) : requests.length === 0 ? (
            <p className="admin-empty">{t('admin.noRequests')}</p>
          ) : (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>{t('admin.cols.username')}</th>
                    <th>{t('admin.cols.type')}</th>
                    <th>{t('admin.cols.currentScope')}</th>
                    <th>{t('admin.cols.requestedScope')}</th>
                    <th>{t('admin.cols.status')}</th>
                    <th>{t('admin.cols.actions')}</th>
                  </tr>
                </thead>
                <tbody>
                  {requests.map((req) => {
                    const scope = overrideScopes[req.id] ?? {
                      deccent: String(req.requestedDeccent ?? ''),
                      decagenc: String(req.requestedDecagenc ?? ''),
                    };
                    const isBusy = requestBusyId === req.id;

                    return (
                      <tr key={req.id}>
                        <td className="admin-mono">{req.username}</td>
                        <td>
                          <span className="admin-badge">
                            {t(`requests.type.${req.type}`)}
                          </span>
                        </td>
                        <td className="admin-mono">
                          {req.type === 'scope_change'
                            ? `${req.currentDeccent ?? '—'} / ${req.currentDecagenc ?? '—'}`
                            : '—'}
                        </td>
                        <td>
                          {req.status === 'pending' ? (
                            <div className="admin-scope-inputs">
                              <input
                                type="number"
                                min={1}
                                className="admin-input admin-input-sm"
                                aria-label={t('signup.center')}
                                value={scope.deccent}
                                onChange={(e) =>
                                  setOverrideScopes((prev) => ({
                                    ...prev,
                                    [req.id]: { ...scope, deccent: e.target.value },
                                  }))
                                }
                              />
                              <span>/</span>
                              <input
                                type="number"
                                min={1}
                                className="admin-input admin-input-sm"
                                aria-label={t('signup.agency')}
                                value={scope.decagenc}
                                onChange={(e) =>
                                  setOverrideScopes((prev) => ({
                                    ...prev,
                                    [req.id]: { ...scope, decagenc: e.target.value },
                                  }))
                                }
                              />
                            </div>
                          ) : (
                            <span className="admin-mono">
                              {req.requestedDeccent ?? '—'} / {req.requestedDecagenc ?? '—'}
                            </span>
                          )}
                        </td>
                        <td>
                          <span className={`admin-status admin-status-${req.status}`}>
                            {t(`requests.status.${req.status}`)}
                          </span>
                          {req.reason && (
                            <div className="admin-reason">{req.reason}</div>
                          )}
                        </td>
                        <td>
                          {req.status === 'pending' ? (
                            <div className="admin-actions">
                              <button
                                type="button"
                                className="admin-btn admin-btn-primary"
                                disabled={isBusy}
                                onClick={() => handleApprove(req)}
                              >
                                {t('admin.approve')}
                              </button>
                              <button
                                type="button"
                                className="admin-btn admin-btn-danger"
                                disabled={isBusy}
                                onClick={() => {
                                  setRejectTargetId(
                                    rejectTargetId === req.id ? null : req.id,
                                  );
                                  setRejectReason('');
                                }}
                              >
                                {t('admin.reject')}
                              </button>
                              {rejectTargetId === req.id && (
                                <div className="admin-reject-box">
                                  <input
                                    type="text"
                                    className="admin-input"
                                    placeholder={t('admin.rejectReasonPlaceholder')}
                                    value={rejectReason}
                                    onChange={(e) => setRejectReason(e.target.value)}
                                  />
                                  <button
                                    type="button"
                                    className="admin-btn admin-btn-danger"
                                    disabled={isBusy}
                                    onClick={() => handleRejectSubmit(req)}
                                  >
                                    {t('admin.confirmReject')}
                                  </button>
                                </div>
                              )}
                            </div>
                          ) : (
                            <span className="admin-muted">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : (
        <section className="admin-section">
          <div className="admin-card">
            <h2 className="admin-card-title">{t('admin.createUserTitle')}</h2>
            <form className="admin-create-form" onSubmit={handleCreateUser}>
              <label className="admin-field">
                <span>{t('signup.username')}</span>
                <input
                  className="admin-input"
                  value={newUsername}
                  onChange={(e) => setNewUsername(e.target.value)}
                  minLength={3}
                  maxLength={30}
                  required
                />
              </label>

              <label className="admin-field">
                <span>{t('signup.password')}</span>
                <input
                  type="password"
                  className="admin-input"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  minLength={8}
                  required
                />
              </label>

              <label className="admin-field">
                <span>{t('admin.cols.role')}</span>
                <select
                  className="admin-select"
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value as UserRole)}
                >
                  <option value="user">{t('roles.user')}</option>
                  <option value="admin">{t('roles.admin')}</option>
                </select>
              </label>

              <label className="admin-field">
                <span>{t('signup.center')}</span>
                <input
                  type="number"
                  min={1}
                  className="admin-input"
                  value={newCenter}
                  onChange={(e) => setNewCenter(e.target.value)}
                  required={newRole === 'user'}
                  placeholder={newRole === 'admin' ? t('admin.optional') : ''}
                />
              </label>

              <label className="admin-field">
                <span>{t('signup.agency')}</span>
                <input
                  type="number"
                  min={1}
                  className="admin-input"
                  value={newAgency}
                  onChange={(e) => setNewAgency(e.target.value)}
                  required={newRole === 'user'}
                  placeholder={newRole === 'admin' ? t('admin.optional') : ''}
                />
              </label>

              <button
                type="submit"
                className="admin-btn admin-btn-primary"
                disabled={creating}
              >
                {creating ? t('admin.creating') : t('admin.createUserBtn')}
              </button>
            </form>
          </div>

          {usersLoading ? (
            <p className="admin-empty">{t('admin.loadingUsers')}</p>
          ) : (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>{t('admin.cols.username')}</th>
                    <th>{t('admin.cols.role')}</th>
                    <th>{t('signup.center')}</th>
                    <th>{t('signup.agency')}</th>
                    <th>{t('admin.cols.accountStatus')}</th>
                    <th>{t('admin.cols.actions')}</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => {
                    const draft = userDrafts[u.id] ?? {
                      role: u.role,
                      deccent: u.deccent != null ? String(u.deccent) : '',
                      decagenc: u.decagenc != null ? String(u.decagenc) : '',
                    };
                    const isSelf = u.id === currentUser?.id;
                    const isBusy = userBusyId === u.id;

                    return (
                      <tr key={u.id}>
                        <td className="admin-mono">
                          {u.username}
                          {isSelf && (
                            <span className="admin-self-tag">{t('admin.you')}</span>
                          )}
                        </td>
                        <td>
                          <select
                            className="admin-select"
                            value={draft.role}
                            disabled={isSelf || isBusy}
                            onChange={(e) =>
                              setUserDrafts((prev) => ({
                                ...prev,
                                [u.id]: {
                                  ...draft,
                                  role: e.target.value as UserRole,
                                },
                              }))
                            }
                          >
                            <option value="user">{t('roles.user')}</option>
                            <option value="admin">{t('roles.admin')}</option>
                          </select>
                        </td>
                        <td>
                          <input
                            type="number"
                            min={1}
                            className="admin-input admin-input-sm"
                            value={draft.deccent}
                            disabled={isBusy}
                            placeholder={draft.role === 'admin' ? '—' : ''}
                            onChange={(e) =>
                              setUserDrafts((prev) => ({
                                ...prev,
                                [u.id]: { ...draft, deccent: e.target.value },
                              }))
                            }
                          />
                        </td>
                        <td>
                          <input
                            type="number"
                            min={1}
                            className="admin-input admin-input-sm"
                            value={draft.decagenc}
                            disabled={isBusy}
                            placeholder={draft.role === 'admin' ? '—' : ''}
                            onChange={(e) =>
                              setUserDrafts((prev) => ({
                                ...prev,
                                [u.id]: { ...draft, decagenc: e.target.value },
                              }))
                            }
                          />
                        </td>
                        <td>
                          <span
                            className={`admin-status ${
                              u.isActive ? 'admin-status-approved' : 'admin-status-rejected'
                            }`}
                          >
                            {u.isActive ? t('admin.active') : t('admin.inactive')}
                          </span>
                        </td>
                        <td>
                          <div className="admin-actions">
                            <button
                              type="button"
                              className="admin-btn admin-btn-primary"
                              disabled={isBusy}
                              onClick={() => handleSaveUser(u)}
                            >
                              {t('admin.save')}
                            </button>
                            <button
                              type="button"
                              className={`admin-btn ${
                                u.isActive ? 'admin-btn-danger' : ''
                              }`}
                              disabled={isSelf || isBusy}
                              onClick={() => handleToggleActive(u)}
                            >
                              {u.isActive ? t('admin.deactivate') : t('admin.activate')}
                            </button>
                            <button
                              type="button"
                              className="admin-btn"
                              disabled={isBusy}
                              onClick={() => {
                                setResetUserId(resetUserId === u.id ? null : u.id);
                                setResetPasswordValue('');
                              }}
                            >
                              {t('admin.resetPassword')}
                            </button>
                          </div>

                          {resetUserId === u.id && (
                            <form
                              className="admin-reset-box"
                              onSubmit={(e) => handleResetPassword(e, u)}
                            >
                              <input
                                type="password"
                                className="admin-input"
                                placeholder={t('admin.newPasswordPlaceholder')}
                                value={resetPasswordValue}
                                onChange={(e) => setResetPasswordValue(e.target.value)}
                                minLength={8}
                                required
                              />
                              <button
                                type="submit"
                                className="admin-btn admin-btn-primary"
                                disabled={resetting}
                              >
                                {t('admin.confirmReset')}
                              </button>
                            </form>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
      <ConfirmDialog
        open={pendingConfirm !== null}
        title={pendingConfirm?.title ?? ''}
        message={pendingConfirm?.message ?? ''}
        danger={pendingConfirm?.danger}
        busy={confirmBusy}
        onConfirm={async () => {
          if (!pendingConfirm) return;
          setConfirmBusy(true);
          try {
            await pendingConfirm.run();
          } finally {
            setConfirmBusy(false);
            setPendingConfirm(null);
          }
        }}
        onCancel={() => setPendingConfirm(null)}
      />
      <NoticeToast notice={notice} onClose={() => setNotice(null)} />
    </div>
  );
}
