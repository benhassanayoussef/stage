import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { api } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import ConfirmDialog from '../components/ConfirmDialog';
import NoticeToast from '../components/NoticeToast';
import './AgentEdit.css';

interface AgentEditRow {
  matric?: string;
  nom?: string | null;
  prenom?: string | null;
  lbfonc?: string | null;
  numtel?: string | null;
  numtel2?: string | null;
  deccent?: number | null;
  decagenc?: number | null;
}

export default function AgentEdit() {
  const { matric } = useParams<{ matric: string }>();
  const { isAdmin, center, agency } = useAuth();
  const { t } = useTranslation();
  const navigate = useNavigate();

  const [rows, setRows] = useState<AgentEditRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const requestId = useRef(0);

  const [numtel, setNumtel] = useState('');
  const [numtel2, setNumtel2] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [notice, setNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const agent = useMemo(
    () =>
      matric != null
        ? rows.find((row) => String(row.matric) === matric)
        : undefined,
    [rows, matric],
  );

  useEffect(() => {
    const current = ++requestId.current;
    setLoading(true);
    const params: Record<string, unknown> = {
      fields: ['matric', 'nom', 'prenom', 'lbfonc', 'numtel', 'numtel2', 'deccent', 'decagenc'].join(','),
    };
    if (!isAdmin && center != null && agency != null) {
      params.deccent = center;
      params.decagenc = agency;
    }
    api
      .get<AgentEditRow[]>('/agents/fields', { params })
      .then(({ data }) => {
        if (current !== requestId.current) return;
        const arr = Array.isArray(data) ? data : [];
        setRows(arr);
        const found =
          matric != null
            ? arr.find((row) => String(row.matric) === matric)
            : undefined;
        setNumtel(found?.numtel ?? '');
        setNumtel2(found?.numtel2 ?? '');
        setError(null);
      })
      .catch((err: { response?: { data?: { message?: string } } }) => {
        if (current !== requestId.current) return;
        const message = err.response?.data?.message;
        setError(message ?? t('agentEdit.loadError'));
      })
      .finally(() => {
        if (current === requestId.current) setLoading(false);
      });
  }, [matric, isAdmin, center, agency, t]);

  const handleSave = () => {
    if (matric == null) return;
    setConfirmOpen(true);
  };

  const executeSave = async () => {
    if (matric == null) return;
    setSaving(true);
    setNotice(null);
    try {
      await api.patch(`/agents/${matric}`, { numtel, numtel2 });
      setConfirmOpen(false);
      setNotice({ kind: 'ok', text: t('agentEdit.saveSuccess') });
    } catch (err: any) {
      const msg = err?.response?.data?.message;
      setConfirmOpen(false);
      setNotice({
        kind: 'err',
        text: (Array.isArray(msg) ? msg.join(' — ') : msg) ?? t('agentEdit.saveError'),
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="agentedit-page">
      <header className="agentedit-header">
        <div>
          <p className="agentedit-eyebrow">{t('agentEdit.eyebrow')}</p>
          <h1>{agent ? [agent.prenom, agent.nom].filter(Boolean).join(' ') || agent.matric : t('agents.agentColumn')}</h1>
          <p className="agentedit-sub">
            {agent ? `${t('agentEdit.matricule')} ${agent.matric ?? '—'}` : ''}
            {agent?.lbfonc ? ` · ${agent.lbfonc}` : ''}
          </p>
        </div>
        <button
          type="button"
          className="agentedit-back"
          onClick={() => navigate('/agents')}
        >
          {t('agentEdit.back')}
        </button>
      </header>

      {error ? (
        <section className="agentedit-message agentedit-message-error" role="alert">
          <p>{error}</p>
          <button
            type="button"
            className="agentedit-action"
            onClick={() => {
              setError(null);
              setLoading(true);
              requestId.current++;
            }}
          >
            {t('agentEdit.retry')}
          </button>
        </section>
      ) : loading ? (
        <section className="agentedit-message" aria-live="polite">
          <p>{t('agentEdit.loadingAgent')}</p>
        </section>
      ) : !agent ? (
        <section className="agentedit-message">
          <p>{t('agentEdit.noAgent', { matric: matric ?? '' })}</p>
          <button type="button" className="agentedit-action" onClick={() => navigate('/agents')}>
            {t('agentEdit.backToAgents')}
          </button>
        </section>
      ) : (
        <section className="agentedit-card">
          <h2 className="agentedit-card-title">{t('agentEdit.contactInfo')}</h2>
          <div className="agentedit-fields">
            <label className="agentedit-field">
              <span className="agentedit-label">{t('agentEdit.matricule')}</span>
              <span className="agentedit-readonly">{agent.matric ?? '—'}</span>
            </label>
            <label className="agentedit-field">
              <span className="agentedit-label">{t('agentEdit.telephone')}</span>
              <input
                className="agentedit-input"
                type="tel"
                value={numtel}
                onChange={(event) => setNumtel(event.target.value)}
                placeholder="—"
              />
            </label>
            <label className="agentedit-field">
              <span className="agentedit-label">{t('agentEdit.telephone2')}</span>
              <input
                className="agentedit-input"
                type="tel"
                value={numtel2}
                onChange={(event) => setNumtel2(event.target.value)}
                placeholder="—"
              />
            </label>
          </div>
          {notice && (
            <p
              className={`agentedit-notice agentedit-notice-${notice.kind}`}
              role={notice.kind === 'err' ? 'alert' : 'status'}
            >
              {notice.text}
            </p>
          )}
          <button
            type="button"
            className="agentedit-action"
            onClick={handleSave}
            disabled={saving}
          >
            {saving ? t('agentEdit.saving') : t('agentEdit.save')}
          </button>
        </section>
      )}
      <ConfirmDialog
        open={confirmOpen}
        title={t('agentEdit.confirmSaveTitle')}
        message={t('agentEdit.confirmSaveMessage')}
        busy={saving}
        onConfirm={() => void executeSave()}
        onCancel={() => setConfirmOpen(false)}
      />
      <NoticeToast notice={notice} onClose={() => setNotice(null)} />
    </div>
  );
}