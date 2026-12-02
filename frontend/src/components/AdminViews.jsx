import React, { useState, useEffect } from 'react';
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell,
  Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Legend
} from 'recharts';
import {
  Activity, AlertCircle, ArrowRight, Brain, CheckCircle2,
  Clock, Database, Download, FileText, Filter, KeyRound,
  Lock, MessageSquareText, Search, Server, ShieldCheck,
  TrendingUp, Users, XCircle, RefreshCw, LogOut
} from 'lucide-react';
import { api, pretty, palette, labels, downloadBlob, formatDate } from '../api';
import { PageHeading, StatCard, EmptyState, ModelPerformanceView } from './Common';

// -------------------------------------------------------------
// 1. ADMIN OVERVIEW (Section 6.A)
// -------------------------------------------------------------
export function AdminOverview({ admin, setPage, onLogout }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/admin/dashboard')
      .then(res => {
        setData(res.data);
        setLoading(false);
      })
      .catch(e => {
        setError(e.response?.data?.detail || 'Failed to load administrator metrics.');
        setLoading(false);
      });
  }, []);

  if (loading) {
    return (
      <div className="card loading-card">
        <Activity className="spin" size={24} />
        <p>Loading enterprise platform analytics...</p>
      </div>
    );
  }

  return (
    <>
      <PageHeading
        eyebrow="ENTERPRISE INTELLIGENCE CONSOLE"
        title="Administrator Overview"
        subtitle="Global platform KPIs, user engagement statistics, and system operational metrics."
        action={
          <div className="admin-heading-actions">
            <button
              className="btn-outline"
              onClick={onLogout}
              title="Sign Out of Admin Console and switch to User Login"
            >
              <LogOut size={15} /> Sign Out
            </button>
            <button
              className="btn-primary"
              onClick={async () => {
                try {
                  const r = await api.get('/admin/report/summary.pdf', { responseType: 'blob' });
                  downloadBlob(r.data, 'moodmentor-executive-summary.pdf');
                } catch {
                  alert('Could not download executive summary.');
                }
              }}
            >
              <Download size={16} /> Download Executive Summary PDF
            </button>
          </div>
        }
      />

      {error && <div className="error-box">{error}</div>}

      {/* Primary KPI Grid (Section 6.A) */}
      <div className="stat-grid admin-kpi-grid">
        <StatCard
          label="Total Registered Users"
          value={data?.total_users ?? 0}
          note="Registered accounts"
          icon={Users}
          tint="blue"
        />
        <StatCard
          label="Active Users"
          value={data?.active_users ?? 0}
          note="Currently permitted access"
          icon={CheckCircle2}
          tint="green"
        />
        <StatCard
          label="Inactive Users"
          value={data?.inactive_users ?? 0}
          note="Deactivated accounts"
          icon={XCircle}
          tint="peach"
        />
        <StatCard
          label="Total Journal Reflections"
          value={data?.total_journals ?? 0}
          note="Submitted journal entries"
          icon={FileText}
          tint="purple"
        />
      </div>

      <div className="stat-grid admin-kpi-grid">
        <StatCard
          label="Emotion Analyses"
          value={data?.total_analyses ?? 0}
          note="DistilBERT NLP executions"
          icon={Brain}
          tint="blue"
        />
        <StatCard
          label="Total Recommendations"
          value={data?.total_recommendations ?? 0}
          note="Wellbeing suggestions logged"
          icon={Activity}
          tint="purple"
        />
        <StatCard
          label="Feedback Accepted"
          value={data?.accepted_feedback ?? 0}
          note="Positively rated guidance"
          icon={CheckCircle2}
          tint="green"
        />
        <StatCard
          label="Feedback Rejected"
          value={data?.rejected_feedback ?? 0}
          note="Suggestions marked unhelpful"
          icon={AlertCircle}
          tint="peach"
        />
      </div>

      <div className="stat-grid admin-kpi-grid">
        <StatCard
          label="PDF Reports Generated"
          value={data?.total_reports ?? 0}
          note="User & summary exports"
          icon={Download}
          tint="blue"
        />
        <StatCard
          label="API Average Latency"
          value={`${Math.round(data?.avg_response_time_ms ?? 0)} ms`}
          note="End-to-end request latency"
          icon={Clock}
          tint="purple"
        />
        <StatCard
          label="API Requests Monitored"
          value={data?.total_api_requests ?? 0}
          note="Logged via middleware"
          icon={Server}
          tint="green"
        />
        <StatCard
          label="API Error Rate"
          value={`${(data?.api_error_rate ?? 0).toFixed(1)}%`}
          note="Non-2xx HTTP responses"
          icon={Activity}
          tint={data?.api_error_rate > 5 ? 'peach' : 'green'}
        />
      </div>

      {/* Quick Navigation Cards */}
      <div className="content-grid" style={{ marginTop: '20px' }}>
        <div className="card chart-card">
          <div className="card-heading">
            <div>
              <h3>User Directory & Access Control</h3>
              <p>Manage employee permissions and account activation</p>
            </div>
            <button className="text-button" onClick={() => setPage('admin_users')}>
              Manage users <ArrowRight size={14} />
            </button>
          </div>
          <p className="muted" style={{ margin: '10px 0 16px' }}>
            {data?.total_users || 0} registered users ({data?.active_users || 0} active, {data?.inactive_users || 0} inactive). Role-based security restricts admin features to verified staff.
          </p>
          <button className="btn-outline" onClick={() => setPage('admin_users')}>
            <Users size={15} /> Open User Management Console
          </button>
        </div>

        <div className="card chart-card">
          <div className="card-heading">
            <div>
              <h3>System Security & Audit Trails</h3>
              <p>Immutable event logging across authentication and analyses</p>
            </div>
            <button className="text-button" onClick={() => setPage('admin_audit')}>
              View audit log <ArrowRight size={14} />
            </button>
          </div>
          <p className="muted" style={{ margin: '10px 0 16px' }}>
            All user registrations, logins, status modifications, journal deletions, and recommendation feedback actions are tracked with client IP addresses.
          </p>
          <button className="btn-outline" onClick={() => setPage('admin_audit')}>
            <ShieldCheck size={15} /> Open Audit Trail Log
          </button>
        </div>
      </div>
    </>
  );
}

// -------------------------------------------------------------
// 2. USER MANAGEMENT (Section 6.B)
// -------------------------------------------------------------
export function AdminUserManagement() {
  const [users, setUsers] = useState([]);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [togglingId, setTogglingId] = useState(null);

  const fetchUsers = () => {
    setLoading(true);
    api.get('/admin/users')
      .then(res => {
        setUsers(res.data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const toggleStatus = async (user) => {
    const newStatus = !user.is_active;
    const actionLabel = newStatus ? 'activate' : 'deactivate';
    if (!window.confirm(`Are you sure you want to ${actionLabel} account @${user.username}?`)) {
      return;
    }
    setTogglingId(user.id);
    try {
      await api.patch(`/admin/users/${user.id}/status`, { is_active: newStatus });
      setUsers(users.map(u => u.id === user.id ? { ...u, is_active: newStatus } : u));
    } catch (e) {
      alert(e.response?.data?.detail || 'Failed to update user status.');
    } finally {
      setTogglingId(null);
    }
  };

  const filtered = users.filter(u => {
    const textMatch = (u.username || '').toLowerCase().includes(query.toLowerCase()) ||
      (u.email || '').toLowerCase().includes(query.toLowerCase()) ||
      (u.full_name || '').toLowerCase().includes(query.toLowerCase());
    if (!textMatch) return false;
    if (statusFilter === 'active' && !u.is_active) return false;
    if (statusFilter === 'inactive' && u.is_active) return false;
    return true;
  });

  return (
    <>
      <PageHeading
        eyebrow="ACCOUNT GOVERNANCE"
        title="User Management"
        subtitle="View registered employees, inspect reflection activity, and activate or deactivate accounts."
        action={
          <button className="btn-outline" onClick={fetchUsers}>
            <RefreshCw size={15} /> Refresh list
          </button>
        }
      />

      <div className="card history-card">
        <div className="history-toolbar">
          <div className="search-box">
            <Search size={17} />
            <input
              placeholder="Search by username, email, or name..."
              value={query}
              onChange={e => setQuery(e.target.value)}
            />
          </div>
          <div className="filter-group">
            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
              className="filter-select"
            >
              <option value="all">All statuses</option>
              <option value="active">Active only</option>
              <option value="inactive">Inactive only</option>
            </select>
            <span>{filtered.length} users</span>
          </div>
        </div>

        {loading ? (
          <div className="loading-state">
            <Activity className="spin" size={20} /> Loading user accounts...
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>User</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Registered</th>
                  <th>Last Login</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(u => (
                  <tr key={u.id}>
                    <td><code>#{u.id}</code></td>
                    <td>
                      <div>
                        <b>{u.full_name || u.name}</b>
                        <small style={{ display: 'block', color: '#9AA4B4' }}>@{u.username}</small>
                      </div>
                    </td>
                    <td>{u.email}</td>
                    <td>
                      <span className={`user-role-badge ${u.role}`}>
                        {u.role?.toUpperCase()}
                      </span>
                    </td>
                    <td>{formatDate(u.created_at)}</td>
                    <td>{u.last_login ? formatDate(u.last_login) : 'Never'}</td>
                    <td>
                      <span className={`status-badge ${u.is_active ? 'active' : 'inactive'}`}>
                        {u.is_active ? '● Active' : '○ Deactivated'}
                      </span>
                    </td>
                    <td>
                      {u.role === 'admin' ? (
                        <span className="small-muted">Protected Admin</span>
                      ) : (
                        <button
                          className={`btn-status-toggle ${u.is_active ? 'deactivate' : 'activate'}`}
                          disabled={togglingId === u.id}
                          onClick={() => toggleStatus(u)}
                        >
                          {togglingId === u.id ? 'Updating...' : u.is_active ? 'Deactivate' : 'Activate'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!filtered.length && <EmptyState text="No matching users found." />}
          </div>
        )}
      </div>
    </>
  );
}

// -------------------------------------------------------------
// 3. GLOBAL EMOTION ANALYTICS (Section 6.C)
// -------------------------------------------------------------
export function AdminEmotions() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/admin/emotions')
      .then(res => {
        setData(res.data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="card loading-card">
        <Activity className="spin" size={24} />
        <p>Aggregating global emotion intelligence...</p>
      </div>
    );
  }

  const pieData = (data?.distribution || [])
    .filter(d => d.count > 0)
    .map((d, i) => ({
      name: pretty(d.emotion),
      value: d.count,
      percentage: d.percentage,
      color: palette[labels.indexOf(d.emotion)] || palette[i % 8]
    }));

  const barData = (data?.frequency || []).map((d, i) => ({
    emotion: pretty(d.emotion),
    count: d.count,
    fill: palette[labels.indexOf(d.emotion)] || palette[i % 8]
  }));

  return (
    <>
      <PageHeading
        eyebrow="POPULATION TONE INTELLIGENCE"
        title="Global Emotion Analytics"
        subtitle="Aggregated multi-label emotion predictions across all platform users."
      />

      <div className="content-grid">
        {/* Global Emotion Donut */}
        <div className="card chart-card">
          <div className="card-heading">
            <div>
              <h3>Overall Emotion Distribution</h3>
              <p>Proportion of each emotion label detected across all user reflections</p>
            </div>
            <span className="tiny-badge">DONUT BREAKDOWN</span>
          </div>
          {pieData.length ? (
            <div className="pie-layout">
              <div className="pie-chart">
                <ResponsiveContainer width="100%" height={240}>
                  <PieChart>
                    <Pie
                      data={pieData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={65}
                      outerRadius={92}
                      paddingAngle={3}
                    >
                      {pieData.map((p, i) => (
                        <Cell key={i} fill={p.color} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value, name, props) => [`${value} instances (${props.payload.percentage}%)`, name]} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pie-center">
                  <b>{data?.total_predictions || 0}</b>
                  <span>detections</span>
                </div>
              </div>
              <div className="legend-list">
                {pieData.map(p => (
                  <div key={p.name}>
                    <i style={{ background: p.color }} />
                    <span>{p.name}</span>
                    <b>{p.value} <small>({p.percentage}%)</small></b>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <EmptyState text="No predictions logged yet." />
          )}
        </div>

        {/* Emotion Frequency Bar Chart */}
        <div className="card chart-card">
          <div className="card-heading">
            <div>
              <h3>Emotion Frequency Bar Chart</h3>
              <p>Total count of times each emotion appeared as top or secondary tone</p>
            </div>
            <span className="tiny-badge">TOTAL COUNTS</span>
          </div>
          {barData.length ? (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={barData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid stroke="#EDF0F6" vertical={false} />
                <XAxis dataKey="emotion" tick={{ fontSize: 10, fill: '#8992A5' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: '#8992A5' }} axisLine={false} tickLine={false} />
                <Tooltip />
                <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                  {barData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <EmptyState text="No emotion frequencies available." />
          )}
        </div>
      </div>

      {/* 14-Day Global Emotion Trends */}
      <div className="card chart-card" style={{ marginTop: '20px' }}>
        <div className="card-heading">
          <div>
            <h3>14-Day Population Emotion Trends</h3>
            <p>Stacked daily volume of primary emotion classifications</p>
          </div>
          <span className="tiny-badge">LAST 14 DAYS</span>
        </div>
        {data?.daily_trends?.length ? (
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={data.daily_trends} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
              <CartesianGrid stroke="#EDF0F6" vertical={false} />
              <XAxis dataKey="period" tick={{ fontSize: 10, fill: '#8992A5' }} axisLine={false} tickLine={false} />
              <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: '#8992A5' }} axisLine={false} tickLine={false} />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
              {labels.map((label, idx) => (
                <Area
                  key={label}
                  type="monotone"
                  dataKey={label}
                  name={pretty(label)}
                  stackId="1"
                  stroke={palette[idx]}
                  fill={palette[idx]}
                  fillOpacity={0.35}
                />
              ))}
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <EmptyState text="14-day trends will appear as journals are submitted." />
        )}
      </div>
    </>
  );
}

// -------------------------------------------------------------
// 4. RECOMMENDATION ANALYTICS (Section 6.E)
// -------------------------------------------------------------
export function AdminRecommendations() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/admin/recommendations')
      .then(res => {
        setData(res.data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="card loading-card">
        <Activity className="spin" size={24} />
        <p>Loading recommendation performance statistics...</p>
      </div>
    );
  }

  const categoryBreakdown = data?.category_breakdown || [];

  return (
    <>
      <PageHeading
        eyebrow="WELLBEING INTERVENTION IMPACT"
        title="Recommendation Analytics"
        subtitle="Distribution, delivery frequency, and acceptance rates for tailored wellbeing suggestions."
      />

      <div className="stat-grid">
        <StatCard
          label="Total Suggestions Given"
          value={data?.total_recommendations ?? 0}
          note="Across all reflections"
          icon={Activity}
          tint="blue"
        />
        <StatCard
          label="Overall Acceptance"
          value={`${data?.overall_acceptance_rate ?? data?.acceptance_rate ?? 0}%`}
          note="Positively accepted guidance"
          icon={CheckCircle2}
          tint="green"
        />
        <StatCard
          label="Total Accepted"
          value={data?.total_accepted ?? data?.accepted ?? 0}
          note="Marked helpful"
          icon={CheckCircle2}
          tint="purple"
        />
        <StatCard
          label="Total Rejected"
          value={data?.total_rejected ?? data?.rejected ?? 0}
          note="Marked unhelpful"
          icon={AlertCircle}
          tint="peach"
        />
      </div>

      <div className="card history-card" style={{ marginTop: '20px' }}>
        <div className="card-heading">
          <div>
            <h3>Recommendation Category Breakdown</h3>
            <p>Acceptance vs Rejection rate by emotion trigger</p>
          </div>
          <span className="tiny-badge">EFFICACY TABLE</span>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Category (Emotion)</th>
                <th>Generated Count</th>
                <th>Accepted</th>
                <th>Rejected</th>
                <th>Acceptance Rate</th>
                <th>Performance Bar</th>
              </tr>
            </thead>
            <tbody>
              {categoryBreakdown.map(cat => {
                const count = cat.count ?? 0;
                const accepted = cat.accepted ?? 0;
                const rejected = cat.rejected ?? 0;
                const rate = cat.acceptance_rate !== undefined && cat.acceptance_rate !== null ? cat.acceptance_rate : 0;
                return (
                  <tr key={cat.category}>
                    <td>
                      <span className="emotion-chip">
                        {pretty(cat.category)}
                      </span>
                    </td>
                    <td><b>{count}</b></td>
                    <td><span style={{ color: '#059669', fontWeight: 600 }}>{accepted}</span></td>
                    <td><span style={{ color: '#DC2626', fontWeight: 600 }}>{rejected}</span></td>
                    <td><b>{rate}%</b></td>
                    <td style={{ width: '25%' }}>
                      <div className="bar-track">
                        <i style={{
                          width: `${rate}%`,
                          background: rate >= 50 ? '#52B6A5' : '#F2A65A'
                        }} />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!categoryBreakdown.length && <EmptyState text="No recommendation analytics recorded yet." />}
        </div>
      </div>
    </>
  );
}

// -------------------------------------------------------------
// 5. FEEDBACK MANAGEMENT (Section 6.F)
// -------------------------------------------------------------
export function AdminFeedback() {
  const [list, setList] = useState([]);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/admin/feedback')
      .then(res => {
        setList(res.data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const filtered = list.filter(item => {
    const textMatch = (item.comment || '').toLowerCase().includes(query.toLowerCase()) ||
      (item.recommendation_text || '').toLowerCase().includes(query.toLowerCase()) ||
      (item.username || '').toLowerCase().includes(query.toLowerCase()) ||
      (item.email || '').toLowerCase().includes(query.toLowerCase());
    if (!textMatch) return false;
    if (statusFilter !== 'all' && item.feedback !== statusFilter) return false;
    return true;
  });

  return (
    <>
      <PageHeading
        eyebrow="USER REPUTATION & OPINION"
        title="Feedback Management"
        subtitle="Complete log of user ratings and qualitative commentary on wellbeing suggestions."
      />

      <div className="card history-card">
        <div className="history-toolbar">
          <div className="search-box">
            <Search size={17} />
            <input
              placeholder="Search user, suggestion text, or comment..."
              value={query}
              onChange={e => setQuery(e.target.value)}
            />
          </div>
          <div className="filter-group">
            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
              className="filter-select"
            >
              <option value="all">All ratings</option>
              <option value="accepted">Accepted only</option>
              <option value="rejected">Rejected only</option>
            </select>
            <span>{filtered.length} entries</span>
          </div>
        </div>

        {loading ? (
          <div className="loading-state">
            <Activity className="spin" size={20} /> Loading user feedback...
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Date & Time</th>
                  <th>User</th>
                  <th>Rating</th>
                  <th>Recommendation Text</th>
                  <th>User Comment</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(f => (
                  <tr key={f.id}>
                    <td>{formatDate(f.created_at)}</td>
                    <td>
                      <div>
                        <b>{f.full_name || f.username || `User #${f.user_id}`}</b>
                        <small style={{ display: 'block', color: '#9AA4B4' }}>{f.email}</small>
                      </div>
                    </td>
                    <td>
                      <span className={`rec-tag ${f.feedback}`}>
                        {f.feedback === 'accepted' ? '✓ Accepted' : '✕ Rejected'}
                      </span>
                    </td>
                    <td style={{ maxWidth: '300px' }}>
                      <span title={f.recommendation_text}>
                        {f.recommendation_text}
                      </span>
                    </td>
                    <td style={{ maxWidth: '240px', fontStyle: f.comment ? 'italic' : 'normal', color: f.comment ? '#344058' : '#9AA4B4' }}>
                      {f.comment ? `“${f.comment}”` : 'No comment provided'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!filtered.length && <EmptyState text="No feedback records match the filter." />}
          </div>
        )}
      </div>
    </>
  );
}

// -------------------------------------------------------------
// 6. AUDIT TRAILS (Section 6.G)
// -------------------------------------------------------------
export function AdminAuditTrails() {
  const [logs, setLogs] = useState([]);
  const [query, setQuery] = useState('');
  const [actionFilter, setActionFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/admin/audit-trails')
      .then(res => {
        setLogs(res.data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const actionTypes = Array.from(new Set(logs.map(l => l.action))).filter(Boolean);

  const filtered = logs.filter(l => {
    const textMatch = (l.action || '').toLowerCase().includes(query.toLowerCase()) ||
      (l.details || '').toLowerCase().includes(query.toLowerCase()) ||
      (l.username_snapshot || '').toLowerCase().includes(query.toLowerCase()) ||
      (l.ip_address || '').toLowerCase().includes(query.toLowerCase());
    if (!textMatch) return false;
    if (actionFilter !== 'all' && l.action !== actionFilter) return false;
    return true;
  });

  return (
    <>
      <PageHeading
        eyebrow="CYBERSECURITY & COMPLIANCE"
        title="Audit Trails"
        subtitle="Cryptographically tracked immutable security events, access logs, and administrative actions."
      />

      <div className="card history-card">
        <div className="history-toolbar">
          <div className="search-box">
            <Search size={17} />
            <input
              placeholder="Search by action, details, user, or IP..."
              value={query}
              onChange={e => setQuery(e.target.value)}
            />
          </div>
          <div className="filter-group">
            <select
              value={actionFilter}
              onChange={e => setActionFilter(e.target.value)}
              className="filter-select"
            >
              <option value="all">All actions</option>
              {actionTypes.map(act => (
                <option key={act} value={act}>{act}</option>
              ))}
            </select>
            <span>{filtered.length} audit records</span>
          </div>
        </div>

        {loading ? (
          <div className="loading-state">
            <Activity className="spin" size={20} /> Loading audit records...
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Timestamp</th>
                  <th>Action</th>
                  <th>Actor</th>
                  <th>Event Details</th>
                  <th>IP Address</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(l => (
                  <tr key={l.id}>
                    <td>{formatDate(l.timestamp)}</td>
                    <td>
                      <span className="audit-action-chip">
                        {l.action}
                      </span>
                    </td>
                    <td>
                      <b>{l.username_snapshot ? `@${l.username_snapshot}` : (l.user_id ? `User #${l.user_id}` : 'System')}</b>
                    </td>
                    <td style={{ maxWidth: '400px' }}>{l.details}</td>
                    <td><code>{l.ip_address || 'Internal/Local'}</code></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!filtered.length && <EmptyState text="No audit records found." />}
          </div>
        )}
      </div>
    </>
  );
}

// -------------------------------------------------------------
// 7. REPORTS MANAGEMENT (Section 6.H)
// -------------------------------------------------------------
export function AdminReports() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/admin/reports')
      .then(res => {
        setReports(res.data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const downloadExecutivePdf = async () => {
    try {
      const r = await api.get('/admin/report/summary.pdf', { responseType: 'blob' });
      downloadBlob(r.data, 'moodmentor-executive-summary.pdf');
    } catch {
      alert('Could not download executive summary PDF.');
    }
  };

  const downloadReport = async (analysisId) => {
    try {
      const r = await api.get(`/report/${analysisId}.pdf`, { responseType: 'blob' });
      downloadBlob(r.data, `moodmentor-report-${analysisId}.pdf`);
    } catch {
      alert('Could not download report.');
    }
  };

  return (
    <>
      <PageHeading
        eyebrow="CENTRALIZED DOCUMENTATION"
        title="Reports Management"
        subtitle="Access all user analysis reports and download the global executive summary."
        action={
          <button className="btn-primary" onClick={downloadExecutivePdf}>
            <Download size={16} /> Download Executive Summary PDF
          </button>
        }
      />

      <div className="card history-card">
        <div className="card-heading">
          <div>
            <h3>Generated Platform Reports</h3>
            <p>Archive of all individual user PDF reflection reports</p>
          </div>
          <span className="tiny-badge">{reports.length} TOTAL REPORTS</span>
        </div>

        {loading ? (
          <div className="loading-state">
            <Activity className="spin" size={20} /> Loading reports catalog...
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Generated Date</th>
                  <th>Report Type</th>
                  <th>Owner</th>
                  <th>Journal ID</th>
                  <th>Download</th>
                </tr>
              </thead>
              <tbody>
                {reports.map(rep => (
                  <tr key={rep.id}>
                    <td>{formatDate(rep.created_at)}</td>
                    <td><b>{rep.report_type || 'User Reflection PDF'}</b></td>
                    <td>
                      <div>
                        <b>{rep.full_name || rep.username || `User #${rep.user_id}`}</b>
                        <small style={{ display: 'block', color: '#9AA4B4' }}>{rep.email}</small>
                      </div>
                    </td>
                    <td><code>#{rep.journal_id}</code></td>
                    <td>
                      <button
                        className="btn-outline"
                        onClick={() => downloadReport(rep.journal_id)}
                      >
                        <Download size={14} /> Download PDF
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!reports.length && <EmptyState text="No reports generated yet." />}
          </div>
        )}
      </div>
    </>
  );
}

// -------------------------------------------------------------
// 8. API PERFORMANCE MONITORING (Section 6.I)
// -------------------------------------------------------------
export function AdminApiPerformance() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/admin/api-performance')
      .then(res => {
        setData(res.data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="card loading-card">
        <Activity className="spin" size={24} />
        <p>Analyzing REST API telemetry...</p>
      </div>
    );
  }

  const slowest = data?.slowest_endpoints || [];

  return (
    <>
      <PageHeading
        eyebrow="TELEMETRY & OBSERVABILITY"
        title="API Performance Monitoring"
        subtitle="Real-time latency metrics, throughput volume, and error rates captured by middleware."
      />

      <div className="stat-grid">
        <StatCard
          label="Average Response Time"
          value={`${Math.round(data?.avg_response_time_ms ?? data?.average_response_time_ms ?? 0)} ms`}
          note="Average endpoint latency"
          icon={Clock}
          tint="blue"
        />
        <StatCard
          label="Total API Calls"
          value={data?.total_requests ?? 0}
          note="Requests tracked by server"
          icon={Server}
          tint="purple"
        />
        <StatCard
          label="Error Rate"
          value={`${(data?.error_rate ?? 0).toFixed(1)}%`}
          note="HTTP 4xx / 5xx responses"
          icon={Activity}
          tint={data?.error_rate > 5 ? 'peach' : 'green'}
        />
        <StatCard
          label="Middleware Status"
          value="Online"
          note="Active ASGI logging layer"
          icon={CheckCircle2}
          tint="green"
        />
      </div>

      <div className="card history-card" style={{ marginTop: '20px' }}>
        <div className="card-heading">
          <div>
            <h3>Endpoint Latency Breakdown</h3>
            <p>Monitored routes ranked by request count and average response latency</p>
          </div>
          <span className="tiny-badge">PERFORMANCE PROFILER</span>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>HTTP Method</th>
                <th>Endpoint Path</th>
                <th>Total Invocations</th>
                <th>Average Latency</th>
                <th>Latency Profile</th>
              </tr>
            </thead>
            <tbody>
              {slowest.map((ep, idx) => {
                const method = ep.method || 'GET';
                const path = ep.path || ep.endpoint || '/';
                const count = ep.count ?? ep.request_count ?? 0;
                const avgMs = Math.round(ep.avg_ms ?? ep.avg_response_time_ms ?? 0);
                return (
                  <tr key={`${method}-${path}-${idx}`}>
                    <td>
                      <span className={`method-chip ${method.toLowerCase()}`}>
                        {method}
                      </span>
                    </td>
                    <td><code>{path}</code></td>
                    <td><b>{count}</b></td>
                    <td><b>{avgMs} ms</b></td>
                    <td style={{ width: '25%' }}>
                      <div className="bar-track">
                        <i style={{
                          width: `${Math.min(100, (avgMs / 500) * 100)}%`,
                          background: avgMs < 100 ? '#52B6A5' : avgMs < 300 ? '#6C7CF7' : '#F2A65A'
                        }} />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!slowest.length && <EmptyState text="No API requests logged yet." />}
        </div>
      </div>
    </>
  );
}
