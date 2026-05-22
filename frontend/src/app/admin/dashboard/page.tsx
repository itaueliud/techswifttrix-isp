'use client';
import { useState, useEffect, useCallback } from 'react';
import { adminApi } from '@/lib/api';
import TopBar from '@/components/provider/TopBar';
import toast from 'react-hot-toast';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar, CartesianGrid } from 'recharts';
import { TrendingUp, Users, Router, Activity, Shield, CheckCircle, Clock, AlertCircle } from 'lucide-react';
import { format } from 'date-fns';
import Link from 'next/link';

const CT = ({ active, payload, label }: any) => {
  if (!active||!payload?.length) return null;
  return <div className="card p-3 text-xs shadow-xl"><p className="text-[#6b9e7e] mb-1">{label}</p>{payload.map((p:any)=><p key={p.name} style={{color:p.color}} className="font-semibold">{p.name}: KES {Number(p.value).toLocaleString()}</p>)}</div>;
};

function StatCard({ title, value, sub, icon: Icon, color='green', href }: any) {
  const c: any = { green:'bg-brand-500/10 text-brand-400', blue:'bg-blue-500/10 text-blue-400', amber:'bg-amber-500/10 text-amber-400', rose:'bg-rose-500/10 text-rose-400' };
  const card = (
    <div className="stat-card card-hover">
      <div className="flex items-start justify-between">
        <div><p className="stat-label">{title}</p><p className="stat-value mt-1">{value}</p>{sub&&<p className="text-xs text-[#6b9e7e] mt-0.5">{sub}</p>}</div>
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${c[color]}`}><Icon className="w-5 h-5"/></div>
      </div>
    </div>
  );
  return href ? <Link href={href}>{card}</Link> : card;
}

export default function AdminDashboard() {
  const [data, setData] = useState<any>(null);
  const [health, setHealth] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const [stats, h] = await Promise.all([adminApi.getStats(), adminApi.getHealth()]);
      setData(stats.data); setHealth(h.data);
    } catch { toast.error('Failed to load stats'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); const t = setInterval(load, 30000); return () => clearInterval(t); }, [load]);

  const chartData = data?.revenueLast30?.map((r: any) => ({ date: format(new Date(r.date), 'MMM dd'), gmv: Number(r.gmv||0), platform: Number(r.platform||0) })) || [];

  if (loading) return <div className="p-6 space-y-4"><div className="h-16 shimmer rounded-xl"/><div className="grid grid-cols-4 gap-4">{[...Array(8)].map((_,i)=><div key={i} className="h-28 shimmer rounded-xl"/>)}</div></div>;

  return (
    <div className="flex flex-col min-h-full">
      <header className="h-16 bg-[#0d1a15]/80 backdrop-blur border-b border-[#1a3526] flex items-center justify-between px-6 shrink-0 sticky top-0 z-20">
        <div><h1 className="text-base font-bold text-white">Admin Dashboard</h1><p className="text-xs text-amber-400">Super Admin · {new Date().toLocaleDateString('en-KE',{weekday:'long',day:'numeric',month:'long'})}</p></div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs"><div className={health?.database==='healthy'?'dot-online':'dot-offline'}/><span className="text-[#6b9e7e]">DB</span></div>
          <div className="flex items-center gap-1.5 text-xs"><div className={health?.redis==='healthy'?'dot-online':'dot-offline'}/><span className="text-[#6b9e7e]">Redis</span></div>
          <div className="flex items-center gap-1.5 text-xs"><div className={health?.radius==='healthy'?'dot-online':'dot-offline'}/><span className="text-[#6b9e7e]">RADIUS</span></div>
          <button onClick={load} className="btn-secondary text-xs px-3 py-1.5">Refresh</button>
        </div>
      </header>

      <div className="p-6 space-y-6 animate-fade-in">
        {/* Main KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="Total GMV" value={`KES ${Number(data?.gmv||0).toLocaleString()}`} sub="All time gross" icon={TrendingUp} color="green"/>
          <StatCard title="Platform Revenue" value={`KES ${Number(data?.platformRevenue||0).toLocaleString()}`} sub={`Today: KES ${Number(data?.todayPlatform||0).toLocaleString()}`} icon={TrendingUp} color="blue"/>
          <StatCard title="Total Providers" value={data?.totalProviders||0} sub={`${data?.activeProviders||0} active · ${data?.pendingProviders||0} pending`} icon={Users} color="amber" href="/admin/providers"/>
          <StatCard title="Active Sessions" value={data?.activeSessions||0} sub={`${data?.totalSessions||0} total`} icon={Activity} color="green" href="/admin/sessions"/>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="Total Routers" value={data?.totalRouters||0} sub={`${data?.onlineRouters||0} online`} icon={Router} color="blue"/>
          <StatCard title="Transactions" value={Number(data?.totalTransactions||0).toLocaleString()} icon={CheckCircle} color="green"/>
          <StatCard title="Pending Review" value={data?.pendingProviders||0} icon={Clock} color="amber" href="/admin/providers"/>
          <StatCard title="Today GMV" value={`KES ${Number(data?.todayGmv||0).toLocaleString()}`} icon={TrendingUp} color="green"/>
        </div>

        {/* Revenue Chart */}
        <div className="card p-5">
          <h3 className="section-title mb-4">Platform Revenue — Last 30 Days</h3>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="gmv" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#14b86e" stopOpacity={0.3}/><stop offset="95%" stopColor="#14b86e" stopOpacity={0}/></linearGradient>
                <linearGradient id="plat" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#3b8bff" stopOpacity={0.3}/><stop offset="95%" stopColor="#3b8bff" stopOpacity={0}/></linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1a3526"/>
              <XAxis dataKey="date" tick={{fill:'#6b9e7e',fontSize:10}} axisLine={false} tickLine={false}/>
              <YAxis tick={{fill:'#6b9e7e',fontSize:10}} axisLine={false} tickLine={false} tickFormatter={v=>`${v/1000}k`}/>
              <Tooltip content={<CT/>}/>
              <Area type="monotone" dataKey="gmv" stroke="#14b86e" fill="url(#gmv)" strokeWidth={2} dot={false} name="GMV"/>
              <Area type="monotone" dataKey="platform" stroke="#3b8bff" fill="url(#plat)" strokeWidth={2} dot={false} name="Platform Revenue"/>
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Top Providers */}
        {data?.topProviders?.length > 0 && (
          <div className="card p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="section-title">Top Providers by Revenue</h3>
              <Link href="/admin/providers" className="text-xs text-brand-400 hover:text-brand-300">View All →</Link>
            </div>
            <table className="w-full">
              <thead><tr>{['Provider','Transactions','GMV'].map(h=><th key={h} className="table-head text-left">{h}</th>)}</tr></thead>
              <tbody className="divide-y divide-[#1a3526]">
                {data.topProviders.map((p: any, i: number) => (
                  <tr key={p.providerId} className="table-row">
                    <td className="table-cell"><div className="flex items-center gap-2"><span className="w-5 h-5 text-xs font-bold text-[#6b9e7e] flex items-center justify-center">{i+1}</span><span className="font-medium text-sm">{p.businessName||p.providerId.slice(0,8)}</span></div></td>
                    <td className="table-cell"><span className="badge-blue">{Number(p.txCount).toLocaleString()}</span></td>
                    <td className="table-cell font-semibold text-brand-400">KES {Number(p.gmv).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
