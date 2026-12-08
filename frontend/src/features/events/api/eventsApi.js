import { apiClient } from '../../../services/apiClient';

export const eventsApi = {
  async list(params = {}) {
    const { data } = await apiClient.get('/events', { params });
    return data.data;
  },

  async getById(eventId) {
    const { data } = await apiClient.get(`/events/${eventId}`);
    return data.data.event;
  },

  async create(payload) {
    const { data } = await apiClient.post('/events', payload);
    return data.data.event;
  },

  async update(eventId, payload) {
    const { data } = await apiClient.patch(`/events/${eventId}`, payload);
    return data.data.event;
  },

  async cancel(eventId) {
    const { data } = await apiClient.patch(`/events/${eventId}/cancel`);
    return data.data.event;
  },

  async publish(eventId) {
    const { data } = await apiClient.patch(`/events/${eventId}/publish`);
    return data.data.event;
  },

  async unpublish(eventId) {
    const { data } = await apiClient.patch(`/events/${eventId}/unpublish`);
    return data.data.event;
  },

  async setRegistrationStatus(eventId, isRegistrationOpen) {
    const { data } = await apiClient.patch(`/events/${eventId}/registration-status`, {
      isRegistrationOpen
    });
    return data.data.event;
  },

  async remove(eventId) {
    const { data } = await apiClient.delete(`/events/${eventId}`);
    return data.data;
  },

  async uploadImage(file) {
    const formData = new FormData();
    formData.append('image', file);
    const { data } = await apiClient.post('/uploads/image', formData);
    return data.data;
  },

  async getAnalytics(eventId) {
    const { data } = await apiClient.get(`/events/${eventId}/analytics`);
    return data.data;
  },

  async listParticipants(eventId, params = {}) {
    const { data } = await apiClient.get(`/events/${eventId}/participants`, { params });
    return data.data;
  },

  async exportParticipantsCsv(eventId, params = {}, filename = 'participants.csv') {
    const response = await apiClient.get(`/events/${eventId}/participants/export`, {
      params,
      responseType: 'blob'
    });
    const url = window.URL.createObjectURL(new Blob([response.data], { type: 'text/csv' }));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  }
};
