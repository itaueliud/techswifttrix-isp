'use client';
import { useEffect, useState, useCallback } from 'react';
import { useParams } from 'next/navigation';
import { routerApi, sessionsApi, analyticsApi } from '@/lib/api';
import TopBar from '@/components/provider/TopBar';
import toast from 'react-hot-toast';
import Link from 'next/link';
import { ArrowLeft, Wifi, WifiOff, Cpu, HardDrive, Users, Activity, RotateCcw, UserX, Upload } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { format, formatDistanceToNow } from 'date-fns';

export default function RouterDetailPage() {
  const params = useParams<{ id?: string }>();
  const id = params?.id;
  const [router, setRouter] = useState<any>(null);
  const [sessions, setSessions] = useState<any[]>([]);
  const [metrics, setMetrics] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [restarting, setRestarting] = useState(false);

  const load = useCallback(async () => {
    if (!id) return;
    try {
      const [rt, sess, met] = await Promise.all([
        routerApi.getStats(id),
        sessionsApi.getActive(id),
        analyticsApi.routerAnalytics(id),
      ]);
      setRouter(rt.data);
      setSessions(sess.data || []);
      // Build a simple metrics chart from hourly data
      const hourly = met.data?.hourly || [];
      setMetrics(hourly.map((h: any) => ({ hour: `${h.hour}:00`, sessions: Number(h.sessions || 0) })));
    } catch { toast.error('Failed to load router'); }
    finally { setLoading(false); }
  }, [id]);

  useEffect(() => { load(); const t = setInterval(load, 15000); return () => clearInterval(t); }, [load]);

  const kickUser = async (sessionId: string) => {
    if (!id) return;
    try { await sessionsApi.terminate(sessionId); toast.success('User disconnected'); load(); }
    catch { toast.error('Failed to disconnect user'); }
  };

  const restart = async () => {
    if (!id) return;
    if (!confirm('Restart this router? All users will be briefly disconnected.')) return;
    setRestarting(true);
    try { const { data } = await routerApi.restart(id); toast[data.success ? 'success' : 'error'](data.message); }
    catch { toast.error('Restart failed'); }
    finally { setRestarting(false); }
  };

  if (loading) return <div className="p-6 space-y-4">{[...Array(4)].map((_, i) => <div key={i} className="h-40 shimmer rounded-xl" />)}</div>;
  if (!router) return <div className="p-6 text-center"><p className="text-[#6b9e7e]">Router not found</p><Link href="/provider/routers" className="btn-primary mt-4 inline-block">← Back</Link></div>;

  return (
    <div className="flex flex-col min-h-full">
      <TopBar
        title={router.name || 'Router Detail'}
        subtitle={router.locationName || router.ipAddress}
        onRefresh={load}
      />
      <div className="p-6 space-y-6">
        {/* Header Card */}
        <div className="card p-5 flex flex-wrap items-center gap-4">
          <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${router.status === 'online' ? 'bg-brand-500/20' : 'bg-rose-500/10'}`}>
            {router.status === 'online' ? <Wifi className="w-6 h-6 text-brand-400" /> : <WifiOff className="w-6 h-6 text-rose-400" />}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg font-bold text-white">{router.name}</h2>
              <div className={router.status === 'online' ? 'dot-online' : 'dot-offline'} />
              <span className={`text-xs font-medium ${router.status === 'online' ? 'text-brand-400' : 'text-rose-400'}`}>{router.status}</span>
            </div>
            <p className="text-[#6b9e7e] text-sm">{router.locationName || 'No location'} · {router.ipAddress}</p>
          </div>
          <div className="flex gap-2">
            <button onClick={restart} disabled={restarting} className="btn-secondary flex items-center gap-2 text-sm">
              {restarting ? <div className="w-3 h-3 border-2 border-brand-400 border-t-transparent rounded-full animate-spin" /> : <RotateCcw className="w-3.5 h-3.5" />}Restart
            </button>
            <Link href={`/provider/routers`} className="btn-ghost flex items-center gap-2 text-sm"><ArrowLeft className="w-3.5 h-3.5" />Back</Link>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Active Users', value: router.activeUsers || 0, icon: Users, color: 'green' },
            { label: 'CPU Load', value: `${router.cpuLoad ?? '—'}%`, icon: Cpu, color: 'blue' },
            { label: 'Memory', value: `${router.memoryUsed ?? '—'}%`, icon: HardDrive, color: 'amber' },
            { label: 'Uptime', value: router.uptime ? `${Math.floor(router.uptime / 3600)}h` : '—', icon: Activity, color: 'green' },
          ].map(({ label, value, icon: Icon, color }) => (
            <div key={label} className="card p-4 flex items-center gap-3">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${color === 'green' ? 'bg-brand-500/10 text-brand-400' : color === 'blue' ? 'bg-blue-500/10 text-blue-400' : 'bg-amber-500/10 text-amber-400'}`}>
                <Icon className="w-5 h-5" />
              </div>
              <div><p className="text-xl font-bold text-white">{value}</p><p className="text-xs text-[#6b9e7e]">{label}</p></div>
            </div>
          ))}
        </div>

        {/* Hourly sessions chart */}
        {metrics.length > 0 && (
          <div className="card p-5">
            <h3 className="section-title mb-4">Sessions (Last 24 Hours)</h3>
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={metrics}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1a3526" />
                <XAxis dataKey="hour" tick={{ fill: '#6b9e7e', fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#6b9e7e', fontSize: 10 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ background: '#0f2018', border: '1px solid #1a3526', borderRadius: 8, fontSize: 12 }} />
                <Line type="monotone" dataKey="sessions" stroke="#14b86e" strokeWidth={2} dot={false} name="Sessions" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Connected Users */}
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="section-title">Connected Users ({sessions.length})</h3>
            <div className="flex items-center gap-1.5"><div className="dot-online" /><span className="text-xs text-brand-400">Live</span></div>
          </div>
          {sessions.length === 0 ? (
            <div className="text-center py-8"><Users className="w-10 h-10 text-[#3d6e52] mx-auto mb-2" /><p className="text-[#6b9e7e] text-sm">No active sessions on this router</p></div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead><tr className="border-b border-[#1a3526]">{['MAC Address', 'IP', 'Plan', 'Started', 'Expires', 'Data Used', 'Action'].map(h => <th key={h} className="table-head text-left">{h}</th>)}</tr></thead>
                <tbody className="divide-y divide-[#1a3526]">
                  {sessions.map(s => (
                    <tr key={s.id} className="table-row">
                      <td className="table-cell font-mono text-xs">{s.macAddress}</td>
                      <td className="table-cell text-xs">{s.ipAddress || '—'}</td>
                      <td className="table-cell text-xs font-medium">{s.plan?.name || '—'}</td>
                      <td className="table-cell text-xs">{format(new Date(s.startedAt), 'HH:mm')}</td>
                      <td className="table-cell text-xs">
                        {s.expiresAt ? <span className={new Date(s.expiresAt) < new Date() ? 'text-rose-400' : 'text-brand-400'}>{formatDistanceToNow(new Date(s.expiresAt), { addSuffix: true })}</span> : '∞'}
                      </td>
                      <td className="table-cell text-xs">{s.dataUsedMb ? `${Number(s.dataUsedMb).toFixed(1)} MB` : '—'}</td>
                      <td className="table-cell">
                        <button onClick={() => kickUser(s.id)} className="flex items-center gap-1 text-rose-400 hover:text-rose-300 text-xs transition-colors">
                          <UserX className="w-3.5 h-3.5" />Kick
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
