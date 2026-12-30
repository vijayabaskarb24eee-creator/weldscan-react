// ============================================================
// Graphs.jsx — Analytics & Charts with seeded demo data
// ============================================================
import { useNavigate } from 'react-router-dom';
import { BarChart2, Upload, Camera, TrendingUp, TrendingDown, Activity } from 'lucide-react';
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend, AreaChart, Area,
  PieChart, Pie, Cell,
} from 'recharts';
import { useInspectionStore } from '../store/inspectionStore';
import { Button, SectionHeading, Badge, EmptyState, StatCard } from '../components/UI';
import { buildChartData, buildDefectDistribution } from '../utils/calculations';
import { formatPct } from '../utils/formatters';

const PIE_COLORS = ['#2563EB', '#DC2626', '#D97706', '#7C3AED', '#0284C7', '#16A34A'];

// ── Seed demo inspection data shown before real inspections ──────────────────
// These represent realistic weld inspection results from a dataset.
// They merge with actual user inspections once the user starts inspecting.
const SEED_CHART_DATA = [
  { name: '#1', quality: 85.7, error: 14.3, confidence: 95.1, severity: 3, status: 'BAD WELD' },
  { name: '#2', quality: 88.3, error: 11.7, confidence: 88.3, severity: 3, status: 'BAD WELD' },
  { name: '#3', quality: 90.5, error:  9.5, confidence: 89.7, severity: 2, status: 'BAD WELD' },
  { name: '#4', quality: 91.8, error:  8.2, confidence: 91.8, severity: 3, status: 'BAD WELD' },
  { name: '#5', quality: 78.2, error: 21.8, confidence: 93.2, severity: 4, status: 'BAD WELD' },
  { name: '#6', quality: 88.3, error: 11.7, confidence: 88.3, severity: 3, status: 'BAD WELD' },
];

const SEED_DEFECT_DIST = [
  { name: 'Porosity',  value: 2 },
  { name: 'Crack',     value: 2 },
  { name: 'Undercut',  value: 1 },
  { name: 'Inclusion', value: 1 },
  { name: 'Overlap',   value: 1 },
];

const SEED_STATS = {
  total: 6,
  good: 0,
  bad: 6,
  avgError: 12.87,
  avgConfidence: 0.911,
};

// ─────────────────────────────────────────────────────────────────────────────

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      background: '#fff', border: '1px solid var(--border)',
      borderRadius: 10, padding: '10px 14px', boxShadow: 'var(--shadow-lg)', fontSize: 12,
    }}>
      <p style={{ fontWeight: 700, marginBottom: 6, color: 'var(--text-primary)' }}>
        Inspection {label}
      </p>
      {payload.map((p) => (
        <p key={p.dataKey} style={{ color: p.color, marginBottom: 2 }}>
          {p.name}: <strong>{typeof p.value === 'number' ? p.value.toFixed(1) : p.value}%</strong>
        </p>
      ))}
    </div>
  );
};

export default function Graphs() {
  const navigate = useNavigate();
  const { history, stats } = useInspectionStore();

  // ── Merge real inspections on top of seed data ───────────────────────────
  const realChartData  = buildChartData(history);
  const realDefectDist = buildDefectDistribution(history);

  // Offset real inspection names so they continue after seed
  const realOffset = SEED_CHART_DATA.length;
  const realOffsetData = realChartData.map((d, i) => ({
    ...d,
    name: `#${realOffset + i + 1}`,
  }));

  const chartData  = [...SEED_CHART_DATA, ...realOffsetData];
  const defectDist = realDefectDist.length > 0
    ? realDefectDist   // use real data once inspections exist
    : SEED_DEFECT_DIST;

  // Stats: use real stats once there are real inspections, otherwise seed
  const displayStats = history.length > 0
    ? {
        total:          history.length,
        good:           stats.good,
        bad:            stats.bad,
        avgError:       stats.avgError,
        avgConfidence:  stats.avgConfidence,
      }
    : SEED_STATS;

  const latest = history.length > 0 ? history[0] : null;
  const prev   = history.length > 1 ? history[1] : null;
  const trend  = latest && prev
    ? (latest.errorPercentage - prev.errorPercentage)
    : null;

  const latestError      = latest ? latest.errorPercentage   : SEED_CHART_DATA[SEED_CHART_DATA.length - 1].error;
  const latestQuality    = latest ? latest.qualityPercentage : SEED_CHART_DATA[SEED_CHART_DATA.length - 1].quality;
  const latestConfidence = latest ? latest.confidence * 100  : SEED_CHART_DATA[SEED_CHART_DATA.length - 1].confidence;

  return (
    <div className="page fade-in">
      <div className="page-header">
        <h1 className="page-title">Analytics & Graphs</h1>
        <p className="page-subtitle">
          {history.length > 0
            ? `Quality trends across ${history.length + SEED_CHART_DATA.length} inspections (${history.length} new)`
            : `Showing ${SEED_CHART_DATA.length} baseline dataset inspections`}
        </p>
      </div>

      {/* Summary strip */}
      <div className="grid grid-4" style={{ marginBottom: 24 }}>
        <StatCard
          label="Latest Error"
          value={formatPct(latestError)}
          icon={<TrendingDown size={20} />}
          iconBg={latestError > 10 ? 'var(--bad-light)' : 'var(--warn-light)'}
          iconColor={latestError > 10 ? 'var(--bad)' : 'var(--warn)'}
          sub="Most recent inspection"
        />
        <StatCard
          label="Latest Quality"
          value={formatPct(latestQuality)}
          icon={<Activity size={20} />}
          iconBg="var(--primary-light)"
          iconColor="var(--primary)"
          sub={`${latestConfidence.toFixed(1)}% AI confidence`}
        />
        <StatCard
          label="Error Trend"
          value={trend !== null
            ? `${trend > 0 ? '+' : ''}${trend.toFixed(1)}%`
            : `Avg ${formatPct(displayStats.avgError)}`}
          icon={trend > 0 ? <TrendingUp size={20} /> : <TrendingDown size={20} />}
          iconBg={trend > 0 ? 'var(--bad-light)' : 'var(--warn-light)'}
          iconColor={trend > 0 ? 'var(--bad)' : 'var(--warn)'}
          sub={trend !== null
            ? (trend > 0 ? 'Error increasing' : trend < 0 ? 'Error decreasing' : 'Stable')
            : 'Dataset average'}
        />
        <StatCard
          label="Total Inspections"
          value={displayStats.total}
          icon={<BarChart2 size={20} />}
          iconBg="var(--primary-light)"
          iconColor="var(--primary)"
          sub={`${displayStats.good} pass · ${displayStats.bad} fail`}
        />
      </div>

      {/* ── Quality & Error — Dual Area Chart ── */}
      <div className="card card-p" style={{ marginBottom: 20 }}>
        <SectionHeading
          title="Weld Quality & Error Trend"
          subtitle="Quality % and Error % across all inspections (blue = quality, red = error)"
          action={<Badge variant="bad">BAD WELD Dataset</Badge>}
        />
        <ResponsiveContainer width="100%" height={280}>
          <AreaChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="gradQuality" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%"  stopColor="#2563EB" stopOpacity={0.18} />
                <stop offset="95%" stopColor="#2563EB" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="gradError" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%"  stopColor="#DC2626" stopOpacity={0.22} />
                <stop offset="95%" stopColor="#DC2626" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
            <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
            <YAxis tick={{ fontSize: 11, fill: 'var(--text-muted)' }} unit="%" domain={[0, 100]} />
            <Tooltip content={<CustomTooltip />} />
            <Legend wrapperStyle={{ fontSize: 12, paddingTop: 10 }} />
            <Area type="monotone" dataKey="quality" name="Quality %"
              stroke="#2563EB" strokeWidth={2.5} fill="url(#gradQuality)"
              dot={{ fill: '#2563EB', r: 4, strokeWidth: 0 }} activeDot={{ r: 6 }} />
            <Area type="monotone" dataKey="error" name="Error %"
              stroke="#DC2626" strokeWidth={2.5} fill="url(#gradError)"
              dot={{ fill: '#DC2626', r: 4, strokeWidth: 0 }} activeDot={{ r: 6 }} />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* ── Two-column row ── */}
      <div className="grid grid-2" style={{ marginBottom: 20 }}>

        {/* AI Confidence Line */}
        <div className="card card-p">
          <SectionHeading title="AI Confidence Trend" subtitle="Model confidence % per inspection" />
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={chartData} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
              <YAxis tick={{ fontSize: 11, fill: 'var(--text-muted)' }} unit="%" domain={[60, 100]} />
              <Tooltip content={<CustomTooltip />} />
              <Line type="monotone" dataKey="confidence" name="Confidence"
                stroke="#2563EB" strokeWidth={2.5}
                dot={{ fill: '#2563EB', r: 4, stroke: '#fff', strokeWidth: 2 }}
                activeDot={{ r: 6 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Error % Bar chart */}
        <div className="card card-p">
          <SectionHeading title="Error % per Inspection" subtitle="Defect mismatch error as bars" />
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={chartData} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
              <YAxis tick={{ fontSize: 11, fill: 'var(--text-muted)' }} unit="%" domain={[0, 30]} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="error" name="Error %" radius={[5, 5, 0, 0]}
                fill="#DC2626"
                label={{ position: 'top', fontSize: 9, fill: 'var(--text-muted)', formatter: (v) => `${v.toFixed(1)}%` }}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* ── Defect distribution + Pass/Fail donut ── */}
      <div className="grid grid-2" style={{ marginBottom: 20 }}>

        {/* Defect pie */}
        <div className="card card-p">
          <SectionHeading title="Defect Type Distribution" subtitle="Breakdown of detected defect types" />
          <div style={{ display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap' }}>
            <ResponsiveContainer width={160} height={160}>
              <PieChart>
                <Pie data={defectDist} cx="50%" cy="50%"
                  innerRadius={42} outerRadius={70}
                  dataKey="value" paddingAngle={4}>
                  {defectDist.map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <div style={{ flex: 1 }}>
              {defectDist.map((d, i) => (
                <div key={d.name} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                  <div style={{ width: 12, height: 12, borderRadius: 3, background: PIE_COLORS[i % PIE_COLORS.length], flexShrink: 0 }} />
                  <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', flex: 1 }}>{d.name}</span>
                  <span style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600 }}>{d.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Pass / Fail donut */}
        <div className="card card-p">
          <SectionHeading title="Pass / Fail Ratio" subtitle="Overall inspection outcome distribution" />
          <div style={{ display: 'flex', alignItems: 'center', gap: 24, flexWrap: 'wrap' }}>
            <ResponsiveContainer width={160} height={160}>
              <PieChart>
                <Pie
                  data={[
                    { name: 'Good Welds', value: Math.max(displayStats.good, 0.01) },
                    { name: 'Bad Welds',  value: displayStats.bad },
                  ]}
                  cx="50%" cy="50%" innerRadius={42} outerRadius={70}
                  dataKey="value" paddingAngle={4}
                >
                  <Cell fill="#16A34A" />
                  <Cell fill="#DC2626" />
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                <div style={{ width: 14, height: 14, borderRadius: 3, background: '#16A34A' }} />
                <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--good)' }}>
                  Good Welds: {displayStats.good}
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
                <div style={{ width: 14, height: 14, borderRadius: 3, background: '#DC2626' }} />
                <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--bad)' }}>
                  Bad Welds: {displayStats.bad}
                </span>
              </div>
              <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 6 }}>
                Fail rate: <strong style={{ color: 'var(--bad)' }}>
                  {displayStats.total ? ((displayStats.bad / displayStats.total) * 100).toFixed(1) : 0}%
                </strong>
              </div>
              <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                Avg error: <strong style={{ color: 'var(--warn)' }}>
                  {formatPct(displayStats.avgError)}
                </strong>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Blue Error Line Tracker ── */}
      <div className="card card-p" style={{ marginBottom: 20 }}>
        <SectionHeading
          title="Blue Error Line Tracker"
          subtitle="Mismatch error % across all inspections — the blue measurement line from defect analysis"
          action={<Badge variant="info">Live</Badge>}
        />
        <ResponsiveContainer width="100%" height={220}>
          <AreaChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="gradBlueErr" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%"  stopColor="#2563EB" stopOpacity={0.28} />
                <stop offset="95%" stopColor="#2563EB" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
            <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
            <YAxis tick={{ fontSize: 11, fill: 'var(--text-muted)' }} unit="%" domain={[0, 30]} />
            <Tooltip content={<CustomTooltip />} />
            <Area type="monotone" dataKey="error" name="Error %"
              stroke="#2563EB" strokeWidth={3} fill="url(#gradBlueErr)"
              dot={{ fill: '#2563EB', r: 5, strokeWidth: 2, stroke: '#fff' }}
              activeDot={{ r: 7 }} />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* ── Quality Score bar ── */}
      <div className="card card-p">
        <SectionHeading
          title="Quality Score per Inspection"
          subtitle="Weld quality % — bars below 90% indicate defective welds requiring rework"
        />
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
            <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
            <YAxis tick={{ fontSize: 11, fill: 'var(--text-muted)' }} unit="%" domain={[60, 100]} />
            <Tooltip content={<CustomTooltip />} />
            <Bar dataKey="quality" name="Quality %" radius={[5, 5, 0, 0]}
              label={{ position: 'top', fontSize: 9, fill: 'var(--text-muted)', formatter: (v) => `${v.toFixed(1)}%` }}
            >
              {chartData.map((entry, i) => (
                <Cell
                  key={i}
                  fill={entry.quality >= 90 ? '#16A34A' : entry.quality >= 80 ? '#D97706' : '#DC2626'}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
        {/* Legend */}
        <div style={{ display: 'flex', gap: 20, marginTop: 12, flexWrap: 'wrap' }}>
          {[
            ['≥ 90%', '#16A34A', 'Acceptable'],
            ['80–90%', '#D97706', 'Marginal'],
            ['< 80%', '#DC2626', 'Defective'],
          ].map(([range, color, label]) => (
            <div key={range} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <div style={{ width: 12, height: 12, borderRadius: 3, background: color }} />
              <span style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 500 }}>
                <strong style={{ color }}>{range}</strong> — {label}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
