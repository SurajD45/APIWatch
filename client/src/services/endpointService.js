import api from './api';

export async function fetchEndpoints() {
  const response = await api.get('/api/endpoints');
  return response.data;
}

export async function createEndpoint(payload) {
  const response = await api.post('/api/endpoints', payload);
  return response.data;
}

export async function deleteEndpoint(id) {
  const response = await api.delete(`/api/endpoints/${id}`);
  return response.data;
}

export async function checkEndpointNow(id) {
  const response = await api.post(`/api/endpoints/${id}/check`);
  return response.data;
}

export async function fetchEndpointHealth(id) {
  const response = await api.get(`/api/endpoints/${id}/health`);
  return response.data;
}

export async function fetchEndpointHistory(id, limit = 10) {
  const response = await api.get(`/api/endpoints/${id}/history`, {
    params: { limit },
  });
  return response.data;
}

export async function fetchMonitoringSummary() {
  const response = await api.get('/api/monitoring/summary');
  return response.data;
}
