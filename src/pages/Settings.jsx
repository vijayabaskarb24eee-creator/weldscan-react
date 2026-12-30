// ============================================================
// Settings.jsx — System configuration page (store-connected)
// ============================================================
import { useState } from 'react';
import { Settings as SettingsIcon, Save, RotateCcw, CheckCircle2 } from 'lucide-react';
import { Button, SectionHeading } from '../components/UI';
import { useInspectionStore } from '../store/inspectionStore';

function SettingRow({ label, desc, children }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', padding: '14px 0', borderBottom: '1px solid var(--border)', gap: 20, flexWrap: 'wrap' }}>
      <div style={{ flex: 1, minWidth: 180 }}>
        <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 3 }}>{label}</div>
        {desc && <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{desc}</div>}
      </div>
      <div style={{ flexShrink: 0 }}>{children}</div>
    </div>
  );
}

function Toggle({ checked, onChange, label }) {
  return (
    <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }} aria-label={label}>
      <div
        role="switch"
        aria-checked={checked}
        tabIndex={0}
        onKeyDown={(e) => e.key === ' ' && onChange(!checked)}
        onClick={() => onChange(!checked)}
        style={{
          width: 44, height: 24, borderRadius: 12,
          background: checked ? 'var(--primary)' : 'var(--border-strong)',
          position: 'relative', cursor: 'pointer',
          transition: 'background 0.2s',
        }}
      >
        <div style={{
          width: 18, height: 18, borderRadius: '50%', background: 'white',
          position: 'absolute', top: 3, left: checked ? 23 : 3,
          transition: 'left 0.2s',
          boxShadow: '0 1px 4px rgba(0,0,0,0.2)',
        }} />
      </div>
      <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-secondary)' }}>
        {checked ? 'Enabled' : 'Disabled'}
      </span>
    </label>
  );
}

export default function Settings() {
  const { settings, updateSettings, resetSettings } = useInspectionStore();
  const [saved, setSaved] = useState(false);

  const update = (key, val) => updateSettings({ [key]: val });

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const handleReset = () => {
    if (window.confirm('Reset all settings to defaults?')) {
      resetSettings();
    }
  };

  return (
    <div className="page fade-in">
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 className="page-title">Settings</h1>
          <p className="page-subtitle">System configuration and preferences</p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <Button variant="secondary" onClick={handleReset}>
            <RotateCcw size={14} /> Reset
          </Button>
          <Button onClick={handleSave}>
            {saved ? <><CheckCircle2 size={14} /> Saved!</> : <><Save size={14} /> Save Settings</>}
          </Button>
        </div>
      </div>

      <div style={{ maxWidth: 760, display: 'flex', flexDirection: 'column', gap: 20 }}>

        {/* AI Inspection */}
        <div className="card card-p">
          <SectionHeading title="AI Inspection" subtitle="Configure AI model thresholds and behavior" />

          <SettingRow label="Mock AI Mode" desc="Use simulated AI responses instead of the real backend (VITE_USE_MOCK_AI)">
            <Toggle checked={settings.useMock} onChange={(v) => update('useMock', v)} label="Mock AI Mode" />
          </SettingRow>

          <SettingRow
            label="Confidence Threshold"
            desc={`Minimum AI confidence to accept a result (current: ${settings.confidenceThreshold}%)`}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <input
                type="range" min={50} max={99} step={1}
                value={settings.confidenceThreshold}
                onChange={(e) => update('confidenceThreshold', Number(e.target.value))}
                style={{ width: 130 }}
                aria-label="Confidence threshold"
              />
              <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--primary)', width: 36, textAlign: 'right' }}>
                {settings.confidenceThreshold}%
              </span>
            </div>
          </SettingRow>

          <SettingRow
            label="Defect Threshold"
            desc={`Max defect area % — above this → BAD WELD (current: ${settings.defectThreshold}%)`}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <input
                type="range" min={1} max={30} step={0.5}
                value={settings.defectThreshold}
                onChange={(e) => update('defectThreshold', Number(e.target.value))}
                style={{ width: 130 }}
                aria-label="Defect threshold"
              />
              <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--bad)', width: 36, textAlign: 'right' }}>
                {settings.defectThreshold}%
              </span>
            </div>
          </SettingRow>

          <SettingRow
            label="Quality Threshold"
            desc={`Min quality % to classify as GOOD WELD (current: ${settings.qualityThreshold}%)`}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <input
                type="range" min={50} max={99} step={1}
                value={settings.qualityThreshold}
                onChange={(e) => update('qualityThreshold', Number(e.target.value))}
                style={{ width: 130 }}
                aria-label="Quality threshold"
              />
              <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--good)', width: 36, textAlign: 'right' }}>
                {settings.qualityThreshold}%
              </span>
            </div>
          </SettingRow>

          {/* Live threshold preview */}
          <div style={{
            marginTop: 8, padding: '12px 14px',
            background: 'var(--primary-pale)', borderRadius: 'var(--radius-md)',
            border: '1px solid var(--primary-light)',
            fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.8,
          }}>
            <strong style={{ color: 'var(--primary)' }}>📐 Classification Rules (live preview):</strong><br />
            • <strong>GOOD WELD</strong>: quality ≥ <strong>{settings.qualityThreshold}%</strong> AND error ≤ <strong>{settings.defectThreshold}%</strong><br />
            • <strong>BAD WELD</strong>: quality &lt; {settings.qualityThreshold}% OR error &gt; {settings.defectThreshold}%<br />
            • <strong>NOT A WELD</strong>: image doesn't contain a recognizable weld joint
          </div>
        </div>

        {/* API */}
        <div className="card card-p">
          <SectionHeading title="API Configuration" subtitle="Backend connection settings" />
          <SettingRow label="Backend API URL" desc="Base URL for the AI inspection REST API">
            <input
              className="form-input"
              style={{ width: 280 }}
              value={settings.apiUrl}
              onChange={(e) => update('apiUrl', e.target.value)}
              placeholder="http://localhost:8000"
              aria-label="Backend API URL"
            />
          </SettingRow>
        </div>

        {/* Camera */}
        <div className="card card-p">
          <SectionHeading title="Camera" subtitle="Webcam inspection settings" />
          <SettingRow label="Camera Resolution" desc="Preferred resolution for webcam capture">
            <select
              className="form-select"
              style={{ width: 160 }}
              value={settings.cameraResolution}
              onChange={(e) => update('cameraResolution', e.target.value)}
              aria-label="Camera resolution"
            >
              <option value="640x480">640 × 480 (SD)</option>
              <option value="1280x720">1280 × 720 (HD)</option>
              <option value="1920x1080">1920 × 1080 (Full HD)</option>
            </select>
          </SettingRow>
        </div>

        {/* Inspection */}
        <div className="card card-p">
          <SectionHeading title="Inspection" subtitle="Data handling and storage preferences" />
          <SettingRow label="Auto-Save History" desc="Automatically save each inspection to history">
            <Toggle checked={settings.autoSaveHistory} onChange={(v) => update('autoSaveHistory', v)} label="Auto-Save History" />
          </SettingRow>
          <SettingRow label="Maximum Image Size" desc={`Reject images larger than ${settings.maxImageSize} MB`}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <input
                type="range" min={1} max={50} step={1}
                value={settings.maxImageSize}
                onChange={(e) => update('maxImageSize', Number(e.target.value))}
                style={{ width: 120 }}
                aria-label="Maximum image size"
              />
              <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--primary)', width: 40, textAlign: 'right' }}>
                {settings.maxImageSize} MB
              </span>
            </div>
          </SettingRow>
        </div>

        {/* Appearance */}
        <div className="card card-p">
          <SectionHeading title="Appearance" subtitle="UI theme and display preferences" />
          <SettingRow label="Theme" desc="Application color theme">
            <div style={{ display: 'flex', gap: 10 }}>
              <div style={{
                width: 48, height: 28, borderRadius: 8,
                background: 'white',
                border: '2.5px solid var(--primary)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                cursor: 'default',
                boxShadow: '0 0 0 3px var(--primary-light)',
              }}>
                <CheckCircle2 size={14} color="var(--primary)" />
              </div>
              <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)', alignSelf: 'center' }}>
                White Theme (Professional)
              </span>
            </div>
          </SettingRow>
        </div>

        {/* About */}
        <div className="card card-p" style={{ background: 'var(--primary-pale)', border: '1px solid var(--primary-light)' }}>
          <SectionHeading title="About WeldScan AI" />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px 24px' }}>
            {[
              ['Version', '2.0.0'],
              ['Mode', import.meta.env.VITE_USE_MOCK_AI === 'true' ? 'Mock AI' : 'Live Backend'],
              ['Framework', 'React 19 + Vite 8'],
              ['State', 'Zustand (Persisted)'],
              ['Charts', 'Recharts'],
              ['Icons', 'Lucide React'],
            ].map(([lbl, val]) => (
              <div key={lbl}>
                <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 2 }}>{lbl}</div>
                <div style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--primary)' }}>{val}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
