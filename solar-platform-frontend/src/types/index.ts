// ─── User / Auth ──────────────────────────────────────────────────────────────

export interface User {
  id: string;
  email: string;
  fullName: string;
  role: 'admin' | 'engineer';
}

export interface LoginCredentials {
  email: string;
  password: string;
}

// Single, correct AuthResponse shape matching the backend response
export interface AuthResponse {
  success: boolean;
  message?: string;
  data: {
    user: User;
    token: string;
    refreshToken: string;
  };
}

export interface InviteEngineerRequest {
  email: string;
  fullName: string;
  phone?: string;
  role: 'engineer';
}

export interface CompleteRegistrationRequest {
  token: string;
  password: string;
}

export interface InvitationValidationResponse {
  success: boolean;
  data?: {
    valid: boolean;
    email?: string;
    fullName?: string;
    expiresAt?: string;
  };
}

export interface Invitation {
  id: string;
  email: string;
  full_name: string;
  phone?: string;
  role: string;
  status: 'pending' | 'completed' | 'expired' | 'cancelled';
  invited_by: string;
  invited_by_profile?: {
    full_name: string;
  };
  expires_at: string;
  created_at: string;
  completed_at?: string;
  user_id?: string;
}

// ─── Site ─────────────────────────────────────────────────────────────────────

export interface Site {
  id: string;
  name: string;
  location: string;
  status: 'online' | 'warning' | 'offline';
  capacity_kw?: number;
  installation_date?: string;
  growatt_site_id?: string;
  last_online_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface SiteMetrics {
  site_id: string;
  power_output?: number;
  efficiency?: number;
  temperature?: number;
  energy_today?: number;
  recorded_at?: string;
}

export interface SiteMetric {
  id: string;
  site_id: string;
  power: number;
  voltage: number;
  battery: number | null;
  temperature: number | null;
  recorded_at: string;
}

export interface Inverter {
  id: string;
  site_id: string;
  serial_number?: string;
  model?: string;
  status?: 'online' | 'warning' | 'offline';
  capacity_kw?: number;
  installed_at?: string;
}

// ─── Alert ────────────────────────────────────────────────────────────────────

export interface Alert {
  id: string;
  site_id: string;
  message: string;
  severity?: 'critical' | 'warning' | 'info';
  acknowledged: boolean;
  acknowledged_at?: string;
  created_at: string;
  sites?: Pick<Site, 'id' | 'name' | 'location'>;
}

// ─── Engineer ─────────────────────────────────────────────────────────────────

export interface EngineerProfile {
  id: string;
  full_name: string;
  phone?: string;
  role: 'engineer';
  created_at: string;
  updated_at: string;
}

export interface Engineer {
  id: string;
  email: string;
  profile?: EngineerProfile;
  // flat fields returned when profiles table is queried directly
  full_name?: string;
  phone?: string;
  role?: string;
}

// ─── Assignment ───────────────────────────────────────────────────────────────

export interface Assignment {
  id: string;
  engineer_id: string;
  site_id: string;
  alert_id: string | null;
  status: 'pending' | 'in_progress' | 'resolved';
  assigned_at: string;
  resolved_at: string | null;
  sites?: {
    id?: string;
    name: string;
    location?: string;
    status?: string;
  };
  alerts?: {
    id?: string;
    message: string;
    severity?: string;
  };
}

// ─── Report ───────────────────────────────────────────────────────────────────

export interface Report {
  id: string;
  assignment_id: string;
  engineer_id: string;
  description: string;
  findings?: string;
  created_at: string;
  engineer?: Pick<EngineerProfile, 'id' | 'full_name'>;
  assignments?: Pick<Assignment, 'id' | 'site_id'> & { sites?: Pick<Site, 'name'> };
}