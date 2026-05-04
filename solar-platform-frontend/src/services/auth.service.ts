import type { 
  AuthResponse, 
  LoginCredentials, 
  InviteEngineerRequest, 
  CompleteRegistrationRequest,
  InvitationValidationResponse 
} from '../types';
import api from './api';

export const authService = {
  async login(credentials: LoginCredentials): Promise<AuthResponse> {
    const response = await api.post('/auth/login', credentials);
    return response.data;
  },

  // NEW: Admin invites engineer
  async inviteEngineer(data: InviteEngineerRequest): Promise<{
    success: boolean;
    message: string;
    data?: { email: string; expiresAt: string };
  }> {
    const response = await api.post('/auth/admin/invite-engineer', data);
    return response.data;
  },

  // NEW: Validate invitation token (public, no auth needed)
  async validateInvitationToken(token: string): Promise<InvitationValidationResponse> {
    const response = await api.get(`/auth/invitation/validate?token=${encodeURIComponent(token)}`);
    return response.data;
  },

  // NEW: Complete registration with invitation
  async completeRegistration(data: CompleteRegistrationRequest): Promise<AuthResponse> {
    const response = await api.post('/auth/invitation/complete', data);
    return response.data;
  },

  // NEW: Get pending invitations (admin only)
  async getPendingInvitations() {
    const response = await api.get('/auth/admin/invitations');
    return response.data;
  },

  // NEW: Cancel invitation (admin only)
  async cancelInvitation(invitationId: string) {
    const response = await api.post(`/auth/admin/invitations/${invitationId}/cancel`);
    return response.data;
  },

  // NEW: Resend invitation (admin only)
  async resendInvitation(invitationId: string) {
    const response = await api.post(`/auth/admin/invitations/${invitationId}/resend`);
    return response.data;
  },

  logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('refreshToken');
  },
};