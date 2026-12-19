import { useState } from 'react';
import { X, AlertCircle, Loader2 } from 'lucide-react';
import { createEndpoint } from '../services/endpointService';

const HTTP_METHODS = ['GET', 'POST', 'PUT', 'DELETE'];

function isValidHttpUrl(value) {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function AddApiModal({ isOpen, onClose, onCreated }) {
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [method, setMethod] = useState('GET');
  const [slowThresholdMs, setSlowThresholdMs] = useState('2000');
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  function resetForm() {
    setName('');
    setUrl('');
    setMethod('GET');
    setSlowThresholdMs('2000');
    setFieldErrors({});
    setServerError('');
  }

  function handleClose() {
    if (isSubmitting) return;
    resetForm();
    onClose();
  }

  function validate() {
    const errors = {};

    if (!name.trim()) {
      errors.name = 'API name is required.';
    }

    if (!url.trim()) {
      errors.url = 'API URL is required.';
    } else if (!isValidHttpUrl(url.trim())) {
      errors.url = 'Enter a valid http:// or https:// URL.';
    }

    if (!HTTP_METHODS.includes(method)) {
      errors.method = 'Select a supported HTTP method.';
    }

    if (slowThresholdMs.toString().trim() !== '') {
      const parsedThreshold = Number(slowThresholdMs);
      if (!Number.isFinite(parsedThreshold) || parsedThreshold <= 0) {
        errors.slowThresholdMs = 'Slow threshold must be a positive number.';
      }
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setServerError('');

    if (!validate()) return;

    setIsSubmitting(true);
    try {
      const payload = {
        name: name.trim(),
        url: url.trim(),
        method,
      };

      if (slowThresholdMs.toString().trim() !== '') {
        payload.slowThresholdMs = Number(slowThresholdMs);
      }

      const result = await createEndpoint(payload);
      resetForm();
      onCreated(result.data);
    } catch (err) {
      const apiErrors = err.response?.data?.errors;
      const apiMessage = err.response?.data?.message;
      if (Array.isArray(apiErrors) && apiErrors.length > 0) {
        setServerError(apiErrors.join(' '));
      } else if (apiMessage) {
        setServerError(apiMessage);
      } else {
        setServerError('Unable to connect to the server. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  const inputBase =
    'w-full rounded-md border bg-[#080C12] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 transition-colors focus:outline-none focus:ring-2';
  const inputNormal =
    'border-white/[0.12] focus:border-cyan-500/70 focus:ring-cyan-500/20';
  const inputError =
    'border-rose-500/60 focus:border-rose-500 focus:ring-rose-500/20';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-[1px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-api-title"
    >
      <div className="w-full max-w-lg rounded-lg border border-white/[0.1] bg-[#0F141D] shadow-2xl">
        <div className="flex items-start justify-between px-6 py-4 border-b border-white/[0.08]">
          <div>
            <h2 id="add-api-title" className="text-base font-semibold text-white">
              Register New API
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Configure an HTTP endpoint for automated 60-second health probing.
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            disabled={isSubmitting}
            className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-white/[0.06] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500/60"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="p-6 space-y-4">
          {serverError && (
            <div
              role="alert"
              className="rounded-md border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200 flex items-start gap-2.5"
            >
              <AlertCircle className="h-4 w-4 text-rose-400 mt-0.5 shrink-0" />
              <span>{serverError}</span>
            </div>
          )}

          <div>
            <label htmlFor="api-name" className="block text-xs font-medium text-slate-200 mb-1">
              API Name <span className="text-rose-400">*</span>
            </label>
            <p className="text-[11px] text-slate-400 mb-1.5">
              A short, recognizable label for this service or route.
            </p>
            <input
              id="api-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Payments Health Check"
              aria-invalid={Boolean(fieldErrors.name)}
              className={`${inputBase} ${fieldErrors.name ? inputError : inputNormal}`}
            />
            {fieldErrors.name && (
              <p className="mt-1.5 text-xs text-rose-400">{fieldErrors.name}</p>
            )}
          </div>

          <div>
            <label htmlFor="api-url" className="block text-xs font-medium text-slate-200 mb-1">
              Endpoint URL <span className="text-rose-400">*</span>
            </label>
            <p className="text-[11px] text-slate-400 mb-1.5">
              Public http:// or https:// target. Private, loopback, and metadata IPs are blocked.
            </p>
            <input
              id="api-url"
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://api.example.com/health"
              aria-invalid={Boolean(fieldErrors.url)}
              className={`${inputBase} font-mono text-[13px] ${
                fieldErrors.url ? inputError : inputNormal
              }`}
            />
            {fieldErrors.url && (
              <p className="mt-1.5 text-xs text-rose-400">{fieldErrors.url}</p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="api-method" className="block text-xs font-medium text-slate-200 mb-1">
                HTTP Method
              </label>
              <p className="text-[11px] text-slate-400 mb-1.5">
                Method used for health probes.
              </p>
              <select
                id="api-method"
                value={method}
                onChange={(e) => setMethod(e.target.value)}
                aria-invalid={Boolean(fieldErrors.method)}
                className={`${inputBase} font-mono text-[13px] ${
                  fieldErrors.method ? inputError : inputNormal
                }`}
              >
                {HTTP_METHODS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
              {fieldErrors.method && (
                <p className="mt-1.5 text-xs text-rose-400">{fieldErrors.method}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="api-threshold"
                className="block text-xs font-medium text-slate-200 mb-1"
              >
                Slow Threshold (ms)
              </label>
              <p className="text-[11px] text-slate-400 mb-1.5">
                2xx responses above this are SLOW.
              </p>
              <input
                id="api-threshold"
                type="number"
                min="1"
                value={slowThresholdMs}
                onChange={(e) => setSlowThresholdMs(e.target.value)}
                placeholder="2000"
                aria-invalid={Boolean(fieldErrors.slowThresholdMs)}
                className={`${inputBase} font-mono text-[13px] tabular-nums ${
                  fieldErrors.slowThresholdMs ? inputError : inputNormal
                }`}
              />
              {fieldErrors.slowThresholdMs && (
                <p className="mt-1.5 text-xs text-rose-400">{fieldErrors.slowThresholdMs}</p>
              )}
            </div>
          </div>

          <div className="pt-3 border-t border-white/[0.08] flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={handleClose}
              disabled={isSubmitting}
              className="px-3.5 py-2 rounded-md border border-white/[0.1] bg-transparent text-xs font-medium text-slate-300 hover:bg-white/[0.05] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500/60"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-cyan-500 text-xs font-semibold text-slate-950 hover:bg-cyan-400 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500/60"
            >
              {isSubmitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {isSubmitting ? 'Registering...' : 'Register API'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default AddApiModal;
