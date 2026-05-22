'use client';
import { useState, useEffect, useCallback } from 'react';
import { promoApi, plansApi } from '@/lib/api';
import TopBar from '@/components/provider/TopBar';
import toast from 'react-hot-toast';
import { Tag, Plus, X, Trash2 } from 'lucide-react';
import { format } from 'date-fns';

function PromoModal({ onClose, onSave }: any) {
  const [plans, setPlans] = useState<any[]>([]);
  const [form, setForm] = useState({ batchName: '', planId: '', count: '1', validUntil: '' });
  const [loading, setLoading] = useState(false);
  const upd = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }));

  useEffect(() => {
    plansApi.getAll().then(({ data }) => setPlans(data.items || data || [])).catch(() => setPlans([]));
  }, []);

  const save = async () => {
    if (!form.batchName || !form.planId) { toast.error('Batch name and plan are required'); return; }
    setLoading(true);
    try {
      await promoApi.create({ ...form, count: Number(form.count), validUntil: form.validUntil || null });
      toast.success('Voucher batch created');
      onSave();
    } catch (e: any) { toast.error(e.response?.data?.message || 'Failed to create voucher batch'); }
    finally { setLoading(false); }
  };

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="card w-full max-w-md">
        <div className="flex items-center justify-between p-5 border-b border-[#1a3526]">
          <h2 className="font-semibold text-white">Create Voucher Batch</h2>
          <button onClick={onClose} className="btn-ghost p-1"><X className="w-4 h-4" /></button>
        </div>
        <div className="p-5 space-y-4">
          <div>
            <label className="label">Batch Name</label>
            <input value={form.batchName} onChange={e => upd('batchName', e.target.value)} placeholder="e.g. APRIL-2026" className="input font-mono tracking-widest" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Plan</label>
              <select value={form.planId} onChange={e => upd('planId', e.target.value)} className="input">
                <option value="">Select plan</option>
                {plans.map((plan) => <option key={plan.id} value={plan.id}>{plan.name}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Count</label>
              <input type="number" min="1" value={form.count} onChange={e => upd('count', e.target.value)} placeholder="1" className="input" />
              <p className="text-xs text-[#6b9e7e] mt-1">How many vouchers to generate</p>
            </div>
          </div>
          <div>
            <label className="label">Expiry Date</label>
            <input type="date" value={form.validUntil} onChange={e => upd('validUntil', e.target.value)} className="input" />
          </div>
          {form.batchName && form.planId && (
            <div className="bg-brand-500/10 border border-brand-500/20 rounded-lg p-3 text-sm">
              <p className="text-brand-400 font-semibold">Preview: <span className="font-mono">{form.batchName}</span></p>
              <p className="text-[#6b9e7e] text-xs mt-1">Generates {form.count} voucher{Number(form.count) === 1 ? '' : 's'} for the selected plan</p>
            </div>
          )}
          <div className="flex gap-3 pt-2 border-t border-[#1a3526]">
            <button onClick={onClose} className="btn-secondary flex-1">Cancel</button>
            <button onClick={save} disabled={loading} className="btn-primary flex-1">{loading ? 'Creating…' : 'Create Batch'}</button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function PromoPage() {
  const [promos, setPromos] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);

  const load = useCallback(async () => {
    try { const { data } = await promoApi.getAll({ limit: 50 }); setPromos(data.items || []); setTotal(data.total || 0); }
    catch { toast.error('Failed to load voucher batches'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const del = async (id: string, code: string) => {
    if (!confirm(`Delete voucher batch "${code}"?`)) return;
    try { await promoApi.delete(id); setPromos(p => p.filter(x => x.id !== id)); toast.success('Deleted'); }
    catch { toast.error('Failed'); }
  };

  return (
    <div className="flex flex-col min-h-full">
      <TopBar title="Voucher Batches" subtitle="Generated access vouchers for your customers" onRefresh={load} />
      <div className="p-6 space-y-6">
        {/* Stats */}
        <div className="grid grid-cols-3 gap-4">
          {[['Total Vouchers', total, 'text-white'], ['Used', promos.filter(p => p.status === 'used').length, 'text-brand-400'], ['Unused', promos.filter(p => p.status === 'unused').length, 'text-blue-400']].map(([l, v, c]) => (
            <div key={l as string} className="card p-4 text-center"><p className={`text-2xl font-bold ${c}`}>{v}</p><p className="text-xs text-[#6b9e7e] mt-1">{l}</p></div>
          ))}
        </div>

        <div className="flex justify-end">
          <button onClick={() => setShowModal(true)} className="btn-primary flex items-center gap-2"><Plus className="w-4 h-4" />Create Batch</button>
        </div>

        {/* Table */}
        <div className="card overflow-hidden">
          <table className="w-full">
            <thead className="bg-[#0d1a15] border-b border-[#1a3526]">
              <tr>{['Code', 'Batch', 'Plan', 'Status', 'Expires', 'Used By', 'Action'].map(h => <th key={h} className="table-head text-left">{h}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-[#1a3526]">
              {loading ? [...Array(5)].map((_, i) => <tr key={i}><td colSpan={8} className="py-3 px-4"><div className="h-4 shimmer rounded" /></td></tr>)
                : promos.length === 0 ? (
                  <tr><td colSpan={8} className="text-center py-12"><Tag className="w-10 h-10 text-[#3d6e52] mx-auto mb-2" /><p className="text-[#6b9e7e]">No vouchers yet</p></td></tr>
                ) : promos.map(p => (
                  <tr key={p.id} className="table-row">
                    <td className="table-cell font-mono font-bold text-brand-400">{p.code}</td>
                    <td className="table-cell text-xs">{p.batchName || '—'}</td>
                    <td className="table-cell text-xs">{p.planId || '—'}</td>
                    <td className="table-cell">{p.status === 'used' ? <span className="badge-blue">Used</span> : <span className="badge-green">Unused</span>}</td>
                    <td className="table-cell text-xs">{p.expiresAt ? format(new Date(p.expiresAt), 'dd/MM/yy') : 'Never'}</td>
                    <td className="table-cell text-xs">{p.usedBy || '—'}</td>
                    <td className="table-cell">
                      <button onClick={() => del(p.id, p.code)} className="btn-danger p-1.5"><Trash2 className="w-3.5 h-3.5" /></button>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>
      {showModal && <PromoModal onClose={() => setShowModal(false)} onSave={() => { setShowModal(false); load(); }} />}
    </div>
  );
}
