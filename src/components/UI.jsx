// ============================================================
// UI.jsx — Reusable UI primitives
// ============================================================

// ---- Card ----
export function Card({ children, className = '', style = {}, hover = false }) {
  return (
    <div
      className={`card card-p ${className}`}
      style={style}
    >
      {children}
    </div>
  );
}

// ---- StatCard ----
export function StatCard({ label, value, sub, icon, iconBg, iconColor }) {
  return (
    <div className="stat-card fade-in">
      <div className="stat-icon" style={{ background: iconBg || 'var(--primary-light)' }}>
        {icon && <span style={{ color: iconColor || 'var(--primary)' }}>{icon}</span>}
      </div>
      <div>
        <div className="stat-label">{label}</div>
        <div className="stat-value">{value ?? '—'}</div>
        {sub && <div className="stat-sub">{sub}</div>}
      </div>
    </div>
  );
}

// ---- Badge ----
export function Badge({ children, variant = 'muted' }) {
  return <span className={`badge badge-${variant}`}>{children}</span>;
}

// ---- Button ----
export function Button({ children, variant = 'primary', size = '', className = '', ...props }) {
  const sizeClass = size ? `btn-${size}` : '';
  return (
    <button className={`btn btn-${variant} ${sizeClass} ${className}`} {...props}>
      {children}
    </button>
  );
}

// ---- ProgressBar ----
export function ProgressBar({ value, max = 100, color }) {
  const pct = Math.min(100, Math.max(0, (value / max) * 100));
  return (
    <div className="progress-bar-track">
      <div
        className="progress-bar-fill"
        style={{ width: `${pct}%`, background: color || 'var(--primary)' }}
      />
    </div>
  );
}

// ---- CircularProgress ----
export function CircularProgress({ value, max = 100, size = 110, strokeWidth = 9, color, label, sublabel }) {
  const r = (size - strokeWidth) / 2;
  const circ = 2 * Math.PI * r;
  const pct = Math.min(100, Math.max(0, (value / max) * 100));
  const dash = (pct / 100) * circ;

  return (
    <div className="circular-progress" style={{ width: size, height: size }}>
      <svg width={size} height={size}>
        <circle
          cx={size / 2} cy={size / 2} r={r}
          fill="none"
          stroke="var(--border)"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2} cy={size / 2} r={r}
          fill="none"
          stroke={color || 'var(--primary)'}
          strokeWidth={strokeWidth}
          strokeDasharray={`${dash} ${circ - dash}`}
          strokeLinecap="round"
          style={{ transition: 'stroke-dasharray 0.8s cubic-bezier(0.4,0,0.2,1)' }}
        />
      </svg>
      <div className="circular-progress-label">
        <span style={{ fontSize: size > 100 ? 19 : 14, fontWeight: 800, color: color || 'var(--primary)', lineHeight: 1 }}>
          {pct.toFixed(1)}%
        </span>
        {label && <span style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 2, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' }}>{label}</span>}
        {sublabel && <span style={{ fontSize: 9, color: 'var(--text-faint)', marginTop: 1 }}>{sublabel}</span>}
      </div>
    </div>
  );
}

// ---- Spinner / Loader ----
export function Spinner({ size = 28 }) {
  return (
    <div
      style={{
        width: size, height: size,
        border: `3px solid var(--border)`,
        borderTopColor: 'var(--primary)',
        borderRadius: '50%',
        animation: 'spin 0.8s linear infinite',
        flexShrink: 0,
      }}
    />
  );
}

// ---- SectionHeading ----
export function SectionHeading({ title, subtitle, action }) {
  return (
    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 18, flexWrap: 'wrap', gap: 10 }}>
      <div>
        <h2 style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)' }}>{title}</h2>
        {subtitle && <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 2 }}>{subtitle}</p>}
      </div>
      {action && <div>{action}</div>}
    </div>
  );
}

// ---- InfoRow ----
export function InfoRow({ label, value, valueColor }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '9px 0', borderBottom: '1px solid var(--border)' }}>
      <span style={{ fontSize: 13, color: 'var(--text-muted)', fontWeight: 500 }}>{label}</span>
      <span style={{ fontSize: 13.5, fontWeight: 700, color: valueColor || 'var(--text-primary)' }}>{value ?? '—'}</span>
    </div>
  );
}

// ---- EmptyState ----
export function EmptyState({ icon, title, desc, action }) {
  return (
    <div className="empty-state">
      {icon && <div className="empty-state-icon">{icon}</div>}
      <h3>{title}</h3>
      {desc && <p>{desc}</p>}
      {action && <div style={{ marginTop: 20 }}>{action}</div>}
    </div>
  );
}
