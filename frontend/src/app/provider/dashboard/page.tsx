'use client';
import { useEffect, useState, useCallback } from 'react';
import { analyticsApi, routerApi, sessionsApi, walletApi } from '@/lib/api';
import TopBar from '@/components/provider/TopBar';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar, CartesianGrid } from 'recharts';
import { TrendingUp, Users, Router, Wifi, CreditCard, Activity, ArrowUpRight, ArrowDownRight, AlertCircle, CheckCircle, Clock, Zap } from 'lucide-react';
import { formatDistanceToNow, format } from 'date-fns';
import Link from 'next/link';

function StatCard({ title, value, sub, icon: Icon, color = 'green', trend, href }: any) {
  const colors = { green: 'text-brand-400 bg-brand-500/10', blue: 'text-blue-400 bg-blue-500/10', amber: 'text-amber-400 bg-amber-500/10', rose: 'text-rose-400 bg-rose-500/10' };
  const card = (
    <div className="stat-card card-hover cursor-pointer">
      <div className="flex items-start justify-between">
        <div>
          <p className="stat-label">{title}</p>
          <p className="stat-value mt-1">{value}</p>
          {sub && <p className="text-xs text-[#6b9e7e] mt-0.5">{sub}</p>}
        </div>
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${colors[color]}`}>
          <Icon className="w-5 h-5" />
        </div>
      </div>
      {trend !== undefined && (
        <div className={`flex items-center gap-1 mt-2 text-xs font-medium ${trend >= 0 ? 'text-brand-400' : 'text-rose-400'}`}>
          {trend >= 0 ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
          {Math.abs(trend)}% vs yesterday
        </div>
      )}
    </div>
  );
  return href ? <Link href={href}>{card}</Link> : card;
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="card p-3 text-xs shadow-xl">
      <p className="text-[#6b9e7e] mb-1">{label}</p>
      {payload.map((p: any) => (
        <p key={p.name} style={{ color: p.color }} className="font-semibold">
          {p.name}: KES {Number(p.value).toLocaleString()}
        </p>
      ))}
    </div>
  );
};

export default function ProviderDashboard() {
  const [data, setData] = useState<any>(null);
  const [routers, setRouters] = useState<any[]>([]);
  const [sessions, setSessions] = useState<any[]>([]);
  const [balance, setBalance] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const [overview, rts, sess, bal] = await Promise.all([
        analyticsApi.providerOverview(),
        routerApi.getAll(),
        sessionsApi.getActive(),
        walletApi.getBalance(),
      ]);
      setData(overview.data);
      setRouters(rts.data);
      setSessions(sess.data);
      setBalance(bal.data);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); const t = setInterval(load, 30000); return () => clearInterval(t); }, [load]);

  const fmt = (n: number) => n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n);
  const fmtKES = (n: number) => `KES ${Number(n || 0).toLocaleString()}`;

  if (loading) return (
    <div className="p-6 space-y-4">
      <TopBar title="Dashboard" subtitle="Loading your data…" />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => <div key={i} className="h-28 shimmer rounded-xl" />)}
      </div>
    </div>
  );

  const chartData = data?.revenueChart?.map((r: any) => ({
    date: format(new Date(r.date), 'MMM dd'),
    revenue: Number(r.revenue || 0),
    txns: Number(r.transactions || 0),
  })) || [];

  return (
    <div className="flex flex-col min-h-full">
      <TopBar title="Dashboard" subtitle={`Welcome back · ${new Date().toLocaleDateString('en-KE', { weekday: 'long', day: 'numeric', month: 'long' })}`} onRefresh={load} />

      <div className="p-6 space-y-6 animate-fade-in">
        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="Revenue Today" value={fmtKES(data?.revenueToday)} icon={TrendingUp} color="green" trend={12} href="/provider/payments" />
          <StatCard title="This Month" value={fmtKES(data?.revenueMonth)} icon={CreditCard} color="blue" href="/provider/payments" />
          <StatCard title="Active Sessions" value={fmt(data?.activeSessions || 0)} sub={`${data?.onlineRouters || 0} routers online`} icon={Activity} color="amber" href="/provider/sessions" />
          <StatCard title="Wallet Balance" value={fmtKES(balance?.balance)} sub="Available to withdraw" icon={Wifi} color="green" href="/provider/wallet" />
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Revenue Chart */}
          <div className="lg:col-span-2 card p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="section-title">Revenue (Last 7 Days)</h3>
              <Link href="/provider/analytics" className="text-xs text-brand-400 hover:text-brand-300">View All →</Link>
            </div>
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#14b86e" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#14b86e" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="date" tick={{ fill: '#6b9e7e', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#6b9e7e', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={v => `${v/1000}k`} />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="revenue" stroke="#14b86e" fill="url(#rev)" strokeWidth={2} dot={false} name="Revenue" />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* Top Plans */}
          <div className="card p-5">
            <h3 className="section-title mb-4">Top Plans</h3>
            <div className="space-y-3">
              {data?.topPlans?.length === 0 && <p className="text-[#6b9e7e] text-sm text-center py-4">No data yet</p>}
              {data?.topPlans?.map((p: any, i: number) => (
                <div key={p.planId} className="flex items-center gap-3">
                  <span className="text-xs text-[#6b9e7e] w-4">{i + 1}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-[#b8d4c0] truncate">{p.planName}</p>
                    <div className="h-1.5 bg-[#1a3526] rounded-full mt-1">
                      <div className="h-full bg-brand-500 rounded-full" style={{ width: `${Math.min(100, (p.sales / (data.topPlans[0]?.sales || 1)) * 100)}%` }} />
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs font-bold text-brand-400">{p.sales} sales</p>
                    <p className="text-xs text-[#6b9e7e]">KES {Number(p.revenue || 0).toLocaleString()}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          {/* Routers Status */}
          <div className="card p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="section-title">Router Status</h3>
              <Link href="/provider/routers" className="text-xs text-brand-400 hover:text-brand-300">Manage →</Link>
            </div>
            {routers.length === 0 && (
              <div className="text-center py-6">
                <Router className="w-10 h-10 text-[#3d6e52] mx-auto mb-2" />
                <p className="text-sm text-[#6b9e7e]">No routers added yet</p>
                <Link href="/provider/routers" className="btn-primary mt-3 inline-flex text-xs px-4 py-2">Add Router</Link>
              </div>
            )}
            <div className="space-y-3">
              {routers.slice(0, 5).map(r => (
                <div key={r.id} className="flex items-center gap-3 p-3 bg-[#0d1a15] rounded-lg">
                  <div className={r.status === 'online' ? 'dot-online' : 'dot-offline'} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-[#b8d4c0] truncate">{r.name}</p>
                    <p className="text-xs text-[#6b9e7e]">{r.locationName || r.ipAddress}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-brand-400">{r.activeUsers}</p>
                    <p className="text-xs text-[#6b9e7e]">users</p>
                  </div>
                  <div className="text-right hidden sm:block">
                    <p className="text-xs text-[#6b9e7e]">CPU</p>
                    <p className="text-sm font-medium text-[#b8d4c0]">{r.cpuLoad ?? '—'}%</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Active Sessions */}
          <div className="card p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="section-title">Active Sessions</h3>
              <Link href="/provider/sessions" className="text-xs text-brand-400 hover:text-brand-300">View All →</Link>
            </div>
            {sessions.length === 0 && (
              <div className="text-center py-6">
                <Clock className="w-10 h-10 text-[#3d6e52] mx-auto mb-2" />
                <p className="text-sm text-[#6b9e7e]">No active sessions</p>
              </div>
            )}
            <div className="space-y-2">
              {sessions.slice(0, 6).map(s => (
                <div key={s.id} className="flex items-center gap-3 p-2.5 bg-[#0d1a15] rounded-lg">
                  <div className="dot-online" />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-mono text-[#b8d4c0]">{s.macAddress}</p>
                    <p className="text-xs text-[#6b9e7e]">{s.plan?.name}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-[#6b9e7e]">expires</p>
                    <p className="text-xs font-medium text-[#b8d4c0]">
                      {s.expiresAt ? formatDistanceToNow(new Date(s.expiresAt), { addSuffix: true }) : '∞'}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
