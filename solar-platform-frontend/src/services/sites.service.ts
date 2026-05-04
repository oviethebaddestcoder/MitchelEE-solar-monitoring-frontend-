import api from './api';

export const sitesService = {
  getAllSites: async () => {
    const res = await api.get('/sites');
    return res.data.data;
  },

  getSiteById: async (id: string) => {
    const res = await api.get(`/sites/${id}`);
    return res.data.data;
  },

  getSiteMetrics: async (id: string) => {
    const res = await api.get(`/sites/${id}/metrics`);
    return res.data.data;
  },

  getSiteInverters: async (id: string) => {
    const res = await api.get(`/sites/${id}/inverters`);
    return res.data.data;
  },

  getPublicOverview: async () => {
    const res = await api.get('/sites/public/overview');
    return res.data.data;
  },
};