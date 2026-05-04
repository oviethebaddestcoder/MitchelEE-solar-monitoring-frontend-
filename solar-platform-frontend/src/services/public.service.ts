import { publicApi } from './api';

interface PublicOverview {
  summary: {
    totalSites: number;
    onlineSites: number;
    offlineSites: number;
    warningSites: number;
    currentPower: number;
    lastUpdated: string;
  };
  sites: Array<{
    id: string;
    name: string;
    location: string;
    status: string;
    metrics: Array<{
      site_id: string;
      power: number;
      voltage: number;
      battery: number | null;
      temperature: number | null;
      recorded_at: string;
    }>;
  }>;
  recentMetrics: Array<{
    site_id: string;
    power: number;
    voltage: number;
    battery: number | null;
    temperature: number | null;
    recorded_at: string;
  }>;
}

export const publicService = {
  /**
   * Get public dashboard overview
   * No authentication required
   */
  async getPublicOverview(): Promise<PublicOverview> {
    const response = await publicApi.get<{ success: boolean; data: PublicOverview }>(
      '/sites/public/overview'
    );
    return response.data.data;
  },
};