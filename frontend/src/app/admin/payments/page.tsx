'use client';
import { useState, useEffect, useCallback } from 'react';
import { adminApi } from '@/lib/api';
import toast from 'react-hot-toast';
import { CreditCard, Search, TrendingUp } from 'lucide-react';
import { format } from 'date-fns';

export default function AdminPaymentsPage() {
  const [payments, setPayments] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('');
  const [page, setPage] = useState(1);

  const load = useCallback(async () => {
    try {
      const { data } = await adminApi.getPayments({ page, limit: 25, status: filterStatus||undefined });
      setPayments(data.items||[]); setTotal(data.total||0);
    } catch { toast.error('Failed to load payments'); }
    finally { setLoading(false); }
  }, [page, filterStatus]);
  useEffect(() => { load(); }, [load]);

  const badge = (s: string) => {
    const m: any = { completed:'badge-green', pending:'badge-amber', failed:'badge-red', processing:'badge-blue', refunded:'badge-gray' };
    return <span className={m[s]||'badge-gray'}>{s}</span>;
  };

  const totalRevenue = payments.filter(p=>p.status==='completed').reduce((s,p)=>s+Number(p.amount||0),0);
  const platformRevenue = payments.filter(p=>p.status==='completed').reduce((s,p)=>s+Number(p.platformShare||0),0);

  return (
    <div className="flex flex-col min-h-full">
      <header className="h-16 bg-[#0d1a15]/80 backdrop-blur border-b border-[#1a3526] flex items-center justify-between px-6 shrink-0 sticky top-0 z-20">
        <div><h1 className="text-base font-bold text-white">All Payments</h1><p className="text-xs text-[#6b9e7e]">Platform-wide transaction log</p></div>
      </header>
      <div className="p-6 space-y-6">
        <div className="grid grid-cols-3 gap-4">
          {[['Total GMV',`KES ${totalRevenue.toLocaleString()}`,'text-brand-400'],['Platform Revenue',`KES ${platformRevenue.toLocaleString()}`,'text-blue-400'],['Transactions',total.toLocaleString(),'text-amber-400']].map(([l,v,c])=>(
            <div key={l} className="card p-4 text-center"><p className={`text-2xl font-bold ${c}`}>{v}</p><p className="text-xs text-[#6b9e7e] mt-1">{l}</p></div>
          ))}
        </div>
        <div className="card p-4 flex gap-3">
          <select value={filterStatus} onChange={e=>setFilterStatus(e.target.value)} className="input w-40">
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
              <tr>{['Receipt','Provider','Phone','Plan','Amount','Platform','Status','Date'].map(h=><th key={h} className="table-head text-left">{h}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-[#1a3526]">
              {loading ? [...Array(10)].map((_,i)=><tr key={i}><td colSpan={8} className="py-3 px-4"><div className="h-4 shimmer rounded"/></td></tr>)
              : payments.length===0 ? <tr><td colSpan={8} className="text-center py-12"><CreditCard className="w-10 h-10 text-[#3d6e52] mx-auto mb-2"/><p className="text-[#6b9e7e]">No payments found</p></td></tr>
              : payments.map(p=>(
                <tr key={p.id} className="table-row">
                  <td className="table-cell font-mono text-xs">{p.mpesaReceiptNumber||p.id.slice(0,10)}</td>
                  <td className="table-cell text-xs max-w-[120px] truncate">{p.provider?.businessName||'—'}</td>
                  <td className="table-cell text-xs">{p.mpesaPhone||'—'}</td>
                  <td className="table-cell text-xs">{p.plan?.name||'—'}</td>
                  <td className="table-cell font-semibold text-[#b8d4c0]">KES {Number(p.amount||0).toLocaleString()}</td>
                  <td className="table-cell text-blue-400 font-semibold">KES {Number(p.platformShare||0).toLocaleString()}</td>
                  <td className="table-cell">{badge(p.status)}</td>
                  <td className="table-cell text-xs">{format(new Date(p.createdAt),'dd/MM/yy HH:mm')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {total>25&&<div className="flex justify-center gap-2">
          <button onClick={()=>setPage(p=>Math.max(1,p-1))} disabled={page===1} className="btn-secondary px-4 py-2 text-sm">Prev</button>
          <span className="flex items-center text-sm text-[#6b9e7e]">Page {page}/{Math.ceil(total/25)}</span>
          <button onClick={()=>setPage(p=>p+1)} disabled={page>=Math.ceil(total/25)} className="btn-secondary px-4 py-2 text-sm">Next</button>
        </div>}
      </div>
    </div>
  );
}
