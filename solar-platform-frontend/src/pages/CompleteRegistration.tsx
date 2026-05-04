import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { 
  Sun, 
  Lock, 
  Eye, 
  EyeOff, 
  CheckCircle2, 
  AlertCircle, 
  Loader2,
  ArrowRight,
  ShieldCheck
} from 'lucide-react';
import toast from 'react-hot-toast';
import { authService } from '../services/auth.service';
import { useAuthStore } from '../stores/authStore';

export default function CompleteRegistration() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { setAuth } = useAuthStore();
  
  const token = searchParams.get('token');
  
  const [isValidating, setIsValidating] = useState(true);
  const [isValid, setIsValid] = useState(false);
  const [invitationData, setInvitationData] = useState<{
    email: string;
    fullName: string;
    expiresAt: string;
  } | null>(null);
  
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isComplete, setIsComplete] = useState(false);

  // Validate token on mount
  useEffect(() => {
    if (!token) {
      setIsValidating(false);
      setIsValid(false);
      return;
    }

    const validateToken = async () => {
      try {
        const result = await authService.validateInvitationToken(token);
        
        if (result.success && result.data?.valid) {
          setIsValid(true);
          setInvitationData({
            email: result.data.email!,
            fullName: result.data.fullName!,
            expiresAt: result.data.expiresAt!,
          });
        } else {
          setIsValid(false);
        }
      } catch (error) {
        console.error('Validation error:', error);
        setIsValid(false);
      } finally {
        setIsValidating(false);
      }
    };

    validateToken();
  }, [token]);

  const validatePassword = (pass: string): string | null => {
    if (pass.length < 8) return 'Password must be at least 8 characters';
    if (!/[A-Z]/.test(pass)) return 'Must contain at least one uppercase letter';
    if (!/[a-z]/.test(pass)) return 'Must contain at least one lowercase letter';
    if (!/[0-9]/.test(pass)) return 'Must contain at least one number';
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!token) return;
    
    // Validation
    if (password !== confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }
    
    const passwordError = validatePassword(password);
    if (passwordError) {
      toast.error(passwordError);
      return;
    }

    setIsSubmitting(true);
    
    try {
      const result = await authService.completeRegistration({
        token,
        password,
      });

      if (result.success && result.data) {
        // Auto-login: store auth data
        setAuth(result.data.user, result.data.token, result.data.refreshToken);
        
        toast.success('Registration completed successfully!');
        setIsComplete(true);
        
        // Redirect to engineer dashboard after a brief delay
        setTimeout(() => {
          navigate('/engineer', { replace: true });
        }, 1500);
      }
    } catch (error: any) {
      toast.error(error?.response?.data?.error?.message || 'Failed to complete registration');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Loading state
  if (isValidating) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-8 h-8 text-amber-500 animate-spin" />
          <p className="text-gray-500 text-sm">Validating your invitation...</p>
        </div>
      </div>
    );
  }

  // Invalid or expired token
  if (!isValid || !token) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-2xl border border-gray-200 p-8 shadow-lg text-center">
          <div className="w-16 h-16 rounded-full bg-red-50 flex items-center justify-center mx-auto mb-4">
            <AlertCircle className="w-8 h-8 text-red-500" />
          </div>
          <h1 className="text-xl font-black text-gray-900 mb-2">Invalid Invitation</h1>
          <p className="text-gray-500 text-sm mb-6">
            This invitation link is invalid, expired, or has already been used. 
            Please contact your administrator for a new invitation.
          </p>
          <button
            onClick={() => window.location.href = 'mailto:admin@yourcompany.com'}
            className="w-full py-3 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold text-sm transition-all border border-gray-200"
          >
            Contact Administrator
          </button>
        </div>
      </div>
    );
  }

  // Success state
  if (isComplete) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-2xl border border-gray-200 p-8 shadow-lg text-center">
          <div className="w-16 h-16 rounded-full bg-emerald-50 flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 className="w-8 h-8 text-emerald-500" />
          </div>
          <h1 className="text-xl font-black text-gray-900 mb-2">Welcome Aboard!</h1>
          <p className="text-gray-500 text-sm mb-6">
            Your account has been created successfully. Redirecting to your dashboard...
          </p>
          <div className="w-full h-1 bg-gray-100 rounded-full overflow-hidden">
            <div className="h-full bg-emerald-500 animate-[shrink_1.5s_ease-in-out]" />
          </div>
        </div>
      </div>
    );
  }

  // Registration form
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center mx-auto mb-4 shadow-lg">
            <Sun className="w-6 h-6 text-white" />
          </div>
          <h1 className="text-2xl font-black text-gray-900">Complete Registration</h1>
          <p className="text-gray-500 text-sm mt-1">
            Set up your password to get started
          </p>
        </div>

        {/* Card */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-lg">
          {/* User Info */}
          <div className="bg-amber-50 rounded-xl p-4 border border-amber-100 mb-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-amber-100 to-orange-100 flex items-center justify-center border border-amber-200">
                <span className="text-amber-600 font-black text-sm">
                  {invitationData?.fullName?.[0] ?? 'E'}
                </span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-gray-800 font-semibold text-sm truncate">
                  {invitationData?.fullName}
                </p>
                <p className="text-gray-500 text-xs truncate">
                  {invitationData?.email}
                </p>
              </div>
            </div>
            <div className="mt-3 flex items-center gap-2 text-xs text-amber-600">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Field Engineer Role</span>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Password */}
            <div>
              <label className="text-xs text-gray-500 tracking-widest uppercase block mb-2 font-semibold">
                Password *
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Create a strong password"
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl py-3 pl-10 pr-12 text-gray-800 text-sm placeholder-gray-400 focus:outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-100 transition-all"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {/* Password requirements */}
              <div className="mt-2 space-y-1">
                {[
                  { label: 'At least 8 characters', valid: password.length >= 8 },
                  { label: 'One uppercase letter', valid: /[A-Z]/.test(password) },
                  { label: 'One lowercase letter', valid: /[a-z]/.test(password) },
                  { label: 'One number', valid: /[0-9]/.test(password) },
                ].map(({ label, valid }) => (
                  <div key={label} className="flex items-center gap-2">
                    <div className={`w-1.5 h-1.5 rounded-full ${valid ? 'bg-emerald-400' : 'bg-gray-300'}`} />
                    <span className={`text-[11px] ${valid ? 'text-emerald-600' : 'text-gray-400'}`}>
                      {label}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Confirm Password */}
            <div>
              <label className="text-xs text-gray-500 tracking-widest uppercase block mb-2 font-semibold">
                Confirm Password *
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type={showConfirm ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm your password"
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl py-3 pl-10 pr-12 text-gray-800 text-sm placeholder-gray-400 focus:outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-100 transition-all"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm(!showConfirm)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {confirmPassword && password !== confirmPassword && (
                <p className="text-red-500 text-xs mt-1">Passwords do not match</p>
              )}
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={isSubmitting || !password || !confirmPassword || password !== confirmPassword}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 text-white font-black text-sm transition-all disabled:opacity-50 shadow-lg flex items-center justify-center gap-2"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Creating Account...
                </>
              ) : (
                <>
                  Complete Registration
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Expiry notice */}
          <p className="text-center text-gray-400 text-xs mt-4">
            Invitation expires on{' '}
            {invitationData?.expiresAt 
              ? new Date(invitationData.expiresAt).toLocaleDateString('en-GB', {
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })
              : '—'
            }
          </p>
        </div>

        {/* Footer */}
        <p className="text-center text-gray-400 text-xs mt-6">
          Already have an account?{' '}
          <button 
            onClick={() => navigate('/login')}
            className="text-amber-600 hover:text-amber-700 font-semibold"
          >
            Sign in
          </button>
        </p>
      </div>
    </div>
  );
}