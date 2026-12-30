// ============================================================
// Dashboard.jsx — AI Weld Inspection Dashboard
// ============================================================
import { useNavigate } from 'react-router-dom';
import {
  Activity, CheckCircle2, XCircle, TrendingDown, Zap,
  Upload, Camera, ArrowRight, Clock, AlertTriangle,
} from 'lucide-react';
import { useInspectionStore } from '../store/inspectionStore';
import { StatCard, Badge, Button, Card, SectionHeading, EmptyState } from '../components/UI';
import { formatDateTime, formatPct, statusColor } from '../utils/formatters';
import WeldImageViewer from '../components/WeldImageViewer';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';
import { buildChartData } from '../utils/calculations';

export default function Dashboard() {
  const navigate = useNavigate();
  const { stats, current, history } = useInspectionStore();
  const chartData = buildChartData(history).slice(-8);

  const hasInspection = !!current.weldStatus;
  const isGood = current.weldStatus === 'GOOD WELD';

  return (
    <div className="page fade-in">
      {/* Page header */}
      <div className="page-header">
        <h1 className="page-title">AI Weld Inspection Dashboard</h1>
        <p className="page-subtitle">Real-time automated quality control overview</p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-4" style={{ marginBottom: 24 }}>
        <StatCard
          label="Total Inspections"
          value={stats.total}
          icon={<Activity size={20} />}
          iconBg="#EFF6FF"
          iconColor="var(--primary)"
          sub="All-time count"
        />
        <StatCard
          label="Good Welds"
          value={stats.good}
          icon={<CheckCircle2 size={20} />}
          iconBg="#F0FDF4"
          iconColor="var(--good)"
          sub={stats.total ? `${((stats.good / stats.total) * 100).toFixed(1)}% pass rate` : 'No data yet'}
        />
        <StatCard
          label="Bad Welds"
          value={stats.bad}
          icon={<XCircle size={20} />}
          iconBg="#FFF5F5"
          iconColor="var(--bad)"
          sub={stats.total ? `${((stats.bad / stats.total) * 100).toFixed(1)}% fail rate` : 'No data yet'}
        />
        <StatCard
          label="Avg Error"
          value={stats.total ? `${stats.avgError.toFixed(1)}%` : '—'}
          icon={<TrendingDown size={20} />}
          iconBg="#FEF3C7"
          iconColor="var(--warn)"
          sub={stats.total ? `Avg confidence: ${(stats.avgConfidence * 100).toFixed(1)}%` : 'No data yet'}
        />
      </div>

      {/* Main content grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 360px', gap: 20 }}>

        {/* Left — chart + quick actions */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

          {/* Trend chart */}
          <div className="card card-p" style={{ padding: 24 }}>
            <SectionHeading
              title="Quality Trend"
              subtitle="Weld quality % over recent inspections"
            />
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={200}>
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="gradQ" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563EB" stopOpacity={0.18} />
                      <stop offset="95%" stopColor="#2563EB" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: 'var(--text-muted)' }} unit="%" />
                  <Tooltip
                    contentStyle={{ background: 'white', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }}
                    formatter={(v) => [`${v}%`, 'Quality']}
                  />
                  <Area type="monotone" dataKey="quality" stroke="#2563EB" strokeWidth={2.5}
                    fill="url(#gradQ)" dot={{ fill: '#2563EB', r: 4, strokeWidth: 0 }} activeDot={{ r: 6 }} />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <EmptyState
                icon={<Activity size={40} color="var(--text-faint)" />}
                title="No inspection data yet"
                desc="Upload or capture a weld image to see quality trends here."
                action={
                  <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
                    <Button variant="primary" size="sm" onClick={() => navigate('/upload')}>
                      <Upload size={14} /> Upload Image
                    </Button>
                    <Button variant="secondary" size="sm" onClick={() => navigate('/webcam')}>
                      <Camera size={14} /> Webcam
                    </Button>
                  </div>
                }
              />
            )}
          </div>

          {/* Quick actions */}
          <div className="grid grid-2" style={{ gap: 16 }}>
            <button
              className="card card-p"
              style={{ cursor: 'pointer', textAlign: 'left', display: 'flex', alignItems: 'center', gap: 14, border: 'none', background: 'linear-gradient(135deg, #EFF6FF 0%, #DBEAFE 100%)', borderRadius: 'var(--radius-lg)', padding: '20px 22px', transition: 'var(--transition)' }}
              onClick={() => navigate('/upload')}
            >
              <div style={{ width: 44, height: 44, background: 'var(--primary)', borderRadius: 'var(--radius-md)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <Upload size={20} color="white" />
              </div>
              <div>
                <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--text-primary)' }}>Upload Image</div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>Inspect dataset weld image</div>
              </div>
              <ArrowRight size={16} style={{ marginLeft: 'auto', color: 'var(--primary)' }} />
            </button>

            <button
              className="card card-p"
              style={{ cursor: 'pointer', textAlign: 'left', display: 'flex', alignItems: 'center', gap: 14, border: 'none', background: 'linear-gradient(135deg, #F0FDF4 0%, #DCFCE7 100%)', borderRadius: 'var(--radius-lg)', padding: '20px 22px', transition: 'var(--transition)' }}
              onClick={() => navigate('/webcam')}
            >
              <div style={{ width: 44, height: 44, background: 'var(--good)', borderRadius: 'var(--radius-md)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <Camera size={20} color="white" />
              </div>
              <div>
                <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--text-primary)' }}>Live Webcam</div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>Real-time camera inspection</div>
              </div>
              <ArrowRight size={16} style={{ marginLeft: 'auto', color: 'var(--good)' }} />
            </button>
          </div>
        </div>

        {/* Right — latest inspection card */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div className="card" style={{ padding: 22 }}>
            <SectionHeading
              title="Latest Inspection"
              subtitle={hasInspection ? formatDateTime(current.timestamp) : 'No inspection yet'}
            />
            {hasInspection ? (
              <>
                {/* Image */}
                {current.image && (
                  <div style={{ marginBottom: 14, borderRadius: 'var(--radius-md)', overflow: 'hidden', border: '1px solid var(--border)' }}>
                    <WeldImageViewer
                      image={current.image}
                      defects={current.defects}
                      errorPercentage={current.errorPercentage}
                      qualityPercentage={current.qualityPercentage}
                      weldStatus={current.weldStatus}
                    />
                  </div>
                )}

                {/* Status */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
                  <span style={{
                    fontSize: 20, fontWeight: 900,
                    color: isGood ? 'var(--good)' : 'var(--bad)',
                  }}>
                    {isGood ? '✓ ' : '✗ '}{current.weldStatus}
                  </span>
                  <Badge variant={isGood ? 'good' : 'bad'}>
                    {isGood ? 'PASS' : 'FAIL'}
                  </Badge>
                </div>

                {/* Metrics */}
                {[
                  ['Confidence', formatPct((current.confidence || 0) * 100)],
                  ['Error', formatPct(current.errorPercentage), isGood ? 'var(--good)' : 'var(--bad)'],
                  ['Quality', formatPct(current.qualityPercentage)],
                  ['Defect', current.defectType || 'None'],
                  ['Severity', current.defectSeverity || '—'],
                  ['Source', current.source === 'webcam' ? '📷 Webcam' : '📁 Dataset'],
                ].map(([lbl, val, vc]) => (
                  <div key={lbl} style={{ display: 'flex', justifyContent: 'space-between', padding: '7px 0', borderBottom: '1px solid var(--border)' }}>
                    <span style={{ fontSize: 12.5, color: 'var(--text-muted)', fontWeight: 500 }}>{lbl}</span>
                    <span style={{ fontSize: 13, fontWeight: 700, color: vc || 'var(--text-primary)' }}>{val}</span>
                  </div>
                ))}

                <Button
                  style={{ width: '100%', marginTop: 16 }}
                  onClick={() => navigate('/result')}
                >
                  View Full Analysis <ArrowRight size={14} />
                </Button>
              </>
            ) : (
              <EmptyState
                icon={<Zap size={40} color="var(--text-faint)" />}
                title="No inspection yet"
                desc="Run your first weld inspection to see the result here."
                action={
                  <Button variant="primary" onClick={() => navigate('/upload')}>
                    <Upload size={14} /> Start Inspection
                  </Button>
                }
              />
            )}
          </div>

          {/* Recent history mini-list */}
          {history.length > 0 && (
            <div className="card" style={{ padding: 18 }}>
              <SectionHeading
                title="Recent"
                action={
                  <button style={{ fontSize: 12, color: 'var(--primary)', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 600 }}
                    onClick={() => navigate('/history')}>
                    View All
                  </button>
                }
              />
              {history.slice(0, 4).map((h) => (
                <div key={h.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                  <div style={{ width: 36, height: 36, borderRadius: 8, overflow: 'hidden', flexShrink: 0, background: 'var(--bg-surface-2)', border: '1px solid var(--border)' }}>
                    {h.image && <img src={h.image} alt={h.fileName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{h.fileName}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{formatDateTime(h.timestamp)}</div>
                  </div>
                  <Badge variant={h.weldStatus === 'GOOD WELD' ? 'good' : 'bad'}>
                    {h.weldStatus === 'GOOD WELD' ? 'PASS' : 'FAIL'}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
