// ============================================================
// calculations.js — Weld quality computation helpers
// ============================================================

/**
 * Calculates quality percentage from error percentage.
 * @param {number} errorPct
 * @returns {number}
 */
export function calcQuality(errorPct) {
  return Math.max(0, 100 - (errorPct || 0));
}

/**
 * Calculates error percentage from defect/total area.
 * @param {number} defectArea
 * @param {number} totalArea
 * @returns {number}
 */
export function calcErrorFromArea(defectArea, totalArea) {
  if (!totalArea || totalArea === 0) return 0;
  return parseFloat(((defectArea / totalArea) * 100).toFixed(2));
}

/**
 * Maps confidence (0-1) to a display percentage string.
 * @param {number} confidence
 * @returns {string}
 */
export function formatConfidence(confidence) {
  if (confidence == null) return 'N/A';
  return `${(confidence * 100).toFixed(1)}%`;
}

/**
 * Maps severity string to a numeric weight for charts.
 * @param {string} severity
 * @returns {number}
 */
export function severityToWeight(severity) {
  switch ((severity || '').toLowerCase()) {
    case 'critical': return 4;
    case 'high':     return 3;
    case 'medium':   return 2;
    case 'low':      return 1;
    default:         return 0;
  }
}

/**
 * Generates a chart-ready data array from the inspection history.
 * @param {Array} history
 * @returns {Array}
 */
export function buildChartData(history) {
  return [...history]
    .reverse()
    .map((item, idx) => ({
      name: `#${idx + 1}`,
      quality: item.qualityPercentage ?? 0,
      error: item.errorPercentage ?? 0,
      confidence: item.confidence != null ? +(item.confidence * 100).toFixed(1) : 0,
      severity: severityToWeight(item.defectSeverity),
      status: item.weldStatus,
    }));
}

/**
 * Counts defects by type from the inspection history.
 * @param {Array} history
 * @returns {Array} [{name, value}]
 */
export function buildDefectDistribution(history) {
  const counts = {};
  history.forEach((item) => {
    const t = item.defectType || 'None';
    counts[t] = (counts[t] || 0) + 1;
  });
  return Object.entries(counts).map(([name, value]) => ({ name, value }));
}
