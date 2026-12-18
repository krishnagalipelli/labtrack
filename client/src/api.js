// Every call to the backend goes through this one function.
// It sends JSON, reads JSON, and turns an error response into a thrown Error
// so pages can show the message with a simple try/catch.
async function request(path, options = {}) {
  let res;
  try {
    res = await fetch(`/api${path}`, {
      headers: { 'Content-Type': 'application/json' },
      ...options,
    });
  } catch {
    throw new Error('Cannot reach the server. Is the backend running?');
  }

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.details = data.details || [];
    throw err;
  }
  return data;
}

export const api = {
  getCatalog: () => request('/orders/catalog'),
  getStats: () => request('/orders/stats'),

  getPatients: (search = '') => request(`/patients?search=${encodeURIComponent(search)}`),
  createPatient: (patient) => request('/patients', { method: 'POST', body: JSON.stringify(patient) }),

  getOrders: (status = '') => request(`/orders${status ? `?status=${encodeURIComponent(status)}` : ''}`),
  getOrder: (id) => request(`/orders/${id}`),
  createOrder: (patientId, tests) =>
    request('/orders', { method: 'POST', body: JSON.stringify({ patientId, tests }) }),
  updateStatus: (id, status) =>
    request(`/orders/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
};
