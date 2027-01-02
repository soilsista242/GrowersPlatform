// packages/frontend/lib/api.ts
const API_URL = process.env.NEXT_PUBLIC_API_URL || '/api';

export async function apiFetch(path: string, opts: RequestInit = {}) {
  const res = await fetch(`${API_URL}${path}`, {
    headers: { 'Content-Type': 'application/json', ...opts.headers },
    credentials: 'include',
    ...opts,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `Request failed ${res.status}`);
  }
  if (res.status === 204) return null;
  return res.json();
}

export const authApi = {
  register: (body: any) => apiFetch('/auth/register', { method: 'POST', body: JSON.stringify(body) }),
  login: (body: any) => apiFetch('/auth/login', { method: 'POST', body: JSON.stringify(body) }),
  forgotPassword: (body: any) => apiFetch('/auth/forgot-password', { method: 'POST', body: JSON.stringify(body) }),
  logout: () => apiFetch('/auth/logout', { method: 'POST' }),
  refresh: () => apiFetch('/auth/refresh', { method: 'POST' }),
  me: () => apiFetch('/auth/me'),
};

export const farmsApi = {
  create: (body: any) => apiFetch('/farms', { method: 'POST', body: JSON.stringify(body) }),
  get: (id: string) => apiFetch(`/farms/${id}`),
  update: (id: string, body: any) => apiFetch(`/farms/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  saveBoundary: (id: string, body: any) => apiFetch(`/farms/${id}/boundary`, { method: 'POST', body: JSON.stringify(body) }),
  saveAreas: (id: string, body: any) => apiFetch(`/farms/${id}/areas`, { method: 'POST', body: JSON.stringify(body) }),
  saveFeatures: (id: string, body: any) => apiFetch(`/farms/${id}/features`, { method: 'POST', body: JSON.stringify(body) }),
  initiatePhoto: (id: string, body: any) => apiFetch(`/farms/${id}/photos`, { method: 'POST', body: JSON.stringify(body) }),
  getOverview: (id: string) => apiFetch(`/farms/${id}/overview`),
  getNeeds: (id: string) => apiFetch(`/farms/${id}/needs`),
  createFeedback: (farmId: string, body: any) => apiFetch(`/farms/${farmId}/feedback`, { method: 'POST', body: JSON.stringify(body) }),
  getFeedback: (farmId: string) => apiFetch(`/farms/${farmId}/feedback`),
};

export const staffApi = {
  listFarms: (params: any) => {
    const qs = new URLSearchParams(params).toString();
    return apiFetch(`/staff/farms?${qs}`);
  },
  getFarm: (id: string) => apiFetch(`/staff/farms/${id}`),
  updateFollowUp: (id: string, body: any) => apiFetch(`/staff/farms/${id}/follow-up`, { method: 'PUT', body: JSON.stringify(body) }),
};

export const exportApi = {
  exportFarms: (params: any) => {
    const qs = new URLSearchParams(params).toString();
    return apiFetch(`/export/farms?${qs}`);
  },
};

export const aiApi = {
  chat: (body: any) => apiFetch('/ai/chat', { method: 'POST', body: JSON.stringify(body) }),
  analyzePhoto: (body: any) => apiFetch('/ai/analyze-photo', { method: 'POST', body: JSON.stringify(body) }),
  summarizeFeedback: (body: any) => apiFetch('/ai/summarize-feedback', { method: 'POST', body: JSON.stringify(body) }),
  suggestNextAction: (body: any) => apiFetch('/ai/suggest-next-action', { method: 'POST', body: JSON.stringify(body) }),
};
