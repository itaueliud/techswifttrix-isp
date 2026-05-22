'use client';
import { useState, useEffect, useCallback } from 'react';
import { vouchersApi, plansApi } from '@/lib/api';
import TopBar from '@/components/provider/TopBar';
import toast from 'react-hot-toast';
import { Ticket, Plus, X, Download, Trash2, CheckCircle, Clock } from 'lucide-react';
import { format } from 'date-fns';

function GenerateModal({ plans, onClose, onSuccess }: any) {
  const [form, setForm] = useState({ planId: '', count: 10, batchName: `Batch-${Date.now()}`, expiresAt: '' });
  const [loading, setLoading] = useState(false);
  const upd = (k: string, v: any) => setForm(f => ({...f,[k]:v}));
  const submit = async () => {
    if (!form.planId) { toast.error('Select a plan'); return; }
    setLoading(true);
    try {
      const { data } = await vouchersApi.generate({ ...form, count: Number(form.count), expiresAt: form.expiresAt || undefined });
      toast.success(`Generated ${data.length} vouchers!`);
      onSuccess();
    } catch (e: any) { toast.error(e.response?.data?.message || 'Failed'); }
    finally { setLoading(false); }
  };
  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="card w-full max-w-md">
        <div className="flex items-center justify-between p-5 border-b border-[#1a3526]">
          <h2 className="font-semibold text-white">Generate Vouchers</h2>
          <button onClick={onClose} className="btn-ghost p-1"><X className="w-4 h-4"/></button>
        </div>
        <div className="p-5 space-y-4">
          <div><label className="label">Plan *</label>
            <select value={form.planId} onChange={e => upd('planId', e.target.value)} className="input">
              <option value="">Select a plan…</option>
              {plans.map((p: any) => <option key={p.id} value={p.id}>{p.name} — KES {p.price}</option>)}
            </select>
          </div>
          <div><label className="label">Count (max 1000)</label><input type="number" value={form.count} onChange={e => upd('count', e.target.value)} min={1} max={1000} className="input"/></div>
          <div><label className="label">Batch Name</label><input value={form.batchName} onChange={e => upd('batchName', e.target.value)} className="input"/></div>
          <div><label className="label">Expiry Date (optional)</label><input type="date" value={form.expiresAt} onChange={e => upd('expiresAt', e.target.value)} className="input"/></div>
          <div className="flex gap-3"><button onClick={onClose} className="btn-secondary flex-1">Cancel</button><button onClick={submit} disabled={loading} className="btn-primary flex-1">{loading?'Generating…':'Generate'}</button></div>
        </div>
      </div>
    </div>
  );
}

export default function VouchersPage() {
  const [vouchers, setVouchers] = useState<any[]>([]);
  const [plans, setPlans] = useState<any[]>([]);
  const [stats, setStats] = useState<any>({});
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [filterStatus, setFilterStatus] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);

  const load = useCallback(async () => {
    try {
      const [v, p, s] = await Promise.all([vouchersApi.getAll({ page, limit: 30, status: filterStatus || undefined }), plansApi.getAll(), vouchersApi.getStats()]);
      setVouchers(v.data.items || []); setTotal(v.data.total || 0);
      setPlans(p.data); setStats(s.data);
    } catch { toast.error('Failed to load'); }
    finally { setLoading(false); }
  }, [page, filterStatus]);
  useEffect(() => { load(); }, [load]);

  const exportCSV = () => {
    const rows = [['Code','Plan','Status','Used By','Created'].join(','), ...vouchers.map(v => [v.code, plans.find((p:any)=>p.id===v.planId)?.name||'', v.status, v.usedBy||'', format(new Date(v.createdAt),'dd/MM/yyyy')].join(','))];
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([rows.join('\n')], {type:'text/csv'}));
    a.download = `vouchers-${Date.now()}.csv`; a.click();
  };

  return (
    <div className="flex flex-col min-h-full">
      <TopBar title="Vouchers" subtitle="Generate and manage voucher codes" onRefresh={load}/>
      <div className="p-6 space-y-6">
        <div className="grid grid-cols-3 gap-4">
          {[['Total', stats.total||0, 'text-white'],['Used', stats.used||0, 'text-rose-400'],['Unused', stats.unused||0, 'text-brand-400']].map(([l,v,c])=>(
            <div key={l as string} className="card p-4 text-center"><p className={`text-3xl font-bold ${c}`}>{v}</p><p className="text-xs text-[#6b9e7e] mt-1">{l} Vouchers</p></div>
          ))}
        </div>
        <div className="flex flex-wrap gap-3 justify-between">
          <div className="flex gap-2">
            <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} className="input w-36">
              <option value="">All Status</option><option value="unused">Unused</option><option value="used">Used</option>
            </select>
          </div>
          <div className="flex gap-2">
            <button onClick={exportCSV} className="btn-secondary flex items-center gap-2 text-sm"><Download className="w-4 h-4"/>Export CSV</button>
            <button onClick={() => setShowModal(true)} className="btn-primary flex items-center gap-2"><Plus className="w-4 h-4"/>Generate</button>
          </div>
        </div>
        <div className="card overflow-hidden">
          <table className="w-full">
            <thead className="bg-[#0d1a15] border-b border-[#1a3526]">
              <tr>{['Code','Batch','Plan','Status','Used By','Expires','Created'].map(h=><th key={h} className="table-head text-left">{h}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-[#1a3526]">
              {loading ? [...Array(8)].map((_,i)=><tr key={i}><td colSpan={7} className="py-3 px-4"><div className="h-4 shimmer rounded"/></td></tr>)
              : vouchers.length === 0 ? <tr><td colSpan={7} className="text-center py-10"><Ticket className="w-10 h-10 text-[#3d6e52] mx-auto mb-2"/><p className="text-[#6b9e7e]">No vouchers yet</p></td></tr>
              : vouchers.map(v => (
                <tr key={v.id} className="table-row">
                  <td className="table-cell font-mono font-bold text-brand-400">{v.code}</td>
                  <td className="table-cell text-xs">{v.batchName||'—'}</td>
                  <td className="table-cell text-xs">{plans.find((p:any)=>p.id===v.planId)?.name||'—'}</td>
                  <td className="table-cell">{v.status==='used'?<span className="badge-red">used</span>:<span className="badge-green">unused</span>}</td>
                  <td className="table-cell text-xs font-mono">{v.usedBy||'—'}</td>
                  <td className="table-cell text-xs">{v.expiresAt?format(new Date(v.expiresAt),'dd/MM/yy'):'Never'}</td>
                  <td className="table-cell text-xs">{format(new Date(v.createdAt),'dd/MM/yy')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {total > 30 && (
          <div className="flex justify-center gap-2">
            <button onClick={()=>setPage(p=>Math.max(1,p-1))} disabled={page===1} className="btn-secondary px-4 py-2 text-sm">Prev</button>
            <span className="flex items-center text-sm text-[#6b9e7e]">Page {page} / {Math.ceil(total/30)}</span>
            <button onClick={()=>setPage(p=>p+1)} disabled={page>=Math.ceil(total/30)} className="btn-secondary px-4 py-2 text-sm">Next</button>
          </div>
        )}
      </div>
      {showModal && <GenerateModal plans={plans} onClose={()=>setShowModal(false)} onSuccess={()=>{setShowModal(false);load();}}/>}
    </div>
  );
}
