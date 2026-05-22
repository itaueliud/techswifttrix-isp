'use client';
import { useState, useEffect, useCallback } from 'react';
import { sessionsApi } from '@/lib/api';
import toast from 'react-hot-toast';
import { Activity, UserX } from 'lucide-react';
import { format, formatDistanceToNow } from 'date-fns';

export default function AdminSessionsPage() {
  const [sessions, setSessions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);

  const load = useCallback(async () => {
    try {
      const { data } = await sessionsApi.getProviderSessions({ page, limit: 30 });
      setSessions(data.items||[]); setTotal(data.total||0);
    } catch { toast.error('Failed to load sessions'); }
    finally { setLoading(false); }
  }, [page]);
  useEffect(() => { load(); const t = setInterval(load, 20000); return () => clearInterval(t); }, [load]);

  const terminate = async (id: string) => {
    if (!confirm('Terminate this session?')) return;
    try { await sessionsApi.terminate(id); toast.success('Terminated'); load(); }
    catch { toast.error('Failed'); }
  };

  const active = sessions.filter(s=>s.status==='active').length;

  return (
    <div className="flex flex-col min-h-full">
      <header className="h-16 bg-[#0d1a15]/80 backdrop-blur border-b border-[#1a3526] flex items-center justify-between px-6 shrink-0 sticky top-0 z-20">
        <div><h1 className="text-base font-bold text-white">Sessions</h1><p className="text-xs text-[#6b9e7e]">Platform-wide session monitoring</p></div>
        <div className="flex items-center gap-2"><div className="dot-online"/><span className="text-brand-400 text-sm font-medium">{active} active</span></div>
      </header>
      <div className="p-6 space-y-6">
        <div className="grid grid-cols-3 gap-4">
          {[['Active Sessions',active,'text-brand-400'],['Total Today',total,'text-blue-400'],['Terminated',sessions.filter(s=>s.status==='terminated').length,'text-rose-400']].map(([l,v,c])=>(
            <div key={l} className="card p-4 text-center"><p className={`text-2xl font-bold ${c}`}>{v}</p><p className="text-xs text-[#6b9e7e] mt-1">{l}</p></div>
          ))}
        </div>
        <div className="card overflow-hidden">
          <table className="w-full">
            <thead className="bg-[#0d1a15] border-b border-[#1a3526]">
              <tr>{['MAC','IP','Plan','Router','Started','Expires','Data','Status','Action'].map(h=><th key={h} className="table-head text-left">{h}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-[#1a3526]">
              {loading ? [...Array(10)].map((_,i)=><tr key={i}><td colSpan={9} className="py-3 px-4"><div className="h-4 shimmer rounded"/></td></tr>)
              : sessions.map(s=>(
                <tr key={s.id} className="table-row">
                  <td className="table-cell font-mono text-xs">{s.macAddress}</td>
                  <td className="table-cell text-xs">{s.ipAddress||'—'}</td>
                  <td className="table-cell text-xs">{s.plan?.name||'—'}</td>
                  <td className="table-cell text-xs">{s.router?.name||'—'}</td>
                  <td className="table-cell text-xs">{format(new Date(s.startedAt),'HH:mm dd/MM')}</td>
                  <td className="table-cell text-xs">{s.expiresAt?formatDistanceToNow(new Date(s.expiresAt),{addSuffix:true}):'∞'}</td>
                  <td className="table-cell text-xs">{s.dataUsedMb?`${Number(s.dataUsedMb).toFixed(1)}MB`:'—'}</td>
                  <td className="table-cell"><span className={s.status==='active'?'badge-green':s.status==='expired'?'badge-amber':'badge-red'}>{s.status}</span></td>
                  <td className="table-cell">{s.status==='active'&&<button onClick={()=>terminate(s.id)} className="text-rose-400 hover:text-rose-300 text-xs flex items-center gap-1"><UserX className="w-3.5 h-3.5"/>Kill</button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {total>30&&<div className="flex justify-center gap-2">
          <button onClick={()=>setPage(p=>Math.max(1,p-1))} disabled={page===1} className="btn-secondary px-4 py-2 text-sm">Prev</button>
          <span className="flex items-center text-sm text-[#6b9e7e]">Page {page}/{Math.ceil(total/30)}</span>
          <button onClick={()=>setPage(p=>p+1)} disabled={page>=Math.ceil(total/30)} className="btn-secondary px-4 py-2 text-sm">Next</button>
        </div>}
      </div>
    </div>
  );
}
