import { apiClient } from '../../../services/apiClient';

export const landingPageApi = {
  async get(eventId) {
    const { data } = await apiClient.get(`/events/${eventId}/landing-page`);
    return data.data.landingPage;
  },

  async save(eventId, config) {
    const { data } = await apiClient.put(`/events/${eventId}/landing-page`, config);
    return data.data.landingPage;
  },

  async applyTemplate(eventId, templateId) {
    const { data } = await apiClient.post(
      `/events/${eventId}/landing-page/apply-template`,
      { templateId }
    );
    return data.data.landingPage;
  }
};
