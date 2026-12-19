const METHOD_STYLES = {
  GET: 'bg-cyan-500/10 text-cyan-300 border-cyan-500/25',
  POST: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/25',
  PUT: 'bg-amber-500/10 text-amber-300 border-amber-500/25',
  PATCH: 'bg-amber-500/10 text-amber-300 border-amber-500/25',
  DELETE: 'bg-rose-500/10 text-rose-300 border-rose-500/25',
};

const HEALTH_STYLES = {
  UP: {
    badge: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/25',
    dot: 'bg-emerald-400',
    label: 'UP',
  },
  SLOW: {
    badge: 'bg-amber-500/10 text-amber-300 border-amber-500/25',
    dot: 'bg-amber-400',
    label: 'SLOW',
  },
  DOWN: {
    badge: 'bg-rose-500/10 text-rose-300 border-rose-500/25',
    dot: 'bg-rose-400',
    label: 'DOWN',
  },
};

export function MethodBadge({ method }) {
  const style = METHOD_STYLES[method] || METHOD_STYLES.GET;
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded font-mono text-[11px] font-semibold tracking-wide border ${style}`}
    >
      {method}
    </span>
  );
}

export function HealthBadge({ status }) {
  if (!status || !HEALTH_STYLES[status]) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-medium bg-white/[0.04] text-slate-400 border border-white/[0.08]">
        <span className="h-1.5 w-1.5 rounded-full bg-slate-500" />
        Not checked yet
      </span>
    );
  }

  const style = HEALTH_STYLES[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded font-mono text-[11px] font-semibold border ${style.badge}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      {style.label}
    </span>
  );
}

export function HttpStatusBadge({ code }) {
  if (code === null || code === undefined) {
    return <span className="font-mono text-xs text-slate-500">—</span>;
  }

  const style =
    code >= 500
      ? 'bg-rose-500/10 text-rose-300 border-rose-500/25'
      : code >= 400
        ? 'bg-amber-500/10 text-amber-300 border-amber-500/25'
        : 'bg-emerald-500/10 text-emerald-300 border-emerald-500/25';

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded font-mono text-[11px] font-semibold border ${style}`}
    >
      {code}
    </span>
  );
}
