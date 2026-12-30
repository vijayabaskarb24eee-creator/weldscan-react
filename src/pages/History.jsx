// ============================================================
// History.jsx — Inspection history table (fully rebuilt)
// ============================================================
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { History as HistoryIcon, Search, Trash2, Eye, Upload, Camera, Filter, X } from 'lucide-react';
import { useInspectionStore } from '../store/inspectionStore';
import { Button, Badge, SectionHeading, EmptyState } from '../components/UI';
import { formatDateTime, formatPct, truncateFileName, severityColor } from '../utils/formatters';

export default function History() {
  const navigate = useNavigate();
  const { history, clearHistory, removeHistoryItem } = useInspectionStore();

  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');    // all | good | bad
  const [source, setSource] = useState('all');    // all | dataset | webcam
  const [sortBy, setSortBy] = useState('newest'); // newest | oldest | quality | error

  const filtered = history
    .filter((h) => {
      const matchFilter =
        filter === 'all' ||
        (filter === 'good' ? h.weldStatus === 'GOOD WELD' : h.weldStatus === 'BAD WELD');
      const matchSource = source === 'all' || h.source === source;
      const matchSearch =
        search === '' ||
        (h.fileName || '').toLowerCase().includes(search.toLowerCase()) ||
        (h.defectType || '').toLowerCase().includes(search.toLowerCase()) ||
        (h.id || '').toLowerCase().includes(search.toLowerCase());
      return matchFilter && matchSource && matchSearch;
    })
    .sort((a, b) => {
      switch (sortBy) {
        case 'oldest':  return new Date(a.timestamp) - new Date(b.timestamp);
        case 'quality': return (b.qualityPercentage ?? 0) - (a.qualityPercentage ?? 0);
        case 'error':   return (b.errorPercentage ?? 0) - (a.errorPercentage ?? 0);
        default:        return new Date(b.timestamp) - new Date(a.timestamp);
      }
    });

  if (!history.length) {
    return (
      <div className="page fade-in">
        <div className="page-header">
          <h1 className="page-title">Inspection History</h1>
          <p className="page-subtitle">All past weld inspections</p>
        </div>
        <EmptyState
          icon={<HistoryIcon size={52} color="var(--text-faint)" />}
          title="No Inspection History"
          desc="Completed inspections will appear here. Start by uploading a weld image."
          action={
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
              <Button onClick={() => navigate('/upload')}><Upload size={14} /> Upload Image</Button>
              <Button variant="secondary" onClick={() => navigate('/webcam')}><Camera size={14} /> Webcam</Button>
            </div>
          }
        />
      </div>
    );
  }

  return (
    <div className="page fade-in">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 className="page-title">Inspection History</h1>
          <p className="page-subtitle">{history.length} inspection{history.length !== 1 ? 's' : ''} · {filtered.length} shown</p>
        </div>
        <Button
          variant="danger"
          size="sm"
          onClick={() => { if (window.confirm('Clear all inspection history? This cannot be undone.')) clearHistory(); }}
          aria-label="Clear all inspection history"
        >
          <Trash2 size={14} /> Clear All
        </Button>
      </div>

      {/* Filters */}
      <div className="card card-p" style={{ marginBottom: 18, padding: 14 }}>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>

          {/* Search */}
          <div className="search-wrap" style={{ flex: 1, minWidth: 200 }}>
            <Search size={14} className="search-icon" />
            <input
              className="form-input form-input-sm"
              style={{ paddingLeft: 34 }}
              placeholder="Search by filename, defect type, ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search inspection history"
            />
          </div>

          {/* Status filter */}
          <div style={{ display: 'flex', gap: 6 }}>
            {[['all', 'All'], ['good', 'Pass'], ['bad', 'Fail']].map(([val, lbl]) => (
              <button
                key={val}
                className={`btn btn-sm ${filter === val ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setFilter(val)}
                aria-pressed={filter === val}
              >
                {lbl}
              </button>
            ))}
          </div>

          {/* Source filter */}
          <div style={{ display: 'flex', gap: 6 }}>
            {[['all', 'All Sources'], ['dataset', 'Dataset'], ['webcam', 'Webcam']].map(([val, lbl]) => (
              <button
                key={val}
                className={`btn btn-sm ${source === val ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setSource(val)}
                aria-pressed={source === val}
              >
                {lbl}
              </button>
            ))}
          </div>

          {/* Sort */}
          <select
            className="form-select form-input-sm"
            style={{ width: 140 }}
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label="Sort inspections"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="quality">Best Quality</option>
            <option value="error">Highest Error</option>
          </select>

          {(search || filter !== 'all' || source !== 'all') && (
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => { setSearch(''); setFilter('all'); setSource('all'); }}
            >
              <X size={13} /> Clear
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      {filtered.length === 0 ? (
        <div className="card card-p" style={{ textAlign: 'center', padding: 48 }}>
          <Filter size={36} color="var(--text-faint)" style={{ marginBottom: 12 }} />
          <p style={{ color: 'var(--text-muted)', fontWeight: 600 }}>No inspections match your filters.</p>
        </div>
      ) : (
        <div className="card" style={{ padding: 0 }}>
          <div className="table-wrap">
            <table role="table" aria-label="Inspection history">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Image</th>
                  <th>File</th>
                  <th>Date / Time</th>
                  <th>Result</th>
                  <th>Confidence</th>
                  <th>Quality</th>
                  <th>Error</th>
                  <th>Defect</th>
                  <th>Severity</th>
                  <th>Source</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((h) => {
                  const isGood = h.weldStatus === 'GOOD WELD';
                  return (
                    <tr key={h.id}>
                      <td>
                        <span style={{ fontFamily: 'monospace', fontSize: 11.5, fontWeight: 700, color: 'var(--text-muted)' }}>
                          {h.id}
                        </span>
                      </td>
                      <td>
                        <div style={{ width: 44, height: 44, borderRadius: 8, overflow: 'hidden', background: 'var(--bg-surface-2)', border: '1px solid var(--border)' }}>
                          {h.image && (
                            <img
                              src={h.image}
                              alt={h.fileName}
                              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                            />
                          )}
                        </div>
                      </td>
                      <td>
                        <span title={h.fileName} style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                          {truncateFileName(h.fileName, 20)}
                        </span>
                      </td>
                      <td style={{ whiteSpace: 'nowrap', fontSize: 12 }}>
                        {formatDateTime(h.timestamp)}
                      </td>
                      <td>
                        <Badge variant={isGood ? 'good' : 'bad'}>
                          {isGood ? '✓ PASS' : '✗ FAIL'}
                        </Badge>
                      </td>
                      <td style={{ fontWeight: 700 }}>
                        {formatPct((h.confidence || 0) * 100)}
                      </td>
                      <td>
                        <span style={{ fontWeight: 700, color: isGood ? 'var(--good)' : 'var(--bad)' }}>
                          {formatPct(h.qualityPercentage)}
                        </span>
                      </td>
                      <td>
                        <span style={{ fontWeight: 700, color: isGood ? 'var(--good)' : 'var(--bad)' }}>
                          {formatPct(h.errorPercentage)}
                        </span>
                      </td>
                      <td>{h.defectType || 'None'}</td>
                      <td>
                        <span style={{ fontWeight: 700, color: severityColor(h.defectSeverity), fontSize: 12 }}>
                          {h.defectSeverity || '—'}
                        </span>
                      </td>
                      <td>
                        <Badge variant={h.source === 'webcam' ? 'info' : 'muted'}>
                          {h.source === 'webcam' ? '📷 Webcam' : '📁 Dataset'}
                        </Badge>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button
                            className="btn btn-ghost btn-sm"
                            title="View details"
                            onClick={() => navigate('/result')}
                            aria-label={`View details for ${h.fileName}`}
                          >
                            <Eye size={14} />
                          </button>
                          <button
                            className="btn btn-ghost btn-sm"
                            title="Remove"
                            onClick={() => removeHistoryItem(h.id)}
                            aria-label={`Remove ${h.fileName} from history`}
                            style={{ color: 'var(--bad)' }}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Summary footer */}
      <div style={{ marginTop: 14, display: 'flex', gap: 14, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
        {[
          ['Total', history.length, 'var(--primary)'],
          ['Pass', history.filter(h => h.weldStatus === 'GOOD WELD').length, 'var(--good)'],
          ['Fail', history.filter(h => h.weldStatus === 'BAD WELD').length, 'var(--bad)'],
        ].map(([lbl, val, color]) => (
          <div key={lbl} style={{ fontSize: 13, color: 'var(--text-muted)', fontWeight: 500 }}>
            {lbl}: <strong style={{ color }}>{val}</strong>
          </div>
        ))}
      </div>
    </div>
  );
}
