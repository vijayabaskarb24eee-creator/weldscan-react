// ============================================================
// formatters.js — Display formatting utilities
// ============================================================

/**
 * Formats a date ISO string into a readable format.
 * @param {string} isoString
 * @returns {string}
 */
export function formatDateTime(isoString) {
  if (!isoString) return '—';
  const d = new Date(isoString);
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

/**
 * Formats bytes into a human-readable file size.
 * @param {number} bytes
 * @returns {string}
 */
export function formatFileSize(bytes) {
  if (!bytes) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

/**
 * Formats a percentage number for display.
 * @param {number} val
 * @param {number} decimals
 * @returns {string}
 */
export function formatPct(val, decimals = 1) {
  if (val == null) return 'N/A';
  return `${Number(val).toFixed(decimals)}%`;
}

/**
 * Returns a CSS color string for a weld status.
 * @param {string} status
 * @returns {string}
 */
export function statusColor(status) {
  if (!status) return '#64748B';
  return status === 'GOOD WELD' ? '#16A34A' : '#DC2626';
}

/**
 * Returns a CSS color string for a severity level.
 * @param {string} severity
 * @returns {string}
 */
export function severityColor(severity) {
  switch ((severity || '').toLowerCase()) {
    case 'critical': return '#7C3AED';
    case 'high':     return '#DC2626';
    case 'medium':   return '#D97706';
    case 'low':      return '#16A34A';
    default:         return '#64748B';
  }
}

/**
 * Truncates a filename to a given max length.
 * @param {string} name
 * @param {number} max
 * @returns {string}
 */
export function truncateFileName(name, max = 24) {
  if (!name) return '—';
  if (name.length <= max) return name;
  const ext = name.slice(name.lastIndexOf('.'));
  return name.slice(0, max - ext.length - 3) + '...' + ext;
}
