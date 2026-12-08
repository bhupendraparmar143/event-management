import { apiClient } from '../../../services/apiClient';

export const registrationFormApi = {
  async get(eventId) {
    const { data } = await apiClient.get(`/events/${eventId}/registration-form`);
    return data.data.form;
  },

  async save(eventId, fields) {
    const { data } = await apiClient.put(`/events/${eventId}/registration-form`, {
      fields
    });
    return data.data.form;
  }
};
