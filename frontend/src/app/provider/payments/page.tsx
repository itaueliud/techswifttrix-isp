'use client';
import { useState, useEffect, useCallback } from 'react';
import { paymentsApi } from '@/lib/api';
import TopBar from '@/components/provider/TopBar';
import toast from 'react-hot-toast';
import { CreditCard, CheckCircle, XCircle, Clock, Search, TrendingUp } from 'lucide-react';
import { format } from 'date-fns';

const statusBadge = (s: string) => {
  const map: any = { completed: 'badge-green', pending: 'badge-amber', failed: 'badge-red', processing: 'badge-blue', refunded: 'badge-gray' };
  return <span className={map[s]||'badge-gray'}>{s}</span>;
};

export default function PaymentsPage() {
  const [payments, setPayments] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [filterStatus, setFilterStatus] = useState('');
  const [search, setSearch] = useState('');
  const [stats, setStats] = useState({ totalRevenue: 0, todayRevenue: 0, pendingCount: 0, totalCount: 0 });

  const load = useCallback(async () => {
    try {
      const { data } = await paymentsApi.getProviderPayments({ page, limit: 20 });
      setPayments(data.items || []);
      setTotal(data.total || 0);
      const completed = (data.items || []).filter((p: any) => p.status === 'completed');
      const today = new Date().toDateString();
      setStats({
        totalRevenue: completed.reduce((s: number, p: any) => s + Number(p.providerShare || 0), 0),
        todayRevenue: completed.filter((p: any) => new Date(p.paidAt).toDateString() === today).reduce((s: number, p: any) => s + Number(p.providerShare || 0), 0),
        pendingCount: (data.items || []).filter((p: any) => p.status === 'pending' || p.status === 'processing').length,
        totalCount: data.total || 0,
      });
    } catch { toast.error('Failed to load payments'); }
    finally { setLoading(false); }
  }, [page]);

  useEffect(() => { load(); }, [load]);

  const filtered = payments.filter(p => {
    const matchStatus = !filterStatus || p.status === filterStatus;
    const matchSearch = !search || p.mpesaReceiptNumber?.includes(search) || p.mpesaPhone?.includes(search) || p.transactionRef?.includes(search);
    return matchStatus && matchSearch;
  });

  return (
    <div className="flex flex-col min-h-full">
      <TopBar title="Payments" subtitle="Transaction history and revenue" onRefresh={load}/>
      <div className="p-6 space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Total Revenue', value: `KES ${stats.totalRevenue.toLocaleString()}`, icon: TrendingUp, color: 'green' },
            { label: "Today's Revenue", value: `KES ${stats.todayRevenue.toLocaleString()}`, icon: CreditCard, color: 'blue' },
            { label: 'Total Transactions', value: stats.totalCount, icon: CheckCircle, color: 'green' },
            { label: 'Pending', value: stats.pendingCount, icon: Clock, color: 'amber' },
          ].map(({ label, value, icon: Icon, color }) => (
            <div key={label} className="card p-4 flex items-center gap-3">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${color==='green'?'bg-brand-500/10 text-brand-400':color==='blue'?'bg-blue-500/10 text-blue-400':'bg-amber-500/10 text-amber-400'}`}><Icon className="w-5 h-5"/></div>
              <div><p className="text-xl font-bold text-white">{value}</p><p className="text-xs text-[#6b9e7e]">{label}</p></div>
            </div>
          ))}
        </div>

        <div className="card p-4 flex flex-wrap gap-3">
          <div className="relative flex-1 min-w-48">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6b9e7e]"/>
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search receipt, phone…" className="input pl-9"/>
          </div>
          <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} className="input w-40">
            <option value="">All Status</option>
            <option value="completed">Completed</option>
            <option value="pending">Pending</option>
            <option value="failed">Failed</option>
            <option value="processing">Processing</option>
          </select>
        </div>

        <div className="card overflow-hidden">
          <table className="w-full">
            <thead className="bg-[#0d1a15] border-b border-[#1a3526]">
              <tr>{['Receipt','Phone','Plan','Amount','Your Share','Method','Status','Date'].map(h=><th key={h} className="table-head text-left">{h}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-[#1a3526]">
              {loading ? [...Array(8)].map((_,i)=><tr key={i}><td colSpan={8} className="py-3 px-4"><div className="h-4 shimmer rounded"/></td></tr>)
              : filtered.map(p => (
                <tr key={p.id} className="table-row">
                  <td className="table-cell font-mono text-xs">{p.mpesaReceiptNumber || p.transactionRef || p.id.slice(0,8)+'…'}</td>
                  <td className="table-cell text-xs">{p.mpesaPhone || '—'}</td>
                  <td className="table-cell text-xs">{p.plan?.name || '—'}</td>
                  <td className="table-cell font-semibold text-[#b8d4c0]">KES {Number(p.amount).toLocaleString()}</td>
                  <td className="table-cell text-brand-400 font-semibold">KES {Number(p.providerShare||0).toLocaleString()}</td>
                  <td className="table-cell text-xs uppercase">{p.method}</td>
                  <td className="table-cell">{statusBadge(p.status)}</td>
                  <td className="table-cell text-xs">{p.paidAt ? format(new Date(p.paidAt), 'dd/MM/yy HH:mm') : format(new Date(p.createdAt), 'dd/MM/yy HH:mm')}</td>
                </tr>
              ))}
              {!loading && filtered.length === 0 && (
                <tr><td colSpan={8} className="text-center py-12"><CreditCard className="w-10 h-10 text-[#3d6e52] mx-auto mb-2"/><p className="text-[#6b9e7e]">No payments found</p></td></tr>
              )}
            </tbody>
          </table>
        </div>

        {total > 20 && (
          <div className="flex justify-center gap-2">
            <button onClick={() => setPage(p => Math.max(1,p-1))} disabled={page===1} className="btn-secondary px-4 py-2 text-sm">Prev</button>
            <span className="flex items-center text-sm text-[#6b9e7e]">Page {page} / {Math.ceil(total/20)}</span>
            <button onClick={() => setPage(p => p+1)} disabled={page>=Math.ceil(total/20)} className="btn-secondary px-4 py-2 text-sm">Next</button>
          </div>
        )}
      </div>
    </div>
  );
}
