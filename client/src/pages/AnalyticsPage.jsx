import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  XCircle,
  Gauge,
  Percent,
  RefreshCw,
  AlertCircle,
  Loader2,
  Inbox,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import AppShell from '../components/AppShell';
import { MethodBadge, HttpStatusBadge } from '../components/StatusBadge';
import {
  fetchAnalyticsOverview,
  fetchStatusDistribution,
  fetchEndpointPerformance,
  fetchRequestVolume,
  fetchRecentTraffic,
} from '../services/analyticsService';

const TIME_RANGES = [
  { value: '1h', label: '1h' },
  { value: '24h', label: '24h' },
  { value: '7d', label: '7d' },
];

const POLL_INTERVAL_MS = 15000;

function getStatusBarColor(code) {
  if (code >= 500) return '#fb7185';
  if (code >= 400) return '#fbbf24';
  return '#34d399';
}

function formatBucketLabel(bucket, range) {
  const date = new Date(bucket);
  if (range === '1h' || range === '24h') {
    return date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
  }
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function formatTimestamp(ts) {
  return new Date(ts).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function ChartTooltip({ active, payload, label, unitSuffix = '' }) {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div className="rounded-lg border border-white/[0.14] bg-[#0B0F17] px-3.5 py-2.5 shadow-xl text-xs">
      <p className="font-medium text-white mb-1.5">{label}</p>
      <div className="space-y-1">
        {payload.map((entry) => (
          <div key={entry.dataKey} className="flex items-center justify-between gap-4">
            <span className="inline-flex items-center gap-1.5 text-slate-300">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: entry.color }}
              />
              {entry.name}
            </span>
            <span className="font-mono font-semibold text-white tabular-nums">
              {entry.value}
              {unitSuffix}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function ChartEmptyState({ message }) {
  return (
    <div className="h-full flex flex-col items-center justify-center text-center px-4">
      <Inbox className="h-6 w-6 text-slate-500 mb-2" />
      <p className="text-sm text-slate-400">{message}</p>
    </div>
  );
}

function AnalyticsPage() {
  const [range, setRange] = useState('24h');
  const [overview, setOverview] = useState(null);
  const [statusDist, setStatusDist] = useState([]);
  const [endpointPerf, setEndpointPerf] = useState([]);
  const [volumeData, setVolumeData] = useState([]);
  const [recentTraffic, setRecentTraffic] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [error, setError] = useState('');
  const [refreshError, setRefreshError] = useState('');

  const isFetchingRef = useRef(false);

  const loadAnalytics = useCallback(
    async ({ background = false } = {}) => {
      if (isFetchingRef.current) return;
      isFetchingRef.current = true;

      if (background) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
        setError('');
      }

      try {
        const [ovRes, stRes, epRes, volRes, recRes] = await Promise.all([
          fetchAnalyticsOverview(range),
          fetchStatusDistribution(range),
          fetchEndpointPerformance(range),
          fetchRequestVolume(range),
          fetchRecentTraffic(range, 25),
        ]);

        setOverview(ovRes.data);
        setStatusDist(stRes.data || []);
        setEndpointPerf(epRes.data || []);
        setVolumeData(
          (volRes.data || []).map((item) => ({
            ...item,
            label: formatBucketLabel(item.bucket, range),
          }))
        );
        setRecentTraffic(recRes.data || []);
        setLastUpdated(new Date());
        setError('');
        setRefreshError('');
      } catch (err) {
        const message =
          err.response?.data?.message ||
          'Could not load traffic analytics from the APIWatch backend.';

        if (background) {
          setRefreshError(`Background refresh failed: ${message}`);
        } else {
          setError(message);
        }
      } finally {
        isFetchingRef.current = false;
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [range]
  );

  useEffect(() => {
    loadAnalytics({ background: false });
  }, [loadAnalytics]);

  useEffect(() => {
    const intervalId = setInterval(() => {
      loadAnalytics({ background: true });
    }, POLL_INTERVAL_MS);

    return () => {
      clearInterval(intervalId);
    };
  }, [loadAnalytics]);

  const totalRequests = overview?.totalRequests ?? 0;
  const successRate = overview?.successRate ?? 0;
  const failureRate = overview?.failureRate ?? 0;

  const cards = [
    {
      label: 'Total Requests',
      value: isLoading ? '—' : totalRequests,
      detail: `Captured in last ${range}`,
      icon: Activity,
      iconColor: 'text-cyan-400',
    },
    {
      label: 'Successful Requests',
      value: isLoading ? '—' : overview?.successfulRequests ?? 0,
      detail: '2xx & 3xx responses',
      icon: CheckCircle2,
      iconColor: 'text-emerald-400',
    },
    {
      label: 'Failed Requests',
      value: isLoading ? '—' : overview?.failedRequests ?? 0,
      detail: isLoading ? '—' : `${failureRate}% error rate (4xx/5xx)`,
      icon: XCircle,
      iconColor: 'text-rose-400',
    },
    {
      label: 'Avg. Response Time',
      value: isLoading ? '—' : `${overview?.averageResponseTime ?? 0} ms`,
      detail: 'Mean latency across routes',
      icon: Gauge,
      iconColor: 'text-amber-400',
    },
    {
      label: 'Success Rate',
      value: isLoading ? '—' : `${successRate}%`,
      detail: 'Share of non-error requests',
      icon: Percent,
      iconColor: 'text-emerald-400',
    },
  ];

  const isEmpty = !isLoading && !error && totalRequests === 0;

  const headerActions = (
    <>
      {lastUpdated && (
        <span className="hidden md:inline text-xs font-mono text-slate-400 tabular-nums">
          Updated {lastUpdated.toLocaleTimeString()}
        </span>
      )}
      <div
        role="group"
        aria-label="Time range filter"
        className="inline-flex rounded-lg border border-white/[0.1] bg-[#090D14] p-0.5"
      >
        {TIME_RANGES.map((r) => (
          <button
            key={r.value}
            type="button"
            onClick={() => setRange(r.value)}
            className={`px-3 py-1.5 rounded-md text-xs font-mono transition-colors ${
              range === r.value
                ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30'
                : 'text-slate-400 hover:text-white border border-transparent'
            }`}
          >
            {r.label}
          </button>
        ))}
      </div>

      <button
        type="button"
        onClick={() => loadAnalytics({ background: Boolean(overview) })}
        disabled={isLoading || isRefreshing}
        aria-label="Refresh analytics"
        className="p-2 rounded-lg border border-white/[0.1] bg-[#090D14] text-slate-300 hover:text-white hover:bg-white/[0.06] disabled:opacity-50"
      >
        <RefreshCw
          className={`h-4 w-4 ${isLoading || isRefreshing ? 'animate-spin' : ''}`}
        />
      </button>
    </>
  );

  return (
    <AppShell
      title="Traffic Analytics"
      isBackendError={Boolean(error || refreshError)}
      headerActions={headerActions}
    >
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-white">
            Traffic Analytics
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Monitor incoming request volume, HTTP error breakdown, and per-endpoint latency.
          </p>
        </div>
        <span className="text-xs font-mono text-slate-400">Auto-refresh: 15s</span>
      </div>

      {refreshError && (
        <div
          role="status"
          className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-200 flex items-center gap-2.5"
        >
          <AlertCircle className="h-4 w-4 text-amber-400 shrink-0" />
          <span>{refreshError}</span>
        </div>
      )}

      <section aria-label="Traffic Overview" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-xl border border-white/[0.08] bg-[#101622] p-5 flex items-start justify-between gap-3"
            >
              <div className="min-w-0">
                <p className="text-sm font-medium text-slate-300">{card.label}</p>
                <p className="mt-2 text-2xl xl:text-3xl font-semibold tracking-tight text-white tabular-nums">
                  {card.value}
                </p>
                <p className="mt-1.5 text-xs text-slate-400 truncate">{card.detail}</p>
              </div>
              <Icon className={`h-5 w-5 ${card.iconColor} shrink-0 mt-0.5`} />
            </div>
          );
        })}
      </section>

      {isLoading ? (
        <div className="rounded-xl border border-white/[0.08] bg-[#101622] p-16 text-center">
          <Loader2 className="h-6 w-6 text-cyan-400 animate-spin mx-auto mb-3" />
          <p className="text-sm font-medium text-slate-200">Loading traffic analytics</p>
          <p className="mt-1 text-xs text-slate-400">Aggregating MongoDB telemetry events...</p>
        </div>
      ) : error ? (
        <div
          role="alert"
          className="rounded-xl border border-rose-500/25 bg-rose-500/[0.04] p-14 text-center"
        >
          <AlertCircle className="h-7 w-7 text-rose-400 mx-auto mb-3" />
          <p className="text-sm font-medium text-rose-200">Failed to load analytics</p>
          <p className="mt-1 text-xs text-rose-300/80">{error}</p>
          <button
            type="button"
            onClick={() => loadAnalytics({ background: false })}
            className="mt-5 inline-flex items-center gap-2 px-4 py-2 rounded-md border border-white/[0.1] bg-[#141B29] text-xs font-medium text-slate-200 hover:bg-white/[0.08]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Retry
          </button>
        </div>
      ) : isEmpty ? (
        <div className="rounded-xl border border-white/[0.08] bg-[#101622] p-16 text-center">
          <Inbox className="h-8 w-8 text-slate-500 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-white">No traffic recorded in this window</h3>
          <p className="mt-1 text-sm text-slate-400 max-w-md mx-auto">
            Send requests to <span className="font-mono text-slate-300">demo-api</span> or run the traffic generator to populate telemetry charts.
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-xl border border-white/[0.08] bg-[#101622] p-6">
              <div className="mb-5">
                <h3 className="text-base font-semibold text-white">Request Volume Over Time</h3>
                <p className="mt-1 text-xs text-slate-400">
                  Total incoming requests compared with 4xx/5xx error spikes
                </p>
              </div>
              <div className="h-72">
                {volumeData.length === 0 ? (
                  <ChartEmptyState message="No volume buckets recorded for this time range." />
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={volumeData} margin={{ top: 5, right: 12, left: -10, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                      <XAxis dataKey="label" stroke="#cbd5e1" fontSize={12} tickLine={false} />
                      <YAxis stroke="#cbd5e1" fontSize={12} tickLine={false} allowDecimals={false} />
                      <Tooltip content={<ChartTooltip />} />
                      <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
                      <Area
                        type="monotone"
                        dataKey="requests"
                        name="Total Requests"
                        stroke="#22d3ee"
                        strokeWidth={2}
                        fill="#22d3ee"
                        fillOpacity={0.14}
                      />
                      <Area
                        type="monotone"
                        dataKey="errors"
                        name="Failed (4xx/5xx)"
                        stroke="#fb7185"
                        strokeWidth={2}
                        fill="#fb7185"
                        fillOpacity={0.14}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-white/[0.08] bg-[#101622] p-6">
              <div className="mb-5">
                <h3 className="text-base font-semibold text-white">HTTP Status Code Distribution</h3>
                <p className="mt-1 text-xs text-slate-400">
                  Green for 2xx success, amber for 4xx warnings, red for 5xx failures
                </p>
              </div>
              <div className="h-72">
                {statusDist.length === 0 ? (
                  <ChartEmptyState message="No HTTP status codes recorded for this time range." />
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={statusDist} margin={{ top: 5, right: 12, left: -10, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                      <XAxis dataKey="statusCode" stroke="#cbd5e1" fontSize={12} tickLine={false} />
                      <YAxis stroke="#cbd5e1" fontSize={12} tickLine={false} allowDecimals={false} />
                      <Tooltip content={<ChartTooltip unitSuffix=" reqs" />} />
                      <Bar dataKey="count" name="Requests" radius={[4, 4, 0, 0]}>
                        {statusDist.map((entry) => (
                          <Cell key={entry.statusCode} fill={getStatusBarColor(entry.statusCode)} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-white/[0.08] bg-[#101622] p-6">
              <div className="mb-5">
                <h3 className="text-base font-semibold text-white">Endpoint Request Volume</h3>
                <p className="mt-1 text-xs text-slate-400">
                  Identifies the highest-traffic routes split by success and failure
                </p>
              </div>
              <div className="h-72">
                {endpointPerf.length === 0 ? (
                  <ChartEmptyState message="No endpoint traffic recorded for this time range." />
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={endpointPerf} margin={{ top: 5, right: 12, left: -10, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                      <XAxis dataKey="path" stroke="#cbd5e1" fontSize={12} tickLine={false} />
                      <YAxis stroke="#cbd5e1" fontSize={12} tickLine={false} allowDecimals={false} />
                      <Tooltip content={<ChartTooltip unitSuffix=" reqs" />} />
                      <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
                      <Bar
                        dataKey="successfulRequests"
                        name="Successful (2xx/3xx)"
                        stackId="a"
                        fill="#34d399"
                      />
                      <Bar
                        dataKey="failedRequests"
                        name="Failed (4xx/5xx)"
                        stackId="a"
                        fill="#fb7185"
                        radius={[4, 4, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-white/[0.08] bg-[#101622] p-6">
              <div className="mb-5">
                <h3 className="text-base font-semibold text-white">
                  Endpoint Response-Time Comparison
                </h3>
                <p className="mt-1 text-xs text-slate-400">
                  Average vs. peak latency in milliseconds (ms) to highlight slow routes
                </p>
              </div>
              <div className="h-72">
                {endpointPerf.length === 0 ? (
                  <ChartEmptyState message="No endpoint latency data recorded for this time range." />
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={endpointPerf} margin={{ top: 5, right: 12, left: 0, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                      <XAxis dataKey="path" stroke="#cbd5e1" fontSize={12} tickLine={false} />
                      <YAxis stroke="#cbd5e1" fontSize={12} tickLine={false} unit=" ms" />
                      <Tooltip content={<ChartTooltip unitSuffix=" ms" />} />
                      <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
                      <Bar
                        dataKey="averageResponseTime"
                        name="Avg Latency"
                        fill="#22d3ee"
                        radius={[4, 4, 0, 0]}
                      />
                      <Bar
                        dataKey="maximumResponseTime"
                        name="Max Latency"
                        fill="#fbbf24"
                        radius={[4, 4, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>
          </div>

          <section
            aria-labelledby="recent-traffic-heading"
            className="rounded-xl border border-white/[0.08] bg-[#101622] overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-white/[0.08] flex items-center justify-between">
              <div>
                <h3 id="recent-traffic-heading" className="text-base font-semibold text-white">
                  Recent Traffic Log
                </h3>
                <p className="mt-0.5 text-xs text-slate-400">
                  Latest 25 requests recorded by demo-api telemetry
                </p>
              </div>
              <span className="text-xs font-mono text-slate-400 tabular-nums">
                {recentTraffic.length} events
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/[0.08] bg-[#0B0F17] text-xs font-medium text-slate-400">
                    <th className="py-3.5 px-6">Method</th>
                    <th className="py-3.5 px-4">Endpoint Path</th>
                    <th className="py-3.5 px-4">HTTP Status</th>
                    <th className="py-3.5 px-4">Response Time</th>
                    <th className="py-3.5 px-4">Service</th>
                    <th className="py-3.5 px-6 text-right">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06] text-sm">
                  {recentTraffic.map((ev) => (
                    <tr key={ev._id} className="hover:bg-white/[0.025] transition-colors">
                      <td className="py-3.5 px-6 whitespace-nowrap">
                        <MethodBadge method={ev.method} />
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-white">{ev.path}</td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <HttpStatusBadge code={ev.statusCode} />
                      </td>
                      <td className="py-3.5 px-4 font-mono text-sm text-slate-200 tabular-nums">
                        {ev.responseTime} ms
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-slate-400">
                        {ev.serviceName}
                      </td>
                      <td className="py-3.5 px-6 text-right text-xs text-slate-300 tabular-nums whitespace-nowrap">
                        {formatTimestamp(ev.timestamp)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </AppShell>
  );
}

export default AnalyticsPage;
