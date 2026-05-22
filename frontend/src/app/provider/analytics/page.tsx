'use client';
import { useState, useEffect, useCallback } from 'react';
import { analyticsApi } from '@/lib/api';
import TopBar from '@/components/provider/TopBar';
import toast from 'react-hot-toast';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar, CartesianGrid, PieChart, Pie, Cell, Legend } from 'recharts';
import { format } from 'date-fns';

const COLORS = ['#14b86e','#3b8bff','#f59e0b','#f43f5e','#8b5cf6'];

const CT = ({ active, payload, label }: any) => {
  if (!active||!payload?.length) return null;
  return <div className="card p-3 text-xs shadow-xl"><p className="text-[#6b9e7e] mb-1">{label}</p>{payload.map((p:any)=><p key={p.name} style={{color:p.color}} className="font-semibold">{p.name}: {p.name.toLowerCase().includes('revenue')||p.name.toLowerCase().includes('kes') ? `KES ${Number(p.value).toLocaleString()}` : p.value}</p>)}</div>;
};

export default function AnalyticsPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try { const { data: d } = await analyticsApi.providerOverview(); setData(d); }
    catch { toast.error('Failed to load analytics'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  if (loading) return <div className="p-6"><TopBar title="Analytics" subtitle="Loading…"/><div className="grid grid-cols-2 gap-6 mt-6">{[...Array(4)].map((_,i)=><div key={i} className="h-64 shimmer rounded-xl"/>)}</div></div>;

  const chartData = data?.revenueChart?.map((r: any) => ({ date: format(new Date(r.date),'MMM dd'), revenue: Number(r.revenue||0), txns: Number(r.transactions||0) })) || [];
  const planPie = data?.topPlans?.map((p: any, i: number) => ({ name: p.planName, value: Number(p.sales), revenue: Number(p.revenue||0) })) || [];

  return (
    <div className="flex flex-col min-h-full">
      <TopBar title="Analytics" subtitle="Revenue and usage insights" onRefresh={load}/>
      <div className="p-6 space-y-6">
        {/* KPI Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Revenue Today', value: `KES ${Number(data?.revenueToday||0).toLocaleString()}`, color: 'text-brand-400' },
            { label: 'Revenue This Month', value: `KES ${Number(data?.revenueMonth||0).toLocaleString()}`, color: 'text-brand-400' },
            { label: 'Active Sessions', value: data?.activeSessions||0, color: 'text-blue-400' },
            { label: 'Total Customers', value: (data?.totalCustomers||0).toLocaleString(), color: 'text-amber-400' },
          ].map(({ label, value, color }) => (
            <div key={label} className="card p-5"><p className="text-[#6b9e7e] text-xs uppercase tracking-wide mb-1">{label}</p><p className={`text-2xl font-bold ${color}`}>{value}</p></div>
          ))}
        </div>

        {/* Revenue Chart */}
        <div className="card p-5">
          <h3 className="section-title mb-4">Revenue Trend (Last 7 Days)</h3>
          <ResponsiveContainer width="100%" height={250}>
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="rg" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#14b86e" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#14b86e" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1a3526"/>
              <XAxis dataKey="date" tick={{fill:'#6b9e7e',fontSize:11}} axisLine={false} tickLine={false}/>
              <YAxis tick={{fill:'#6b9e7e',fontSize:11}} axisLine={false} tickLine={false} tickFormatter={v=>`${v/1000}k`}/>
              <Tooltip content={<CT/>}/>
              <Area type="monotone" dataKey="revenue" stroke="#14b86e" fill="url(#rg)" strokeWidth={2} dot={false} name="Revenue (KES)"/>
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          {/* Transactions Bar */}
          <div className="card p-5">
            <h3 className="section-title mb-4">Daily Transactions</h3>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1a3526"/>
                <XAxis dataKey="date" tick={{fill:'#6b9e7e',fontSize:11}} axisLine={false} tickLine={false}/>
                <YAxis tick={{fill:'#6b9e7e',fontSize:11}} axisLine={false} tickLine={false}/>
                <Tooltip content={<CT/>}/>
                <Bar dataKey="txns" fill="#3b8bff" radius={[4,4,0,0]} name="Transactions"/>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Plan Distribution Pie */}
          <div className="card p-5">
            <h3 className="section-title mb-4">Plan Distribution</h3>
            {planPie.length === 0 ? <div className="flex items-center justify-center h-48 text-[#6b9e7e] text-sm">No data yet</div> : (
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={planPie} cx="50%" cy="50%" outerRadius={80} dataKey="value" nameKey="name" label={({name,percent})=>`${name} ${(percent*100).toFixed(0)}%`} labelLine={false}>
                    {planPie.map((_: any, i: number) => <Cell key={i} fill={COLORS[i%COLORS.length]}/>)}
                  </Pie>
                  <Tooltip content={<CT/>}/>
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Top Plans Table */}
        {data?.topPlans?.length > 0 && (
          <div className="card p-5">
            <h3 className="section-title mb-4">Top Performing Plans</h3>
            <table className="w-full">
              <thead><tr>{['Rank','Plan','Sales','Revenue','Avg/Sale'].map(h=><th key={h} className="table-head text-left">{h}</th>)}</tr></thead>
              <tbody className="divide-y divide-[#1a3526]">
                {data.topPlans.map((p: any, i: number) => (
                  <tr key={p.planId} className="table-row">
                    <td className="table-cell"><span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${i===0?'bg-amber-500/20 text-amber-400':i===1?'bg-[#6b9e7e]/20 text-[#6b9e7e]':i===2?'bg-[#6b4e1e]/20 text-[#b87e4e]':'bg-[#1a3526] text-[#6b9e7e]'}`}>{i+1}</span></td>
                    <td className="table-cell font-medium">{p.planName}</td>
                    <td className="table-cell"><span className="badge-blue">{p.sales}</span></td>
                    <td className="table-cell text-brand-400 font-semibold">KES {Number(p.revenue||0).toLocaleString()}</td>
                    <td className="table-cell text-[#6b9e7e]">KES {p.sales ? Math.round(Number(p.revenue||0)/p.sales).toLocaleString() : '—'}</td>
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
