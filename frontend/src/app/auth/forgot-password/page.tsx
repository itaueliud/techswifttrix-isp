'use client';
import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { authApi } from '@/lib/api';
import { Wifi, ArrowLeft, Mail, Lock, Eye, EyeOff } from 'lucide-react';
import { Suspense } from 'react';

function ForgotContent() {
  const params = useSearchParams();
  const router = useRouter();
  const resetToken = params?.get('token') || '';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const sendReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await authApi.forgotPassword(email);
      setSent(true);
      toast.success('Reset email sent!');
    } catch { toast.error('Failed to send reset email'); }
    finally { setLoading(false); }
  };

  const doReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirm) { toast.error('Passwords do not match'); return; }
    if (password.length < 8) { toast.error('Password must be at least 8 characters'); return; }
    setLoading(true);
    try {
      await authApi.resetPassword(resetToken, password);
      toast.success('Password reset! Please log in.');
      router.push('/auth/login');
    } catch (e: any) { toast.error(e.response?.data?.message || 'Reset failed or link expired'); }
    finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen bg-[#080f0c] bg-mesh flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 mb-4">
            <div className="w-10 h-10 bg-brand-500 rounded-xl flex items-center justify-center shadow-[0_0_20px_#14b86e50]">
              <Wifi className="w-5 h-5 text-white" />
            </div>
            <span className="text-2xl font-bold text-white">mtaaWIFI</span>
          </div>
        </div>

        {resetToken ? (
          /* Reset Password Form */
          <div className="card p-6 space-y-4">
            <h2 className="text-lg font-semibold text-white">Set New Password</h2>
            <p className="text-[#6b9e7e] text-sm">Enter a new secure password for your account.</p>
            <form onSubmit={doReset} className="space-y-4">
              <div>
                <label className="label">New Password</label>
                <div className="relative">
                  <input type={showPass ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} placeholder="Min 8 characters" className="input pr-10" required />
                  <button type="button" onClick={() => setShowPass(!showPass)} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6b9e7e]">
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <div>
                <label className="label">Confirm Password</label>
                <input type="password" value={confirm} onChange={e => setConfirm(e.target.value)} placeholder="Repeat password" className="input" required />
              </div>
              <button type="submit" disabled={loading} className="btn-primary w-full py-3">
                {loading ? 'Resetting…' : 'Reset Password'}
              </button>
            </form>
          </div>
        ) : sent ? (
          /* Email sent confirmation */
          <div className="card p-6 text-center space-y-4">
            <div className="w-14 h-14 bg-brand-500/20 rounded-full flex items-center justify-center mx-auto">
              <Mail className="w-7 h-7 text-brand-400" />
            </div>
            <h2 className="text-lg font-semibold text-white">Check Your Email</h2>
            <p className="text-[#6b9e7e] text-sm">If <span className="text-white">{email}</span> is registered, you'll receive a password reset link shortly.</p>
            <Link href="/auth/login" className="btn-secondary w-full py-3 flex items-center justify-center gap-2">
              <ArrowLeft className="w-4 h-4" />Back to Login
            </Link>
          </div>
        ) : (
          /* Forgot Password Form */
          <div className="card p-6 space-y-4">
            <h2 className="text-lg font-semibold text-white">Forgot Password</h2>
            <p className="text-[#6b9e7e] text-sm">Enter your account email and we'll send a reset link.</p>
            <form onSubmit={sendReset} className="space-y-4">
              <div>
                <label className="label">Email Address</label>
                <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@yourisp.com" className="input" required />
              </div>
              <button type="submit" disabled={loading} className="btn-primary w-full py-3">
                {loading ? 'Sending…' : 'Send Reset Link'}
              </button>
            </form>
          </div>
        )}

        <Link href="/auth/login" className="flex items-center justify-center gap-1 text-[#6b9e7e] text-sm mt-4 hover:text-brand-400 transition-colors">
          <ArrowLeft className="w-3 h-3" />Back to Login
        </Link>
      </div>
    </div>
  );
}

export default function ForgotPasswordPage() {
  return <Suspense fallback={<div className="min-h-screen bg-[#080f0c] flex items-center justify-center"><div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" /></div>}><ForgotContent /></Suspense>;
}
