import { Globe, CheckCircle2, AlertTriangle, XCircle } from 'lucide-react';

function OverviewStats({ summary, endpoints, isLoading }) {
  const totalCount = summary?.totalEndpoints ?? endpoints.length;
  const activeCount = summary?.activeEndpoints ?? endpoints.filter((e) => e.isActive).length;
  const upCount = summary?.upCount ?? 0;
  const slowCount = summary?.slowCount ?? 0;
  const downCount = summary?.downCount ?? 0;
  const uncheckedCount = Math.max(0, totalCount - (upCount + slowCount + downCount));

  const pct = (count) => (totalCount > 0 ? Math.round((count / totalCount) * 100) : 0);

  const metrics = [
    {
      label: 'Monitored APIs',
      value: isLoading ? '—' : totalCount,
      detail: `${activeCount} active in 60s scheduler`,
      icon: Globe,
      iconColor: 'text-cyan-400',
    },
    {
      label: 'Healthy (UP)',
      value: isLoading ? '—' : upCount,
      detail: '2xx within threshold',
      icon: CheckCircle2,
      iconColor: 'text-emerald-400',
    },
    {
      label: 'Slow (SLOW)',
      value: isLoading ? '—' : slowCount,
      detail: '2xx exceeding threshold',
      icon: AlertTriangle,
      iconColor: 'text-amber-400',
    },
    {
      label: 'Failing (DOWN)',
      value: isLoading ? '—' : downCount,
      detail: 'Errors, timeouts, or unreachable',
      icon: XCircle,
      iconColor: 'text-rose-400',
    },
  ];

  return (
    <section aria-label="Endpoint Health Overview" className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {metrics.map((metric) => {
          const Icon = metric.icon;
          return (
            <div
              key={metric.label}
              className="rounded-xl border border-white/[0.08] bg-[#101622] p-5 flex items-start justify-between gap-4"
            >
              <div>
                <p className="text-sm font-medium text-slate-300">{metric.label}</p>
                <p className="mt-2 text-3xl font-semibold tracking-tight text-white tabular-nums">
                  {metric.value}
                </p>
                <p className="mt-1.5 text-xs text-slate-400">{metric.detail}</p>
              </div>
              <Icon className={`h-5 w-5 ${metric.iconColor} shrink-0 mt-0.5`} />
            </div>
          );
        })}
      </div>

      {!isLoading && totalCount > 0 && (
        <div className="rounded-xl border border-white/[0.08] bg-[#101622] px-5 py-3.5 flex flex-col md:flex-row md:items-center gap-3.5">
          <span className="text-xs font-medium text-slate-300 shrink-0">
            Fleet Health Distribution
          </span>
          <div
            className="flex-1 h-2.5 rounded-full bg-white/[0.06] overflow-hidden flex"
            role="img"
            aria-label={`Health distribution: ${upCount} UP, ${slowCount} SLOW, ${downCount} DOWN, ${uncheckedCount} unchecked`}
          >
            {upCount > 0 && (
              <div
                style={{ width: `${(upCount / totalCount) * 100}%` }}
                className="bg-emerald-400 h-full"
              />
            )}
            {slowCount > 0 && (
              <div
                style={{ width: `${(slowCount / totalCount) * 100}%` }}
                className="bg-amber-400 h-full"
              />
            )}
            {downCount > 0 && (
              <div
                style={{ width: `${(downCount / totalCount) * 100}%` }}
                className="bg-rose-400 h-full"
              />
            )}
            {uncheckedCount > 0 && (
              <div
                style={{ width: `${(uncheckedCount / totalCount) * 100}%` }}
                className="bg-slate-600 h-full"
              />
            )}
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300 tabular-nums shrink-0">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              {upCount} UP ({pct(upCount)}%)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-amber-400" />
              {slowCount} SLOW ({pct(slowCount)}%)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-rose-400" />
              {downCount} DOWN ({pct(downCount)}%)
            </span>
            {uncheckedCount > 0 && (
              <span className="inline-flex items-center gap-1.5 text-slate-400">
                <span className="h-2 w-2 rounded-full bg-slate-500" />
                {uncheckedCount} Unchecked
              </span>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

export default OverviewStats;
