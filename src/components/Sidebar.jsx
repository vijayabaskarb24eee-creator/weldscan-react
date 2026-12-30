// ============================================================
// Sidebar.jsx — Collapsible sidebar navigation
// ============================================================
import { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, Upload, Camera, BarChart2, Calculator,
  History, Settings, Zap, ChevronLeft, ChevronRight, X,
} from 'lucide-react';

const NAV_ITEMS = [
  { section: 'Main', items: [
    { to: '/',         icon: LayoutDashboard, label: 'Dashboard' },
  ]},
  { section: 'Inspection', items: [
    { to: '/upload',   icon: Upload,          label: 'Upload Image' },
    { to: '/webcam',   icon: Camera,          label: 'Webcam Inspection' },
    { to: '/result',   icon: Zap,             label: 'Inspection Result' },
  ]},
  { section: 'Analytics', items: [
    { to: '/graphs',   icon: BarChart2,       label: 'Graphs' },
    { to: '/calc',     icon: Calculator,      label: 'Calculations' },
    { to: '/history',  icon: History,         label: 'History' },
  ]},
  { section: 'System', items: [
    { to: '/settings', icon: Settings,        label: 'Settings' },
  ]},
];

export default function Sidebar({ collapsed, setCollapsed, mobileOpen, setMobileOpen }) {
  const location = useLocation();

  const sidebarClass = [
    'sidebar',
    collapsed ? 'collapsed' : '',
    mobileOpen ? 'mobile-open' : '',
  ].filter(Boolean).join(' ');

  return (
    <>
      {/* Mobile backdrop */}
      {mobileOpen && (
        <div className="mobile-overlay visible" onClick={() => setMobileOpen(false)} />
      )}

      <aside className={sidebarClass}>
        {/* Logo */}
        <div className="sidebar-logo">
          <div className="sidebar-logo-icon">
            <Zap size={18} color="white" strokeWidth={2.5} />
          </div>
          <div className="sidebar-logo-text">
            <h1>WeldScan AI</h1>
            <p>Quality Inspection</p>
          </div>
          {/* Mobile close */}
          <button
            className="btn btn-ghost btn-icon"
            style={{ marginLeft: 'auto', display: mobileOpen ? 'flex' : 'none' }}
            onClick={() => setMobileOpen(false)}
            aria-label="Close menu"
          >
            <X size={16} />
          </button>
        </div>

        {/* Nav */}
        <nav className="sidebar-nav" role="navigation" aria-label="Main navigation">
          {NAV_ITEMS.map((section) => (
            <div key={section.section}>
              <div className="sidebar-section-label">{section.section}</div>
              {section.items.map(({ to, icon: Icon, label }) => (
                <div key={to} className="tooltip">
                  <NavLink
                    to={to}
                    end={to === '/'}
                    className={({ isActive }) =>
                      `sidebar-item${isActive ? ' active' : ''}`
                    }
                    onClick={() => setMobileOpen(false)}
                    aria-label={label}
                  >
                    <span className="sidebar-item-icon">
                      <Icon size={17} strokeWidth={2} />
                    </span>
                    <span className="sidebar-item-label">{label}</span>
                  </NavLink>
                  {collapsed && <span className="tooltip-text">{label}</span>}
                </div>
              ))}
            </div>
          ))}
        </nav>

        {/* Collapse toggle — desktop only */}
        <button
          className="sidebar-collapse-btn"
          onClick={() => setCollapsed(!collapsed)}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          style={{ display: mobileOpen ? 'none' : undefined }}
        >
          {collapsed
            ? <ChevronRight size={18} />
            : <ChevronLeft size={18} />
          }
        </button>
      </aside>
    </>
  );
}
