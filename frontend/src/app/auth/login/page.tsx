'use client';
import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { authApi } from '@/lib/api';
import { useAuthStore } from '@/store/auth.store';
import { Wifi, Eye, EyeOff } from 'lucide-react';
import { Suspense } from 'react';

function LoginContent() {
  const router = useRouter();
  const params = useSearchParams();
  const { setAuth } = useAuthStore();
  const [mode, setMode] = useState<'provider'|'admin'>(params?.get('role') === 'admin' ? 'admin' : 'provider');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const fn = mode==='admin' ? authApi.loginAdmin : authApi.loginProvider;
      const { data } = await fn(email, password);
      const user = mode==='admin'
        ? { ...data.admin, userType: 'admin' as const }
        : { ...data.provider, userType: 'provider' as const };
      setAuth(user, data.tokens.accessToken, data.tokens.refreshToken);
      toast.success(`Welcome back!`);
      router.push(mode==='admin' ? '/admin/dashboard' : '/provider/dashboard');
    } catch(err: any) {
      const status = err?.response?.status;
      const message = status === 401
        ? 'Invalid credentials'
        : err?.response?.data?.message || 'Authentication service unavailable';
      toast.error(message);
    }
    finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen bg-[#080f0c] bg-mesh flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 mb-4">
            <div className="w-10 h-10 bg-brand-500 rounded-xl flex items-center justify-center shadow-[0_0_20px_#14b86e50]">
              <Wifi className="w-5 h-5 text-white"/>
            </div>
            <span className="text-2xl font-bold text-white">mtaaWIFI</span>
          </div>
          <p className="text-[#6b9e7e] text-sm">ISP Hotspot Management Platform</p>
        </div>

        <div className="flex bg-[#0d1a15] border border-[#1a3526] rounded-lg p-1 mb-6">
          {(['provider','admin'] as const).map(m=>(
            <button key={m} onClick={()=>setMode(m)}
              className={`flex-1 py-2 rounded-md text-sm font-medium transition-all ${mode===m?'bg-brand-500 text-white shadow-[0_0_10px_#14b86e40]':'text-[#6b9e7e] hover:text-white'}`}>
              {m==='admin'?'🛡️ Super Admin':'📡 Provider'}
            </button>
          ))}
        </div>

        <form onSubmit={handleLogin} className="card p-6 space-y-4">
          <h2 className="text-lg font-semibold text-white">{mode==='admin'?'Admin Login':'Provider Login'}</h2>
          <div>
            <label className="label">Email Address</label>
            <input type="email" value={email} onChange={e=>setEmail(e.target.value)}
              placeholder={mode==='admin'?'admin@mtaawifi.com':'you@yourisp.com'} className="input" required/>
          </div>
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="label mb-0">Password</label>
              {mode==='provider' && <Link href="/auth/forgot-password" className="text-xs text-brand-400 hover:text-brand-300">Forgot password?</Link>}
            </div>
            <div className="relative">
              <input type={showPass?'text':'password'} value={password} onChange={e=>setPassword(e.target.value)}
                placeholder="••••••••" className="input pr-10" required/>
              <button type="button" onClick={()=>setShowPass(!showPass)} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6b9e7e] hover:text-white">
                {showPass?<EyeOff className="w-4 h-4"/>:<Eye className="w-4 h-4"/>}
              </button>
            </div>
          </div>
          <button type="submit" disabled={loading} className="btn-primary w-full flex items-center justify-center gap-2 py-3 mt-2">
            {loading&&<div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"/>}
            {loading?'Signing in…':'Sign In'}
          </button>
          {mode==='admin'&&<p className="text-xs text-[#6b9e7e] text-center">Default: admin@mtaawifi.com / Admin@2024!</p>}
        </form>

        {mode==='provider'&&(
          <p className="text-center text-[#6b9e7e] text-sm mt-4">
            Don't have an account?{' '}
            <Link href="/auth/register" className="text-brand-400 hover:text-brand-300 font-medium">Register your ISP</Link>
          </p>
        )}
      </div>
    </div>
  );
}

export default function LoginPage() {
  return <Suspense fallback={<div className="min-h-screen bg-[#080f0c] flex items-center justify-center"><div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin"/></div>}><LoginContent/></Suspense>;
}
