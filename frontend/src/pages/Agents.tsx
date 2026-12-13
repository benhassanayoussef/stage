import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { api } from '../api/axios';
import { isTomorrowDated } from '../utils/date';
import { useAuth } from '../context/AuthContext';
import './Agents.css';

interface AgentRow {
  matric?: string;
  nom?: string | null;
  prenom?: string | null;
  cdfonc?: string | null;
  lbfonc?: string | null;
  numtel?: string | null;
  numtel2?: string | null;
  deccent?: number | null;
  decagenc?: number | null;
}

interface RotationRow {
  dedated?: string | null;
  matric?: number | null;
  matric1?: number | null;
}

interface Notice {
  kind: 'ok' | 'err';
  text: string;
}

export default function Agents() {
  const { t } = useTranslation();
  const { isAdmin, center, agency } = useAuth();
  const navigate = useNavigate();
  const [rows, setRows] = useState<AgentRow[]>([]);
  const [assignedMatrics, setAssignedMatrics] = useState<Set<string>>(
    () => new Set(),
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [search, setSearch] = useState('');
  const requestId = useRef(0);

  const FIELDS = useMemo(() => [
    { key: 'matric' as const, label: t('agents.matricule') },
    { key: 'nom' as const, label: t('agents.nom') },
    { key: 'prenom' as const, label: t('agents.prenom') },
    { key: 'lbfonc' as const, label: t('agents.fonction') },
    { key: 'numtel' as const, label: t('agents.telephone') },
    { key: 'numtel2' as const, label: t('agents.telephone2') },
  ], [t]);

  type FieldKey = (typeof FIELDS)[number]['key'];

  const LABELS: Record<FieldKey, string> = Object.fromEntries(
    FIELDS.map((f) => [f.key, f.label]),
  ) as Record<FieldKey, string>;

  const ALL_KEYS: FieldKey[] = FIELDS.map((f) => f.key);

  const ROTATION_FIELDS = ['dedated', 'matric', 'matric1'] as const;

  const loadRows = useCallback(async (): Promise<number> => {
    const current = ++requestId.current;
    setLoading(true);
    try {
      const params: Record<string, unknown> = {
        fields: [...ALL_KEYS, 'deccent', 'decagenc'].join(','),
      };
      if (!isAdmin && center != null && agency != null) {
        params.deccent = center;
        params.decagenc = agency;
      }
      const [agentsResult, rotationsResult] = await Promise.all([
        api.get<AgentRow[]>('/agents/fields', { params }),
        api.get<RotationRow[]>('/depart/fields', {
          params: { fields: ROTATION_FIELDS.join(',') },
        }),
      ]);
      if (current !== requestId.current) return -1;
      const arr = Array.isArray(agentsResult.data) ? agentsResult.data : [];
      const rotations = Array.isArray(rotationsResult.data)
        ? rotationsResult.data
        : [];
      const assigned = new Set<string>();
      for (const rotation of rotations) {
        if (!isTomorrowDated(rotation.dedated)) continue;
        if (rotation.matric != null) assigned.add(String(rotation.matric));
        if (rotation.matric1 != null) assigned.add(String(rotation.matric1));
      }
      setRows(arr);
      setAssignedMatrics(assigned);
      setError(null);
      return arr.length;
    } catch (err) {
      if (current !== requestId.current) return -1;
      const message = (err as { response?: { data?: { message?: string } } })
        .response?.data?.message;
      setError(message ?? t('agents.syncError'));
      return -1;
    } finally {
      if (current === requestId.current) setLoading(false);
    }
  }, [isAdmin, center, agency, t, ALL_KEYS.join(',')]);

  useEffect(() => {
    loadRows();
  }, [loadRows]);

  const query = search.trim().toLowerCase();

  const availableRows = useMemo(
    () =>
      rows.filter(
        (row) => {
          const cdfonc = row.cdfonc != null ? Number(row.cdfonc) : NaN;
          if (!(cdfonc > 63 && cdfonc < 70)) return false;
          return (
            !assignedMatrics.has(String(row.matric)) &&
            (isAdmin ||
              center == null ||
              agency == null ||
              (row.deccent === center && row.decagenc === agency))
          );
        },
      ),
    [rows, assignedMatrics, isAdmin, center, agency],
  );

  const filteredRows = useMemo(() => {
    const tokens = query.split(/\s+/).filter(Boolean);
    if (tokens.length === 0) return availableRows;
    return availableRows.filter((row) =>
      tokens.every((token) =>
        [row.matric, row.nom, row.prenom, row.lbfonc].some(
          (value) =>
            value != null && String(value).toLowerCase().includes(token),
        ),
      ),
    );
  }, [availableRows, query]);

  const retry = () => {
    setError(null);
    loadRows();
  };

  const handleSync = async () => {
    setSyncing(true);
    setNotice(null);
    try {
      await api.post('/agents/sync');
      const count = await loadRows();
      setSyncing(false);
      setNotice({
        kind: 'ok',
        text: t('agents.syncSuccess', { count }),
      });
    } catch (err) {
      setSyncing(false);
      const message = (err as { response?: { data?: { message?: string } } })
        .response?.data?.message;
      setNotice({
        kind: 'err',
        text:
          message ??
          t('agents.syncError'),
      });
    }
  };

  return (
    <div className="agents-page">
      <header className="agents-header">
        <div>
          <p className="agents-eyebrow">{t('agents.eyebrow')}</p>
          <h1>{t('agents.title')}</h1>
        </div>
        <div className="agents-header-actions">
          <div className="agents-stats" aria-live="polite">
            <span className="agents-stat">
              <strong>
                {loading
                  ? '—'
                  : query
                    ? `${filteredRows.length} / ${availableRows.length}`
                    : availableRows.length}
              </strong>{' '}
              {t('agents.agentsAvailable')}
            </span>
          </div>
          <button
            type="button"
            className="agents-sync"
            onClick={handleSync}
            disabled={syncing}
          >
            {syncing ? t('agents.syncing') : t('agents.sync')}
          </button>
        </div>
      </header>

      {notice && (
        <p
          className={`agents-notice agents-notice-${notice.kind}`}
          role={notice.kind === 'err' ? 'alert' : 'status'}
        >
          {notice.text}
        </p>
      )}

      <section className="agents-searchbar" aria-label={t('agents.searchLabel')}>
        <label
          className="agents-filters-label"
          htmlFor="agents-search"
          id="agents-search-label"
        >
          {t('agents.searchLabel')}
        </label>
        <input
          type="search"
          id="agents-search"
          className="agents-search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder={t('agents.searchPlaceholder')}
          aria-labelledby="agents-search-label"
        />
        {search && (
          <button
            type="button"
            className="agents-search-clear"
            onClick={() => setSearch('')}
          >
            {t('agents.clear')}
          </button>
        )}
      </section>

      {error ? (
        <section className="agents-message agents-message-error" role="alert">
          <p>{error}</p>
          <button type="button" className="agents-action" onClick={retry}>
            {t('agents.retry')}
          </button>
        </section>
      ) : loading ? (
        <section className="agents-message" aria-live="polite">
          <p>{t('agents.loadingAgents')}</p>
        </section>
      ) : rows.length === 0 ? (
        <section className="agents-message">
          <p>{t('agents.noAgentsReturned')}</p>
          <button type="button" className="agents-action" onClick={handleSync} disabled={syncing}>
            {t('agents.syncData')}
          </button>
        </section>
      ) : availableRows.length === 0 ? (
        <section className="agents-message">
          <p>{t('agents.allHaveRotation')}</p>
          <button type="button" className="agents-action" onClick={handleSync} disabled={syncing}>
            {t('agents.syncData')}
          </button>
        </section>
      ) : filteredRows.length === 0 ? (
        <section className="agents-message">
          <p>{t('agents.noMatching', { search: search.trim() })}</p>
          <button type="button" className="agents-action" onClick={() => setSearch('')}>
            {t('agents.clearSearch')}
          </button>
        </section>
      ) : (
        <div className="agents-table-wrap">
          <table className="agents-table">
            <thead>
              <tr>
                {ALL_KEYS.map((key) => (
                  <th key={key} scope="col" className={key === 'matric' ? 'agents-th-matric' : undefined}>
                    {LABELS[key]}
                  </th>
                ))}
                <th className="agents-th-actions">{t('agents.edit')}</th>
              </tr>
            </thead>
            <tbody>
              {filteredRows.map((row, index) => (
                <tr key={row.matric ?? index}>
                  {ALL_KEYS.map((key) => (
                    <td
                      key={key}
                      className={
                        key === 'matric'
                          ? 'agents-td-matric'
                          : key === 'numtel' || key === 'numtel2'
                            ? 'agents-tel'
                            : undefined
                      }
                    >
                      {key === 'matric' ? (
                        <span className="agents-matric">{row.matric ?? '—'}</span>
                      ) : row[key] == null || row[key] === '' ? (
                        <span className="agents-empty">—</span>
                      ) : (
                        row[key]
                      )}
                    </td>
                  ))}
                    <td className="agents-td-actions">
                      <button
                        type="button"
                        className="agents-edit-btn"
                        onClick={() => {
                          if (row.matric != null) navigate(`/agents/${row.matric}`);
                        }}
                      >
                        {t('agents.edit')}
                      </button>
                    </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}