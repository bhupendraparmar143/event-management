import { apiClient } from '../../../services/apiClient';

export const authApi = {
  async register(formData) {
    const { data } = await apiClient.post('/auth/register', formData);
    return data.data;
  },

  async login(credentials) {
    const { data } = await apiClient.post('/auth/login', credentials);
    return data.data;
  },

  async logout() {
    const { data } = await apiClient.post('/auth/logout');
    return data.data;
  },

  async getMe() {
    const { data } = await apiClient.get('/auth/me');
    return data.data.organization;
  },

  async updateMe(formData) {
    const { data } = await apiClient.patch('/organizations/me', formData);
    return data.data.organization;
  }
};
