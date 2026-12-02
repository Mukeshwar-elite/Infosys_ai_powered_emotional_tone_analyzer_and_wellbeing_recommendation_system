import axios from 'axios';

export const API_BASE = 'http://127.0.0.1:8000/api';

export const palette = [
  '#6C7CF7', // joy
  '#F2A65A', // sadness
  '#F0788B', // anger
  '#52B6A5', // fear
  '#A78BFA', // surprise
  '#58A6D8', // love
  '#E5BD55', // neutral
  '#8A98A8'  // disgust
];

export const labels = ['joy', 'sadness', 'anger', 'fear', 'surprise', 'love', 'neutral', 'disgust'];

export const api = axios.create({ baseURL: API_BASE });

api.interceptors.request.use(config => {
  const token = localStorage.getItem('mm_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  response => response,
  error => {
    if (error.response?.status === 401) {
      localStorage.removeItem('mm_token');
      localStorage.removeItem('mm_user');
      if (window.location.pathname !== '/login') {
        // Allow app to detect unauthenticated state
      }
    }
    return Promise.reject(error);
  }
);

export const pretty = (s) => (s || '').charAt(0).toUpperCase() + (s || '').slice(1);

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function formatDate(dtStr) {
  if (!dtStr) return '—';
  try {
    const d = new Date(dtStr);
    return d.toLocaleString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch {
    return dtStr;
  }
}
