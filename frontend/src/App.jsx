import React, { useState, useEffect } from 'react';
import {
  Activity, ArrowRight, BarChart3, Brain, ChartNoAxesCombined,
  CheckCircle2, ChevronDown, Download, FileText, HeartHandshake,
  Home, LogOut, Menu, MessageSquareText, Search, Server,
  ShieldCheck, Sparkles, ThumbsUp, TrendingUp, UserRound,
  Users, KeyRound
} from 'lucide-react';
import { api } from './api';
import { AuthScreen } from './components/AuthScreen';
import { ModelPerformanceView } from './components/Common';
import {
  UserDashboard, UserAnalyzer, UserJournals,
  UserTrends, UserRecommendations, UserFeedback,
  UserReports, UserProfile
} from './components/UserViews';
import {
  AdminOverview, AdminUserManagement, AdminEmotions,
  AdminRecommendations, AdminFeedback, AdminAuditTrails,
  AdminReports, AdminApiPerformance
} from './components/AdminViews';

export default function App() {
  const [user, setUser] = useState(null);
  const [page, setPage] = useState('dashboard');
  const [authMode, setAuthMode] = useState('login');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [initializing, setInitializing] = useState(true);

  // Authenticate from stored token on mount
  useEffect(() => {
    const token = localStorage.getItem('mm_token');
    if (token) {
      api.get('/auth/me')
        .then(res => {
          setUser(res.data);
          if (res.data.role === 'admin') {
            setPage('admin_overview');
          } else {
            setPage('dashboard');
          }
        })
        .catch(() => {
          localStorage.removeItem('mm_token');
          setUser(null);
        })
        .finally(() => setInitializing(false));
    } else {
      setInitializing(false);
    }
  }, []);

  const handleAuth = (authData) => {
    localStorage.setItem('mm_token', authData.access_token);
    setUser(authData.user);
    if (authData.user.role === 'admin') {
      setPage('admin_overview');
    } else {
      setPage('dashboard');
    }
  };

  const logout = () => {
    localStorage.removeItem('mm_token');
    setUser(null);
    setAuthMode('login');
    setPage('dashboard');
  };

  if (initializing) {
    return (
      <div className="init-screen">
        <div className="brand-icon pulse">
          <Brain size={30} />
        </div>
        <p>Initializing MoodMentor Intelligence Platform...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <AuthScreen
        onAuth={handleAuth}
        authMode={authMode}
        setAuthMode={setAuthMode}
      />
    );
  }

  const isAdmin = user.role === 'admin';

  // Navigation Items Definitions
  const userNav = [
    ['dashboard', 'Overview', Home],
    ['analyzer', 'Emotion Analyzer', MessageSquareText],
    ['history', 'Journal History', FileText],
    ['trends', 'Emotion Trends', TrendingUp],
    ['recommendations', 'Recommendations', Activity],
    ['feedback', 'Feedback Summary', ThumbsUp],
    ['evaluation', 'Model Benchmarks', ChartNoAxesCombined],
    ['reports', 'Wellbeing Reports', Download],
    ['profile', 'Profile & Settings', UserRound],
  ];

  const adminNav = [
    ['admin_overview', 'Admin Overview', Home],
    ['admin_users', 'User Management', Users],
    ['admin_emotions', 'Global Emotion Analytics', BarChart3],
    ['admin_model', 'Model Performance', ChartNoAxesCombined],
    ['admin_recs', 'Recommendation Analytics', Activity],
    ['admin_feedback', 'Feedback Management', ThumbsUp],
    ['admin_audit', 'Security Audit Trails', ShieldCheck],
    ['admin_reports', 'Reports Repository', FileText],
    ['admin_api', 'API Performance', Server],
  ];

  const navItems = isAdmin ? adminNav : userNav;

  const pageTitles = {
    dashboard: 'Overview',
    analyzer: 'Emotion Analyzer',
    history: 'Journal History',
    trends: 'Emotion Trends',
    recommendations: 'Recommendations',
    feedback: 'Feedback Summary',
    evaluation: 'Model Benchmarks',
    reports: 'Wellbeing Reports',
    profile: 'Profile & Settings',
    admin_overview: 'Administrator Overview',
    admin_users: 'User Management',
    admin_emotions: 'Global Emotion Analytics',
    admin_model: 'Model Performance & Specs',
    admin_recs: 'Recommendation Analytics',
    admin_feedback: 'Feedback Management',
    admin_audit: 'Security Audit Trails',
    admin_reports: 'Reports Repository',
    admin_api: 'API Telemetry & Performance'
  };

  return (
    <div className={`app-shell ${isAdmin ? 'admin-theme' : ''}`}>
      {/* Sidebar */}
      <aside className={`sidebar ${mobileOpen ? 'open' : ''}`}>
        <div className="brand">
          <div className="brand-icon">
            <Brain size={22} />
          </div>
          <div>
            <b>MoodMentor</b>
            <span>{isAdmin ? 'ADMIN CONSOLE' : 'WELLBEING INTELLIGENCE'}</span>
          </div>
        </div>

        <div className="workspace-label">
          {isAdmin ? 'ENTERPRISE GOVERNANCE' : 'WORKSPACE'}
        </div>

        <nav>
          {navItems.map(([id, title, Icon]) => (
            <button
              key={id}
              className={`nav-item ${page === id ? 'active' : ''}`}
              onClick={() => {
                setPage(id);
                setMobileOpen(false);
              }}
            >
              <Icon size={18} />
              <span>{title}</span>
              {page === id && <i />}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          {isAdmin ? (
            <div className="privacy-note admin-security-note">
              <ShieldCheck size={18} />
              <div>
                <b>Enterprise Audit Active</b>
                <span>Role-based access enforced. All admin activity is logged.</span>
              </div>
            </div>
          ) : (
            <div className="privacy-note">
              <ShieldCheck size={17} />
              <div>
                <b>Your space, your data</b>
                <span>Your reflection logs are completely private to your account.</span>
              </div>
            </div>
          )}

          <button className="nav-item signout-btn" onClick={logout}>
            <LogOut size={18} />
            <span>Sign out</span>
          </button>

          <div className="profile-mini">
            <div className="avatar">
              {(user.full_name || user.name || 'U')[0]?.toUpperCase()}
            </div>
            <div>
              <b>{user.full_name || user.name}</b>
              <span>{isAdmin ? 'System Administrator' : 'Employee Account'}</span>
            </div>
            {isAdmin ? (
              <span className="admin-status-dot" title="Administrator Role" />
            ) : (
              <ChevronDown size={15} />
            )}
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="main-area">
        {/* Top Header */}
        <header className="topbar">
          <button
            className="mobile-menu"
            onClick={() => setMobileOpen(!mobileOpen)}
          >
            <Menu size={20} />
          </button>

          <div className="breadcrumb">
            <span>{isAdmin ? 'Admin Console' : 'Workspace'}</span>
            <span>/</span>
            <b>{pageTitles[page] || page}</b>
          </div>

          <div className="top-right">
            {isAdmin ? (
              <span className="status-pill admin-pill">
                <i /> Administrator Active
              </span>
            ) : (
              <span className="status-pill">
                <i /> AI engine workspace
              </span>
            )}
            <button
              type="button"
              className="btn-topbar-signout"
              onClick={logout}
              title="Sign Out of MoodMentor"
            >
              <LogOut size={15} />
              <span>Sign out</span>
            </button>
            <div className="top-avatar">
              {(user.full_name || user.name || 'U')[0]?.toUpperCase()}
            </div>
          </div>
        </header>

        {/* Dynamic Pages */}
        <div className="page-wrap">
          {/* User Pages */}
          {!isAdmin && (
            <>
              {page === 'dashboard' && <UserDashboard user={user} setPage={setPage} />}
              {page === 'analyzer' && <UserAnalyzer />}
              {page === 'history' && <UserJournals />}
              {page === 'trends' && <UserTrends />}
              {page === 'recommendations' && <UserRecommendations />}
              {page === 'feedback' && <UserFeedback />}
              {page === 'evaluation' && <ModelPerformanceView isAdmin={false} />}
              {page === 'reports' && <UserReports />}
              {page === 'profile' && <UserProfile user={user} onUserUpdated={setUser} />}
            </>
          )}

          {/* Administrator Pages */}
          {isAdmin && (
            <>
              {page === 'admin_overview' && <AdminOverview admin={user} setPage={setPage} onLogout={logout} />}
              {page === 'admin_users' && <AdminUserManagement />}
              {page === 'admin_emotions' && <AdminEmotions />}
              {page === 'admin_model' && <ModelPerformanceView isAdmin={true} />}
              {page === 'admin_recs' && <AdminRecommendations />}
              {page === 'admin_feedback' && <AdminFeedback />}
              {page === 'admin_audit' && <AdminAuditTrails />}
              {page === 'admin_reports' && <AdminReports />}
              {page === 'admin_api' && <AdminApiPerformance />}
            </>
          )}
        </div>

        <footer className="footer">
          MoodMentor · AI-Powered Emotional Tone Analyzer and Well-Being Recommendation System.
        </footer>
      </main>
    </div>
  );
}
