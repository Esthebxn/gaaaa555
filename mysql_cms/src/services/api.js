export const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3000/api').replace(/\/$/, '');

async function request(path, options = {}) {
  const headers = new Headers(options.headers || {});
  const token = localStorage.getItem('zoomtv_cms_token');
  if (token) headers.set('Authorization', `Bearer ${token}`);
  try {
    return await fetchJson(path, { signal: AbortSignal.timeout(15000), ...options, headers });
  } catch (error) {
    if (error.name === 'TimeoutError') throw new Error('El servidor tardó demasiado. Inténtalo de nuevo.');
    throw error;
  }
}

async function fetchJson(path, options) {
  const response = await fetch(`${API_URL}${path}`, options);
  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    throw new Error(payload.error || payload.message || 'No fue posible comunicarse con el servidor');
  }
  return response.status === 204 ? null : response.json();
}

export const noticiasApi = {
  list: () => request('/noticias'),
  create: (data) => request('/noticias', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }),
  update: (id, data) => request(`/noticias/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }),
  remove: (id) => request(`/noticias/${id}`, { method: 'DELETE' })
};

export const programacionApi = {
  list: () => request('/programacion'),
  create: (data) => request('/programacion', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }),
  update: (id, data) => request(`/programacion/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }),
  remove: (id) => request(`/programacion/${id}`, { method: 'DELETE' })
};

export const anunciantesApi = {
  list: () => request('/anunciantes'),
  create: (data) => request('/anunciantes', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }),
  update: (id, data) => request(`/anunciantes/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }),
  remove: (id) => request(`/anunciantes/${id}`, { method: 'DELETE' })
};

export const nosotrosApi = {
  get: () => request('/nosotros'),
  create: (data) => request('/nosotros', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }),
  update: (id, data) => request(`/nosotros/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }),
  remove: (id) => request(`/nosotros/${id}`, { method: 'DELETE' })
};

export const liveStreamApi = {
  get: () => request('/live-stream'),
  list: () => request('/live-stream/all'),
  create: (data) => request('/live-stream', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }),
  update: (id, data) => request(`/live-stream/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }),
  remove: (id) => request(`/live-stream/${id}`, { method: 'DELETE' }),
  activate: (id) => request(`/live-stream/${id}/activate`, { method: 'PATCH' }),
  deactivate: (id) => request(`/live-stream/${id}/deactivate`, { method: 'PATCH' })
};

export async function uploadImage(file) {
  const formData = new FormData();
  formData.append('image', file);
  const payload = await request('/upload/image', {
    method: 'POST',
    body: formData,
    signal: AbortSignal.timeout(45000)
  });
  return payload.data;
}
