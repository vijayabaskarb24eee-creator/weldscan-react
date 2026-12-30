// ============================================================
// Calculations.jsx — Weld quality calculations display
// ============================================================
import { useNavigate } from 'react-router-dom';
import { Calculator, Upload, AlertCircle, CheckCircle2, XCircle } from 'lucide-react';
import { useInspectionStore } from '../store/inspectionStore';
import { CircularProgress, Button, SectionHeading, ProgressBar, EmptyState, Badge } from '../components/UI';
import { formatPct, formatDateTime, severityColor } from '../utils/formatters';
import { calcErrorFromArea } from '../utils/calculations';

function FormulaBox({ title, formula, result, color }) {
  return (
    <div style={{
      background: 'var(--bg-surface-2)', border: '1px solid var(--border)',
      borderRadius: 'var(--radius-md)', padding: 16, marginBottom: 14,
    }}>
      <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 8 }}>
        {title}
      </div>
      <div style={{
        fontFamily: 'JetBrains Mono, Consolas, monospace',
        fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.8,
        background: 'white', padding: '10px 14px', borderRadius: 8, border: '1px solid var(--border)',
        marginBottom: 10,
      }}>
        {formula}
      </div>
      {result !== undefined && (
        <div style={{ fontWeight: 800, fontSize: 20, color: color || 'var(--primary)' }}>
          = {result}
        </div>
      )}
    </div>
  );
}

export default function Calculations() {
  const navigate = useNavigate();
  const { current, history, stats } = useInspectionStore();

  const hasData = !!current.weldStatus;
  const isGood = current.weldStatus === 'GOOD WELD';

  const errPct = current.errorPercentage ?? null;
  const qualPct = current.qualityPercentage ?? null;
  const conf = current.confidence != null ? current.confidence * 100 : null;

  const m = current.measurement;
  const computedError = m ? calcErrorFromArea(m.defect_area, m.total_area) : null;

  if (!hasData) {
    return (
      <div className="page fade-in">
        <div className="page-header">
          <h1 className="page-title">Calculations</h1>
          <p className="page-subtitle">Weld quality metrics and computed values</p>
        </div>
        <EmptyState
          icon={<Calculator size={52} color="var(--text-faint)" />}
          title="No Calculation Data"
          desc="Run a weld inspection first to see the computed quality metrics and formulas."
          action={
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
              <Button onClick={() => navigate('/upload')}><Upload size={14} /> Upload Image</Button>
            </div>
          }
        />
      </div>
    );
  }

  return (
    <div className="page fade-in">
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 className="page-title">Inspection Calculations</h1>
          <p className="page-subtitle">
            Based on inspection: <strong>{current.fileName}</strong> · {formatDateTime(current.timestamp)}
          </p>
        </div>
        <Badge variant={isGood ? 'good' : 'bad'} style={{ fontSize: 13, padding: '5px 14px' }}>
          {current.weldStatus}
        </Badge>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: 20, alignItems: 'start' }}>

        {/* Left — formulas and metrics */}
        <div>

          {/* Main calculated values */}
          <div className="card card-p" style={{ marginBottom: 20 }}>
            <SectionHeading title="WELD QUALITY CALCULATION" subtitle="AI-derived quality metrics for the current inspection" />

            {/* Measurement inputs */}
            {m ? (
              <div style={{ marginBottom: 20 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 10 }}>
                  AI Measurement Data
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px 24px' }}>
                  {[
                    ['Total Weld Area', `${m.total_area} mm²`],
                    ['Defect Area', `${m.defect_area} mm²`],
                    ['Defect Count', `${current.defects?.length || 0} region(s)`],
                    ['Source', current.source === 'webcam' ? 'Live Camera' : 'Dataset Upload'],
                  ].map(([lbl, val]) => (
                    <div key={lbl} style={{ padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
                      <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 3 }}>{lbl}</div>
                      <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)' }}>{val}</div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div style={{ padding: '10px 14px', background: 'var(--warn-light)', borderRadius: 'var(--radius-md)', marginBottom: 16, display: 'flex', gap: 8, alignItems: 'center', fontSize: 13, color: 'var(--warn)' }}>
                <AlertCircle size={16} />
                Awaiting AI measurement data — some values computed from confidence
              </div>
            )}

            {/* Formula boxes */}
            <FormulaBox
              title="Error Percentage Formula"
              formula={m
                ? `Error % = (Defect Area ÷ Total Weld Area) × 100\n        = (${m.defect_area} ÷ ${m.total_area}) × 100\n        = ${computedError}%`
                : `Error % = (Defect Area ÷ Total Weld Area) × 100\n        = Awaiting AI measurement`}
              result={errPct != null ? `${errPct.toFixed(2)}%` : 'N/A'}
              color={isGood ? 'var(--good)' : 'var(--bad)'}
            />

            <FormulaBox
              title="Quality Percentage Formula"
              formula={`Quality % = 100 − Error %\n          = 100 − ${errPct?.toFixed(2) ?? '?'}%\n          = ${qualPct?.toFixed(2) ?? '?'}%`}
              result={qualPct != null ? `${qualPct.toFixed(2)}%` : 'N/A'}
              color="var(--primary)"
            />

            <FormulaBox
              title="AI Confidence"
              formula={`Confidence = Model Probability Score × 100\n           = ${conf?.toFixed(1) ?? '?'}%`}
              result={conf != null ? `${conf.toFixed(2)}%` : 'N/A'}
              color="var(--good)"
            />

            {/* Progress bars */}
            <div style={{ marginTop: 20 }}>
              <div style={{ marginBottom: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <span style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--text-secondary)' }}>Quality Score</span>
                  <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--primary)' }}>{formatPct(qualPct)}</span>
                </div>
                <ProgressBar value={qualPct ?? 0} color="var(--primary)" />
              </div>
              <div style={{ marginBottom: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <span style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--text-secondary)' }}>Error Percentage</span>
                  <span style={{ fontSize: 13, fontWeight: 700, color: isGood ? 'var(--good)' : 'var(--bad)' }}>{formatPct(errPct)}</span>
                </div>
                <ProgressBar value={errPct ?? 0} color={isGood ? 'var(--good)' : 'var(--bad)'} />
              </div>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <span style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--text-secondary)' }}>AI Confidence</span>
                  <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--good)' }}>{formatPct(conf)}</span>
                </div>
                <ProgressBar value={conf ?? 0} color="var(--good)" />
              </div>
            </div>
          </div>

          {/* Session statistics */}
          {history.length > 1 && (
            <div className="card card-p">
              <SectionHeading title="Session Statistics" subtitle={`Aggregated from ${history.length} inspections`} />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px 24px' }}>
                {[
                  ['Total Inspections', history.length, 'var(--primary)'],
                  ['Good Welds', stats.good, 'var(--good)'],
                  ['Bad Welds', stats.bad, 'var(--bad)'],
                  ['Average Error', formatPct(stats.avgError), 'var(--warn)'],
                  ['Avg Confidence', formatPct(stats.avgConfidence * 100), 'var(--primary)'],
                  ['Pass Rate', formatPct(stats.total ? (stats.good / stats.total) * 100 : 0), 'var(--good)'],
                ].map(([lbl, val, color]) => (
                  <div key={lbl} style={{ padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
                    <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 3 }}>{lbl}</div>
                    <div style={{ fontSize: 18, fontWeight: 800, color }}>{val}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right — circular gauges */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>

          <div className="card card-p" style={{ textAlign: 'center' }}>
            <SectionHeading title="Quality Gauge" />
            <div style={{ display: 'flex', justifyContent: 'center', gap: 20, flexWrap: 'wrap' }}>
              <CircularProgress
                value={qualPct ?? 0}
                size={130}
                strokeWidth={11}
                color={isGood ? 'var(--good)' : 'var(--bad)'}
                label="Quality"
                sublabel={current.weldStatus}
              />
            </div>
          </div>

          <div className="card card-p" style={{ textAlign: 'center' }}>
            <SectionHeading title="Error Gauge" />
            <div style={{ display: 'flex', justifyContent: 'center', gap: 20, flexWrap: 'wrap' }}>
              <CircularProgress
                value={errPct ?? 0}
                size={130}
                strokeWidth={11}
                color={errPct > 10 ? 'var(--bad)' : errPct > 5 ? 'var(--warn)' : 'var(--good)'}
                label="Error"
                sublabel={errPct > 10 ? 'High' : errPct > 5 ? 'Medium' : 'Low'}
              />
            </div>
          </div>

          <div className="card card-p" style={{ textAlign: 'center' }}>
            <SectionHeading title="Confidence Gauge" />
            <div style={{ display: 'flex', justifyContent: 'center', gap: 20, flexWrap: 'wrap' }}>
              <CircularProgress
                value={conf ?? 0}
                size={130}
                strokeWidth={11}
                color="var(--primary)"
                label="Confidence"
                sublabel="AI Model"
              />
            </div>
          </div>

          {/* Result verdict */}
          <div className={isGood ? 'result-card-good' : 'result-card-bad'} style={{ padding: 20, textAlign: 'center' }}>
            {isGood
              ? <CheckCircle2 size={36} color="var(--good)" style={{ marginBottom: 8 }} />
              : <XCircle size={36} color="var(--bad)" style={{ marginBottom: 8 }} />
            }
            <div style={{ fontWeight: 900, fontSize: 18, color: isGood ? 'var(--good)' : 'var(--bad)', marginBottom: 6 }}>
              {current.weldStatus}
            </div>
            <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
              Defect: {current.defectType || 'None'} · Severity: {' '}
              <span style={{ color: severityColor(current.defectSeverity), fontWeight: 700 }}>
                {current.defectSeverity}
              </span>
            </div>
          </div>

          <Button style={{ width: '100%' }} onClick={() => navigate('/result')}>
            View Full Result
          </Button>
          <Button variant="secondary" style={{ width: '100%' }} onClick={() => navigate('/upload')}>
            <Upload size={14} /> New Inspection
          </Button>
        </div>
      </div>
    </div>
  );
}
