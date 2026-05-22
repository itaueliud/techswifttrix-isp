'use client';
import { useEffect, useState, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { adminApi, analyticsApi, routerApi } from '@/lib/api';
import toast from 'react-hot-toast';
import { ArrowLeft, CheckCircle, Ban, Router, TrendingUp, Users, Activity, FileText, X } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { format } from 'date-fns';
import Link from 'next/link';

const CT = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return <div className="card p-3 text-xs shadow-xl"><p className="text-[#6b9e7e] mb-1">{label}</p>{payload.map((p: any) => <p key={p.name} style={{ color: p.color }} className="font-semibold">{p.name}: KES {Number(p.value).toLocaleString()}</p>)}</div>;
};

export default function AdminProviderDetailPage() {
  const params = useParams<{ id?: string }>();
  const id = params?.id;
  const router = useRouter();
  const [provider, setProvider] = useState<any>(null);
  const [analytics, setAnalytics] = useState<any>(null);
  const [routers, setRouters] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!id) return;
    try {
      const [prov, stats] = await Promise.all([
        adminApi.getProviders({ search: id, limit: 1 }),
        analyticsApi.providerOverview(),
      ]);
      // Get provider by ID
      const { data: provData } = await fetch(`/api/v1/providers/${id}`, { headers: { Authorization: `Bearer ${localStorage.getItem('accessToken')}` } }).then(r => r.json()).then(d => ({ data: d })).catch(() => ({ data: null }));
      if (provData) setProvider(provData);
      else { const p = prov.data?.items?.[0]; setProvider(p); }
      setAnalytics(stats.data);
    } catch { toast.error('Failed to load provider'); }
    finally { setLoading(false); }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  const doAction = async (action: string) => {
    if (!id) return;
    setActionLoading(action);
    try {
      if (action === 'approve') { await adminApi.approveProvider(id); toast.success('Provider approved & KYC verified'); }
      else if (action === 'suspend') { await adminApi.suspendProvider(id, 'Suspended by admin'); toast.success('Provider suspended'); }
      await load();
    } catch { toast.error('Action failed'); }
    finally { setActionLoading(null); }
  };

  const statusBadge = (s: string) => {
    const m: any = { active: 'badge-green', pending: 'badge-amber', suspended: 'badge-red', rejected: 'badge-gray' };
    return <span className={m[s] || 'badge-gray'}>{s}</span>;
  };

  if (loading) return <div className="p-6 space-y-4">{[...Array(3)].map((_, i) => <div key={i} className="h-32 shimmer rounded-xl" />)}</div>;
  if (!provider) return <div className="p-6 text-center"><p className="text-[#6b9e7e]">Provider not found</p><Link href="/admin/providers" className="btn-primary mt-4 inline-block">← Back</Link></div>;

  const chartData = analytics?.revenueChart?.map((r: any) => ({ date: format(new Date(r.date), 'MMM dd'), revenue: Number(r.revenue || 0) })) || [];

  return (
    <div className="flex flex-col min-h-full">
      <header className="h-16 bg-[#0d1a15]/80 backdrop-blur border-b border-[#1a3526] flex items-center px-6 gap-4 shrink-0 sticky top-0 z-20">
        <Link href="/admin/providers" className="btn-ghost p-2"><ArrowLeft className="w-4 h-4" /></Link>
        <div className="flex-1">
          <h1 className="text-base font-bold text-white">{provider.businessName}</h1>
          <div className="flex items-center gap-2">{statusBadge(provider.status)}{statusBadge(provider.kycStatus)}</div>
        </div>
        <div className="flex gap-2">
          {provider.status === 'pending' && (
            <button onClick={() => doAction('approve')} disabled={!!actionLoading} className="btn-primary flex items-center gap-2 text-sm">
              {actionLoading === 'approve' ? <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <CheckCircle className="w-4 h-4" />}Approve
            </button>
          )}
          {provider.status === 'active' && (
            <button onClick={() => doAction('suspend')} disabled={!!actionLoading} className="btn-danger flex items-center gap-2 text-sm">
              <Ban className="w-4 h-4" />Suspend
            </button>
          )}
        </div>
      </header>

      <div className="p-6 space-y-6">
        {/* Profile */}
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="card p-5">
            <h3 className="section-title mb-4">Business Info</h3>
            <div className="space-y-3 text-sm">
              {[['Business', provider.businessName], ['Contact', provider.contactName], ['Email', provider.email], ['Phone', provider.phone], ['County', provider.county || '—'], ['Country', provider.country || 'Kenya'], ['Website', provider.website || '—']].map(([l, v]) => (
                <div key={l} className="flex justify-between py-1.5 border-b border-[#1a3526]">
                  <span className="text-[#6b9e7e]">{l}</span>
                  <span className="text-[#b8d4c0] font-medium truncate max-w-[180px]">{v}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="card p-5">
            <h3 className="section-title mb-4">Financial</h3>
            <div className="space-y-3 text-sm">
              {[['Commission Rate', `${provider.commissionRate}%`], ['Provider Share', `${100 - (provider.commissionRate || 15)}%`], ['Wallet Balance', `KES ${Number(provider.walletBalance || 0).toLocaleString()}`], ['M-Pesa Shortcode', provider.mpesaShortcode || '—'], ['KYC Status', provider.kycStatus], ['Joined', format(new Date(provider.createdAt), 'dd MMM yyyy')]].map(([l, v]) => (
                <div key={l} className="flex justify-between py-1.5 border-b border-[#1a3526]">
                  <span className="text-[#6b9e7e]">{l}</span>
                  <span className="text-[#b8d4c0] font-medium">{v}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="card p-5">
            <h3 className="section-title mb-4">KYC Documents</h3>
            {provider.kycDocuments && provider.kycDocuments.length > 0 ? (
              <div className="space-y-2">
                {provider.kycDocuments.map((doc: string, i: number) => (
                  <a key={i} href={doc} target="_blank" rel="noopener" className="flex items-center gap-2 text-sm text-brand-400 hover:text-brand-300 bg-brand-500/10 px-3 py-2 rounded-lg">
                    <FileText className="w-4 h-4" />Document {i + 1}
                  </a>
                ))}
              </div>
            ) : (
              <div className="text-center py-6">
                <FileText className="w-10 h-10 text-[#3d6e52] mx-auto mb-2" />
                <p className="text-[#6b9e7e] text-sm">No KYC documents uploaded</p>
              </div>
            )}
          </div>
        </div>

        {/* Revenue Chart */}
        {chartData.length > 0 && (
          <div className="card p-5">
            <h3 className="section-title mb-4">Revenue History</h3>
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="rv" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#14b86e" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#14b86e" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1a3526" />
                <XAxis dataKey="date" tick={{ fill: '#6b9e7e', fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#6b9e7e', fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={v => `${v / 1000}k`} />
                <Tooltip content={<CT />} />
                <Area type="monotone" dataKey="revenue" stroke="#14b86e" fill="url(#rv)" strokeWidth={2} dot={false} name="Revenue" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Quick stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Revenue Today', value: `KES ${Number(analytics?.revenueToday || 0).toLocaleString()}`, icon: TrendingUp },
            { label: 'This Month', value: `KES ${Number(analytics?.revenueMonth || 0).toLocaleString()}`, icon: TrendingUp },
            { label: 'Active Sessions', value: analytics?.activeSessions || 0, icon: Activity },
            { label: 'Total Customers', value: analytics?.totalCustomers || 0, icon: Users },
          ].map(({ label, value, icon: Icon }) => (
            <div key={label} className="card p-4">
              <div className="flex items-center gap-3">
                <Icon className="w-4 h-4 text-brand-400" />
                <div><p className="text-xl font-bold text-white">{value}</p><p className="text-xs text-[#6b9e7e]">{label}</p></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
