'use client';
import { useState, useEffect, useCallback } from 'react';
import { adminApi } from '@/lib/api';
import toast from 'react-hot-toast';
import { Search, CheckCircle, XCircle, Eye, Ban, Users, Clock, X } from 'lucide-react';
import { format } from 'date-fns';

function ProviderDetail({ provider, onClose, onAction }: any) {
  const [loading, setLoading] = useState<string|null>(null);
  const act = async (action: string) => {
    setLoading(action);
    try {
      if (action === 'approve') { await adminApi.approveProvider(provider.id); toast.success('Provider approved'); }
      else { await adminApi.suspendProvider(provider.id, 'Suspended by admin'); toast.success('Provider suspended'); }
      onAction();
    } catch { toast.error('Action failed'); }
    finally { setLoading(null); }
  };
  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="card w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-5 border-b border-[#1a3526]">
          <h2 className="font-semibold text-white">Provider Details</h2>
          <button onClick={onClose} className="btn-ghost p-1"><X className="w-4 h-4"/></button>
        </div>
        <div className="p-5 space-y-4">
          <div className="grid grid-cols-2 gap-3 text-sm">
            {[['Business Name',provider.businessName],['Contact',provider.contactName],['Email',provider.email],['Phone',provider.phone],['County',provider.county||'—'],['Country',provider.country||'Kenya'],['Status',provider.status],['KYC',provider.kycStatus],['Commission',`${provider.commissionRate}%`],['Wallet',`KES ${Number(provider.walletBalance||0).toLocaleString()}`],['Joined',format(new Date(provider.createdAt),'dd MMM yyyy')]].map(([l,v])=>(
              <div key={l} className="bg-[#0d1a15] rounded-lg p-3"><p className="text-[#6b9e7e] text-xs mb-1">{l}</p><p className="text-white font-medium text-sm">{v}</p></div>
            ))}
          </div>
          {provider.status === 'pending' && (
            <div className="flex gap-3 pt-2">
              <button onClick={() => act('approve')} disabled={!!loading} className="btn-primary flex-1 flex items-center justify-center gap-2">
                {loading==='approve'?<div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"/>:<CheckCircle className="w-4 h-4"/>}Approve
              </button>
              <button onClick={() => act('reject')} disabled={!!loading} className="btn-danger flex-1 flex items-center justify-center gap-2">
                {loading==='reject'?<div className="w-4 h-4 border-2 border-rose-400 border-t-transparent rounded-full animate-spin"/>:<XCircle className="w-4 h-4"/>}Reject
              </button>
            </div>
          )}
          {provider.status === 'active' && (
            <button onClick={() => act('suspend')} disabled={!!loading} className="btn-danger w-full flex items-center justify-center gap-2">
              <Ban className="w-4 h-4"/>Suspend Provider
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default function AdminProvidersPage() {
  const [providers, setProviders] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<any>(null);

  const load = useCallback(async () => {
    try {
      const { data } = await adminApi.getProviders({ page, limit: 20, status: filterStatus||undefined, search: search||undefined });
      setProviders(data.items||[]); setTotal(data.total||0);
    } catch { toast.error('Failed to load'); }
    finally { setLoading(false); }
  }, [page, filterStatus, search]);

  useEffect(() => { const t = setTimeout(load, 300); return () => clearTimeout(t); }, [load]);

  const statusBadge = (s: string) => {
    const m: any = { active:'badge-green', pending:'badge-amber', suspended:'badge-red', rejected:'badge-gray' };
    return <span className={m[s]||'badge-gray'}>{s}</span>;
  };

  return (
    <div className="flex flex-col min-h-full">
      <header className="h-16 bg-[#0d1a15]/80 backdrop-blur border-b border-[#1a3526] flex items-center justify-between px-6 shrink-0 sticky top-0 z-20">
        <div><h1 className="text-base font-bold text-white">Providers</h1><p className="text-xs text-[#6b9e7e]">Manage ISP provider accounts</p></div>
        <div className="flex items-center gap-2 text-sm text-[#6b9e7e]"><Users className="w-4 h-4"/>{total} total</div>
      </header>
      <div className="p-6 space-y-6">
        <div className="card p-4 flex flex-wrap gap-3">
          <div className="relative flex-1 min-w-48">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6b9e7e]"/>
            <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search business, email, phone…" className="input pl-9"/>
          </div>
          <select value={filterStatus} onChange={e=>setFilterStatus(e.target.value)} className="input w-36">
            <option value="">All Status</option>
            <option value="pending">Pending</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>
        <div className="card overflow-hidden">
          <table className="w-full">
            <thead className="bg-[#0d1a15] border-b border-[#1a3526]">
              <tr>{['Business','Email','Phone','County','Commission','Wallet','KYC','Status','Actions'].map(h=><th key={h} className="table-head text-left">{h}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-[#1a3526]">
              {loading ? [...Array(8)].map((_,i)=><tr key={i}><td colSpan={9} className="py-3 px-4"><div className="h-4 shimmer rounded"/></td></tr>)
              : providers.length===0 ? <tr><td colSpan={9} className="text-center py-12"><Users className="w-10 h-10 text-[#3d6e52] mx-auto mb-2"/><p className="text-[#6b9e7e]">No providers found</p></td></tr>
              : providers.map(p=>(
                <tr key={p.id} className="table-row">
                  <td className="table-cell font-medium max-w-[160px] truncate">{p.businessName}</td>
                  <td className="table-cell text-xs">{p.email}</td>
                  <td className="table-cell text-xs">{p.phone}</td>
                  <td className="table-cell text-xs">{p.county||'—'}</td>
                  <td className="table-cell text-xs text-amber-400">{p.commissionRate}%</td>
                  <td className="table-cell text-xs text-brand-400">KES {Number(p.walletBalance||0).toLocaleString()}</td>
                  <td className="table-cell">{statusBadge(p.kycStatus)}</td>
                  <td className="table-cell">{statusBadge(p.status)}</td>
                  <td className="table-cell">
                    <button onClick={()=>setSelected(p)} className="flex items-center gap-1 text-xs text-brand-400 hover:text-brand-300 transition-colors">
                      <Eye className="w-3.5 h-3.5"/>View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {total>20&&<div className="flex justify-center gap-2">
          <button onClick={()=>setPage(p=>Math.max(1,p-1))} disabled={page===1} className="btn-secondary px-4 py-2 text-sm">Prev</button>
          <span className="flex items-center text-sm text-[#6b9e7e]">Page {page} / {Math.ceil(total/20)}</span>
          <button onClick={()=>setPage(p=>p+1)} disabled={page>=Math.ceil(total/20)} className="btn-secondary px-4 py-2 text-sm">Next</button>
        </div>}
      </div>
      {selected&&<ProviderDetail provider={selected} onClose={()=>setSelected(null)} onAction={()=>{setSelected(null);load();}}/>}
    </div>
  );
}
