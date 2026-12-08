import { apiClient } from '../../../services/apiClient';

export const publicEventApi = {
  async getBySlug(slug) {
    const { data } = await apiClient.get(`/public/events/${slug}`);
    return data.data;
  },

  async register(slug, payload) {
    const { data } = await apiClient.post(`/public/events/${slug}/register`, payload);
    return data.data;
  },

  async getConfirmation(registrationCode) {
    const { data } = await apiClient.get(`/public/registrations/${registrationCode}`);
    return data.data;
  }
};
