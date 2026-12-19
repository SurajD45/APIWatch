import { Fragment, useState } from 'react';
import {
  Trash2,
  AlertCircle,
  RefreshCw,
  Inbox,
  Loader2,
  Plus,
  Search,
  Play,
  ChevronDown,
  ChevronRight,
  Clock,
} from 'lucide-react';
import { fetchEndpointHistory } from '../services/endpointService';
import { MethodBadge, HealthBadge, HttpStatusBadge } from './StatusBadge';

const STATUS_FILTERS = ['ALL', 'UP', 'SLOW', 'DOWN', 'UNCHECKED'];

function formatDate(dateString) {
  if (!dateString) return 'Not checked yet';
  return new Date(dateString).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function EndpointList({
  endpoints,
  isLoading,
  error,
  deletingId,
  checkingId,
  historyRefreshToken,
  onRetry,
  onDelete,
  onCheckNow,
  onAddClick,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [expandedId, setExpandedId] = useState(null);
  const [historyState, setHistoryState] = useState({});

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredEndpoints = endpoints.filter((ep) => {
    const matchesQuery =
      !normalizedQuery ||
      ep.name?.toLowerCase().includes(normalizedQuery) ||
      ep.url?.toLowerCase().includes(normalizedQuery) ||
      ep.method?.toLowerCase().includes(normalizedQuery);

    const matchesStatus =
      statusFilter === 'ALL' ||
      (statusFilter === 'UNCHECKED' ? !ep.latestStatus : ep.latestStatus === statusFilter);

    return matchesQuery && matchesStatus;
  });

  async function loadHistoryForEndpoint(id) {
    setHistoryState((prev) => ({
      ...prev,
      [id]: { ...(prev[id] || {}), loading: true, error: '' },
    }));

    try {
      const result = await fetchEndpointHistory(id, 10);
      setHistoryState((prev) => ({
        ...prev,
        [id]: { loading: false, error: '', records: result.data || [] },
      }));
    } catch (err) {
      setHistoryState((prev) => ({
        ...prev,
        [id]: {
          loading: false,
          error: err.response?.data?.message || 'Failed to load check history.',
          records: [],
        },
      }));
    }
  }

  function handleToggleHistory(id) {
    if (expandedId === id) {
      setExpandedId(null);
      return;
    }
    setExpandedId(id);
    loadHistoryForEndpoint(id);
  }

  async function handleCheckClick(id) {
    await onCheckNow(id);
    if (expandedId === id) {
      loadHistoryForEndpoint(id);
    }
  }

  return (
    <section
      aria-labelledby="registered-apis-heading"
      className="rounded-xl border border-white/[0.08] bg-[#101622] overflow-hidden"
    >
      <div className="px-6 py-4 border-b border-white/[0.08] flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex items-center gap-3">
          <h2 id="registered-apis-heading" className="text-base font-semibold text-white">
            Monitored Endpoints
          </h2>
          {!isLoading && !error && (
            <span className="px-2.5 py-0.5 rounded-full text-xs font-mono bg-white/[0.06] text-slate-300 tabular-nums">
              {filteredEndpoints.length} of {endpoints.length}
            </span>
          )}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <div
            className="flex flex-wrap items-center gap-1.5"
            role="group"
            aria-label="Filter by health status"
          >
            {STATUS_FILTERS.map((filter) => (
              <button
                key={filter}
                type="button"
                onClick={() => setStatusFilter(filter)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                  statusFilter === filter
                    ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30'
                    : 'bg-[#0B0F17] text-slate-400 hover:text-white border border-white/[0.08]'
                }`}
              >
                {filter === 'UNCHECKED' ? 'Unchecked' : filter === 'ALL' ? 'All' : filter}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <div className="relative flex-1 sm:w-64">
              <Search
                className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search endpoints..."
                aria-label="Search registered endpoints"
                className="w-full rounded-md border border-white/[0.1] bg-[#0B0F17] pl-9 pr-3 py-1.5 text-sm text-slate-200 placeholder-slate-400 focus:border-cyan-500/60 focus:outline-none focus:ring-1 focus:ring-cyan-500/30"
              />
            </div>
            <button
              type="button"
              onClick={onRetry}
              disabled={isLoading}
              title="Refresh endpoints"
              aria-label="Refresh endpoints"
              className="p-2 rounded-md border border-white/[0.1] bg-[#0B0F17] text-slate-300 hover:text-white hover:bg-white/[0.06] disabled:opacity-50"
            >
              <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="p-16 text-center">
          <Loader2 className="h-6 w-6 text-cyan-400 animate-spin mx-auto mb-3" />
          <p className="text-sm font-medium text-slate-200">Loading monitored endpoints</p>
          <p className="mt-1 text-xs text-slate-400">Fetching latest health states from backend...</p>
        </div>
      ) : error ? (
        <div role="alert" className="p-14 text-center bg-rose-500/[0.02]">
          <AlertCircle className="h-7 w-7 text-rose-400 mx-auto mb-3" />
          <p className="text-sm font-medium text-rose-200">Failed to load registered APIs</p>
          <p className="mt-1 text-xs text-rose-300/80 max-w-md mx-auto">{error}</p>
          <button
            type="button"
            onClick={onRetry}
            className="mt-5 inline-flex items-center gap-2 px-4 py-2 rounded-md border border-white/[0.1] bg-[#141B29] text-xs font-medium text-slate-200 hover:bg-white/[0.08]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Retry
          </button>
        </div>
      ) : endpoints.length === 0 ? (
        <div className="p-16 text-center">
          <Inbox className="h-8 w-8 text-slate-500 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-white">No APIs registered yet</h3>
          <p className="mt-1 text-sm text-slate-400 max-w-sm mx-auto">
            Register your first HTTP endpoint to start automated health checks.
          </p>
          <button
            type="button"
            onClick={onAddClick}
            className="mt-5 inline-flex items-center gap-2 px-4 py-2 rounded-md bg-cyan-500 text-sm font-semibold text-slate-950 hover:bg-cyan-400"
          >
            <Plus className="h-4 w-4" />
            Add API
          </button>
        </div>
      ) : filteredEndpoints.length === 0 ? (
        <div className="p-14 text-center">
          <p className="text-sm font-medium text-slate-200">No matching endpoints</p>
          <p className="mt-1 text-xs text-slate-400">
            Adjust your search query or health status filter.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setStatusFilter('ALL');
            }}
            className="mt-4 text-xs font-medium text-cyan-400 hover:text-cyan-300"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/[0.08] bg-[#0B0F17] text-xs font-medium text-slate-400">
                <th scope="col" className="py-3.5 px-6">Endpoint</th>
                <th scope="col" className="py-3.5 px-4">Method</th>
                <th scope="col" className="py-3.5 px-4">Health</th>
                <th scope="col" className="py-3.5 px-4">Response Time</th>
                <th scope="col" className="py-3.5 px-4">Threshold</th>
                <th scope="col" className="py-3.5 px-4">Last Checked</th>
                <th scope="col" className="py-3.5 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06] text-sm">
              {filteredEndpoints.map((ep) => {
                const isDeleting = deletingId === ep._id;
                const isChecking = checkingId === ep._id;
                const isExpanded = expandedId === ep._id;
                const history = historyState[ep._id];

                return (
                  <Fragment key={`${ep._id}-${historyRefreshToken}`}>
                    <tr className="hover:bg-white/[0.025] transition-colors">
                      <td className="py-4 px-6 min-w-[260px] max-w-md">
                        <div className="flex items-start gap-3">
                          <button
                            type="button"
                            onClick={() => handleToggleHistory(ep._id)}
                            aria-expanded={isExpanded}
                            aria-label={`Toggle check history for ${ep.name}`}
                            className="mt-0.5 p-1 rounded text-slate-400 hover:text-white hover:bg-white/[0.08]"
                          >
                            {isExpanded ? (
                              <ChevronDown className="h-4 w-4" />
                            ) : (
                              <ChevronRight className="h-4 w-4" />
                            )}
                          </button>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-medium text-white truncate">{ep.name}</span>
                              {!ep.isActive && (
                                <span className="px-2 py-0.5 rounded text-xs font-mono bg-white/[0.05] text-slate-400 border border-white/[0.08]">
                                  Paused
                                </span>
                              )}
                            </div>
                            <div
                              className="mt-0.5 font-mono text-xs text-slate-400 truncate"
                              title={ep.url}
                            >
                              {ep.url}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-4 px-4 whitespace-nowrap">
                        <MethodBadge method={ep.method} />
                      </td>

                      <td className="py-4 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <HealthBadge status={ep.latestStatus} />
                          {ep.latestHttpStatusCode && (
                            <span className="font-mono text-xs text-slate-400">
                              {ep.latestHttpStatusCode}
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-4 px-4 whitespace-nowrap font-mono text-sm text-white tabular-nums">
                        {ep.latestResponseTime !== null && ep.latestResponseTime !== undefined
                          ? `${ep.latestResponseTime} ms`
                          : '—'}
                      </td>

                      <td className="py-4 px-4 whitespace-nowrap font-mono text-xs text-slate-400 tabular-nums">
                        {ep.slowThresholdMs} ms
                      </td>

                      <td className="py-4 px-4 whitespace-nowrap text-xs text-slate-300 tabular-nums">
                        {formatDate(ep.lastCheckedAt)}
                      </td>

                      <td className="py-4 px-6 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleCheckClick(ep._id)}
                            disabled={isChecking || isDeleting}
                            aria-label={`Check ${ep.name} now`}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-cyan-500/30 bg-cyan-500/10 text-xs font-medium text-cyan-300 hover:bg-cyan-500/20 disabled:opacity-50 transition-colors"
                          >
                            {isChecking ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Play className="h-3.5 w-3.5" />
                            )}
                            <span>{isChecking ? 'Checking...' : 'Check Now'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => onDelete(ep._id)}
                            disabled={isDeleting || isChecking}
                            aria-label={`Delete ${ep.name}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-white/[0.08] text-xs font-medium text-slate-300 hover:text-rose-300 hover:border-rose-500/30 hover:bg-rose-500/10 disabled:opacity-50 transition-colors"
                          >
                            {isDeleting ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin text-rose-400" />
                            ) : (
                              <Trash2 className="h-3.5 w-3.5" />
                            )}
                            <span>Delete</span>
                          </button>
                        </div>
                      </td>
                    </tr>

                    {isExpanded && (
                      <tr className="bg-[#0B0F17]">
                        <td colSpan={7} className="px-8 py-5 border-t border-white/[0.06]">
                          <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
                              <Clock className="h-4 w-4 text-cyan-400" />
                              <span>Recent Health-Check History (Latest 10)</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => loadHistoryForEndpoint(ep._id)}
                              className="text-xs font-medium text-cyan-400 hover:text-cyan-300"
                            >
                              Refresh history
                            </button>
                          </div>

                          {history?.loading ? (
                            <div className="py-4 text-xs text-slate-400 flex items-center gap-2">
                              <Loader2 className="h-4 w-4 animate-spin text-cyan-400" />
                              Loading check history...
                            </div>
                          ) : history?.error ? (
                            <div className="py-3 text-xs text-rose-300">{history.error}</div>
                          ) : !history?.records || history.records.length === 0 ? (
                            <div className="py-3 text-xs text-slate-400">
                              No health checks recorded yet. Click &ldquo;Check Now&rdquo; to run a check.
                            </div>
                          ) : (
                            <div className="rounded-lg border border-white/[0.08] overflow-hidden">
                              <table className="w-full text-left text-xs">
                                <thead>
                                  <tr className="bg-[#101622] border-b border-white/[0.08] text-slate-400 font-medium">
                                    <th className="py-2.5 px-4">Status</th>
                                    <th className="py-2.5 px-4">Response Time</th>
                                    <th className="py-2.5 px-4">HTTP Code</th>
                                    <th className="py-2.5 px-4">Error Message</th>
                                    <th className="py-2.5 px-4 text-right">Checked At</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-white/[0.06]">
                                  {history.records.map((rec) => (
                                    <tr key={rec._id} className="bg-[#090D14]">
                                      <td className="py-2.5 px-4">
                                        <HealthBadge status={rec.status} />
                                      </td>
                                      <td className="py-2.5 px-4 font-mono text-slate-200 tabular-nums">
                                        {rec.responseTime} ms
                                      </td>
                                      <td className="py-2.5 px-4">
                                        <HttpStatusBadge code={rec.httpStatusCode} />
                                      </td>
                                      <td className="py-2.5 px-4 text-rose-300 max-w-md truncate">
                                        {rec.errorMessage || '—'}
                                      </td>
                                      <td className="py-2.5 px-4 text-right text-slate-300 tabular-nums">
                                        {formatDate(rec.checkedAt)}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          )}
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export default EndpointList;
