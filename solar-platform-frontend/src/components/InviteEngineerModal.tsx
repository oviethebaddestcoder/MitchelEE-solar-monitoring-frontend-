import { useState } from 'react';
import { 
  X, 
  Mail, 
  User, 
  Phone, 
  Send, 
  Loader2, 
  CheckCircle2,
  
} from 'lucide-react';
import toast from 'react-hot-toast';
import { authService } from '../services/auth.service';

interface InviteEngineerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export default function InviteEngineerModal({ isOpen, onClose, onSuccess }: InviteEngineerModalProps) {
  const [form, setForm] = useState({
    email: '',
    fullName: '',
    phone: '',
    role: 'engineer' as const,
  });
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [invitationResult, setInvitationResult] = useState<{
    email: string;
    expiresAt: string;
    inviteLink?: string;
  } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!form.email || !form.fullName) {
      toast.error('Please fill in all required fields');
      return;
    }

    setIsSubmitting(true);
    
    try {
      const result = await authService.inviteEngineer(form);
      
      if (result.success) {
        toast.success(result.message);
        setInvitationResult({
          email: result.data!.email,
          expiresAt: result.data!.expiresAt,
        });
        onSuccess?.();
        
        // Reset form after delay
        setTimeout(() => {
          setForm({ email: '', fullName: '', phone: '', role: 'engineer' });
        }, 500);
      }
    } catch (error: unknown) {
      const errorMessage = error instanceof Error 
        ? error.message 
        : (error as any)?.response?.data?.error?.message || 'Failed to send invitation';
      toast.error(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    setInvitationResult(null);
    setForm({ email: '', fullName: '', phone: '', role: 'engineer' });
    onClose();
  };

 

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={handleClose} />
      
      <div className="relative w-full max-w-md bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100">
          <div>
            <h3 className="text-gray-900 font-black text-lg">Invite Engineer</h3>
            <p className="text-gray-400 text-xs mt-0.5">Send invitation via email</p>
          </div>
          <button 
            onClick={handleClose}
            className="text-gray-400 hover:text-gray-700 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {invitationResult ? (
          /* Success State */
          <div className="p-6 text-center">
            <div className="w-16 h-16 rounded-full bg-emerald-50 flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="w-8 h-8 text-emerald-500" />
            </div>
            <h4 className="text-gray-900 font-bold mb-2">Invitation Sent!</h4>
            <p className="text-gray-500 text-sm mb-4">
              An invitation email has been sent to <strong>{invitationResult.email}</strong>
            </p>
            <div className="bg-gray-50 rounded-xl p-4 border border-gray-100 mb-4">
              <p className="text-xs text-gray-400 uppercase tracking-widest mb-1">Expires</p>
              <p className="text-gray-700 text-sm font-semibold">
                {new Date(invitationResult.expiresAt).toLocaleString('en-GB')}
              </p>
            </div>
            <button
              onClick={handleClose}
              className="w-full py-3 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold text-sm transition-all border border-gray-200"
            >
              Close
            </button>
          </div>
        ) : (
          /* Form */
          <form onSubmit={handleSubmit} className="p-6 space-y-4 bg-gray-50">
            {/* Full Name */}
            <div>
              <label className="text-xs text-gray-500 tracking-widest uppercase block mb-2 font-semibold">
                Full Name *
              </label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  value={form.fullName}
                  onChange={(e) => setForm(f => ({ ...f, fullName: e.target.value }))}
                  placeholder="John Doe"
                  className="w-full bg-white border border-gray-200 rounded-xl py-3 pl-10 pr-4 text-gray-800 text-sm placeholder-gray-400 focus:outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-100 transition-all"
                  required
                />
              </div>
            </div>

            {/* Email */}
            <div>
              <label className="text-xs text-gray-500 tracking-widest uppercase block mb-2 font-semibold">
                Email Address *
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm(f => ({ ...f, email: e.target.value }))}
                  placeholder="john@company.com"
                  className="w-full bg-white border border-gray-200 rounded-xl py-3 pl-10 pr-4 text-gray-800 text-sm placeholder-gray-400 focus:outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-100 transition-all"
                  required
                />
              </div>
            </div>

            {/* Phone */}
            <div>
              <label className="text-xs text-gray-500 tracking-widest uppercase block mb-2 font-semibold">
                Phone Number
              </label>
              <div className="relative">
                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm(f => ({ ...f, phone: e.target.value }))}
                  placeholder="+1 (555) 000-0000"
                  className="w-full bg-white border border-gray-200 rounded-xl py-3 pl-10 pr-4 text-gray-800 text-sm placeholder-gray-400 focus:outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-100 transition-all"
                />
              </div>
            </div>

            {/* Role (read-only) */}
            <div>
              <label className="text-xs text-gray-500 tracking-widest uppercase block mb-2 font-semibold">
                Role
              </label>
              <div className="w-full bg-amber-50 border border-amber-200 rounded-xl py-3 px-4 text-amber-700 text-sm font-semibold">
                Field Engineer
              </div>
              <p className="text-gray-400 text-[11px] mt-1">
                Engineers are invited with restricted permissions
              </p>
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 text-white font-black text-sm transition-all disabled:opacity-50 shadow-lg flex items-center justify-center gap-2"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Sending Invitation...
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  Send Invitation
                </>
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}