'use client';
import { useState, useEffect } from 'react';
import { usersApi } from '@/lib/api';
import TopBar from '@/components/provider/TopBar';
import { Users, Gift, Copy, CheckCircle } from 'lucide-react';
import { useAuthStore } from '@/store/auth.store';
import toast from 'react-hot-toast';

export default function ReferralsPage() {
  const { user } = useAuthStore();
  const [customers, setCustomers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    usersApi.getAll({ limit: 100 }).then(r => setCustomers(r.data.items || [])).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const referrals = customers.filter(c => c.referredBy);
  const portalUrl = typeof window !== 'undefined' ? `${window.location.origin}/portal?router=YOUR_ROUTER_ID` : '';

  const copy = (text: string) => {
    navigator.clipboard.writeText(text).then(() => { setCopied(true); toast.success('Copied!'); setTimeout(() => setCopied(false), 2000); });
  };

  const totalSpentByReferred = referrals.reduce((s, c) => s + Number(c.totalSpent || 0), 0);

  return (
    <div className="flex flex-col min-h-full">
      <TopBar title="Referrals" subtitle="Customer referral tracking" />
      <div className="p-6 space-y-6">
        {/* Stats */}
        <div className="grid grid-cols-3 gap-4">
          {[
            ['Total Customers', customers.length, 'text-white'],
            ['Referred Customers', referrals.length, 'text-brand-400'],
            ['Revenue via Referrals', `KES ${totalSpentByReferred.toLocaleString()}`, 'text-amber-400'],
          ].map(([l, v, c]) => (
            <div key={l as string} className="card p-4 text-center"><p className={`text-2xl font-bold ${c}`}>{v}</p><p className="text-xs text-[#6b9e7e] mt-1">{l}</p></div>
          ))}
        </div>

        {/* How it works */}
        <div className="card p-5">
          <h3 className="section-title mb-4">How Referrals Work</h3>
          <div className="grid sm:grid-cols-3 gap-4 text-sm">
            {[
              { step: '1', title: 'Customer Connects', desc: 'User connects to your hotspot and makes their first purchase.' },
              { step: '2', title: 'Gets Referral Code', desc: 'Each customer receives a unique referral code automatically.' },
              { step: '3', title: 'Shares & Earns', desc: 'When referred friends buy plans, both get tracked in your dashboard.' },
            ].map(s => (
              <div key={s.step} className="bg-[#0d1a15] rounded-lg p-4">
                <div className="w-7 h-7 rounded-full bg-brand-500/20 text-brand-400 text-xs font-bold flex items-center justify-center mb-2">{s.step}</div>
                <p className="font-semibold text-white mb-1">{s.title}</p>
                <p className="text-[#6b9e7e] text-xs">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Portal link */}
        <div className="card p-5">
          <h3 className="section-title mb-3">Share Your Portal</h3>
          <p className="text-[#6b9e7e] text-sm mb-3">Share this link with potential customers to direct them to your hotspot portal.</p>
          <div className="flex gap-2">
            <input value={portalUrl} readOnly className="input flex-1 font-mono text-xs text-brand-400" />
            <button onClick={() => copy(portalUrl)} className="btn-secondary flex items-center gap-2 shrink-0">
              {copied ? <CheckCircle className="w-4 h-4 text-brand-400" /> : <Copy className="w-4 h-4" />}Copy
            </button>
          </div>
        </div>

        {/* Referral list */}
        <div className="card p-5">
          <h3 className="section-title mb-4">Referred Customers ({referrals.length})</h3>
          {loading ? <div className="space-y-2">{[...Array(4)].map((_, i) => <div key={i} className="h-10 shimmer rounded-lg" />)}</div>
            : referrals.length === 0 ? (
              <div className="text-center py-8">
                <Gift className="w-10 h-10 text-[#3d6e52] mx-auto mb-2" />
                <p className="text-[#6b9e7e] text-sm">No referrals yet. Share your portal link to get started.</p>
              </div>
            ) : (
              <table className="w-full">
                <thead><tr>{['Phone', 'Referral Code', 'Total Spent', 'Referred By'].map(h => <th key={h} className="table-head text-left">{h}</th>)}</tr></thead>
                <tbody className="divide-y divide-[#1a3526]">
                  {referrals.map(c => {
                    const referrer = customers.find(x => x.id === c.referredBy);
                    return (
                      <tr key={c.id} className="table-row">
                        <td className="table-cell font-mono text-sm">{c.phone || '—'}</td>
                        <td className="table-cell"><span className="font-mono text-xs text-brand-400 bg-brand-500/10 px-2 py-0.5 rounded">{c.referralCode || '—'}</span></td>
                        <td className="table-cell font-semibold text-brand-400">KES {Number(c.totalSpent || 0).toLocaleString()}</td>
                        <td className="table-cell text-xs text-[#6b9e7e]">{referrer?.phone || c.referredBy?.slice(0, 8) || '—'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
        </div>
      </div>
    </div>
  );
}
