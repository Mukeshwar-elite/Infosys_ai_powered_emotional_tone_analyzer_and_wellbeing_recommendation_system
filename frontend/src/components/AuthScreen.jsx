import React, { useState } from 'react';
import {
  Activity, ArrowRight, Brain, CheckCircle2, KeyRound,
  Lock, ShieldCheck, Sparkles, UserRound, ArrowLeft
} from 'lucide-react';
import { api } from '../api';

export function AuthScreen({ onAuth, authMode, setAuthMode }) {
  const [form, setForm] = useState({
    name: '',
    username: '',
    email: '',
    password: ''
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const isAdminMode = authMode === 'admin_login';
  const isSignup = authMode === 'signup';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);

    try {
      let endpoint = '/auth/login';
      if (isAdminMode) {
        endpoint = '/admin/login';
      } else if (isSignup) {
        endpoint = '/auth/register';
      }

      const payload = isAdminMode
        ? { email: form.email, password: form.password }
        : isSignup
        ? { name: form.name, username: form.username || form.email.split('@')[0], email: form.email, password: form.password }
        : { email: form.email, password: form.password };

      const res = await api.post(endpoint, payload);
      onAuth(res.data);
    } catch (err) {
      const detail = err.response?.data?.detail;
      if (detail) {
        setError(detail);
      } else if (isAdminMode) {
        setError('Access denied. Administrator privileges are required.');
      } else {
        setError('Unable to connect to MoodMentor API. Please verify the backend is running.');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={`auth-layout ${isAdminMode ? 'admin-theme' : ''}`}>
      {/* Left Visual Hero */}
      <section className="auth-visual">
        <div className="auth-brand">
          <div className="brand-icon">
            <Brain size={22} />
          </div>
          <b>MoodMentor</b>
          {isAdminMode && <span className="admin-badge-pill">ADMIN CONSOLE</span>}
        </div>

        <div className="auth-copy">
          <div className="eyebrow light">
            <Sparkles size={14} />
            {isAdminMode ? 'ENTERPRISE GOVERNANCE & TELEMETRY' : 'EMPLOYEE WELLBEING, REIMAGINED'}
          </div>

          <h1>
            {isAdminMode ? (
              <>Administrative Governance.<br /><em>System Intelligence.</em></>
            ) : (
              <>Understand the tone.<br /><em>Support your wellbeing.</em></>
            )}
          </h1>

          <p>
            {isAdminMode ? (
              'Monitor platform-wide emotional dynamics, inspect real DistilBERT multi-label evaluation metrics, oversee user permissions, and ensure security compliance.'
            ) : (
              'A thoughtful space to reflect on written communication, notice emotional patterns, and build healthier work habits.'
            )}
          </p>

          <div className="auth-feature">
            <div>
              <Activity size={18} />
              <span>
                <b>{isAdminMode ? 'Platform Analytics' : 'Personal Insights'}</b>
                <small>{isAdminMode ? 'Real-time telemetry' : 'Your trends over time'}</small>
              </span>
            </div>
            <div>
              <ShieldCheck size={18} />
              <span>
                <b>{isAdminMode ? 'Role-Based Access' : 'Private by Design'}</b>
                <small>{isAdminMode ? 'Cryptographic JWT & RBAC' : 'Your history is private'}</small>
              </span>
            </div>
          </div>

          <div className="landing-details">
            <div className="landing-detail">
              <span className="landing-number">01</span>
              <div>
                <b>{isAdminMode ? 'User Account Governance' : 'Understand Written Tone'}</b>
                <p>{isAdminMode ? 'Activate or deactivate accounts, review last login timestamps, and track registered employees.' : 'Analyze text to estimate signals across joy, sadness, anger, fear, surprise, love, neutral, and disgust.'}</p>
              </div>
            </div>
            <div className="landing-detail">
              <span className="landing-number">02</span>
              <div>
                <b>{isAdminMode ? 'Model Verification' : 'Tailored Suggestions'}</b>
                <p>{isAdminMode ? 'Inspect held-out GoEmotions test accuracy (54.6%), macro F1, and per-class confusion matrices.' : 'Receive randomized evidence-based suggestions and record qualitative feedback.'}</p>
              </div>
            </div>
            <div className="landing-detail">
              <span className="landing-number">03</span>
              <div>
                <b>{isAdminMode ? 'Recommendation Analytics' : 'Track Patterns'}</b>
                <p>{isAdminMode ? 'Observe acceptance and rejection rates across emotion categories and monitor feedback comments.' : 'Explore 7-day daily line trends, 30-day monthly area charts, and export data.'}</p>
              </div>
            </div>
            <div className="landing-detail">
              <span className="landing-number">04</span>
              <div>
                <b>{isAdminMode ? 'Security & Audit Trails' : 'Download Reports'}</b>
                <p>{isAdminMode ? 'Track immutable audit events with actor details, timestamps, and client IP addresses.' : 'Generate styled PDF summary reports for your private reflection records.'}</p>
              </div>
            </div>
          </div>

          <div className="landing-disclaimer">
            <b>{isAdminMode ? 'Enterprise security policy:' : 'Designed for reflection, not diagnosis.'}</b>{' '}
            {isAdminMode
              ? 'All administrative actions are monitored and recorded to compliance audit tables.'
              : 'Text-based emotion predictions are statistical estimates and should not be used as clinical assessments.'}
          </div>
        </div>

        <div className="visual-orb orb-one" />
        <div className="visual-orb orb-two" />
        <div className="auth-visual-foot">
          {isAdminMode ? 'MoodMentor Enterprise Management · Authorized Personnel Only' : 'AI-assisted reflection · Human judgement always matters'}
        </div>
      </section>

      {/* Right Login / Register Panel */}
      <section className="auth-panel">
        <div className="auth-form-wrap">
          <div className="mobile-auth-brand">
            <div className="brand-icon">
              <Brain size={20} />
            </div>
            <b>MoodMentor</b>
          </div>

          {isAdminMode ? (
            <div className="admin-login-header">
              <div className="admin-icon-circle">
                <ShieldCheck size={26} />
              </div>
              <div className="eyebrow" style={{ color: '#6879ED' }}>ADMINISTRATOR ACCESS</div>
              <h2>Sign in to Admin Portal</h2>
              <p className="muted">Restricted console for platform administrators and system operators.</p>
            </div>
          ) : (
            <>
              <div className="eyebrow">WELCOME TO MOODMENTOR</div>
              <h2>{isSignup ? 'Create your account' : 'Good to see you again'}</h2>
              <p className="muted">
                {isSignup ? 'Start your private wellbeing reflection space.' : 'Sign in to continue to your personal workspace.'}
              </p>
            </>
          )}

          <form onSubmit={handleSubmit}>
            {isSignup && (
              <>
                <label>
                  Full name
                  <input
                    required
                    value={form.name}
                    onChange={e => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g. Jane Doe"
                  />
                </label>
                <label>
                  Username
                  <input
                    required
                    value={form.username}
                    onChange={e => setForm({ ...form, username: e.target.value })}
                    placeholder="e.g. janedoe"
                  />
                </label>
              </>
            )}

            <label>
              Email address
              <input
                required
                type="email"
                value={form.email}
                onChange={e => setForm({ ...form, email: e.target.value })}
                placeholder={isAdminMode ? 'admin@gmail.com' : 'you@company.com'}
              />
            </label>

            <label>
              Password
              <input
                required
                minLength={8}
                type="password"
                value={form.password}
                onChange={e => setForm({ ...form, password: e.target.value })}
                placeholder="At least 8 characters"
              />
            </label>

            {error && <div className="error-box">{error}</div>}

            <button type="submit" className="btn-primary full" disabled={busy}>
              {busy
                ? 'Validating credentials...'
                : isAdminMode
                ? 'Sign in as Administrator'
                : isSignup
                ? 'Create Employee Account'
                : 'Sign In to Workspace'}{' '}
              <ArrowRight size={17} />
            </button>
          </form>

          {/* Navigation Mode Switchers */}
          {isAdminMode ? (
            <div className="auth-switch">
              <button
                type="button"
                className="switch-back-btn"
                onClick={() => {
                  setError('');
                  setAuthMode('login');
                }}
              >
                <ArrowLeft size={14} /> Return to Employee Sign In
              </button>
            </div>
          ) : (
            <>
              <div className="auth-switch">
                {isSignup ? 'Already have an account?' : "Don't have an account?"}{' '}
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setAuthMode(isSignup ? 'login' : 'signup');
                  }}
                >
                  {isSignup ? 'Sign in' : 'Sign up'}
                </button>
              </div>

              <div className="admin-portal-entry">
                <button
                  type="button"
                  className="btn-admin-link"
                  onClick={() => {
                    setError('');
                    setAuthMode('admin_login');
                  }}
                >
                  <ShieldCheck size={14} /> Administrator Portal Sign In
                </button>
              </div>
            </>
          )}

          <div className="auth-legal">
            <ShieldCheck size={14} />
            {isAdminMode
              ? 'Protected by multi-factor cryptographic role access controls.'
              : 'Your personal reflection data is completely private to your account.'}
          </div>
        </div>
      </section>
    </div>
  );
}
