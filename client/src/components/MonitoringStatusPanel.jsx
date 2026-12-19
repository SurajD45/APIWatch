import { Activity, Clock3, Database, Server, ShieldCheck } from 'lucide-react';

function formatTimestamp(ts) {
  if (!ts) return 'Not checked yet';
  return new Date(ts).toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function MonitoringStatusPanel({ summary, endpointCount, isBackendError }) {
  const activeTargets = summary?.activeEndpoints ?? 0;
  const uncheckedCount = summary?.uncheckedCount ?? 0;

  return (
    <aside
      aria-label="Monitoring Engine Status"
      className="rounded-lg border border-white/[0.08] bg-[#0F141D] flex flex-col"
    >
      <div className="px-4 py-3.5 border-b border-white/[0.08] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Activity className="h-4 w-4 text-cyan-400" />
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-200">
            Live System Status
          </h2>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-mono border ${
            isBackendError
              ? 'bg-rose-500/10 text-rose-300 border-rose-500/25'
              : 'bg-emerald-500/10 text-emerald-300 border-emerald-500/25'
          }`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              isBackendError ? 'bg-rose-400' : 'bg-emerald-400'
            }`}
          />
          {isBackendError ? 'Offline' : 'Connected'}
        </span>
      </div>

      <div className="p-4 space-y-4">
        <div className="space-y-2.5 text-xs">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Live Backend Telemetry
          </p>

          <div className="rounded-md border border-white/[0.06] bg-[#0B0F17] p-3 space-y-2.5">
            <div className="flex items-center justify-between text-slate-300">
              <span className="inline-flex items-center gap-1.5 text-slate-400">
                <Server className="h-3.5 w-3.5 text-slate-500" />
                API Server
              </span>
              <span
                className={`font-mono text-[11px] ${
                  isBackendError ? 'text-rose-400' : 'text-emerald-400'
                }`}
              >
                {isBackendError ? 'Unreachable' : 'Reachable'}
              </span>
            </div>

            <div className="flex items-center justify-between text-slate-300">
              <span className="inline-flex items-center gap-1.5 text-slate-400">
                <Database className="h-3.5 w-3.5 text-slate-500" />
                Active Targets
              </span>
              <span className="font-mono text-[11px] text-white tabular-nums">
                {activeTargets} / {summary?.totalEndpoints ?? endpointCount}
              </span>
            </div>

            <div className="flex items-center justify-between text-slate-300">
              <span className="inline-flex items-center gap-1.5 text-slate-400">
                <Clock3 className="h-3.5 w-3.5 text-slate-500" />
                Latest Check
              </span>
              <span className="font-mono text-[11px] text-slate-200 tabular-nums">
                {formatTimestamp(summary?.latestCheckAt)}
              </span>
            </div>

            <div className="flex items-center justify-between text-slate-300">
              <span className="inline-flex items-center gap-1.5 text-slate-400">
                <ShieldCheck className="h-3.5 w-3.5 text-slate-500" />
                Unchecked
              </span>
              <span className="font-mono text-[11px] text-slate-300 tabular-nums">
                {uncheckedCount}
              </span>
            </div>
          </div>
        </div>

        <div className="pt-3 border-t border-white/[0.08] space-y-2.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Platform Capabilities
          </p>
          <ul className="space-y-2 text-xs">
            <li className="flex items-center justify-between text-slate-300">
              <span>Active Probe Interval</span>
              <span className="font-mono text-[11px] text-cyan-300">60s (configured)</span>
            </li>
            <li className="flex items-center justify-between text-slate-300">
              <span>Traffic Analytics</span>
              <span className="font-mono text-[11px] text-emerald-300">Enabled</span>
            </li>
            <li className="flex items-center justify-between text-slate-400">
              <span>Alerting &amp; Webhooks</span>
              <span className="font-mono text-[11px] text-slate-500">Planned</span>
            </li>
          </ul>
        </div>
      </div>
    </aside>
  );
}

export default MonitoringStatusPanel;
