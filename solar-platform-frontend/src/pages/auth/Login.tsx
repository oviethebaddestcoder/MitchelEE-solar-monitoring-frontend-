import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Sun, Mail, Lock, ArrowLeft, AlertCircle, Shield, Wrench } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuthStore } from '../../stores/authStore';
import { authService } from '../../services/auth.service';

type Role = 'admin' | 'engineer' | null;

const ROLE_CONFIG = {
  admin: {
    label:       'Administrator',
    icon:        Shield,
    accent:      'from-amber-500/20',
    border:      'border-amber-500/25',
    iconBg:      'bg-amber-500/15',
    iconColor:   'text-amber-400',
    badgeBg:     'bg-amber-500/15 border-amber-500/20 text-amber-400',
    badgeLabel:  'ADMIN ACCESS',
    btnBase:     'bg-amber-500 hover:bg-amber-400',
    focusRing:   'focus:border-amber-500/40',
    spinnerColor:'border-t-amber-400',
  },
  engineer: {
    label:       'Field Engineer',
    icon:        Wrench,
    accent:      'from-cyan-500/20',
    border:      'border-cyan-500/25',
    iconBg:      'bg-cyan-500/15',
    iconColor:   'text-cyan-400',
    badgeBg:     'bg-cyan-500/15 border-cyan-500/20 text-cyan-400',
    badgeLabel:  'ENGINEER ACCESS',
    btnBase:     'bg-cyan-500 hover:bg-cyan-400',
    focusRing:   'focus:border-cyan-500/40',
    spinnerColor:'border-t-cyan-400',
  },
  default: {
    label:       'Sign In',
    icon:        Sun,
    accent:      'from-white/5',
    border:      'border-white/10',
    iconBg:      'bg-white/10',
    iconColor:   'text-white',
    badgeBg:     'bg-white/10 border-white/10 text-gray-400',
    badgeLabel:  'SECURE LOGIN',
    btnBase:     'bg-white/15 hover:bg-white/20',
    focusRing:   'focus:border-white/20',
    spinnerColor:'border-t-white',
  },
} as const;

export default function Login() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const role = searchParams.get('role') as Role;
  const { setAuth } = useAuthStore();

  const [formData, setFormData] = useState({ email: '', password: '' });
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState('');

  const cfg = role === 'admin'
    ? ROLE_CONFIG.admin
    : role === 'engineer'
    ? ROLE_CONFIG.engineer
    : ROLE_CONFIG.default;

  const RoleIcon = cfg.icon;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await authService.login(formData);
      const { user, token, refreshToken } = response.data;

      if (!user || !token) throw new Error('Invalid response from server');

      const normalizedRole = user.role?.toLowerCase();

      if (normalizedRole !== 'admin' && normalizedRole !== 'engineer') {
        throw new Error('Unauthorized role.');
      }

      // Store with normalized lowercase role
      const normalizedUser = { ...user, role: normalizedRole as 'admin' | 'engineer' };
      setAuth(normalizedUser, token, refreshToken);

// ADD THIS:
const state = useAuthStore.getState();
console.log('STATE AFTER SETAUTH:', {
  isAuthenticated: state.isAuthenticated,
  role: state.user?.role,
  token: !!state.token,
});

navigate('/engineer', { replace: true });

      toast.success(`Welcome back, ${user.fullName}!`);

    
      if (normalizedRole === 'admin') navigate('/admin', { replace: true });
      else navigate('/engineer', { replace: true });

    } catch (err: any) {
      const message = err.response?.data?.message || err.message || 'Invalid credentials.';
      setError(message);
      toast.error(message);
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0f1e] flex items-center justify-center p-4 relative overflow-hidden">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@300;400;500;600;700&display=swap');
        * { font-family: 'Space Grotesk', sans-serif; }
      `}</style>

      <div className={`absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full blur-3xl pointer-events-none opacity-20
        ${role === 'admin' ? 'bg-amber-500' : role === 'engineer' ? 'bg-cyan-500' : 'bg-white'}`}
      />
      <div className="absolute inset-0 pointer-events-none opacity-[0.025]"
        style={{ backgroundImage: 'linear-gradient(#fff 1px,transparent 1px),linear-gradient(90deg,#fff 1px,transparent 1px)', backgroundSize: '60px 60px' }}
      />

      <div className="relative z-10 w-full max-w-md">

        <button
          onClick={() => navigate('/')}
          className="mb-8 flex items-center gap-2 text-gray-600 hover:text-white text-sm font-semibold transition-colors group"
        >
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
          Back to selection
        </button>

        <div className={`rounded-2xl bg-[#0d1424] border ${cfg.border} overflow-hidden relative`}>
          <div className={`absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-current to-transparent ${cfg.iconColor} opacity-40`} />
          <div className={`absolute inset-0 bg-gradient-to-br ${cfg.accent} to-transparent pointer-events-none`} />

          <div className="relative z-10 p-8 sm:p-10">

            <div className="text-center mb-10">
              <span className={`inline-flex items-center px-3 py-1 rounded-full text-[10px] font-black tracking-widest border mb-5 ${cfg.badgeBg}`}>
                {cfg.badgeLabel}
              </span>
              <div className={`w-16 h-16 rounded-2xl ${cfg.iconBg} flex items-center justify-center mx-auto mb-5`}>
                <RoleIcon className={`w-8 h-8 ${cfg.iconColor}`} strokeWidth={1.5} />
              </div>
              <h1 className="text-3xl font-black text-white tracking-tight">{cfg.label}</h1>
              <p className="text-gray-500 text-sm mt-2">Sign in to access your dashboard</p>
            </div>

            {error && (
              <div className="mb-6 flex items-start gap-3 px-4 py-3.5 rounded-xl bg-red-500/10 border border-red-500/20">
                <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
                <p className="text-red-400 text-sm">{error}</p>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="block text-[11px] font-bold text-gray-500 tracking-widest uppercase mb-2">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-600" />
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={e => setFormData(f => ({ ...f, email: e.target.value }))}
                    disabled={loading}
                    placeholder="you@example.com"
                    className={`w-full bg-white/5 border border-white/8 ${cfg.focusRing} rounded-xl py-3.5 pl-11 pr-4 text-white text-sm placeholder-gray-700 focus:outline-none transition-colors disabled:opacity-50`}
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-500 tracking-widest uppercase mb-2">
                  Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-600" />
                  <input
                    type="password"
                    required
                    value={formData.password}
                    onChange={e => setFormData(f => ({ ...f, password: e.target.value }))}
                    disabled={loading}
                    placeholder="••••••••••"
                    className={`w-full bg-white/5 border border-white/8 ${cfg.focusRing} rounded-xl py-3.5 pl-11 pr-4 text-white text-sm placeholder-gray-700 focus:outline-none transition-colors disabled:opacity-50`}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className={`w-full py-3.5 rounded-xl ${cfg.btnBase} text-black font-black text-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed mt-2 flex items-center justify-center gap-2.5`}
              >
                {loading ? (
                  <>
                    <div className={`w-4 h-4 rounded-full border-2 border-black/20 ${cfg.spinnerColor} animate-spin`} />
                    Signing in…
                  </>
                ) : (
                  <>
                    <RoleIcon className="w-4 h-4" />
                    Sign In as {cfg.label}
                  </>
                )}
              </button>
            </form>

            <p className="text-center text-gray-700 text-xs mt-8">
              Protected by JWT authentication · Secure connection
            </p>
          </div>
        </div>

        {role && (
          <div className="mt-6 text-center">
            <p className="text-gray-600 text-sm">
              Wrong portal?{' '}
              <button
                onClick={() => navigate(role === 'admin' ? '/login?role=engineer' : '/login?role=admin')}
                className="text-gray-400 hover:text-white font-semibold transition-colors underline underline-offset-2"
              >
                Switch to {role === 'admin' ? 'engineer' : 'admin'} login
              </button>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}