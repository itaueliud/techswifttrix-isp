'use client';
import { useState, useEffect, useCallback } from 'react';
import { adminApi } from '@/lib/api';
import toast from 'react-hot-toast';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, BarChart, Bar } from 'recharts';
import { format } from 'date-fns';

const CT = ({ active, payload, label }: any) => {
  if (!active||!payload?.length) return null;
  return <div className="card p-3 text-xs shadow-xl"><p className="text-[#6b9e7e] mb-1">{label}</p>{payload.map((p:any)=><p key={p.name} style={{color:p.color}} className="font-semibold">{p.name}: KES {Number(p.value).toLocaleString()}</p>)}</div>;
};

export default function AdminAnalyticsPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try { const { data: d } = await adminApi.getStats(); setData(d); }
    catch { toast.error('Failed'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const chartData = data?.revenueLast30?.map((r: any) => ({
    date: format(new Date(r.date), 'MMM dd'),
    gmv: Number(r.gmv||0),
    platform: Number(r.platform||0),
    txns: Number(r.txCount||0),
  })) || [];

  return (
    <div className="flex flex-col min-h-full">
      <header className="h-16 bg-[#0d1a15]/80 backdrop-blur border-b border-[#1a3526] flex items-center px-6 shrink-0 sticky top-0 z-20">
        <div><h1 className="text-base font-bold text-white">Platform Analytics</h1><p className="text-xs text-[#6b9e7e]">Revenue & growth insights</p></div>
      </header>
      <div className="p-6 space-y-6">
        {loading ? <div className="grid grid-cols-4 gap-4">{[...Array(4)].map((_,i)=><div key={i} className="h-24 shimmer rounded-xl"/>)}</div> : (<>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              ['Total GMV',`KES ${Number(data?.gmv||0).toLocaleString()}`,'text-brand-400'],
              ['Platform Revenue',`KES ${Number(data?.platformRevenue||0).toLocaleString()}`,'text-blue-400'],
              ['Provider Revenue',`KES ${Number(data?.providerRevenue||0).toLocaleString()}`,'text-amber-400'],
              ['Total Transactions',Number(data?.totalTransactions||0).toLocaleString(),'text-white'],
            ].map(([l,v,c])=>(
              <div key={l} className="card p-5"><p className="text-[#6b9e7e] text-xs uppercase tracking-wide mb-1">{l}</p><p className={`text-2xl font-bold ${c}`}>{v}</p></div>
            ))}
          </div>
          <div className="card p-5">
            <h3 className="section-title mb-4">GMV vs Platform Revenue — Last 30 Days</h3>
            <ResponsiveContainer width="100%" height={240}>
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#14b86e" stopOpacity={0.3}/><stop offset="95%" stopColor="#14b86e" stopOpacity={0}/></linearGradient>
                  <linearGradient id="g2" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#3b8bff" stopOpacity={0.3}/><stop offset="95%" stopColor="#3b8bff" stopOpacity={0}/></linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1a3526"/>
                <XAxis dataKey="date" tick={{fill:'#6b9e7e',fontSize:10}} axisLine={false} tickLine={false}/>
                <YAxis tick={{fill:'#6b9e7e',fontSize:10}} axisLine={false} tickLine={false} tickFormatter={v=>`${(v/1000).toFixed(0)}k`}/>
                <Tooltip content={<CT/>}/>
                <Area type="monotone" dataKey="gmv" stroke="#14b86e" fill="url(#g1)" strokeWidth={2} dot={false} name="GMV"/>
                <Area type="monotone" dataKey="platform" stroke="#3b8bff" fill="url(#g2)" strokeWidth={2} dot={false} name="Platform Revenue"/>
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="card p-5">
            <h3 className="section-title mb-4">Daily Transaction Volume</h3>
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1a3526"/>
                <XAxis dataKey="date" tick={{fill:'#6b9e7e',fontSize:10}} axisLine={false} tickLine={false}/>
                <YAxis tick={{fill:'#6b9e7e',fontSize:10}} axisLine={false} tickLine={false}/>
                <Tooltip/>
                <Bar dataKey="txns" fill="#f59e0b" radius={[3,3,0,0]} name="Transactions"/>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </>)}
      </div>
    </div>
  );
}
