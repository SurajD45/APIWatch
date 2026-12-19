import crypto from 'node:crypto';

const TELEMETRY_URL =
  process.env.TELEMETRY_INGEST_URL || 'http://server:5000/api/telemetry/ingest';
const SERVICE_NAME = process.env.SERVICE_NAME || 'demo-api';
const TELEMETRY_TIMEOUT_MS = 2000;

function sendTelemetryAsync(payload) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TELEMETRY_TIMEOUT_MS);

  fetch(TELEMETRY_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
    signal: controller.signal,
  })
    .catch(() => {
      // Never let telemetry ingestion failure affect demo-api
    })
    .finally(() => {
      clearTimeout(timer);
    });
}

export function trafficTracker(req, res, next) {
  // Exclude Phase 2 active monitoring probes from normal traffic analytics
  if (req.headers['x-apiwatch-probe'] === 'true') {
    return next();
  }

  const startNs = process.hrtime.bigint();
  const requestId =
    typeof req.headers['x-request-id'] === 'string' && req.headers['x-request-id'].trim()
      ? req.headers['x-request-id'].trim().slice(0, 128)
      : crypto.randomUUID();

  res.on('finish', () => {
    const durationNs = process.hrtime.bigint() - startNs;
    const responseTime = Math.max(0, Math.round(Number(durationNs) / 1e6));
    const fullPath = (req.originalUrl ? req.originalUrl.split('?')[0] : req.path) || '/';

    const payload = {
      serviceName: SERVICE_NAME,
      method: req.method,
      path: fullPath,
      statusCode: res.statusCode,
      responseTime,
      requestId,
      timestamp: new Date().toISOString(),
    };

    sendTelemetryAsync(payload);
  });

  next();
}
