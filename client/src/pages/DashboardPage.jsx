import { useCallback, useEffect, useRef, useState } from 'react';
import { Plus, CheckCircle2, AlertCircle, X, Clock3 } from 'lucide-react';
import AppShell from '../components/AppShell';
import OverviewStats from '../components/OverviewStats';
import EndpointList from '../components/EndpointList';
import AddApiModal from '../components/AddApiModal';
import {
  fetchEndpoints,
  deleteEndpoint,
  checkEndpointNow,
  fetchMonitoringSummary,
} from '../services/endpointService';

const POLL_INTERVAL_MS = 60000;

function formatLastCheck(ts) {
  if (!ts) return 'Not checked yet';
  return new Date(ts).toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function DashboardPage() {
  const [endpoints, setEndpoints] = useState([]);
  const [summary, setSummary] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [deletingId, setDeletingId] = useState(null);
  const [checkingId, setCheckingId] = useState(null);
  const [historyRefreshToken, setHistoryRefreshToken] = useState(0);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const isPollingRef = useRef(false);

  const loadDashboardData = useCallback(async () => {
    setIsLoading(true);
    setLoadError('');
    try {
      const [endpointsRes, summaryRes] = await Promise.all([
        fetchEndpoints(),
        fetchMonitoringSummary(),
      ]);
      setEndpoints(endpointsRes.data || []);
      setSummary(summaryRes.data || null);
    } catch (err) {
      const message =
        err.response?.data?.message ||
        'Could not reach the APIWatch backend server. Make sure the server is running.';
      setLoadError(message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const refreshSummaryAndEndpoints = useCallback(async () => {
    if (isPollingRef.current) return;
    isPollingRef.current = true;

    try {
      const [endpointsRes, summaryRes] = await Promise.all([
        fetchEndpoints(),
        fetchMonitoringSummary(),
      ]);
      setEndpoints(endpointsRes.data || []);
      setSummary(summaryRes.data || null);
      setLoadError('');
    } catch (err) {
      const message =
        err.response?.data?.message ||
        'Could not reach the APIWatch backend server. Make sure the server is running.';
      setLoadError(message);
    } finally {
      isPollingRef.current = false;
    }
  }, []);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  useEffect(() => {
    const intervalId = setInterval(() => {
      refreshSummaryAndEndpoints();
    }, POLL_INTERVAL_MS);

    return () => {
      clearInterval(intervalId);
    };
  }, [refreshSummaryAndEndpoints]);

  function handleCreated(newEndpoint) {
    setEndpoints((prev) => [newEndpoint, ...prev]);
    setIsModalOpen(false);
    setFeedback({
      type: 'success',
      message: `API "${newEndpoint.name}" registered successfully.`,
    });
    refreshSummaryAndEndpoints();
  }

  async function handleCheckNow(id) {
    setCheckingId(id);
    setFeedback(null);
    try {
      const result = await checkEndpointNow(id);
      const check = result.data;
      await refreshSummaryAndEndpoints();
      setHistoryRefreshToken((n) => n + 1);
      setFeedback({
        type: check.status === 'DOWN' ? 'error' : 'success',
        message: `Check completed: ${check.status} (${check.responseTime} ms)${
          check.errorMessage ? ` — ${check.errorMessage}` : ''
        }`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Failed to run manual health check.',
      });
    } finally {
      setCheckingId(null);
    }
  }

  async function handleDelete(id) {
    setDeletingId(id);
    setFeedback(null);
    try {
      const result = await deleteEndpoint(id);
      setEndpoints((prev) => prev.filter((ep) => ep._id !== id));
      setFeedback({
        type: 'success',
        message: `API "${result.data?.name || 'endpoint'}" deleted successfully.`,
      });
      refreshSummaryAndEndpoints();
    } catch (err) {
      const message =
        err.response?.data?.message || 'Failed to delete the API endpoint. Please try again.';
      setFeedback({
        type: 'error',
        message,
      });
    } finally {
      setDeletingId(null);
    }
  }

  const headerActions = (
    <button
      type="button"
      onClick={() => setIsModalOpen(true)}
      className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-cyan-500 text-sm font-semibold text-slate-950 hover:bg-cyan-400 transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500/60"
    >
      <Plus className="h-4 w-4" />
      Add API
    </button>
  );

  return (
    <AppShell
      title="Endpoint Monitoring"
      isBackendError={Boolean(loadError)}
      headerActions={headerActions}
    >
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-white">
            Endpoint Monitoring
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Track endpoint availability, response latency against thresholds, and recent probe history.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-400 font-mono">
          <Clock3 className="h-3.5 w-3.5 text-slate-500" />
          <span>Latest check: {formatLastCheck(summary?.latestCheckAt)}</span>
          <span className="text-slate-600">·</span>
          <span>Auto-refresh: 60s</span>
        </div>
      </div>

      {feedback && (
        <div
          role="status"
          className={`rounded-lg border px-4 py-3 text-sm flex items-center justify-between gap-3 ${
            feedback.type === 'success'
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
              : 'border-rose-500/30 bg-rose-500/10 text-rose-200'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 text-rose-400 shrink-0" />
            )}
            <span>{feedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="p-1 rounded hover:bg-white/10"
            aria-label="Dismiss notification"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <OverviewStats summary={summary} endpoints={endpoints} isLoading={isLoading} />

      <EndpointList
        endpoints={endpoints}
        isLoading={isLoading}
        error={loadError}
        deletingId={deletingId}
        checkingId={checkingId}
        historyRefreshToken={historyRefreshToken}
        onRetry={loadDashboardData}
        onDelete={handleDelete}
        onCheckNow={handleCheckNow}
        onAddClick={() => setIsModalOpen(true)}
      />

      <AddApiModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onCreated={handleCreated}
      />
    </AppShell>
  );
}

export default DashboardPage;
