import type { Assignment, Engineer } from '../types';
import api from './api';

export const engineersService = {
  async getAllEngineers() {
    const response = await api.get<{ success: boolean; data: Engineer[] }>('/engineers');
    return response.data.data;
  },

  // FIX: removed dead payload param — build the body directly from the named args
  async assignEngineer(engineerId: string, siteId: string, alertId?: string) {
    const response = await api.post<{ success: boolean; data: Assignment }>(
      '/engineers/assign',
      {
        engineerId,  // matches req.body.engineerId in the controller
        siteId,      // matches req.body.siteId
        alertId: alertId || null,
      }
    );
    return response.data.data;
  },

  async getMyAssignments() {
    const response = await api.get<{ success: boolean; data: Assignment[] }>(
      '/engineers/my-assignments'
    );
    return response.data.data;
  },

  async getAllAssignments() {
    const response = await api.get<{ success: boolean; data: Assignment[] }>(
      '/engineers/assignments'
    );
    return response.data.data;
  },

  async updateAssignmentStatus(id: string, status: string) {
    const response = await api.patch(`/engineers/assignments/${id}/status`, { status });
    return response.data;
  },
};