import { performance } from 'node:perf_hooks';
import MonitoredEndpoint from '../models/MonitoredEndpoint.js';
import HealthCheck from '../models/HealthCheck.js';
import { validateSafeUrl } from '../utils/ssrfGuard.js';

const DEFAULT_TIMEOUT_MS = 10000;
const DEFAULT_INTERVAL_MS = 60000;

const inFlightChecks = new Set();
let schedulerTimer = null;

function getTimeoutMs() {
  const parsed = Number(process.env.MONITOR_TIMEOUT_MS);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : DEFAULT_TIMEOUT_MS;
}

function getIntervalMs() {
  const parsed = Number(process.env.MONITOR_INTERVAL_MS);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : DEFAULT_INTERVAL_MS;
}

export function isCheckInProgress(endpointId) {
  return inFlightChecks.has(String(endpointId));
}

export async function checkEndpoint(endpoint, { isManual = false } = {}) {
  const endpointId = String(endpoint._id);

  if (inFlightChecks.has(endpointId)) {
    if (isManual) {
      const error = new Error('A health check is already in progress for this endpoint');
      error.statusCode = 409;
      throw error;
    }
    return null;
  }

  inFlightChecks.add(endpointId);

  const timeoutMs = getTimeoutMs();
  const startTime = performance.now();
  const checkedAt = new Date();

  let status = 'DOWN';
  let responseTime = 0;
  let httpStatusCode = null;
  let errorMessage = null;

  try {
    await validateSafeUrl(endpoint.url, { requireDnsSuccess: true });

    const controller = new AbortController();
    const timeoutHandle = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(endpoint.url, {
        method: endpoint.method || 'GET',
        signal: controller.signal,
        redirect: 'manual',
        headers: {
          'x-apiwatch-probe': 'true',
        },
      });

      responseTime = Math.round(performance.now() - startTime);
      httpStatusCode = response.status;

      // Consume/cancel body to free socket resources cleanly
      await response.body?.cancel().catch(() => {});

      if (response.status >= 200 && response.status < 300) {
        status = responseTime <= endpoint.slowThresholdMs ? 'UP' : 'SLOW';
      } else {
        status = 'DOWN';
        errorMessage = `HTTP ${response.status} ${response.statusText || ''}`.trim();
      }
    } catch (fetchErr) {
      responseTime = Math.round(performance.now() - startTime);
      if (fetchErr.name === 'AbortError') {
        errorMessage = `Request timed out after ${timeoutMs}ms`;
      } else {
        errorMessage = fetchErr.cause?.message || fetchErr.message || 'Network request failed';
      }
    } finally {
      clearTimeout(timeoutHandle);
    }
  } catch (guardErr) {
    responseTime = Math.round(performance.now() - startTime);
    errorMessage = guardErr.message || 'URL validation failed';
  }

  try {
    const healthCheck = await HealthCheck.create({
      endpointId: endpoint._id,
      status,
      responseTime,
      httpStatusCode,
      errorMessage,
      checkedAt,
    });

    await MonitoredEndpoint.findByIdAndUpdate(endpoint._id, {
      latestStatus: status,
      latestResponseTime: responseTime,
      latestHttpStatusCode: httpStatusCode,
      latestErrorMessage: errorMessage,
      lastCheckedAt: checkedAt,
    });

    return healthCheck;
  } finally {
    inFlightChecks.delete(endpointId);
  }
}

export async function runScheduledChecks() {
  try {
    const activeEndpoints = await MonitoredEndpoint.find({ isActive: true });
    if (activeEndpoints.length === 0) return;

    await Promise.allSettled(
      activeEndpoints.map((endpoint) => checkEndpoint(endpoint, { isManual: false }))
    );
  } catch (error) {
    console.error('Scheduled monitoring cycle failed:', error.message);
  }
}

export function startScheduler() {
  if (schedulerTimer !== null) {
    return;
  }

  const intervalMs = getIntervalMs();
  console.log(`Monitoring scheduler started (interval: ${intervalMs}ms)`);

  schedulerTimer = setInterval(() => {
    runScheduledChecks();
  }, intervalMs);
}

export function stopScheduler() {
  if (schedulerTimer !== null) {
    clearInterval(schedulerTimer);
    schedulerTimer = null;
    console.log('Monitoring scheduler stopped');
  }
}
