// Tiny helper to call our Express API.
// const list = await api.get('/api/reservations?status=PENDING_APPROVAL')
// await api.post('/api/reservations/123/approve')

async function request(method, url, body) {
  const res = await fetch(url, {
    method,
    credentials: 'include', // send the login cookie
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Error ${res.status}`);
    err.status = res.status;
    throw err;
  }
  return data;
}

export const api = {
  get: (url) => request('GET', url),
  post: (url, body = {}) => request('POST', url, body),
  put: (url, body = {}) => request('PUT', url, body),
  delete: (url) => request('DELETE', url),
};
