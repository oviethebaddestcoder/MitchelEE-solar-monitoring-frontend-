import api from './api';

export interface CreateReportPayload {
  assignmentId: string;
  description: string;
  findings?: string;
}

export const reportsService = {
  createReport: async (data: CreateReportPayload) => {
    const res = await api.post('/reports', data);
    return res.data.data;
  },

  getReportsByAssignment: async (assignmentId: string) => {
    const res = await api.get(`/reports/assignment/${assignmentId}`);
    return res.data.data;
  },

  getReportsBySite: async (siteId: string) => {
    const res = await api.get(`/reports/site/${siteId}`);
    return res.data.data;
  },
};