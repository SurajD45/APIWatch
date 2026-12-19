import { performance } from 'node:perf_hooks';

function parseArg(name, fallback) {
  const prefix = `--${name}=`;
  const match = process.argv.find((arg) => arg.startsWith(prefix));
  return match ? match.slice(prefix.length) : fallback;
}

const totalCount = Math.max(1, Number.parseInt(parseArg('count', '50'), 10) || 50);
const concurrency = Math.max(1, Math.min(20, Number.parseInt(parseArg('concurrency', '5'), 10) || 5));
const baseUrl = parseArg('base-url', process.env.DEMO_API_URL || 'http://localhost:5001');

const TARGETS = [
  { method: 'GET', path: '/demo/ok', weight: 5 },
  { method: 'POST', path: '/demo/echo', body: { source: 'traffic-generator' }, weight: 2 },
  { method: 'GET', path: '/demo/slow?delay=600', weight: 1.5 },
  { method: 'GET', path: '/demo/error', weight: 1.5 },
];

function pickTarget(index) {
  const pool = [
    TARGETS[0], TARGETS[0], TARGETS[0], TARGETS[0], TARGETS[0],
    TARGETS[1], TARGETS[1],
    TARGETS[2],
    TARGETS[3], TARGETS[3],
  ];
  return pool[index % pool.length];
}

async function main() {
  let nextIndex = 0;
  let generated = 0;
  let successful = 0;
  let failed = 0;

  const start = performance.now();

  async function worker() {
    while (true) {
      const idx = nextIndex;
      nextIndex += 1;
      if (idx >= totalCount) return;

      const target = pickTarget(idx);
      const url = `${baseUrl}${target.path}`;

      try {
        const res = await fetch(url, {
          method: target.method,
          headers: target.body ? { 'Content-Type': 'application/json' } : undefined,
          body: target.body ? JSON.stringify(target.body) : undefined,
        });

        await res.body?.cancel().catch(() => {});
        generated += 1;

        if (res.status >= 200 && res.status < 300) {
          successful += 1;
        } else {
          failed += 1;
        }
      } catch {
        generated += 1;
        failed += 1;
      }
    }
  }

  const workers = Array.from({ length: Math.min(concurrency, totalCount) }, () => worker());
  await Promise.all(workers);

  const elapsedMs = Math.round(performance.now() - start);
  console.log(
    JSON.stringify(
      {
        baseUrl,
        concurrency: Math.min(concurrency, totalCount),
        generated,
        successful,
        failed,
        elapsedMs,
      },
      null,
      2
    )
  );
}

main();
