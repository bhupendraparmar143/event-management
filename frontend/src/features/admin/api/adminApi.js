import axios from 'axios';
import { API_BASE_URL } from '../../../constants/app';

const ADMIN_TOKEN_KEY = 'eventflow_admin_token';

export const adminTokenStorage = {
  get: () => {
    try {
      return localStorage.getItem(ADMIN_TOKEN_KEY);
    } catch {
      return null;
    }
  },
  set: (token) => {
    try {
      localStorage.setItem(ADMIN_TOKEN_KEY, token);
    } catch {
      // ignore
    }
  },
  clear: () => {
    try {
      localStorage.removeItem(ADMIN_TOKEN_KEY);
    } catch {
      // ignore
    }
  }
};

const adminClient = axios.create({
  baseURL: `${API_BASE_URL}/admin`,
  timeout: 15000
});

adminClient.interceptors.request.use((config) => {
  const token = adminTokenStorage.get();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const adminApi = {
  async login(credentials) {
    const { data } = await adminClient.post('/login', credentials);
    return data.data;
  },
  async getMe() {
    const { data } = await adminClient.get('/me');
    return data.data.admin;
  },
  async getOverview() {
    const { data } = await adminClient.get('/overview');
    return data.data;
  },
  async listOrganizations(search = '') {
    const { data } = await adminClient.get('/organizations', { params: { search } });
    return data.data.organizations;
  },
  async setOrganizationStatus(organizationId, isActive) {
    const { data } = await adminClient.patch(
      `/organizations/${organizationId}/status`,
      { isActive }
    );
    return data.data.organization;
  },
  async listEvents(search = '') {
    const { data } = await adminClient.get('/events', { params: { search } });
    return data.data.events;
  },
  async takedownEvent(eventId, reason) {
    const { data } = await adminClient.patch(`/events/${eventId}/takedown`, { reason });
    return data.data.event;
  },
  async restoreEvent(eventId) {
    const { data } = await adminClient.patch(`/events/${eventId}/restore`);
    return data.data.event;
  }
};
