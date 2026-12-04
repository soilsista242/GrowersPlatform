// packages/frontend/lib/api.ts
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/api';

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
  return res.json();
}

export const farmsApi = {
  create: (body: any) => apiFetch('/farms', { method: 'POST', body: JSON.stringify(body) }),
  get: (id: string) => apiFetch(`/farms/${id}`),
  update: (id: string, body: any) => apiFetch(`/farms/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  saveBoundary: (id: string, body: any) => apiFetch(`/farms/${id}/boundary`, { method: 'POST', body: JSON.stringify(body) }),
  saveAreas: (id: string, body: any) => apiFetch(`/farms/${id}/areas`, { method: 'POST', body: JSON.stringify(body) }),
  saveFeatures: (id: string, body: any) => apiFetch(`/farms/${id}/features`, { method: 'POST', body: JSON.stringify(body) }),
  initiatePhoto: (id: string, body: any) => apiFetch(`/farms/${id}/photos`, { method: 'POST', body: JSON.stringify(body) }),
  feedback: (farmId: string, body: any) => apiFetch(`/feedback/${farmId}`, { method: 'POST', body: JSON.stringify(body) }),
};

export const staffApi = {
  listFarms: (params: any) => {
    const qs = new URLSearchParams(params).toString();
    return apiFetch(`/staff/farms?${qs}`);
  },
  updateFollowUp: (id: string, body: any) => apiFetch(`/staff/farms/${id}/follow-up`, { method: 'PUT', body: JSON.stringify(body) }),
};

export const aiApi = {
  chat: (body: any) => apiFetch('/ai/chat', { method: 'POST', body: JSON.stringify(body) }),
  summarizeFeedback: (body: any) => apiFetch('/ai/summarize-feedback', { method: 'POST', body: JSON.stringify(body) }),
};
