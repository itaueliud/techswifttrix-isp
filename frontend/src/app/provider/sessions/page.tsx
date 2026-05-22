'use client';
import { useState, useEffect, useCallback } from 'react';
import { sessionsApi, routerApi } from '@/lib/api';
import TopBar from '@/components/provider/TopBar';
import toast from 'react-hot-toast';
import { Activity, XCircle, Clock, Wifi, Search, Filter, UserX } from 'lucide-react';
import { formatDistanceToNow, format } from 'date-fns';

export default function SessionsPage() {
  const [sessions, setSessions] = useState<any[]>([]);
  const [all, setAll] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [routers, setRouters] = useState<any[]>([]);
  const [filterRouter, setFilterRouter] = useState('');
  const [filterStatus, setFilterStatus] = useState('active');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);

  const load = useCallback(async () => {
    try {
      const [sess, rts] = await Promise.all([
        sessionsApi.getProviderSessions({ page, limit: 30 }),
        routerApi.getAll(),
      ]);
      setSessions(sess.data.items || []);
      setAll(sess.data.items || []);
      setTotal(sess.data.total || 0);
      setRouters(rts.data);
    } catch { toast.error('Failed to load sessions'); }
    finally { setLoading(false); }
  }, [page]);

  useEffect(() => { load(); const t = setInterval(load, 20000); return () => clearInterval(t); }, [load]);

  const filtered = sessions.filter(s => {
    const matchRouter = !filterRouter || s.routerId === filterRouter;
    const matchStatus = !filterStatus || s.status === filterStatus;
    const matchSearch = !search || s.macAddress?.includes(search) || s.ipAddress?.includes(search);
    return matchRouter && matchStatus && matchSearch;
  });

  const terminate = async (id: string) => {
    if (!confirm('Terminate this session? The user will be disconnected.')) return;
    try { await sessionsApi.terminate(id); toast.success('Session terminated'); load(); }
    catch { toast.error('Failed to terminate'); }
  };

  const statusBadge = (s: string) => {
    if (s === 'active') return <span className="badge-green">{s}</span>;
    if (s === 'expired') return <span className="badge-amber">{s}</span>;
    if (s === 'terminated') return <span className="badge-red">{s}</span>;
    return <span className="badge-gray">{s}</span>;
  };

  const activeCnt = sessions.filter(s => s.status === 'active').length;

  return (
    <div className="flex flex-col min-h-full">
      <TopBar title="Sessions" subtitle="Monitor active user sessions" onRefresh={load} />
      <div className="p-6 space-y-6">
        {/* Stats row */}
        <div className="grid grid-cols-3 gap-4">
          {[
            { label: 'Active Sessions', value: activeCnt, color: 'green', icon: Activity },
            { label: 'Total Today', value: total, color: 'blue', icon: Clock },
            { label: 'Routers Online', value: routers.filter(r => r.status === 'online').length, color: 'amber', icon: Wifi },
          ].map(({ label, value, color, icon: Icon }) => (
            <div key={label} className="card p-4 flex items-center gap-4">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${color==='green'?'bg-brand-500/10 text-brand-400':color==='blue'?'bg-blue-500/10 text-blue-400':'bg-amber-500/10 text-amber-400'}`}><Icon className="w-5 h-5"/></div>
              <div><p className="text-2xl font-bold text-white">{value}</p><p className="text-xs text-[#6b9e7e]">{label}</p></div>
            </div>
          ))}
        </div>

        {/* Filters */}
        <div className="card p-4 flex flex-wrap gap-3 items-center">
          <div className="relative flex-1 min-w-48">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6b9e7e]"/>
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search MAC or IP…" className="input pl-9"/>
          </div>
          <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} className="input w-36">
            <option value="">All Status</option>
            <option value="active">Active</option>
            <option value="expired">Expired</option>
            <option value="terminated">Terminated</option>
          </select>
          <select value={filterRouter} onChange={e => setFilterRouter(e.target.value)} className="input w-44">
            <option value="">All Routers</option>
            {routers.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
          </select>
        </div>

        {/* Table */}
        <div className="card overflow-hidden">
          <table className="w-full">
            <thead className="bg-[#0d1a15] border-b border-[#1a3526]">
              <tr>
                {['MAC Address','IP Address','Plan','Router','Started','Expires','Data Used','Status','Action'].map(h=>(
                  <th key={h} className="table-head text-left">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1a3526]">
              {loading ? [...Array(8)].map((_,i)=><tr key={i}><td colSpan={9} className="py-3 px-4"><div className="h-5 shimmer rounded"/></td></tr>)
              : filtered.length === 0 ? (
                <tr><td colSpan={9} className="text-center py-12">
                  <Activity className="w-10 h-10 text-[#3d6e52] mx-auto mb-2"/>
                  <p className="text-[#6b9e7e]">No sessions found</p>
                </td></tr>
              ) : filtered.map(s => (
                <tr key={s.id} className="table-row">
                  <td className="table-cell font-mono text-xs">{s.macAddress}</td>
                  <td className="table-cell text-xs">{s.ipAddress || '—'}</td>
                  <td className="table-cell text-xs font-medium">{s.plan?.name || '—'}</td>
                  <td className="table-cell text-xs">{s.router?.name || '—'}</td>
                  <td className="table-cell text-xs">{format(new Date(s.startedAt), 'HH:mm dd/MM')}</td>
                  <td className="table-cell text-xs">
                    {s.expiresAt ? <span className={new Date(s.expiresAt) < new Date() ? 'text-rose-400' : 'text-brand-400'}>
                      {formatDistanceToNow(new Date(s.expiresAt), { addSuffix: true })}
                    </span> : '∞'}
                  </td>
                  <td className="table-cell text-xs">{s.dataUsedMb ? `${Number(s.dataUsedMb).toFixed(1)} MB` : '—'}</td>
                  <td className="table-cell">{statusBadge(s.status)}</td>
                  <td className="table-cell">
                    {s.status === 'active' && (
                      <button onClick={() => terminate(s.id)} className="flex items-center gap-1 text-xs text-rose-400 hover:text-rose-300 transition-colors">
                        <UserX className="w-3.5 h-3.5"/>Kick
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {total > 30 && (
          <div className="flex justify-center gap-2">
            <button onClick={() => setPage(p => Math.max(1, p-1))} disabled={page===1} className="btn-secondary px-4 py-2 text-sm">Prev</button>
            <span className="flex items-center text-sm text-[#6b9e7e]">Page {page} of {Math.ceil(total/30)}</span>
            <button onClick={() => setPage(p => p+1)} disabled={page >= Math.ceil(total/30)} className="btn-secondary px-4 py-2 text-sm">Next</button>
          </div>
        )}
      </div>
    </div>
  );
}
