import { validateSafeUrl } from '../utils/ssrfGuard.js';

const ALLOWED_METHODS = ['GET', 'POST', 'PUT', 'DELETE'];

export async function validateEndpoint(req, res, next) {
  const { name, url, method, slowThresholdMs } = req.body;
  const errors = [];

  if (typeof name !== 'string' || name.trim().length === 0) {
    errors.push('Name is required and must be a non-empty string.');
  }

  if (typeof url !== 'string' || url.trim().length === 0) {
    errors.push('URL is required and must be a valid http or https URL.');
  } else {
    try {
      await validateSafeUrl(url.trim(), { requireDnsSuccess: false });
    } catch (err) {
      errors.push(err.message);
    }
  }

  if (method !== undefined) {
    if (typeof method !== 'string' || !ALLOWED_METHODS.includes(method.toUpperCase())) {
      errors.push(`Method must be one of: ${ALLOWED_METHODS.join(', ')}.`);
    } else {
      req.body.method = method.toUpperCase();
    }
  }

  if (slowThresholdMs !== undefined) {
    if (
      typeof slowThresholdMs !== 'number' ||
      !Number.isFinite(slowThresholdMs) ||
      slowThresholdMs <= 0
    ) {
      errors.push('slowThresholdMs must be a positive number.');
    }
  }

  if (errors.length > 0) {
    return res.status(400).json({
      status: 'error',
      message: 'Validation failed',
      errors,
    });
  }

  next();
}
