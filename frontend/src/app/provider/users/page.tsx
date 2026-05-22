'use client';
import { useState, useEffect, useCallback } from 'react';
import { usersApi } from '@/lib/api';
import TopBar from '@/components/provider/TopBar';
import toast from 'react-hot-toast';
import { Users, Search, Ban, CheckCircle, X } from 'lucide-react';
import { format, formatDistanceToNow } from 'date-fns';

export default function UsersPage() {
  const [users, setUsers] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [banModal, setBanModal] = useState<any>(null);
  const [banReason, setBanReason] = useState('');

  const load = useCallback(async () => {
    try { const { data } = await usersApi.getAll({ page, limit: 20, search: search || undefined }); setUsers(data.items||[]); setTotal(data.total||0); }
    catch { toast.error('Failed to load customers'); }
    finally { setLoading(false); }
  }, [page, search]);
  useEffect(() => { const t = setTimeout(() => load(), 300); return () => clearTimeout(t); }, [load]);

  const ban = async () => {
    if (!banReason.trim()) { toast.error('Reason required'); return; }
    try { await usersApi.ban(banModal.id, banReason); toast.success('User banned'); setBanModal(null); setBanReason(''); load(); }
    catch { toast.error('Failed'); }
  };
  const unban = async (id: string) => {
    try { await usersApi.unban(id); toast.success('User unbanned'); load(); }
    catch { toast.error('Failed'); }
  };

  return (
    <div className="flex flex-col min-h-full">
      <TopBar title="Customers" subtitle="View and manage your hotspot users" onRefresh={load}/>
      <div className="p-6 space-y-6">
        <div className="card p-4 flex gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6b9e7e]"/>
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search phone or name…" className="input pl-9"/>
          </div>
        </div>
        <div className="card overflow-hidden">
          <table className="w-full">
            <thead className="bg-[#0d1a15] border-b border-[#1a3526]">
              <tr>{['Phone','Name','Total Spent','Last Seen','Status','Actions'].map(h=><th key={h} className="table-head text-left">{h}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-[#1a3526]">
              {loading ? [...Array(8)].map((_,i)=><tr key={i}><td colSpan={6} className="py-3 px-4"><div className="h-4 shimmer rounded"/></td></tr>)
              : users.length === 0 ? <tr><td colSpan={6} className="text-center py-12"><Users className="w-10 h-10 text-[#3d6e52] mx-auto mb-2"/><p className="text-[#6b9e7e]">No customers yet</p></td></tr>
              : users.map(u => (
                <tr key={u.id} className="table-row">
                  <td className="table-cell font-mono text-sm">{u.phone||'—'}</td>
                  <td className="table-cell text-sm">{u.name||'Anonymous'}</td>
                  <td className="table-cell font-semibold text-brand-400">KES {Number(u.totalSpent||0).toLocaleString()}</td>
                  <td className="table-cell text-xs text-[#6b9e7e]">{u.lastSeenAt ? formatDistanceToNow(new Date(u.lastSeenAt),{addSuffix:true}) : '—'}</td>
                  <td className="table-cell">{u.isBanned ? <span className="badge-red">Banned</span> : <span className="badge-green">Active</span>}</td>
                  <td className="table-cell">
                    {u.isBanned
                      ? <button onClick={() => unban(u.id)} className="flex items-center gap-1 text-xs text-brand-400 hover:text-brand-300"><CheckCircle className="w-3.5 h-3.5"/>Unban</button>
                      : <button onClick={() => setBanModal(u)} className="flex items-center gap-1 text-xs text-rose-400 hover:text-rose-300"><Ban className="w-3.5 h-3.5"/>Ban</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {total > 20 && (
          <div className="flex justify-center gap-2">
            <button onClick={()=>setPage(p=>Math.max(1,p-1))} disabled={page===1} className="btn-secondary px-4 py-2 text-sm">Prev</button>
            <span className="flex items-center text-sm text-[#6b9e7e]">Page {page} / {Math.ceil(total/20)}</span>
            <button onClick={()=>setPage(p=>p+1)} disabled={page>=Math.ceil(total/20)} className="btn-secondary px-4 py-2 text-sm">Next</button>
          </div>
        )}
      </div>
      {banModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="card w-full max-w-sm">
            <div className="flex items-center justify-between p-5 border-b border-[#1a3526]">
              <h2 className="font-semibold text-white">Ban User</h2>
              <button onClick={() => setBanModal(null)} className="btn-ghost p-1"><X className="w-4 h-4"/></button>
            </div>
            <div className="p-5 space-y-4">
              <p className="text-sm text-[#6b9e7e]">Ban <span className="text-white font-medium">{banModal.phone}</span>?</p>
              <div><label className="label">Reason</label><textarea value={banReason} onChange={e => setBanReason(e.target.value)} placeholder="Reason for ban…" className="input resize-none" rows={3}/></div>
              <div className="flex gap-3"><button onClick={() => setBanModal(null)} className="btn-secondary flex-1">Cancel</button><button onClick={ban} className="btn-danger flex-1">Ban User</button></div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
