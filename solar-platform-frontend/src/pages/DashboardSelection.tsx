import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mail, Lock, ArrowRight, BarChart3, Eye, EyeOff, AlertCircle } from 'lucide-react';
import { useAuthStore } from '../stores/authStore';
import { authService } from '../services/auth.service';
import toast from 'react-hot-toast';

// 👇 Add your logo files to src/assets/ and update these paths
import NTBLCPLogo from '../assets/ntcpl.png';
import MitcheleeEngineeringLogo from '../assets/Solar.png';
import GlobalFundLogo from '../assets/global.png';

const BG_IMAGE = 'https://images.unsplash.com/photo-1509391366360-2e959784a276?auto=format&fit=crop&w=2400&q=80';

export default function DashboardSelection() {
  const navigate = useNavigate();
  const { setAuth } = useAuthStore();

  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw]     = useState(false);
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await authService.login({ email, password });
      const { user, token, refreshToken } = response.data;

      if (!user || !token) throw new Error('Invalid response from server');

      const normalizedRole = user.role?.toLowerCase();

      if (normalizedRole !== 'admin' && normalizedRole !== 'engineer') {
        throw new Error('Unauthorized role.');
      }

      const normalizedUser = { ...user, role: normalizedRole as 'admin' | 'engineer' };
      setAuth(normalizedUser, token, refreshToken);

      toast.success(`Welcome, ${user.fullName}`);

      if (normalizedRole === 'admin') navigate('/admin', { replace: true });
      else navigate('/engineer', { replace: true });

    } catch (err: any) {
      const msg = err.response?.data?.message || err.message || 'Invalid credentials.';
      setError(msg);
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex relative overflow-hidden bg-[#0a0c0f]">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&family=JetBrains+Mono:wght@400;500&display=swap');
        * { font-family: 'Inter', sans-serif; }
        .mono { font-family: 'JetBrains Mono', monospace; }
        input:-webkit-autofill,
        input:-webkit-autofill:hover,
        input:-webkit-autofill:focus {
          -webkit-box-shadow: 0 0 0px 1000px #13181f inset !important;
          -webkit-text-fill-color: #fff !important;
          caret-color: white;
        }
      `}</style>

      {/* Background image */}
      <div className="absolute inset-0">
        <img src={BG_IMAGE} alt="Solar farm" className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-black/55" />
        <div className="absolute inset-0 bg-gradient-to-r from-black/30 via-transparent to-black/70" />
      </div>

      {/* Left — Branding */}
      <div className="relative z-10 flex-1 flex-col justify-between p-10 lg:p-16 hidden md:flex">

        {/* Top: NTBLCP + Mitchelee Engineering logos */}
        <div className="flex items-center gap-6">
          {/* NTBLCP Logo */}
          <div className="flex items-center gap-3">
            <img src={NTBLCPLogo} alt="NTBLCP" className="w-12 h-12 object-contain" />
            <div>
              <p className="text-white font-bold text-xs tracking-widest uppercase leading-tight">NTBLCP</p>
              <p className="text-white/50 text-[10px] tracking-wide leading-tight mt-0.5">Medical Lab</p>
            </div>
          </div>

          <div className="w-px h-8 bg-white/15" />

          {/* Mitchelee Engineering Logo */}
          <div className="flex items-center gap-3">
            <img src={MitcheleeEngineeringLogo} alt="Mitchelee Engineering" className="w-10 h-10 object-contain" />
            <div>
              <p className="text-white font-bold text-xs tracking-widest uppercase leading-tight">Mitchelee</p>
              <p className="text-white/50 text-[10px] tracking-wide leading-tight mt-0.5">Engineering Limited</p>
            </div>
          </div>
        </div>

        <div>
          <p className="text-white/40 text-xs tracking-[0.3em] uppercase font-medium mb-4 mono">
            Solar Power Monitoring Platform
          </p>
          <h1 className="text-white text-4xl lg:text-5xl font-extrabold leading-tight tracking-tight mb-4">
            NTBLCP Medical Lab<br />Solar Power<br />Monitoring
          </h1>
          <p className="text-white/40 text-sm font-light leading-relaxed max-w-xs">
            Real-time solar inverter monitoring, field engineer coordination, and site analytics — all in one platform.
          </p>

          <div className="flex items-center gap-8 mt-10">
            {[
              { value: '24/7', label: 'Monitoring' },
              { value: 'Live', label: 'Data Sync' },
              { value: '100%', label: 'Uptime Goal' },
            ].map(s => (
              <div key={s.label}>
                <p className="text-white font-bold text-xl mono">{s.value}</p>
                <p className="text-white/35 text-xs tracking-wide mt-0.5">{s.label}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom: Sponsored by Global Fund */}
        <div className="flex flex-col gap-2">
          <p className="text-white/25 text-[10px] tracking-widest uppercase">Sponsored by</p>
          <div className="flex items-center gap-3">
            <img src={GlobalFundLogo} alt="Global Fund" className="h-8 object-contain" />
            <p className="text-white/50 text-xs font-medium tracking-wide">Global Fund</p>
          </div>
          <p className="text-white/25 text-xs mt-1">
            © {new Date().getFullYear()} NTBLCP Medical Lab Solar Power Monitoring. All rights reserved.
          </p>
        </div>
      </div>

      {/* Right — Login Panel */}
      <div className="relative z-10 w-full md:w-[440px] lg:w-[480px] flex flex-col bg-[#0d1117]/90 backdrop-blur-md border-l border-white/5">

        {/* Mobile header — show all logos stacked */}
        <div className="flex items-center justify-between gap-3 p-5 md:hidden border-b border-white/5">
          <div className="flex items-center gap-2">
            <img src={NTBLCPLogo} alt="NTBLCP" className="w-8 h-8 object-contain" />
            <p className="text-white font-bold text-xs tracking-widest uppercase">NTBLCP</p>
          </div>
          <div className="w-px h-6 bg-white/15" />
          <div className="flex items-center gap-2">
            <img src={MitcheleeEngineeringLogo} alt="Mitchelee Engineering" className="w-7 h-7 object-contain" />
            <p className="text-white font-bold text-xs tracking-widest uppercase">Mitchelee Eng.</p>
          </div>
        </div>

        <div className="flex-1 flex flex-col justify-center px-8 lg:px-12 py-12">

          <div className="mb-10">
            <div className="flex items-center gap-2 mb-6">
              <div className="w-1 h-5 bg-white rounded-full" />
              <p className="text-white/40 text-xs tracking-[0.25em] uppercase font-medium">Secure Access</p>
            </div>
            <h2 className="text-white text-2xl font-bold tracking-tight mb-1">Sign in to continue</h2>
            <p className="text-white/35 text-sm">Enter your credentials to access your dashboard.</p>
          </div>

          {error && (
            <div className="mb-6 flex items-start gap-3 px-4 py-3 rounded-lg bg-red-500/8 border border-red-500/20">
              <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
              <p className="text-red-400 text-sm">{error}</p>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-white/40 text-[11px] font-semibold tracking-widest uppercase mb-2">
                Account
              </label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/20" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  disabled={loading}
                  placeholder="you@ntblcp.gov.ng"
                  className="w-full bg-[#13181f] border border-white/8 rounded-lg py-3.5 pl-11 pr-4 text-white text-sm placeholder-white/15 focus:outline-none focus:border-white/25 transition-colors disabled:opacity-50"
                />
              </div>
            </div>

            <div>
              <label className="block text-white/40 text-[11px] font-semibold tracking-widest uppercase mb-2">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/20" />
                <input
                  type={showPw ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  disabled={loading}
                  placeholder="••••••••••••"
                  className="w-full bg-[#13181f] border border-white/8 rounded-lg py-3.5 pl-11 pr-11 text-white text-sm placeholder-white/15 focus:outline-none focus:border-white/25 transition-colors disabled:opacity-50"
                />
                <button
                  type="button"
                  onClick={() => setShowPw(p => !p)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-white/20 hover:text-white/50 transition-colors"
                >
                  {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 py-3.5 rounded-lg bg-white hover:bg-white/90 text-black font-bold text-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2.5"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 rounded-full border-2 border-black/20 border-t-black animate-spin" />
                  Signing in…
                </>
              ) : (
                <>
                  Login <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <div className="flex items-center gap-4 my-8">
            <div className="flex-1 h-px bg-white/6" />
            <p className="text-white/20 text-xs">or</p>
            <div className="flex-1 h-px bg-white/6" />
          </div>

          <button
            onClick={() => navigate('/dashboard')}
            className="w-full py-3.5 rounded-lg bg-transparent border border-white/10 hover:border-white/25 hover:bg-white/3 text-white/60 hover:text-white font-medium text-sm transition-all flex items-center justify-center gap-2.5 group"
          >
            <BarChart3 className="w-4 h-4 text-white/30 group-hover:text-white/70 transition-colors" />
            View Live Dashboard
            <span className="text-white/25 text-[10px] font-normal tracking-widest uppercase ml-1">Public</span>
          </button>

          {/* Sponsored by Global Fund — login panel footer badge */}
          <div className="mt-6 px-4 py-3 rounded-lg bg-white/3 border border-white/5 flex items-center justify-center gap-3">
            <img src={GlobalFundLogo} alt="Global Fund" className="h-6 object-contain opacity-60" />
            <p className="text-white/30 text-[11px] tracking-wide">
              Sponsored by <span className="text-white/50 font-semibold">Global Fund</span>
            </p>
          </div>

          <div className="mt-4 px-4 py-3 rounded-lg bg-white/3 border border-white/5">
            <p className="text-white/30 text-[11px] leading-relaxed text-center">
              Access level is determined automatically based on your account role.
              Administrators and field engineers use the same login.
            </p>
          </div>
        </div>

        <div className="px-8 lg:px-12 py-5 border-t border-white/5 flex items-center justify-between">
          <p className="text-white/20 text-xs">NTBLCP Solar © {new Date().getFullYear()}</p>
          <div className="flex items-center gap-1.5">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <p className="text-white/25 text-[11px]">System online</p>
          </div>
        </div>
      </div>
    </div>
  );
}