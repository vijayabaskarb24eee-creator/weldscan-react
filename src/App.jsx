// ============================================================
// App.jsx — Application root with routing and layout
// ============================================================
import { useState } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import './index.css';

import Sidebar    from './components/Sidebar';
import Header     from './components/Header';

import Dashboard        from './pages/Dashboard';
import UploadImage      from './pages/UploadImage';
import InspectionResult from './pages/InspectionResult';
import Graphs           from './pages/Graphs';
import Calculations     from './pages/Calculations';
import WebcamInspection from './pages/WebcamInspection';
import History          from './pages/History';
import Settings         from './pages/Settings';

export default function App() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <BrowserRouter>
      <div className="app-layout">

        {/* Sidebar */}
        <Sidebar
          collapsed={collapsed}
          setCollapsed={setCollapsed}
          mobileOpen={mobileOpen}
          setMobileOpen={setMobileOpen}
        />

        {/* Main content area */}
        <div className={`main-content${collapsed ? ' sidebar-collapsed' : ''}`}>
          <Header onMenuClick={() => setMobileOpen(true)} />

          <main role="main" aria-label="Main content">
            <Routes>
              <Route path="/"        element={<Dashboard />} />
              <Route path="/upload"  element={<UploadImage />} />
              <Route path="/result"  element={<InspectionResult />} />
              <Route path="/graphs"  element={<Graphs />} />
              <Route path="/calc"    element={<Calculations />} />
              <Route path="/webcam"  element={<WebcamInspection />} />
              <Route path="/history" element={<History />} />
              <Route path="/settings" element={<Settings />} />

              {/* 404 fallback */}
              <Route path="*" element={
                <div className="page fade-in" style={{ textAlign: 'center', paddingTop: 80 }}>
                  <div style={{ fontSize: 72, fontWeight: 900, color: 'var(--border-strong)', lineHeight: 1 }}>404</div>
                  <div style={{ fontSize: 20, fontWeight: 700, color: 'var(--text-primary)', marginTop: 12 }}>Page Not Found</div>
                  <p style={{ color: 'var(--text-muted)', marginTop: 8, marginBottom: 24 }}>
                    The page you're looking for doesn't exist.
                  </p>
                  <a href="/" className="btn btn-primary">← Go to Dashboard</a>
                </div>
              } />
            </Routes>
          </main>
        </div>
      </div>
    </BrowserRouter>
  );
}
