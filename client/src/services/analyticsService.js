import api from './api';

export async function fetchAnalyticsOverview(range = '24h') {
  const response = await api.get('/api/analytics/overview', { params: { range } });
  return response.data;
}

export async function fetchStatusDistribution(range = '24h') {
  const response = await api.get('/api/analytics/status-distribution', { params: { range } });
  return response.data;
}

export async function fetchEndpointPerformance(range = '24h') {
  const response = await api.get('/api/analytics/endpoint-performance', { params: { range } });
  return response.data;
}

export async function fetchRequestVolume(range = '24h') {
  const response = await api.get('/api/analytics/volume', { params: { range } });
  return response.data;
}

export async function fetchRecentTraffic(range = '24h', limit = 25) {
  const response = await api.get('/api/analytics/recent-traffic', { params: { range, limit } });
  return response.data;
}
