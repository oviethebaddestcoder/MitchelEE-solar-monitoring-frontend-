import type { Alert } from '../types';
import api from './api';


export const alertsService = {
  async getCriticalAlerts() {
    const response = await api.get<{ success: boolean; data: Alert[] }>('/alerts/critical');
    return response.data.data;
  },

  async acknowledgeAlert(id: string) {
    const response = await api.patch(`/alerts/${id}/acknowledge`);
    return response.data;
  },
};