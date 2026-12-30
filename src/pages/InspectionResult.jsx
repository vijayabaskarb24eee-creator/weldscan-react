// ============================================================
// InspectionResult.jsx — Detailed AI inspection result page
// ============================================================
import { useNavigate } from 'react-router-dom';
import {
  CheckCircle2, XCircle, Upload, AlertTriangle, ArrowLeft,
  BarChart2, Calculator, MapPin, Settings2,
} from 'lucide-react';
import { useInspectionStore } from '../store/inspectionStore';
import { Badge, Button, CircularProgress, SectionHeading, EmptyState } from '../components/UI';
import WeldImageViewer from '../components/WeldImageViewer';
import { formatDateTime, formatPct, severityColor } from '../utils/formatters';

export default function InspectionResult() {
  const navigate = useNavigate();
  const { current, settings } = useInspectionStore();

  if (!current.weldStatus) {
    return (
      <div className="page fade-in">
        <EmptyState
          icon={<Upload size={52} color="var(--text-faint)" />}
          title="No Inspection Result"
          desc="Run an inspection first by uploading an image or using the webcam."
          action={
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
              <Button onClick={() => navigate('/upload')}>Upload Image</Button>
              <Button variant="secondary" onClick={() => navigate('/webcam')}>Webcam</Button>
            </div>
          }
        />
      </div>
    );
  }

  // ── Apply threshold-based re-classification ───────────────────
  // Backend says GOOD/BAD, but user's thresholds may override the verdict.
  const rawStatus = current.weldStatus;
  const isNotWeldRaw = rawStatus === 'NOT A WELD';
  let effectiveStatus = rawStatus;

  if (!isNotWeldRaw) {
    const confPct   = (current.confidence || 0) * 100;
    const qualPct   = current.qualityPercentage || 0;
    const errorPct  = current.errorPercentage  || 0;

    const confOk   = confPct   >= (settings.confidenceThreshold ?? 70);
    const qualOk   = qualPct   >= (settings.qualityThreshold    ?? 80);
    const errorOk  = errorPct  <= (settings.defectThreshold     ??  5);

    if (confOk && qualOk && errorOk) {
      effectiveStatus = 'GOOD WELD';
    } else {
      effectiveStatus = 'BAD WELD';
    }
  }

  const isGood   = effectiveStatus === 'GOOD WELD';
  const isNotWeld = effectiveStatus === 'NOT A WELD';
  // Show threshold override notice when verdict differs from backend
  const overridden = effectiveStatus !== rawStatus;
  const conf = (current.confidence || 0) * 100;

  return (
    <div className="page fade-in">
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 22, flexWrap: 'wrap' }}>
        <button
          className="btn btn-ghost btn-sm"
          onClick={() => navigate(-1)}
          aria-label="Go back"
        >
          <ArrowLeft size={15} /> Back
        </button>
        <div>
          <h1 className="page-title">AI Inspection Result</h1>
          <p className="page-subtitle">{formatDateTime(current.timestamp)}</p>
        </div>
        <div style={{ marginLeft: 'auto', display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <Button variant="secondary" size="sm" onClick={() => navigate('/graphs')}>
            <BarChart2 size={14} /> Analytics
          </Button>
          <Button variant="secondary" size="sm" onClick={() => navigate('/calc')}>
            <Calculator size={14} /> Calculations
          </Button>
          <Button variant="secondary" size="sm" onClick={() => navigate('/settings')}>
            <Settings2 size={14} /> Thresholds
          </Button>
        </div>
      </div>

      {/* Threshold override notice */}
      {overridden && (
        <div style={{
          marginBottom: 16, padding: '10px 16px',
          background: 'var(--warn-pale, #FFFBEB)', border: '1px solid #FDE68A',
          borderRadius: 'var(--radius-md)', fontSize: 13, color: '#92400E',
          display: 'flex', alignItems: 'center', gap: 8,
        }}>
          <Settings2 size={15} color="#D97706" />
          <span>
            <strong>Threshold Override:</strong> Backend said <strong>{rawStatus}</strong>, but your
            quality/defect/confidence thresholds reclassified this as{' '}
            <strong>{effectiveStatus}</strong>.{' '}
            <span style={{ cursor: 'pointer', textDecoration: 'underline' }} onClick={() => navigate('/settings')}>Adjust thresholds →</span>
          </span>
        </div>
      )}

      {/* Main result layout */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 380px', gap: 20, alignItems: 'start' }}>

        {/* Left: image with overlay */}
        <div>
          <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
            <div style={{ background: 'var(--bg-surface-2)', padding: '14px 18px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-secondary)' }}>
                {current.fileName} · {current.source === 'webcam' ? '📷 Webcam' : '📁 Dataset'}
              </span>
              <Badge variant={isGood ? 'good' : isNotWeld ? 'default' : 'bad'}>
                {isGood ? 'PASS' : isNotWeld ? 'N/A' : 'FAIL'}
              </Badge>
            </div>
            <div style={{ padding: 18 }}>
              <WeldImageViewer
                image={current.image}
                defects={current.defects}
                errorPercentage={current.errorPercentage}
                qualityPercentage={current.qualityPercentage}
                weldStatus={current.weldStatus}
              />
            </div>
          </div>

          {/* Defect details */}
          {current.defects && current.defects.length > 0 && (
            <div className="card card-p" style={{ marginTop: 18 }}>
              <SectionHeading
                title={`Detected Defects (${current.defects.length})`}
                subtitle="AI-identified defect regions with location data"
              />
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 14 }}>
                {current.defects.map((d, i) => (
                  <div key={d.id || i} style={{
                    border: '1px solid var(--bad-light)', borderRadius: 'var(--radius-md)',
                    padding: 14, background: 'var(--bad-pale)',
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 10 }}>
                      <MapPin size={14} color="var(--bad)" />
                      <span style={{ fontWeight: 700, fontSize: 13, color: 'var(--bad)' }}>
                        {d.label || `Defect #${i + 1}`}
                      </span>
                      <Badge variant="bad" style={{ marginLeft: 'auto' }}>{`${((d.confidence || 0) * 100).toFixed(0)}%`}</Badge>
                    </div>
                    {[
                      ['X Position', `${d.x} px`],
                      ['Y Position', `${d.y} px`],
                      ['Width', `${d.width} px`],
                      ['Height', `${d.height} px`],
                      ['Size', `${d.width} × ${d.height} px`],
                    ].map(([lbl, val]) => (
                      <div key={lbl} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, padding: '4px 0', borderBottom: '1px solid var(--bad-light)', color: 'var(--text-secondary)' }}>
                        <span>{lbl}</span>
                        <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{val}</span>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right: result summary */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>

          {/* Big result card */}
          <div className={isGood ? 'result-card-good' : isNotWeld ? 'result-card-neutral' : 'result-card-bad'} style={{ padding: 26 }}>
            <div style={{ textAlign: 'center', marginBottom: 20 }}>
              {/* Icon + status */}
            {isGood
              ? <CheckCircle2 size={52} color="var(--good)" style={{ marginBottom: 10 }} />
              : isNotWeld
              ? <AlertTriangle size={52} color="var(--warn)" style={{ marginBottom: 10 }} />
              : <XCircle size={52} color="var(--bad)" style={{ marginBottom: 10 }} />
            }
              <div className={isGood ? 'result-status-text-good' : isNotWeld ? 'result-status-text-warn' : 'result-status-text-bad'}>
                {effectiveStatus}
              </div>
              <div style={{ fontSize: 14, color: 'var(--text-muted)', marginTop: 5, fontWeight: 500 }}>
                {isGood ? 'No Major Defect Detected' : isNotWeld ? 'Image does not appear to be a weld' : 'Defect Detected — Inspection Failed'}
              </div>
            </div>

            {/* Circular indicators */}
            <div style={{ display: 'flex', justifyContent: 'center', gap: 22, marginBottom: 20, flexWrap: 'wrap' }}>
              <CircularProgress
                value={current.qualityPercentage || 0}
                size={105}
                strokeWidth={9}
                color={isGood ? 'var(--good)' : isNotWeld ? '#94A3B8' : 'var(--bad)'}
                label="Quality"
              />
              <CircularProgress
                value={conf}
                size={105}
                strokeWidth={9}
                color="var(--primary)"
                label="Confidence"
              />
            </div>

            {/* Key metrics */}
            {[
              ['Defect Type', current.defectType || 'None'],
              ['Severity', current.defectSeverity, severityColor(current.defectSeverity)],
              ['Error %', formatPct(current.errorPercentage), isGood ? 'var(--good)' : 'var(--bad)'],
              ['Quality %', formatPct(current.qualityPercentage)],
              ['AI Confidence', formatPct(conf)],
              ['Source', current.source === 'webcam' ? 'Live Webcam' : 'Dataset Upload'],
              ['File', current.fileName],
              ['Time', formatDateTime(current.timestamp)],
            ].map(([lbl, val, vc]) => (
              <div key={lbl} style={{ display: 'flex', justifyContent: 'space-between', padding: '7px 0', borderBottom: `1px solid ${isGood ? 'var(--good-light)' : 'var(--bad-light)'}` }}>
                <span style={{ fontSize: 12.5, color: 'var(--text-muted)', fontWeight: 500 }}>{lbl}</span>
                <span style={{ fontSize: 13, fontWeight: 700, color: vc || 'var(--text-primary)', maxWidth: '55%', textAlign: 'right', wordBreak: 'break-word' }}>{val ?? '—'}</span>
              </div>
            ))}
          </div>

          {/* Measurement card */}
          {current.measurement && (
            <div className="card card-p">
              <SectionHeading title="AI Measurements" />
              <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
                {[
                  ['Total Weld Area', `${current.measurement.total_area} mm²`],
                  ['Defect Area', `${current.measurement.defect_area} mm²`],
                  ['Error Pct (Computed)', formatPct((current.measurement.defect_area / current.measurement.total_area) * 100)],
                ].map(([lbl, val]) => (
                  <div key={lbl} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                    <span style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>{lbl}</span>
                    <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>{val}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Actions */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <Button onClick={() => navigate('/upload')} style={{ width: '100%' }}>
              <Upload size={15} /> New Inspection
            </Button>
            <Button variant="secondary" onClick={() => navigate('/history')} style={{ width: '100%' }}>
              View History
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
