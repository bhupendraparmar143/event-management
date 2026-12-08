import { apiClient } from '../../../services/apiClient';

export const dashboardApi = {
  async getOverview() {
    const { data } = await apiClient.get('/dashboard/overview');
    return data.data;
  }
};
