import { apiClient } from '../../../services/apiClient';

export const ticketsApi = {
  async list(eventId) {
    const { data } = await apiClient.get(`/events/${eventId}/tickets`);
    return data.data.tickets;
  },

  async create(eventId, payload) {
    const { data } = await apiClient.post(`/events/${eventId}/tickets`, payload);
    return data.data.ticket;
  },

  async update(eventId, ticketId, payload) {
    const { data } = await apiClient.patch(`/events/${eventId}/tickets/${ticketId}`, payload);
    return data.data.ticket;
  },

  async remove(eventId, ticketId) {
    const { data } = await apiClient.delete(`/events/${eventId}/tickets/${ticketId}`);
    return data.data;
  }
};
