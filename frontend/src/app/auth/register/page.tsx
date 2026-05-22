'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { authApi } from '@/lib/api';
import { useAuthStore } from '@/store/auth.store';
import { Wifi, CheckCircle } from 'lucide-react';

const steps = ['Account', 'Business', 'Review'];

function Field({
  label,
  name,
  value,
  onChange,
  type = 'text',
  placeholder,
}: {
  label: string;
  name: string;
  value: string;
  onChange: (name: string, value: string) => void;
  type?: string;
  placeholder?: string;
}) {
  return (
    <div>
      <label className="label">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(name, e.target.value)}
        placeholder={placeholder}
        className="input"
      />
    </div>
  );
}

export default function RegisterPage() {
  const router = useRouter();
  const { setAuth } = useAuthStore();
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    email: '', password: '', confirmPassword: '',
    businessName: '', contactName: '', phone: '', county: '', country: 'Kenya',
  });

  const update = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }));

  const handleSubmit = async () => {
    if (form.password !== form.confirmPassword) { toast.error('Passwords do not match'); return; }
    setLoading(true);
    try {
      const { data } = await authApi.register({ ...form });
      const user = { ...data.provider, userType: 'provider' as const };
      setAuth(user, data.tokens?.accessToken || data.accessToken, data.tokens?.refreshToken || data.refreshToken);
      toast.success('Account created! Complete KYC to activate.');
      router.push('/provider/dashboard');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#080f0c] bg-mesh flex items-center justify-center p-4">
      <div className="w-full max-w-lg">
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 mb-3">
            <div className="w-10 h-10 bg-brand-500 rounded-xl flex items-center justify-center shadow-[0_0_20px_#14b86e50]">
              <Wifi className="w-5 h-5 text-white" />
            </div>
            <span className="text-2xl font-bold text-white">mtaaWIFI</span>
          </div>
          <p className="text-[#6b9e7e] text-sm">Register your ISP / Hotspot Business</p>
        </div>

        {/* Steps */}
        <div className="flex items-center gap-2 mb-6">
          {steps.map((s, i) => (
            <div key={s} className="flex items-center gap-2 flex-1">
              <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border ${i < step ? 'bg-brand-500 border-brand-500 text-white' : i === step ? 'border-brand-500 text-brand-400' : 'border-[#1a3526] text-[#3d6e52]'}`}>
                {i < step ? <CheckCircle className="w-4 h-4" /> : i + 1}
              </div>
              <span className={`text-xs font-medium hidden sm:block ${i === step ? 'text-brand-400' : 'text-[#3d6e52]'}`}>{s}</span>
              {i < steps.length - 1 && <div className={`h-px flex-1 ${i < step ? 'bg-brand-500' : 'bg-[#1a3526]'}`} />}
            </div>
          ))}
        </div>

        <div className="card p-6 space-y-4">
          {step === 0 && (<>
            <h2 className="text-lg font-semibold text-white">Account Credentials</h2>
            <Field label="Email Address" name="email" value={form.email} onChange={update} type="email" placeholder="you@yourisp.com" />
            <Field label="Password" name="password" value={form.password} onChange={update} type="password" placeholder="Min 8 characters" />
            <Field label="Confirm Password" name="confirmPassword" value={form.confirmPassword} onChange={update} type="password" placeholder="Repeat password" />
            <button className="btn-primary w-full py-3" onClick={() => setStep(1)} disabled={!form.email || !form.password}>
              Next: Business Info →
            </button>
          </>)}

          {step === 1 && (<>
            <h2 className="text-lg font-semibold text-white">Business Information</h2>
            <Field label="Business / ISP Name" name="businessName" value={form.businessName} onChange={update} placeholder="e.g. Nairobi WiFi Solutions" />
            <Field label="Your Full Name" name="contactName" value={form.contactName} onChange={update} placeholder="Contact person name" />
            <Field label="Phone Number" name="phone" value={form.phone} onChange={update} placeholder="+254712345678" />
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">County</label>
                <input value={form.county} onChange={e => update('county', e.target.value)} placeholder="e.g. Nairobi" className="input" />
              </div>
              <div>
                <label className="label">Country</label>
                <select value={form.country} onChange={e => update('country', e.target.value)} className="input">
                  <option>Kenya</option><option>Uganda</option><option>Tanzania</option><option>Rwanda</option>
                </select>
              </div>
            </div>
            <div className="flex gap-3">
              <button className="btn-secondary flex-1 py-3" onClick={() => setStep(0)}>← Back</button>
              <button className="btn-primary flex-1 py-3" onClick={() => setStep(2)} disabled={!form.businessName || !form.contactName || !form.phone}>Review →</button>
            </div>
          </>)}

          {step === 2 && (<>
            <h2 className="text-lg font-semibold text-white">Review & Submit</h2>
            <div className="bg-[#0d1a15] rounded-lg p-4 space-y-2 text-sm">
              {[['Email', form.email], ['Business', form.businessName], ['Contact', form.contactName], ['Phone', form.phone], ['Location', `${form.county}, ${form.country}`]].map(([k, v]) => (
                <div key={k} className="flex justify-between">
                  <span className="text-[#6b9e7e]">{k}</span>
                  <span className="text-[#b8d4c0] font-medium">{v}</span>
                </div>
              ))}
            </div>
            <p className="text-xs text-[#6b9e7e]">
              By registering, you agree to mtaaWIFI's terms. Your account will be reviewed within 24 hours.
            </p>
            <div className="flex gap-3">
              <button className="btn-secondary flex-1 py-3" onClick={() => setStep(1)}>← Back</button>
              <button className="btn-primary flex-1 py-3" onClick={handleSubmit} disabled={loading}>
                {loading ? <span className="flex items-center justify-center gap-2"><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />Creating…</span> : 'Create Account'}
              </button>
            </div>
          </>)}
        </div>

        <p className="text-center text-[#6b9e7e] text-sm mt-4">
          Already have an account? <Link href="/auth/login" className="text-brand-400 hover:text-brand-300 font-medium">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
