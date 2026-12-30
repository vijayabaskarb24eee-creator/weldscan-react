// ============================================================
// Header.jsx — Top application header
// ============================================================
import { useLocation } from 'react-router-dom';
import { Menu, Bell, Wifi } from 'lucide-react';
import { useInspectionStore } from '../store/inspectionStore';
import { formatDateTime } from '../utils/formatters';

const PAGE_TITLES = {
  '/':         { title: 'Dashboard', subtitle: 'AI Weld Inspection Overview' },
  '/upload':   { title: 'Upload Image', subtitle: 'Dataset Image Inspection' },
  '/webcam':   { title: 'Webcam Inspection', subtitle: 'Live Camera Analysis' },
  '/result':   { title: 'Inspection Result', subtitle: 'AI Analysis Output' },
  '/graphs':   { title: 'Analytics & Graphs', subtitle: 'Inspection Trends' },
  '/calc':     { title: 'Calculations', subtitle: 'Weld Quality Metrics' },
  '/history':  { title: 'Inspection History', subtitle: 'All Past Inspections' },
  '/settings': { title: 'Settings', subtitle: 'System Configuration' },
};

export default function Header({ onMenuClick }) {
  const location = useLocation();
  const meta = PAGE_TITLES[location.pathname] || { title: 'WeldScan AI', subtitle: '' };
  const { current } = useInspectionStore();
  const useMock = import.meta.env.VITE_USE_MOCK_AI === 'true';

  return (
    <header className="header" role="banner">
      <div className="header-left">
        <button
          className="mobile-menu-btn"
          onClick={onMenuClick}
          aria-label="Open navigation menu"
        >
          <Menu size={20} />
        </button>
        <div>
          <div className="header-title">{meta.title}</div>
          {meta.subtitle && <div className="header-subtitle">{meta.subtitle}</div>}
        </div>
      </div>

      <div className="header-right">
        {useMock && (
          <span
            className="badge badge-warn"
            title="Mock AI mode — set VITE_USE_MOCK_AI=false for real backend"
          >
            MOCK MODE
          </span>
        )}

        {current.timestamp && (
          <span style={{ fontSize: 11.5, color: 'var(--text-muted)', display: 'none', whiteSpace: 'nowrap' }}
            className="header-last-insp">
            Last: {formatDateTime(current.timestamp)}
          </span>
        )}

        <div className="header-badge">
          <span className="dot" />
          System Online
        </div>
      </div>
    </header>
  );
}
