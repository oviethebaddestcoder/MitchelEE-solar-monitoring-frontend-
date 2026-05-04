import { useState, useEffect } from 'react';
import { 
  Mail, 
  Clock, 
  X, 
  Send,
  Loader2,
  
} from 'lucide-react';
import toast from 'react-hot-toast';
import { authService } from '../services/auth.service';
import type { Invitation } from '../types';

export default function PendingInvitations() {
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [loading, setLoading] = useState(true);

  const loadInvitations = async () => {
    setLoading(true);
    try {
      const result = await authService.getPendingInvitations();
      if (result.success) {
        setInvitations(result.data);
      }
    } catch {
      toast.error('Failed to load invitations');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInvitations();
  }, []);

  const handleCancel = async (id: string) => {
    try {
      await authService.cancelInvitation(id);
      toast.success('Invitation cancelled');
      loadInvitations();
    } catch {
      toast.error('Failed to cancel invitation');
    }
  };

  const handleResend = async (id: string) => {
    try {
      await authService.resendInvitation(id);
      toast.success('Invitation resent');
      loadInvitations();
    } catch {
      toast.error('Failed to resend invitation');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="w-5 h-5 text-amber-500 animate-spin" />
      </div>
    );
  }

  if (invitations.length === 0) {
    return (
      <div className="text-center py-8 text-gray-400 text-sm">
        <Mail className="w-8 h-8 mx-auto mb-2 text-gray-300" />
        No pending invitations
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {invitations.map((inv) => (
        <div 
          key={inv.id} 
          className="flex items-center justify-between bg-white rounded-xl p-4 border border-gray-200 shadow-sm"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-amber-50 flex items-center justify-center border border-amber-100">
              <Mail className="w-5 h-5 text-amber-500" />
            </div>
            <div>
              <p className="text-gray-800 font-semibold text-sm">{inv.full_name}</p>
              <p className="text-gray-400 text-xs">{inv.email}</p>
              <div className="flex items-center gap-2 mt-1">
                <Clock className="w-3 h-3 text-gray-400" />
                <span className="text-gray-400 text-[11px]">
                  Expires {new Date(inv.expires_at).toLocaleDateString()}
                </span>
              </div>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <button
              onClick={() => handleResend(inv.id)}
              className="p-2 rounded-lg text-gray-400 hover:text-amber-600 hover:bg-amber-50 transition-all"
              title="Resend"
            >
              <Send className="w-4 h-4" />
            </button>
            <button
              onClick={() => handleCancel(inv.id)}
              className="p-2 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-all"
              title="Cancel"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}