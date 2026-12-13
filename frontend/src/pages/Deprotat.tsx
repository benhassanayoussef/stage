import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import * as XLSX from 'xlsx';
import { api } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { formattedDated, isDated, tomorrowDated } from '../utils/date';
import ConfirmDialog from '../components/ConfirmDialog';
import NoticeToast from '../components/NoticeToast';
import './Deprotat.css';

interface Agent {
  matric?: string;
  nom?: string;
  prenom?: string;
}

interface DeprotatRow {
  id?: string;
  deccent?: number;
  decagenc?: number;
  decserv?: number;
  denumli?: string;
  denomli?: string | null;
  dedated?: string | null;
  hdeparte?: string | null;
  harrrete?: string | null;
  matric?: number | null;
  matric1?: number | null;
  subMatric?: number | null;
  subMatric1?: number | null;
  agent?: Agent | null;
  agent1?: Agent | null;
  subAgent?: Agent | null;
  subAgent1?: Agent | null;
}

interface Notice {
  kind: 'ok' | 'err';
  text: string;
}

const NUMERIC_FIELDS = ['deccent', 'decagenc', 'decserv', 'matric', 'matric1'] as const;

type FieldKey = 'deccent' | 'decagenc' | 'decserv' | 'denumli' | 'dedated' | 'hdeparte' | 'harrrete' | 'matric' | 'matric1';

const HIDDEN_COLUMNS: FieldKey[] = ['deccent', 'decagenc', 'dedated'];

function parseTime(value: string | null | undefined): number | null {
  if (value == null || value === '') return null;
  const match = /^(\d{1,2}):(\d{2})/.exec(value.trim());
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (Number.isNaN(hours) || Number.isNaN(minutes)) return null;
  return hours * 60 + minutes;
}

type TableColumn =
  | { kind: 'field'; key: FieldKey }
  | { kind: 'agent'; ref: 'agent' | 'agent1' }
  | { kind: 'agentLookup'; ref: 'agent' | 'agent1' }
  | { kind: 'denomli' };

function buildTableColumns(visibleKeys: FieldKey[]): TableColumn[] {
  return visibleKeys.flatMap(
    (key): TableColumn[] => {
      if (key === 'denumli') {
        return [
          { kind: 'field', key },
          { kind: 'denomli' },
        ];
      }
      if (key === 'matric') {
        return [
          { kind: 'field', key },
          { kind: 'agent', ref: 'agent' },
          { kind: 'agentLookup', ref: 'agent' },
        ];
      }
      if (key === 'matric1') {
        return [
          { kind: 'field', key },
          { kind: 'agent', ref: 'agent1' },
          { kind: 'agentLookup', ref: 'agent1' },
        ];
      }
      return [{ kind: 'field', key }];
    },
  );
}

function AgentName({ agent }: { agent?: Agent | null }) {
  if (!agent) return <span className="deprotat-empty">—</span>;

  const name = [agent.prenom, agent.nom].filter(Boolean).join(' ');
  if (!name) return <span className="deprotat-empty">—</span>;
  return <span className="deprotat-agent-name">{name}</span>;
}

interface LookupInputProps {
  value: string;
  resolved?: string;
  placeholder: string;
  unknownLabel: string;
  saved?: boolean;
  onChange: (value: string) => void;
}

function LookupInput({
  value,
  resolved,
  placeholder,
  unknownLabel,
  saved,
  onChange,
}: LookupInputProps) {
  const trimmed = value.trim();
  return (
    <div className={`deprotat-lookup${saved ? ' deprotat-lookup-saved' : ''}`}>
      <input
        type="text"
        className="deprotat-lookup-input"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
      />
      {trimmed ? (
        resolved ? (
          <span className="deprotat-lookup-name">{resolved}</span>
        ) : (
          <span className="deprotat-lookup-unknown">{unknownLabel}</span>
        )
      ) : (
        <span className="deprotat-empty">—</span>
      )}
    </div>
  );
}

const STORAGE_PREFIX = 'substitutions';

function substitutionsKey(
  center: number | null,
  agency: number | null,
  date: string,
): string {
  if (center != null && agency != null) {
    return `${STORAGE_PREFIX}-${center}-${agency}-${date}`;
  }
  return `${STORAGE_PREFIX}-${date}`;
}

function loadSubstitutions(key: string): Record<string, string> {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function saveSubstitutions(key: string, map: Record<string, string>): void {
  try {
    localStorage.setItem(key, JSON.stringify(map));
  } catch {
    // storage unavailable — ignore
  }
}

/** Seed the lookup inputs with substitutions saved on the server. */
function buildServerSeeds(rows: DeprotatRow[]): Record<string, string> {
  const seeds: Record<string, string> = {};
  rows.forEach((row, index) => {
    const key = row.id ?? index;
    if (row.subMatric != null && row.subMatric !== row.matric) {
      seeds[`${key}:agent`] = String(row.subMatric);
    }
    if (row.subMatric1 != null && row.subMatric1 !== row.matric1) {
      seeds[`${key}:agent1`] = String(row.subMatric1);
    }
  });
  return seeds;
}

export default function Deprotat() {
  const { t } = useTranslation();
  const { isAdmin, center, agency } = useAuth();
  const [selectedDate, setSelectedDate] = useState(tomorrowDated);
  const storageKey = substitutionsKey(center, agency, selectedDate);
  const [rows, setRows] = useState<DeprotatRow[]>([]);
  const [lookupInputs, setLookupInputs] = useState<Record<string, string>>({});
  const [lineFilter, setLineFilter] = useState('');
  const [serviceFilter, setServiceFilter] = useState('');
  const [agentFilter, setAgentFilter] = useState('');
  const [sortByHdeparte, setSortByHdeparte] = useState<'asc' | 'desc' | null>('asc');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [savingAction, setSavingAction] = useState(false);
  const [confirmAction, setConfirmAction] = useState<'save' | 'clear' | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const requestId = useRef(0);

  const ALL_KEYS: FieldKey[] = ['deccent', 'decagenc', 'decserv', 'denumli', 'dedated', 'hdeparte', 'harrrete', 'matric', 'matric1'];

  const LABELS: Record<FieldKey, string> = useMemo(() => ({
    deccent: t('deprotat.center'),
    decagenc: t('deprotat.agency'),
    decserv: t('deprotat.empty'),
    denumli: t('deprotat.ligne'),
    dedated: t('deprotat.empty'),
    hdeparte: t('deprotat.empty'),
    harrrete: t('deprotat.empty'),
    matric: t('deprotat.matricule'),
    matric1: t('deprotat.matricule2'),
  }), [t]);

  const VISIBLE_KEYS: FieldKey[] = ALL_KEYS.filter((key) =>
    isAdmin ? key !== 'dedated' : !HIDDEN_COLUMNS.includes(key),
  );

  const TABLE_COLUMNS: TableColumn[] = useMemo(
    () => buildTableColumns(VISIBLE_KEYS),
    [VISIBLE_KEYS.join(',')],
  );

  useEffect(() => {
    setLookupInputs(loadSubstitutions(storageKey));
  }, [storageKey]);

  // Merge substitutions saved on the server into the inputs, keeping any
  // unsaved draft the user already typed for this date.
  useEffect(() => {
    if (rows.length === 0) return;
    setLookupInputs((prev) => ({ ...buildServerSeeds(rows), ...prev }));
  }, [rows]);

  const buildExportData = useCallback(
    (rows: DeprotatRow[]) =>
      rows.map((row, index) => {
        const key = row.id ?? index;
        const formatAgent = (matric: unknown, agent?: Agent | null) => {
          if (matric == null || matric === '') return '';
          const name = agent
            ? [agent.prenom, agent.nom].filter(Boolean).join(' ')
            : '';
          return name ? `${name} (${matric})` : String(matric);
        };
        const sub1 = (lookupInputs[`${key}:agent`] ?? '').trim();
        const sub2 = (lookupInputs[`${key}:agent1`] ?? '').trim();
        const resolveSaved = (
          value: string,
          saved: number | null | undefined,
          agent: Agent | null | undefined,
        ) =>
          saved != null && String(saved) === value ? (agent ?? null) : null;

        return {
          [t('deprotat.service')]: row.decserv ?? '',
          [t('deprotat.ligne')]: row.denumli ?? '',
          [t('deprotat.ligneName')]: row.denomli ?? '',
          [t('deprotat.hdeparte')]: row.hdeparte ?? '',
          [t('deprotat.harrrete')]: row.harrrete ?? '',
          [t('deprotat.agent')]: formatAgent(row.matric, row.agent),
          [t('deprotat.agent2')]: formatAgent(row.matric1, row.agent1),
          [t('deprotat.substitutedAgent')]: sub1
            ? formatAgent(sub1, resolveSaved(sub1, row.subMatric, row.subAgent))
            : '',
          [t('deprotat.substitutedAgent2')]: sub2
            ? formatAgent(sub2, resolveSaved(sub2, row.subMatric1, row.subAgent1))
            : '',
        };
      }),
    [t, lookupInputs],
  );

  const selectedRows = useMemo(() => {
    const inScope =
      !isAdmin && center != null && agency != null
        ? (row: DeprotatRow) =>
            row.deccent === center && row.decagenc === agency
        : () => true;
    return rows.filter(
      (row) => isDated(row.dedated, selectedDate) && inScope(row),
    );
  }, [rows, isAdmin, center, agency, selectedDate]);

  const lineOptions = useMemo(() => {
    const set = new Set<string>();
    for (const row of selectedRows) {
      if (row.denumli != null && row.denumli !== '') set.add(row.denumli);
    }
    return Array.from(set).sort();
  }, [selectedRows]);

  const serviceOptions = useMemo(() => {
    const set = new Set<number>();
    for (const row of selectedRows) {
      if (row.decserv != null) set.add(row.decserv);
    }
    return Array.from(set).sort((a, b) => a - b);
  }, [selectedRows]);

  const agentOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const row of selectedRows) {
      for (const agent of [row.agent, row.agent1]) {
        if (agent?.matric == null) continue;
        const key = String(agent.matric);
        if (!map.has(key)) {
          const name = [agent.prenom, agent.nom].filter(Boolean).join(' ');
          map.set(key, name ? `${name} (${agent.matric})` : String(agent.matric));
        }
      }
    }
    return Array.from(map.entries())
      .sort((a, b) => a[1].localeCompare(b[1], 'ar'))
      .map(([value, label]) => ({ value, label }));
  }, [selectedRows]);

  const filteredRows = useMemo(() => {
    let result = selectedRows;
    if (lineFilter) result = result.filter((row) => row.denumli === lineFilter);
    if (serviceFilter) result = result.filter((row) => String(row.decserv) === serviceFilter);
    if (agentFilter) result = result.filter(
      (row) => String(row.matric) === agentFilter || String(row.matric1) === agentFilter,
    );
    if (sortByHdeparte) {
      const dir = sortByHdeparte === 'asc' ? 1 : -1;
      result = [...result].sort((a, b) => {
        const tA = parseTime(a.hdeparte);
        const tB = parseTime(b.hdeparte);
        if (tA == null && tB == null) return 0;
        if (tA == null) return 1;
        if (tB == null) return -1;
        return (tA - tB) * dir;
      });
    }
    return result;
  }, [selectedRows, lineFilter, serviceFilter, agentFilter, sortByHdeparte]);

  const handleDownloadExcel = useCallback(() => {
    if (filteredRows.length === 0) return;
    const data = buildExportData(filteredRows);
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, t('deprotat.title'));
    XLSX.writeFile(wb, `deprotat-${selectedDate}.xlsx`);
  }, [filteredRows, buildExportData, t, selectedDate]);

  const handleDownloadPdf = useCallback(() => {
    if (filteredRows.length === 0) return;
    const previousTitle = document.title;
    document.title = `deprotat-${selectedDate}`;
    const restoreTitle = () => {
      document.title = previousTitle;
      window.removeEventListener('afterprint', restoreTitle);
    };
    window.addEventListener('afterprint', restoreTitle);
    window.print();
  }, [filteredRows, selectedDate]);

  const agentsByName = useMemo(() => {
    const byName: Record<string, string> = {};
    for (const row of rows) {
      const agentList = [
        row.agent,
        row.agent1,
        row.subAgent,
        row.subAgent1,
      ].filter(Boolean);
      for (const agent of agentList) {
        if (agent!.matric == null) continue;
        const name = [agent!.prenom, agent!.nom].filter(Boolean).join(' ');
        if (name) byName[String(agent!.matric)] = name;
      }
    }
    return byName;
  }, [rows]);

  const loadRows = useCallback(
    async (dateOverride?: string): Promise<number> => {
      const date = dateOverride ?? selectedDate;
      const current = ++requestId.current;
      setLoading(true);
      try {
        const deprotatResult = await api.get<DeprotatRow[]>('/depart/fields', {
          params: { fields: ALL_KEYS.join(','), date },
        });
        if (current !== requestId.current) return -1;
        const data = deprotatResult.data;
        const arr = Array.isArray(data) ? data : [];
        setRows(arr);
        setError(null);
        return arr.length;
      } catch (err) {
        if (current !== requestId.current) return -1;
        const message = (err as { response?: { data?: { message?: string } } })
          .response?.data?.message;
        setError(message ?? t('deprotat.syncError'));
        return -1;
      } finally {
        if (current === requestId.current) setLoading(false);
      }
    },
    [t, selectedDate],
  );

  useEffect(() => {
    loadRows();
  }, [loadRows]);

  const retry = () => {
    setError(null);
    loadRows();
  };

  const handleSync = useCallback(
    async (dateOverride?: string) => {
      const date = dateOverride ?? selectedDate;
      setSyncing(true);
      setNotice(null);
      const [deprotatSyncResult, departResult, agentsResult] =
        await Promise.allSettled([
          api.post('/deprotat/sync', null, { params: { date } }),
          api.post('/depart/sync', null, { params: { date } }),
          api.post('/agents/sync'),
        ]);
      const deprotatOk = deprotatSyncResult.status === 'fulfilled';
      const departOk = departResult.status === 'fulfilled';
      const agentsOk = agentsResult.status === 'fulfilled';
      const count = await loadRows(date);
      setSyncing(false);
      if (!deprotatOk || !departOk) {
        setNotice({
          kind: 'err',
          text: t('deprotat.syncError'),
        });
      } else if (!agentsOk) {
        setNotice({
          kind: 'ok',
          text: t('deprotat.partialSync', { count }),
        });
      } else {
        setNotice({
          kind: 'ok',
          text: t('deprotat.syncSuccess', { count }),
        });
      }
    },
    [loadRows, t, selectedDate],
  );

  const autoSyncRef = useRef<string | null>(null);

  const handleDateChange = useCallback(
    (value: string) => {
      if (!value) return;
      autoSyncRef.current = value;
      setSelectedDate(value);
      setLineFilter('');
      setServiceFilter('');
      setAgentFilter('');
      void handleSync(value);
    },
    [handleSync],
  );

  useEffect(() => {
    if (loading || error) return;
    if (
      selectedRows.length === 0 &&
      autoSyncRef.current !== selectedDate
    ) {
      autoSyncRef.current = selectedDate;
      handleSync(selectedDate);
    }
  }, [selectedRows, loading, error, handleSync, selectedDate]);

  const savedSubstitutionCount = useMemo(
    () =>
      selectedRows.reduce((count, row) => {
        const agentSaved =
          row.subMatric != null && row.subMatric !== row.matric ? 1 : 0;
        const agent1Saved =
          row.subMatric1 != null && row.subMatric1 !== row.matric1 ? 1 : 0;
        return count + agentSaved + agent1Saved;
      }, 0),
    [selectedRows],
  );

  const executeSaveSubstitutions = useCallback(async () => {
    const selectedIds = new Set(
      selectedRows.map((row, index) => String(row.id ?? index)),
    );
    const byDepartId: Record<
      string,
      { idapex: number; matric?: number | null; matric1?: number | null }
    > = {};

    for (const [key, value] of Object.entries(lookupInputs)) {
      const lastColon = key.lastIndexOf(':');
      if (lastColon === -1) continue;
      const departId = key.substring(0, lastColon);
      if (!selectedIds.has(departId)) continue;
      const colRef = key.substring(lastColon + 1);
      const trimmed = value.trim();
      const num = trimmed ? Number(trimmed) : null;
      if (num != null && Number.isNaN(num)) continue;

      if (!byDepartId[departId]) {
        byDepartId[departId] = { idapex: Number(departId) };
      }
      if (colRef === 'agent') {
        byDepartId[departId].matric = num;
      } else if (colRef === 'agent1') {
        byDepartId[departId].matric1 = num;
      }
    }

    const substitutions = Object.values(byDepartId);
    if (substitutions.length === 0) {
      setConfirmAction(null);
      setNotice({ kind: 'ok', text: t('deprotat.saveSuccess') });
      return;
    }

    setSavingAction(true);
    try {
      await api.patch('/deprotat/substitutions', { substitutions });
      setConfirmAction(null);
      setNotice({ kind: 'ok', text: t('deprotat.saveSuccess') });
      await loadRows();
    } catch (err: any) {
      const msg = err?.response?.data?.message;
      setConfirmAction(null);
      setNotice({
        kind: 'err',
        text: (Array.isArray(msg) ? msg.join(' — ') : msg) ?? t('deprotat.saveError'),
      });
    } finally {
      setSavingAction(false);
    }
  }, [lookupInputs, selectedRows, loadRows, t]);

  const executeClearSubstitutions = useCallback(async () => {
    const substitutions = selectedRows
      .filter((row) => row.subMatric != null || row.subMatric1 != null)
      .map((row) => ({
        idapex: Number(row.id),
        matric: null,
        matric1: null,
      }));

    setSavingAction(true);
    try {
      if (substitutions.length > 0) {
        await api.patch('/deprotat/substitutions', { substitutions });
      }
      setLookupInputs({});
      saveSubstitutions(storageKey, {});
      setConfirmAction(null);
      setNotice({ kind: 'ok', text: t('deprotat.clearSubstitutionsDone') });
      if (substitutions.length > 0) {
        await loadRows();
      }
    } catch (err: any) {
      const msg = err?.response?.data?.message;
      setConfirmAction(null);
      setNotice({
        kind: 'err',
        text: (Array.isArray(msg) ? msg.join(' — ') : msg) ?? t('deprotat.saveError'),
      });
    } finally {
      setSavingAction(false);
    }
  }, [selectedRows, storageKey, loadRows, t]);

  const handleSaveSubstitutions = useCallback(() => {
    setConfirmAction('save');
  }, []);

  const clearSubstitutions = useCallback(() => {
    setConfirmAction('clear');
  }, []);

  return (
    <div className="deprotat-page">
      <header className="deprotat-header">
        <div>
          <p className="deprotat-eyebrow">{t('deprotat.eyebrow')}</p>
          <h1>{t('deprotat.title')}</h1>
          <time className="deprotat-date" dateTime={selectedDate}>
            {formattedDated(selectedDate)}
          </time>
        </div>
        <div className="deprotat-header-actions">
          <div className="deprotat-stats" aria-live="polite">
            <span className="deprotat-stat">
              <strong>
                {loading
                  ? '—'
                  : lineFilter
                    ? `${filteredRows.length} / ${selectedRows.length}`
                    : selectedRows.length}
              </strong>{' '}
              {t('deprotat.statsForDate')}
            </span>
            <span className="deprotat-stat">
              <strong>{loading ? '—' : savedSubstitutionCount}</strong>{' '}
              {t('deprotat.statsSubstituted')}
            </span>
          </div>
          <button
            type="button"
            className="deprotat-sync"
            onClick={() => handleSync()}
            disabled={syncing}
          >
            {syncing ? t('deprotat.syncing') : t('deprotat.sync')}
          </button>
          <button
            type="button"
            className="deprotat-clear"
            onClick={clearSubstitutions}
          >
            {t('deprotat.clearSubstitutions')}
          </button>
          <button
            type="button"
            className="deprotat-sync"
            onClick={handleSaveSubstitutions}
          >
            {t('deprotat.saveSubstitutions')}
          </button>
          <button
            type="button"
            className="deprotat-sync"
            onClick={handleDownloadExcel}
          >
            {t('deprotat.downloadExcel')}
          </button>
          <button
            type="button"
            className="deprotat-sync"
            onClick={handleDownloadPdf}
          >
            {t('deprotat.downloadPdf')}
          </button>
        </div>
      </header>

      {notice && (
        <p
          className={`deprotat-notice deprotat-notice-${notice.kind}`}
          role={notice.kind === 'err' ? 'alert' : 'status'}
        >
          {notice.text}
        </p>
      )}

      <section className="deprotat-filters" aria-label={t('deprotat.ligne')}>
        <label
          className="deprotat-filters-label"
          htmlFor="deprotat-date-filter"
          id="deprotat-date-filter-label"
        >
          {t('deprotat.date')}
        </label>
        <input
          id="deprotat-date-filter"
          type="date"
          className="deprotat-line-select deprotat-date-input"
          min={tomorrowDated()}
          value={selectedDate}
          onChange={(event) => handleDateChange(event.target.value)}
          aria-labelledby="deprotat-date-filter-label"
        />

        <label
          className="deprotat-filters-label"
          htmlFor="deprotat-line-filter"
          id="deprotat-line-filter-label"
        >
          {t('deprotat.ligne')}
        </label>
        <select
          id="deprotat-line-filter"
          className="deprotat-line-select"
          value={lineFilter}
          onChange={(event) => setLineFilter(event.target.value)}
          aria-labelledby="deprotat-line-filter-label"
        >
          <option value="">{t('deprotat.showAllLines')}</option>
          {lineOptions.map((line) => (
            <option key={line} value={line}>
              {line}
            </option>
          ))}
        </select>
        {lineFilter && (
          <button
            type="button"
            className="deprotat-action"
            onClick={() => setLineFilter('')}
          >
            {t('deprotat.clearSubstitutions')}
          </button>
        )}

        <label
          className="deprotat-filters-label"
          htmlFor="deprotat-service-filter"
          id="deprotat-service-filter-label"
        >
          {t('deprotat.service')}
        </label>
        <select
          id="deprotat-service-filter"
          className="deprotat-line-select"
          value={serviceFilter}
          onChange={(event) => setServiceFilter(event.target.value)}
          aria-labelledby="deprotat-service-filter-label"
        >
          <option value="">{t('deprotat.showAllServices')}</option>
          {serviceOptions.map((svc) => (
            <option key={svc} value={svc}>
              {svc}
            </option>
          ))}
        </select>
        {serviceFilter && (
          <button
            type="button"
            className="deprotat-action"
            onClick={() => setServiceFilter('')}
          >
            {t('deprotat.clearSubstitutions')}
          </button>
        )}

        <label
          className="deprotat-filters-label"
          htmlFor="deprotat-agent-filter"
          id="deprotat-agent-filter-label"
        >
          {t('deprotat.agentFilter')}
        </label>
        <select
          id="deprotat-agent-filter"
          className="deprotat-line-select"
          value={agentFilter}
          onChange={(event) => setAgentFilter(event.target.value)}
          aria-labelledby="deprotat-agent-filter-label"
        >
          <option value="">{t('deprotat.showAllAgents')}</option>
          {agentOptions.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        {agentFilter && (
          <button
            type="button"
            className="deprotat-action"
            onClick={() => setAgentFilter('')}
          >
            {t('deprotat.clearSubstitutions')}
          </button>
        )}
      </section>

      {error ? (
        <section className="deprotat-message deprotat-message-error" role="alert">
          <p>{error}</p>
          <button type="button" className="deprotat-action" onClick={retry}>
            {t('agents.retry')}
          </button>
        </section>
      ) : loading ? (
        <section className="deprotat-message" aria-live="polite">
          <p>{t('deprotat.loadingRotations')}</p>
        </section>
      ) : selectedRows.length === 0 ? (
        <section className="deprotat-message">
          <p>{t('deprotat.noRotationForDate')}</p>
          <button
            type="button"
            className="deprotat-action"
            onClick={() => handleSync()}
            disabled={syncing}
          >
            {t('deprotat.syncData')}
          </button>
        </section>
      ) : filteredRows.length === 0 ? (
        <section className="deprotat-message">
          <p>{t('deprotat.noRotationForLine', { lineFilter })}</p>
          <button type="button" className="deprotat-action" onClick={() => setLineFilter('')}>
            {t('deprotat.showAllLines')}
          </button>
        </section>
      ) : (
        <div className="deprotat-table-wrap">
          <table className="deprotat-table">
            <thead>
              <tr>
                {TABLE_COLUMNS.map((col) =>
                  col.kind === 'agent' ? (
                    <th key={col.ref} scope="col" className="deprotat-th-agent">
                      {col.ref === 'agent' ? t('deprotat.agent') : t('deprotat.agent2')}
                    </th>
                  ) : col.kind === 'agentLookup' ? (
                    <th
                      key={`${col.ref}-lookup`}
                      scope="col"
                      className="deprotat-th-lookup"
                    >
                      {t('deprotat.substitutedAgent')}
                    </th>
                  ) : col.kind === 'denomli' ? (
                    <th key={col.kind} scope="col" className="deprotat-th-ligne">
                      {t('deprotat.ligneName')}
                    </th>
                  ) : (
                    <th
                      key={col.key}
                      scope="col"
                      className={
                        col.key === 'denumli'
                          ? 'deprotat-th-ligne'
                          : NUMERIC_FIELDS.includes(col.key as any)
                            ? 'deprotat-th-num'
                            : col.key === 'hdeparte'
                              ? 'deprotat-th-time deprotat-th-sortable'
                              : col.key === 'dedated' || col.key === 'harrrete'
                                ? 'deprotat-th-time'
                                : undefined
                      }
                      onClick={
                        col.key === 'hdeparte'
                          ? () =>
                              setSortByHdeparte((prev) =>
                                prev === 'asc' ? 'desc' : prev === 'desc' ? null : 'asc',
                              )
                          : undefined
                      }
                    >
                      {LABELS[col.key]}
                      {col.key === 'hdeparte' && sortByHdeparte && (
                        <span className="deprotat-sort-indicator">
                          {sortByHdeparte === 'asc' ? ' ▲' : ' ▼'}
                        </span>
                      )}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {filteredRows.map((row, index) => (
                <tr key={row.id ?? index}>
                  {TABLE_COLUMNS.map((col) =>
                    col.kind === 'agent' ? (
                      <td key={col.ref}>
                        <AgentName
                          agent={col.ref === 'agent' ? row.agent : row.agent1}
                        />
                      </td>
                    ) : col.kind === 'agentLookup' ? (
                      <td key={`${col.ref}-lookup`} className="deprotat-td-lookup">
                        <LookupInput
                          value={
                            lookupInputs[`${row.id ?? index}:${col.ref}`] ?? ''
                          }
                          resolved={
                            agentsByName[
                              (lookupInputs[`${row.id ?? index}:${col.ref}`] ??
                                '').trim()
                            ]
                          }
                          placeholder={`${t('deprotat.matricule')}…`}
                          unknownLabel={t('deprotat.empty')}
                          saved={(() => {
                            const savedValue =
                              col.ref === 'agent'
                                ? row.subMatric
                                : row.subMatric1;
                            const current = (
                              lookupInputs[
                                `${row.id ?? index}:${col.ref}`
                              ] ?? ''
                            ).trim();
                            return (
                              savedValue != null &&
                              String(savedValue) === current
                            );
                          })()}
                          onChange={(value) =>
                            setLookupInputs((prev) => {
                              const next = {
                                ...prev,
                                [`${row.id ?? index}:${col.ref}`]: value,
                              };
                              saveSubstitutions(storageKey, next);
                              return next;
                            })
                          }
                        />
                        {(() => {
                          const value =
                            lookupInputs[`${row.id ?? index}:${col.ref}`] ?? '';
                          const matric = value.trim();
                          if (!matric) return null;
                          const start = parseTime(row.hdeparte);
                          if (start == null) return null;
                          const conflicts = selectedRows.filter((other) => {
                            if (other === row || other.id === row.id) return false;
                            const worksHere =
                              String(other.matric ?? '') === matric ||
                              String(other.matric1 ?? '') === matric;
                            if (!worksHere) return false;
                            const end = parseTime(other.harrrete);
                            return end != null && end > start;
                          });
                          if (conflicts.length === 0) return null;
                          return (
                            <span
                              className="deprotat-lookup-warning"
                              role="alert"
                            >
                              {t('deprotat.conflict')}
                              {conflicts
                                .map(
                                  (c) =>
                                    ` (${t('deprotat.ligne')} ${
                                      c.denumli ?? '?'
                                    }, ${t('deprotat.empty')} ${c.harrrete ?? '—'})`,
                                )
                                .join(', ')}
                              {' '}{t('deprotat.conflictAfterDeparture', { hdeparte: row.hdeparte ?? '—' })}
                            </span>
                          );
                        })()}
                        <span className="deprotat-print-only">
                          {(() => {
                            const matric =
                              (lookupInputs[`${row.id ?? index}:${col.ref}`] ?? '').trim();
                            if (!matric) return '—';
                            const name = agentsByName[matric];
                            return name ? `${matric} — ${name}` : matric;
                          })()}
                        </span>
                      </td>
                    ) : col.kind === 'denomli' ? (
                      <td key={col.kind} className="deprotat-td-ligne">
                        {row.denomli ? (
                          row.denomli
                        ) : (
                          <span className="deprotat-empty">—</span>
                        )}
                      </td>
                    ) : (
                      <td
                        key={col.key}
                        className={
                          col.key === 'denumli'
                            ? 'deprotat-td-ligne'
                            : NUMERIC_FIELDS.includes(col.key as any)
                              ? 'deprotat-num'
                              : col.key === 'dedated' ||
                                  col.key === 'hdeparte' ||
                                  col.key === 'harrrete'
                                ? 'deprotat-time'
                                : undefined
                        }
                      >
                        {col.key === 'denumli' ? (
                          <span className="deprotat-ligne">
                            {row.denumli ?? '—'}
                          </span>
                        ) : row[col.key] == null || row[col.key] === '' ? (
                          <span className="deprotat-empty">—</span>
                        ) : (
                          String(row[col.key])
                        )}
                      </td>
                    ),
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <ConfirmDialog
        open={confirmAction !== null}
        title={
          confirmAction === 'clear'
            ? t('deprotat.confirmClearTitle')
            : t('deprotat.confirmSaveTitle')
        }
        message={
          confirmAction === 'clear'
            ? t('deprotat.confirmClearMessage')
            : t('deprotat.confirmSaveMessage')
        }
        danger={confirmAction === 'clear'}
        busy={savingAction}
        onConfirm={() => {
          if (confirmAction === 'clear') {
            void executeClearSubstitutions();
          } else if (confirmAction === 'save') {
            void executeSaveSubstitutions();
          }
        }}
        onCancel={() => setConfirmAction(null)}
      />
      <NoticeToast notice={notice} onClose={() => setNotice(null)} />
    </div>
  );
} 