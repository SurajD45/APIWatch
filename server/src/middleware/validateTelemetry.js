const ALLOWED_METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS', 'HEAD'];
const SERVICE_NAME_REGEX = /^[a-zA-Z0-9_-]{1,64}$/;

export function validateTelemetry(req, res, next) {
  const { serviceName, method, path, statusCode, responseTime, requestId, timestamp } =
    req.body || {};
  const errors = [];

  if (typeof serviceName !== 'string' || !SERVICE_NAME_REGEX.test(serviceName.trim())) {
    errors.push('serviceName must be 1-64 alphanumeric, hyphen, or underscore characters.');
  }

  if (typeof method !== 'string' || !ALLOWED_METHODS.includes(method.toUpperCase())) {
    errors.push(`method must be one of: ${ALLOWED_METHODS.join(', ')}.`);
  } else {
    req.body.method = method.toUpperCase();
  }

  if (
    typeof path !== 'string' ||
    !path.startsWith('/') ||
    path.length > 256 ||
    /\s/.test(path)
  ) {
    errors.push('path must be a valid URL path starting with "/" (max 256 chars, no whitespace).');
  }

  if (!Number.isInteger(statusCode) || statusCode < 100 || statusCode > 599) {
    errors.push('statusCode must be an integer between 100 and 599.');
  }

  if (typeof responseTime !== 'number' || !Number.isFinite(responseTime) || responseTime < 0) {
    errors.push('responseTime must be a non-negative finite number.');
  }

  if (requestId !== undefined && requestId !== null) {
    if (typeof requestId !== 'string' || requestId.length > 128) {
      errors.push('requestId must be a string up to 128 characters.');
    }
  }

  if (timestamp !== undefined) {
    const parsedDate = new Date(timestamp);
    if (Number.isNaN(parsedDate.getTime())) {
      errors.push('timestamp must be a valid ISO date string.');
    }
  }

  if (errors.length > 0) {
    return res.status(400).json({
      status: 'error',
      message: 'Invalid telemetry payload',
      errors,
    });
  }

  next();
}
