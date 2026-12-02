import React, { useState, useEffect } from 'react';
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Line, LineChart,
  Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Legend
} from 'recharts';
import {
  Activity, ArrowRight, Brain, CheckCircle2, CircleHelp, CloudUpload,
  Download, FileText, HeartHandshake, KeyRound, MessageSquareText,
  Search, ShieldCheck, Sparkles, Trash2, Upload, UserRound, AlertCircle
} from 'lucide-react';
import { api, pretty, palette, labels, downloadBlob, formatDate } from '../api';
import { PageHeading, StatCard, EmptyState, RecommendationCard, ModelPerformanceView } from './Common';

// -------------------------------------------------------------
// USER DASHBOARD (Overview)
// -------------------------------------------------------------
export function UserDashboard({ user, setPage }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');

  useEffect(() => {
    api.get('/user/dashboard')
      .then(res => {
        setData(res.data);
        setLoading(false);
      })
      .catch(e => {
        setErr(e.response?.data?.detail || 'Could not load your wellbeing dashboard');
        setLoading(false);
      });
  }, []);

  if (loading) {
    return (
      <div className="card loading-card">
        <Activity className="spin" size={24} />
        <p>Loading your personal dashboard...</p>
      </div>
    );
  }

  const summary = data?.summary || {};
  const distribution = data?.distribution || [];
  const weeklyTrends = data?.weekly_trends || [];
  const recentRecs = data?.recent_recommendations || [];

  const pieData = distribution
    .filter(d => d.count > 0)
    .map((d, i) => ({
      name: pretty(d.emotion),
      value: d.count,
      percentage: d.percentage,
      color: palette[labels.indexOf(d.emotion)] || palette[i % 8]
    }));

  return (
    <>
      <PageHeading
        eyebrow="YOUR PERSONAL WORKSPACE"
        title={`Good day, ${user.full_name?.split(' ')[0] || user.name?.split(' ')[0] || 'there'}`}
        subtitle="A private view of your emotional patterns, reflections, and wellbeing insights."
        action={
          <button className="btn-primary" onClick={() => setPage('analyzer')}>
            <Sparkles size={16} /> New check-in
          </button>
        }
      />

      {err && <div className="error-box">{err}</div>}

      <div className="welcome-banner">
        <div>
          <div className="banner-tag">
            <Sparkles size={13} /> WELLBEING SNAPSHOT
          </div>
          <h2>Make space to check in<br />with yourself.</h2>
          <p>Noticing emotional tone in your daily written reflections helps cultivate mindfulness and balance.</p>
          <button className="banner-link" onClick={() => setPage('analyzer')}>
            Start an emotion check-in <ArrowRight size={16} />
          </button>
        </div>
        <div className="banner-art">
          <div className="art-ring ring-a" />
          <div className="art-ring ring-b" />
          <div className="art-core"><HeartHandshake size={42} /></div>
          <span className="bubble bubble-a">✦</span>
          <span className="bubble bubble-b">☺</span>
        </div>
      </div>

      {/* 4 KPI Cards (Section 5.A) */}
      <div className="stat-grid">
        <StatCard
          label="Most Common Emotion"
          value={pretty(summary.most_common_emotion || '—')}
          note="Top predicted emotion category"
          icon={Activity}
          tint="peach"
        />
        <StatCard
          label="Total Reflections"
          value={summary.total_analyses ?? 0}
          note="Completed journal check-ins"
          icon={FileText}
          tint="blue"
        />
        <StatCard
          label="Highest Confidence"
          value={summary.highest_confidence_emotion !== '—' ? `${pretty(summary.highest_confidence_emotion)} (${(summary.highest_confidence_score * 100).toFixed(0)}%)` : '—'}
          note="Average highest prediction score"
          icon={Brain}
          tint="purple"
        />
        <StatCard
          label="Recent Emotion"
          value={pretty(summary.recently_detected_emotion || '—')}
          note={summary.recent_analysis_date ? formatDate(summary.recent_analysis_date) : 'Your latest reflection'}
          icon={CheckCircle2}
          tint="green"
        />
      </div>

      <div className="content-grid">
        {/* Emotion Distribution Donut (Section 5.B) */}
        <div className="card chart-card">
          <div className="card-heading">
            <div>
              <h3>Emotion Distribution</h3>
              <p>Frequency of detected emotion labels across all your reflections</p>
            </div>
            <span className="tiny-badge">ALL TIME</span>
          </div>
          {pieData.length ? (
            <div className="pie-layout">
              <div className="pie-chart">
                <ResponsiveContainer width="100%" height={230}>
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
                    <Tooltip formatter={(value, name, props) => [`${value} entries (${props.payload.percentage}%)`, name]} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pie-center">
                  <b>{summary.total_analyses || 0}</b>
                  <span>reflections</span>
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
            <EmptyState text="Your emotion distribution will appear after your first check-in." />
          )}
        </div>

        {/* Weekly Trend Line Chart (Section 5.C) */}
        <div className="card chart-card">
          <div className="card-heading">
            <div>
              <h3>Weekly Emotion Trends</h3>
              <p>Daily top emotion occurrences over the past 7 days</p>
            </div>
            <span className="tiny-badge">LAST 7 DAYS</span>
          </div>
          {weeklyTrends.length ? (
            <ResponsiveContainer width="100%" height={230}>
              <LineChart data={weeklyTrends} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid stroke="#EDF0F6" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#8992A5' }} axisLine={false} tickLine={false} tickFormatter={d => d.slice(5)} />
                <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: '#8992A5' }} axisLine={false} tickLine={false} />
                <Tooltip />
                {labels.slice(0, 5).map((label, idx) => (
                  <Line
                    key={label}
                    type="monotone"
                    dataKey={label}
                    name={pretty(label)}
                    stroke={palette[idx]}
                    strokeWidth={2}
                    dot={{ r: 3 }}
                    connectNulls
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <EmptyState text="7-day trends will appear as you record reflections." />
          )}
        </div>
      </div>

      <div className="content-grid lower-grid">
        {/* Recent Recommendations */}
        <div className="card recent-card">
          <div className="card-heading">
            <div>
              <h3>Recent Wellbeing Recommendations</h3>
              <p>Suggestions tailored to your emotional tone</p>
            </div>
            <button className="text-button" onClick={() => setPage('recommendations')}>
              View all <ArrowRight size={14} />
            </button>
          </div>
          {recentRecs.length ? (
            <div className="recommendations-container" style={{ margin: 0 }}>
              {recentRecs.slice(0, 3).map((r, i) => (
                <RecommendationCard
                  key={r.id || i}
                  recommendation={r.recommendation_text}
                  analysisId={r.journal_id}
                  initialFeedback={r.user_feedback}
                />
              ))}
            </div>
          ) : (
            <EmptyState text="No recommendations yet. Start an emotion check-in." />
          )}
        </div>

        {/* Feedback Summary Snippet */}
        <div className="card chart-card">
          <div className="card-heading">
            <div>
              <h3>Feedback Summary</h3>
              <p>Your feedback helps refine wellbeing suggestions</p>
            </div>
            <button className="text-button" onClick={() => setPage('feedback')}>
              Full details <ArrowRight size={14} />
            </button>
          </div>
          <div className="feedback-mini-stats">
            <div className="feedback-metric">
              <span>Acceptance Rate</span>
              <strong>{data?.feedback_stats?.acceptance_rate ?? 0}%</strong>
              <div className="bar-track">
                <i style={{ width: `${data?.feedback_stats?.acceptance_rate ?? 0}%`, background: '#52B6A5' }} />
              </div>
            </div>
            <div className="feedback-counts-row">
              <div>
                <span>Accepted</span>
                <b>{data?.feedback_stats?.accepted ?? 0}</b>
              </div>
              <div>
                <span>Rejected</span>
                <b>{data?.feedback_stats?.rejected ?? 0}</b>
              </div>
              <div>
                <span>Total suggestions</span>
                <b>{data?.feedback_stats?.total_recommendations ?? 0}</b>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="disclaimer">
        <ShieldCheck size={16} />
        <span>
          MoodMentor provides supportive self-reflection insights based on natural language estimates. It is not clinical advice, medical care, or a psychological evaluation.
        </span>
      </div>
    </>
  );
}

// -------------------------------------------------------------
// USER EMOTION ANALYZER (Section 5.E & User Specific Requirements)
// -------------------------------------------------------------
export function UserAnalyzer() {
  const [text, setText] = useState('');
  const [result, setResult] = useState(null);
  const [file, setFile] = useState(null);
  const [textBusy, setTextBusy] = useState(false);
  const [uploadBusy, setUploadBusy] = useState(false);
  const [error, setError] = useState('');
  const [fileRows, setFileRows] = useState(null);

  const analyze = async () => {
    setError('');
    setResult(null);
    setFileRows(null);
    if (!text.trim()) return setError('Please enter some text to analyse.');
    setTextBusy(true);
    try {
      const r = await api.post('/analyze', { text });
      setResult(r.data);
    } catch (e) {
      setError(e.response?.data?.detail || 'Analysis failed. Please try again.');
    } finally {
      setTextBusy(false);
    }
  };

  const upload = async () => {
    if (!file) return setError('Choose a .txt or .csv file first.');
    setError('');
    setResult(null);
    setFileRows(null);
    setUploadBusy(true);
    const fd = new FormData();
    fd.append('file', file);
    try {
      const r = await api.post('/analyze-file', fd);
      if (r.data.count === 1) {
        setResult(r.data.results[0]);
      } else {
        setFileRows(r.data.results);
      }
      setTimeout(() => {
        const el = document.querySelector('.result-card');
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 150);
    } catch (e) {
      setError(e.response?.data?.detail || 'File analysis failed. Ensure the file has valid text.');
    } finally {
      setUploadBusy(false);
    }
  };

  const downloadPdf = async (id) => {
    try {
      const r = await api.get(`/report/${id}.pdf`, { responseType: 'blob' });
      downloadBlob(r.data, `moodmentor-report-${id}.pdf`);
    } catch (e) {
      setError('Could not generate PDF report. Please try again.');
    }
  };

  const downloadBatchCsv = () => {
    if (!fileRows) return;
    const headers = ['text', 'top_emotion', 'confidence', 'sentiment', 'sentiment_score', 'recommendation'];
    const lines = [
      headers.join(','),
      ...fileRows.map(r => [
        r.text,
        r.emotions?.[0]?.label || '',
        r.emotions?.[0]?.score || '',
        r.sentiment || '',
        r.sentiment_score || '',
        r.recommendations?.[0] || ''
      ].map(v => `"${String(v ?? '').replaceAll('"', '""')}"`).join(','))
    ];
    downloadBlob(new Blob([lines.join('\n')], { type: 'text/csv' }), 'moodmentor_batch_results.csv');
  };

  return (
    <>
      <PageHeading
        eyebrow="AI-POWERED EMOTION INTELLIGENCE"
        title="Emotion Analyzer"
        subtitle="Write a personal reflection or upload a batch file to detect multi-label emotions, sentiment, and receive tailored wellbeing guidance."
      />

      <div className="analyzer-grid">
        <div className="card input-card">
          <div className="tab-label">
            <MessageSquareText size={17} /> TEXT REFLECTION
          </div>
          <h3>What is on your mind today?</h3>
          <p className="muted">Write a journal entry, a work message, or how you feel about current tasks.</p>
          <textarea
            value={text}
            onChange={e => setText(e.target.value)}
            placeholder="Type your reflection here (e.g., 'I felt quite nervous about the presentation, but my team offered great support...')"
            rows={8}
          />
          <div className="input-footer">
            <span>{text.length} characters · DistilBERT multi-label NLP</span>
            <button className="btn-primary" disabled={textBusy} onClick={analyze}>
              {textBusy ? 'Analyzing...' : 'Analyze emotion'} <ArrowRight size={16} />
            </button>
          </div>

          <div className="or-divider">
            <span>OR UPLOAD A FILE</span>
          </div>

          <div className="upload-zone">
            <input
              type="file"
              accept=".txt,.csv,text/plain,text/csv"
              onChange={e => setFile(e.target.files?.[0] || null)}
            />
            <div className="upload-icon">
              <CloudUpload size={22} />
            </div>
            <b>{file ? file.name : 'Choose a .txt or .csv file'}</b>
            <span>TXT (line-by-line) or CSV with a column named <code>text</code></span>
            <button className="btn-outline" disabled={!file || uploadBusy} onClick={upload}>
              <Upload size={15} /> {uploadBusy ? 'Processing...' : 'Upload & analyze'}
            </button>
          </div>

          {error && <div className="error-box">{error}</div>}
        </div>

        <div className="card tips-card">
          <div className="tips-icon">
            <Sparkles />
          </div>
          <h3>Reflective Practice Guidance</h3>
          <p>
            MoodMentor uses fine-tuned DistilBERT multi-label classification to recognize subtle nuances across 8 emotional dimensions.
          </p>
          <div className="tip-line"><CheckCircle2 /> Write openly with natural sentences</div>
          <div className="tip-line"><CheckCircle2 /> Describe context and your thoughts</div>
          <div className="tip-line"><CheckCircle2 /> Single top suggestion chosen randomly from evidence-based guidance</div>
          <div className="tip-line"><CheckCircle2 /> Submit feedback to personalize recommendations</div>
          <div className="privacy-callout">
            <ShieldCheck size={18} />
            <span>All analyses are securely recorded to your private account for tracking personal trends.</span>
          </div>
        </div>
      </div>

      {/* SINGLE TEXT RESULT */}
      {result && (
        <div className="card result-card">
          <div className="result-head">
            <div>
              <div className="eyebrow">ANALYSIS COMPLETE</div>
              <h2>Your Reflection Insights</h2>
            </div>
            <button className="btn-outline" onClick={() => downloadPdf(result.id)}>
              <Download size={15} /> Download PDF Report
            </button>
          </div>

          <div className="result-sentiment">
            <span>Overall Sentiment</span>
            <b>{result.sentiment}</b>
            <small>VADER compound polarity: {Number(result.sentiment_score).toFixed(3)}</small>
          </div>

          <h3>Detected Emotions</h3>
          <div className="emotion-bars">
            {result.emotions?.map((e) => (
              <div className="emotion-bar" key={e.label}>
                <div>
                  <span>{pretty(e.label)}</span>
                  <b>{(e.score * 100).toFixed(1)}%</b>
                </div>
                <div className="bar-track">
                  <i style={{
                    width: `${Math.min(100, e.score * 100)}%`,
                    background: palette[labels.indexOf(e.label)] || '#6C7CF7'
                  }} />
                </div>
              </div>
            ))}
          </div>

          {/* User requirement: EXACTLY ONE SUGGESTION displayed based on high score */}
          <h3>Wellbeing Suggestion</h3>
          <div className="recommendations-container">
            {result.recommendations?.slice(0, 1).map((r, i) => (
              <RecommendationCard
                key={i}
                recommendation={r}
                analysisId={result.id}
              />
            ))}
          </div>

          <div className="disclaimer">
            <CircleHelp size={15} />
            <span>Predictions are statistical language model estimates and should be used as self-reflection aids.</span>
          </div>
        </div>
      )}

      {/* BATCH ANALYSIS COMPLETE TABLE (Section 5.E & User Upload Table with Feedback Rows) */}
      {fileRows && (
        <div className="card result-card">
          <div className="result-head">
            <div>
              <div className="eyebrow">BATCH ANALYSIS COMPLETE</div>
              <h2>{fileRows.length} Rows Processed</h2>
            </div>
            <button className="btn-outline" onClick={downloadBatchCsv}>
              <Download size={15} /> Download Results CSV
            </button>
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th style={{ width: '45%' }}>Text</th>
                  <th>Top Emotion</th>
                  <th>Confidence</th>
                  <th>Sentiment</th>
                  <th>PDF</th>
                </tr>
              </thead>
              <tbody>
                {fileRows.map(r => (
                  <React.Fragment key={r.id}>
                    <tr className="batch-row-main">
                      <td>
                        <span title={r.text}>
                          {r.text.length > 95 ? `${r.text.slice(0, 95)}…` : r.text}
                        </span>
                      </td>
                      <td>
                        <span className="emotion-chip">
                          {pretty(r.emotions?.[0]?.label || 'Neutral')}
                        </span>
                      </td>
                      <td>
                        {r.emotions?.[0]?.score ? `${(r.emotions[0].score * 100).toFixed(1)}%` : '—'}
                      </td>
                      <td>{r.sentiment || '—'}</td>
                      <td>
                        <button className="icon-button" title="Download PDF" onClick={() => downloadPdf(r.id)}>
                          <Download size={15} />
                        </button>
                      </td>
                    </tr>
                    {/* User requirement: "for each emotion detected over there give the suggestion also and feedback as seperate rows" */}
                    <tr className="batch-row-feedback">
                      <td colSpan={5}>
                        <RecommendationCard
                          recommendation={r.recommendations?.[0] || 'Maintain a balanced daily routine.'}
                          analysisId={r.id}
                        />
                      </td>
                    </tr>
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
}

// -------------------------------------------------------------
// USER JOURNALS / HISTORY (Section 5.F)
// -------------------------------------------------------------
export function UserJournals() {
  const [rows, setRows] = useState([]);
  const [query, setQuery] = useState('');
  const [filterEmotion, setFilterEmotion] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deletingId, setDeletingId] = useState(null);

  const fetchJournals = () => {
    setLoading(true);
    api.get('/journals')
      .then(r => {
        setRows(r.data);
        setLoading(false);
      })
      .catch(e => {
        setError(e.response?.data?.detail || 'Failed to load journal history');
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchJournals();
  }, []);

  const deleteJournal = async (id) => {
    if (!window.confirm(`Are you sure you want to delete journal entry #${id}? This action cannot be undone.`)) {
      return;
    }
    setDeletingId(id);
    try {
      await api.delete(`/journals/${id}`);
      setRows(rows.filter(r => r.id !== id));
    } catch (e) {
      alert(e.response?.data?.detail || 'Failed to delete journal entry.');
    } finally {
      setDeletingId(null);
    }
  };

  const exportCsv = async () => {
    try {
      const r = await api.get('/export/history.csv', { responseType: 'blob' });
      downloadBlob(r.data, 'moodmentor-journal-history.csv');
    } catch (e) {
      alert('Could not export CSV file.');
    }
  };

  const downloadPdf = async (id) => {
    try {
      const r = await api.get(`/report/${id}.pdf`, { responseType: 'blob' });
      downloadBlob(r.data, `moodmentor-report-${id}.pdf`);
    } catch (e) {
      alert('Could not download PDF report.');
    }
  };

  const filtered = rows.filter(r => {
    const textMatch = (r.journal_text || '').toLowerCase().includes(query.toLowerCase()) ||
      (r.emotions || []).some(e => e.label.toLowerCase().includes(query.toLowerCase()));
    if (!textMatch) return false;
    if (filterEmotion !== 'all') {
      const top = r.emotions?.[0]?.label;
      if (top !== filterEmotion) return false;
    }
    return true;
  });

  return (
    <>
      <PageHeading
        eyebrow="YOUR PERSONAL RECORD"
        title="Journal History"
        subtitle="Review, search, and manage your private reflection logs and generated analyses."
        action={
          <button className="btn-primary" onClick={exportCsv}>
            <Download size={16} /> Export CSV
          </button>
        }
      />

      <div className="card history-card">
        <div className="history-toolbar">
          <div className="search-box">
            <Search size={17} />
            <input
              placeholder="Search reflection text or emotion..."
              value={query}
              onChange={e => setQuery(e.target.value)}
            />
          </div>
          <div className="filter-group">
            <select
              value={filterEmotion}
              onChange={e => setFilterEmotion(e.target.value)}
              className="filter-select"
            >
              <option value="all">All emotions</option>
              {labels.map(l => (
                <option key={l} value={l}>{pretty(l)}</option>
              ))}
            </select>
            <span>{filtered.length} entries</span>
          </div>
        </div>

        {error && <div className="error-box">{error}</div>}

        {loading ? (
          <div className="loading-state">
            <Activity className="spin" size={20} /> Loading journals...
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Date & Time</th>
                  <th>Reflection Text</th>
                  <th>Top Emotion</th>
                  <th>Sentiment</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(r => (
                  <tr key={r.id}>
                    <td>{formatDate(r.created_at)}</td>
                    <td className="preview-cell">
                      <span title={r.journal_text}>
                        {r.journal_text?.slice(0, 85)}{r.journal_text?.length > 85 ? '…' : ''}
                      </span>
                    </td>
                    <td>
                      <span className="emotion-chip">
                        {pretty(r.emotions?.[0]?.label || 'Neutral')}
                      </span>
                    </td>
                    <td>{r.sentiment || '—'}</td>
                    <td>
                      <div className="action-buttons-cell">
                        <button
                          className="icon-button"
                          title="Download PDF Report"
                          onClick={() => downloadPdf(r.id)}
                        >
                          <Download size={15} />
                        </button>
                        <button
                          className="icon-button delete-btn"
                          title="Delete Journal"
                          disabled={deletingId === r.id}
                          onClick={() => deleteJournal(r.id)}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!filtered.length && <EmptyState text="No matching journal entries found." />}
          </div>
        )}
      </div>
    </>
  );
}

// -------------------------------------------------------------
// USER EMOTION TRENDS (Section 5.C & 5.D)
// -------------------------------------------------------------
export function UserTrends() {
  const [weekly, setWeekly] = useState([]);
  const [monthly, setMonthly] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get('/user/trends/weekly'),
      api.get('/user/trends/monthly')
    ]).then(([w, m]) => {
      setWeekly(w.data);
      setMonthly(m.data);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="card loading-card">
        <Activity className="spin" size={24} />
        <p>Loading your emotion trends...</p>
      </div>
    );
  }

  return (
    <>
      <PageHeading
        eyebrow="LONGITUDINAL PATTERNS"
        title="Emotion Trends"
        subtitle="Explore how your emotional tone evolves over 7-day and 30-day reflection windows."
      />

      <div className="card chart-card">
        <div className="card-heading">
          <div>
            <h3>7-Day Daily Emotion Trend (Line Chart)</h3>
            <p>Daily frequency of predicted emotion categories over the last week</p>
          </div>
          <span className="tiny-badge">LAST 7 DAYS</span>
        </div>
        {weekly.length ? (
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={weekly} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
              <CartesianGrid stroke="#EDF0F6" vertical={false} />
              <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#8992A5' }} axisLine={false} tickLine={false} />
              <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: '#8992A5' }} axisLine={false} tickLine={false} />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
              {labels.map((label, idx) => (
                <Line
                  key={label}
                  type="monotone"
                  dataKey={label}
                  name={pretty(label)}
                  stroke={palette[idx]}
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <EmptyState text="7-day trends will populate as you create reflections." />
        )}
      </div>

      <div className="card chart-card" style={{ marginTop: '20px' }}>
        <div className="card-heading">
          <div>
            <h3>30-Day Monthly Emotion Trend (Stacked Area Chart)</h3>
            <p>Cumulative breakdown of emotions across the last 30 days</p>
          </div>
          <span className="tiny-badge">LAST 30 DAYS</span>
        </div>
        {monthly.length ? (
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={monthly} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
              <CartesianGrid stroke="#EDF0F6" vertical={false} />
              <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#8992A5' }} axisLine={false} tickLine={false} />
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
                  fillOpacity={0.4}
                />
              ))}
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <EmptyState text="30-day trends require reflections over multiple days." />
        )}
      </div>
    </>
  );
}

// -------------------------------------------------------------
// USER RECOMMENDATIONS HISTORY
// -------------------------------------------------------------
export function UserRecommendations() {
  const [recs, setRecs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/recommendations')
      .then(res => {
        setRecs(res.data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  return (
    <>
      <PageHeading
        eyebrow="SUPPORTIVE GUIDANCE"
        title="Recommendation History"
        subtitle="Review evidence-based wellbeing recommendations generated for your reflections."
      />

      <div className="card history-card">
        {loading ? (
          <div className="loading-state">
            <Activity className="spin" size={20} /> Loading recommendations...
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Generated Date</th>
                  <th>Recommendation</th>
                  <th>Emotion Category</th>
                  <th>Feedback Action</th>
                </tr>
              </thead>
              <tbody>
                {recs.map(r => (
                  <tr key={r.id}>
                    <td>{formatDate(r.generated_at)}</td>
                    <td style={{ maxWidth: '420px', fontWeight: 500 }}>
                      {r.recommendation_text}
                    </td>
                    <td>
                      <span className="emotion-chip">
                        {pretty(r.recommendation_category)}
                      </span>
                    </td>
                    <td>
                      <RecommendationCard
                        recommendation={r.recommendation_text}
                        analysisId={r.journal_id}
                        initialFeedback={r.user_feedback}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!recs.length && <EmptyState text="No recommendations generated yet." />}
          </div>
        )}
      </div>
    </>
  );
}

// -------------------------------------------------------------
// USER FEEDBACK SUMMARY (Section 5.F)
// -------------------------------------------------------------
export function UserFeedback() {
  const [stats, setStats] = useState(null);
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get('/user/feedback'),
      api.get('/feedback')
    ]).then(([s, l]) => {
      setStats(s.data);
      setList(l.data);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="card loading-card">
        <Activity className="spin" size={24} />
        <p>Loading feedback records...</p>
      </div>
    );
  }

  return (
    <>
      <PageHeading
        eyebrow="SUGGESTION ACCURACY"
        title="Feedback Summary"
        subtitle="Metrics on whether wellbeing suggestions resonated with your emotional state."
      />

      <div className="stat-grid">
        <StatCard
          label="Acceptance Rate"
          value={`${stats?.acceptance_rate ?? 0}%`}
          note="Helpful suggestions"
          icon={CheckCircle2}
          tint="green"
        />
        <StatCard
          label="Total Accepted"
          value={stats?.accepted ?? 0}
          note="Marked as helpful"
          icon={Activity}
          tint="blue"
        />
        <StatCard
          label="Total Rejected"
          value={stats?.rejected ?? 0}
          note="Marked as unhelpful"
          icon={AlertCircle}
          tint="peach"
        />
        <StatCard
          label="Total Suggestions"
          value={stats?.total_recommendations ?? 0}
          note="Generated for your account"
          icon={Brain}
          tint="purple"
        />
      </div>

      <div className="card history-card">
        <div className="card-heading">
          <div>
            <h3>Your Submitted Feedback</h3>
            <p>Log of accepted and rejected suggestions with any personal notes</p>
          </div>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Feedback Status</th>
                <th>Recommendation ID</th>
                <th>Optional Comment</th>
              </tr>
            </thead>
            <tbody>
              {list.map(f => (
                <tr key={f.id}>
                  <td>{formatDate(f.created_at)}</td>
                  <td>
                    <span className={`rec-tag ${f.feedback}`}>
                      {f.feedback === 'accepted' ? '✓ Accepted' : '✕ Rejected'}
                    </span>
                  </td>
                  <td><code>#{f.recommendation_id || '—'}</code></td>
                  <td>{f.comment ? `“${f.comment}”` : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!list.length && <EmptyState text="No feedback submitted yet." />}
        </div>
      </div>
    </>
  );
}

// -------------------------------------------------------------
// USER REPORTS (Section 5)
// -------------------------------------------------------------
export function UserReports() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/user/reports')
      .then(res => {
        setReports(res.data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const downloadPdf = async (analysisId) => {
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
        eyebrow="EXPORTED ARTIFACTS"
        title="Wellbeing Reports"
        subtitle="Downloadable PDF reports generated from your journal reflections."
      />

      <div className="card history-card">
        {loading ? (
          <div className="loading-state">
            <Activity className="spin" size={20} /> Loading reports...
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Generated Date</th>
                  <th>Report Name</th>
                  <th>Associated Journal ID</th>
                  <th>Download Action</th>
                </tr>
              </thead>
              <tbody>
                {reports.map(rep => (
                  <tr key={rep.id}>
                    <td>{formatDate(rep.created_at)}</td>
                    <td><b>{rep.report_type || 'Individual Reflection PDF'}</b></td>
                    <td><code>#{rep.journal_id}</code></td>
                    <td>
                      <button
                        className="btn-outline"
                        onClick={() => downloadPdf(rep.journal_id)}
                      >
                        <Download size={14} /> Download PDF
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!reports.length && <EmptyState text="No reports generated yet. Analyze text to generate your first PDF report." />}
          </div>
        )}
      </div>
    </>
  );
}

// -------------------------------------------------------------
// USER PROFILE & CHANGE PASSWORD (Section 5)
// -------------------------------------------------------------
export function UserProfile({ user, onUserUpdated }) {
  const [pwForm, setPwForm] = useState({ old_password: '', new_password: '', confirm: '' });
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setMsg('');
    setErr('');
    if (pwForm.new_password !== pwForm.confirm) {
      return setErr('New passwords do not match.');
    }
    if (pwForm.new_password.length < 8) {
      return setErr('New password must be at least 8 characters long.');
    }
    setBusy(true);
    try {
      await api.post('/auth/change-password', {
        old_password: pwForm.old_password,
        new_password: pwForm.new_password
      });
      setMsg('Password changed successfully.');
      setPwForm({ old_password: '', new_password: '', confirm: '' });
    } catch (e) {
      setErr(e.response?.data?.detail || 'Failed to update password.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeading
        eyebrow="ACCOUNT SETTINGS"
        title="Profile & Security"
        subtitle="Manage your MoodMentor account information and access credentials."
      />

      <div className="content-grid">
        <div className="card chart-card">
          <div className="card-heading">
            <div>
              <h3>Account Profile</h3>
              <p>Your identity details within MoodMentor</p>
            </div>
            <span className="tiny-badge">USER ROLE</span>
          </div>

          <div className="profile-details-list">
            <div className="profile-row">
              <span>Full Name</span>
              <b>{user.full_name || user.name}</b>
            </div>
            <div className="profile-row">
              <span>Username</span>
              <code>@{user.username || 'user'}</code>
            </div>
            <div className="profile-row">
              <span>Email Address</span>
              <b>{user.email}</b>
            </div>
            <div className="profile-row">
              <span>Account Role</span>
              <span className="user-role-badge">{user.role?.toUpperCase()}</span>
            </div>
            <div className="profile-row">
              <span>Account Status</span>
              <span className="status-badge active">● Active</span>
            </div>
          </div>
        </div>

        <div className="card chart-card">
          <div className="card-heading">
            <div>
              <h3>Change Password</h3>
              <p>Update your password to keep your account secure</p>
            </div>
            <KeyRound size={18} className="muted-icon" />
          </div>

          <form onSubmit={handlePasswordChange} className="password-form">
            <label>
              Current Password
              <input
                type="password"
                required
                value={pwForm.old_password}
                onChange={e => setPwForm({ ...pwForm, old_password: e.target.value })}
                placeholder="Enter current password"
              />
            </label>
            <label>
              New Password
              <input
                type="password"
                required
                minLength={8}
                value={pwForm.new_password}
                onChange={e => setPwForm({ ...pwForm, new_password: e.target.value })}
                placeholder="At least 8 characters"
              />
            </label>
            <label>
              Confirm New Password
              <input
                type="password"
                required
                minLength={8}
                value={pwForm.confirm}
                onChange={e => setPwForm({ ...pwForm, confirm: e.target.value })}
                placeholder="Re-enter new password"
              />
            </label>

            {err && <div className="error-box">{err}</div>}
            {msg && <div className="success-box">{msg}</div>}

            <button type="submit" className="btn-primary" disabled={busy}>
              {busy ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        </div>
      </div>
    </>
  );
}
