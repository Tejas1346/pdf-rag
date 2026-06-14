import axios from 'axios';

const api = axios.create({ baseURL: '/api' });

// Attach JWT from localStorage to every request automatically
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('pdfqa_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export async function registerUser(email, password) {
  const { data } = await api.post('/auth/register', { email, password });
  return data;
}

export async function loginUser(email, password) {
  const { data } = await api.post('/auth/login', { email, password });
  return data;
}

export async function uploadPDF(file, onProgress) {
  const form = new FormData();
  form.append('pdf', file);
  const { data } = await api.post('/upload', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress: (e) => {
      if (onProgress) onProgress(Math.round((e.loaded * 100) / e.total));
    },
  });
  return data;
}

export async function fetchDocuments() {
  const { data } = await api.get('/documents');
  return data; // [{ name, uploadedAt }]
}

export async function deleteDocument(name) {
  await api.delete(`/documents/${encodeURIComponent(name)}`);
}

export async function sendQuery(query, source) {
  const { data } = await api.post('/chat', { query, source });
  return data;
}
