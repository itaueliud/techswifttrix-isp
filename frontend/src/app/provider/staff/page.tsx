'use client';
import { useState, useEffect, useCallback } from 'react';
import TopBar from '@/components/provider/TopBar';
import toast from 'react-hot-toast';
import { Users, Plus, X, Shield, Edit, Trash2, Eye, EyeOff } from 'lucide-react';
import api from '@/lib/api';
import { format } from 'date-fns';

function StaffModal({ member, onClose, onSave }: any) {
  const [form, setForm] = useState(member || { name: '', email: '', phone: '', role: 'staff', password: '' });
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const upd = (k: string, v: string) => setForm((f: any) => ({ ...f, [k]: v }));

  const save = async () => {
    if (!form.name || !form.email) { toast.error('Name and email required'); return; }
    if (!member?.id && !form.password) { toast.error('Password required for new staff'); return; }
    setLoading(true);
    try {
      if (member?.id) {
        await api.put(`/providers/staff/${member.id}`, form);
        toast.success('Staff member updated');
      } else {
        await api.post('/providers/staff', form);
        toast.success('Staff member added');
      }
      onSave();
    } catch (e: any) { toast.error(e.response?.data?.message || 'Failed'); }
    finally { setLoading(false); }
  };

  const ROLES = [
    { value: 'staff', label: 'Staff', desc: 'View dashboards, manage sessions' },
    { value: 'manager', label: 'Manager', desc: 'Full access except billing' },
    { value: 'billing', label: 'Billing', desc: 'View payments, request withdrawals' },
  ];

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="card w-full max-w-md">
        <div className="flex items-center justify-between p-5 border-b border-[#1a3526]">
          <h2 className="font-semibold text-white">{member?.id ? 'Edit Staff Member' : 'Add Staff Member'}</h2>
          <button onClick={onClose} className="btn-ghost p-1"><X className="w-4 h-4" /></button>
        </div>
        <div className="p-5 space-y-4">
          <div><label className="label">Full Name</label><input value={form.name} onChange={e => upd('name', e.target.value)} placeholder="John Doe" className="input" /></div>
          <div><label className="label">Email</label><input type="email" value={form.email} onChange={e => upd('email', e.target.value)} placeholder="john@yourisp.com" className="input" /></div>
          <div><label className="label">Phone</label><input value={form.phone} onChange={e => upd('phone', e.target.value)} placeholder="+254712345678" className="input" /></div>
          {!member?.id && (
            <div>
              <label className="label">Password</label>
              <div className="relative">
                <input type={showPass ? 'text' : 'password'} value={form.password} onChange={e => upd('password', e.target.value)} placeholder="Min 8 characters" className="input pr-10" />
                <button type="button" onClick={() => setShowPass(!showPass)} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6b9e7e]">
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          )}
          <div>
            <label className="label">Role</label>
            <div className="space-y-2">
              {ROLES.map(r => (
                <button key={r.value} onClick={() => upd('role', r.value)}
                  className={`w-full text-left p-3 rounded-lg border transition-all ${form.role === r.value ? 'border-brand-500 bg-brand-500/10' : 'border-[#1a3526] hover:border-brand-500/30'}`}>
                  <p className={`text-sm font-medium ${form.role === r.value ? 'text-brand-400' : 'text-white'}`}>{r.label}</p>
                  <p className="text-xs text-[#6b9e7e] mt-0.5">{r.desc}</p>
                </button>
              ))}
            </div>
          </div>
          <div className="flex gap-3 pt-2 border-t border-[#1a3526]">
            <button onClick={onClose} className="btn-secondary flex-1">Cancel</button>
            <button onClick={save} disabled={loading} className="btn-primary flex-1">{loading ? 'Saving…' : member?.id ? 'Update' : 'Add Staff'}</button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function StaffPage() {
  const [staff, setStaff] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState<any>(null);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get('/providers/staff');
      setStaff(data || []);
    } catch {
      // If endpoint not yet live, show empty state gracefully
      setStaff([]);
    } finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const remove = async (id: string, name: string) => {
    if (!confirm(`Remove ${name} from staff?`)) return;
    try { await api.delete(`/providers/staff/${id}`); setStaff(s => s.filter(x => x.id !== id)); toast.success('Removed'); }
    catch { toast.error('Failed to remove'); }
  };

  const ROLE_COLORS: any = { manager: 'badge-amber', staff: 'badge-blue', billing: 'badge-green' };

  return (
    <div className="flex flex-col min-h-full">
      <TopBar title="Staff / Sub-Accounts" subtitle="Manage team access to your dashboard" onRefresh={load} />
      <div className="p-6 space-y-6">
        <div className="flex items-center justify-between">
          <p className="text-[#6b9e7e] text-sm">Add team members who can help manage your hotspot business.</p>
          <button onClick={() => setModal({})} className="btn-primary flex items-center gap-2"><Plus className="w-4 h-4" />Add Staff</button>
        </div>

        {/* Permissions Guide */}
        <div className="card p-5">
          <h3 className="section-title mb-3">Role Permissions</h3>
          <div className="grid sm:grid-cols-3 gap-3 text-sm">
            {[
              { role: 'Staff', color: 'text-blue-400', perms: ['View dashboard', 'Monitor sessions', 'View routers', 'Cannot access wallet'] },
              { role: 'Manager', color: 'text-amber-400', perms: ['All Staff permissions', 'Manage plans', 'Manage routers', 'Manage customers', 'View payments'] },
              { role: 'Billing', color: 'text-brand-400', perms: ['View payments', 'Request withdrawals', 'View wallet', 'Cannot change settings'] },
            ].map(({ role, color, perms }) => (
              <div key={role} className="bg-[#0d1a15] rounded-lg p-3">
                <p className={`font-semibold mb-2 ${color}`}>{role}</p>
                <ul className="space-y-1">{perms.map(p => <li key={p} className="text-[#6b9e7e] text-xs flex items-center gap-1.5">• {p}</li>)}</ul>
              </div>
            ))}
          </div>
        </div>

        {/* Staff list */}
        <div className="card overflow-hidden">
          {loading ? (
            <div className="p-6 space-y-3">{[...Array(3)].map((_, i) => <div key={i} className="h-14 shimmer rounded-lg" />)}</div>
          ) : staff.length === 0 ? (
            <div className="p-12 text-center">
              <Users className="w-12 h-12 text-[#3d6e52] mx-auto mb-3" />
              <h3 className="text-white font-semibold mb-1">No Staff Members</h3>
              <p className="text-[#6b9e7e] text-sm mb-4">Add team members to help manage your hotspot operations.</p>
              <button onClick={() => setModal({})} className="btn-primary inline-flex items-center gap-2"><Plus className="w-4 h-4" />Add First Staff Member</button>
            </div>
          ) : (
            <table className="w-full">
              <thead className="bg-[#0d1a15] border-b border-[#1a3526]">
                <tr>{['Name', 'Email', 'Phone', 'Role', 'Added', 'Actions'].map(h => <th key={h} className="table-head text-left">{h}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-[#1a3526]">
                {staff.map(s => (
                  <tr key={s.id} className="table-row">
                    <td className="table-cell font-medium">{s.name}</td>
                    <td className="table-cell text-sm text-[#6b9e7e]">{s.email}</td>
                    <td className="table-cell text-sm">{s.phone || '—'}</td>
                    <td className="table-cell"><span className={ROLE_COLORS[s.role] || 'badge-gray'}>{s.role}</span></td>
                    <td className="table-cell text-xs text-[#6b9e7e]">{format(new Date(s.createdAt || Date.now()), 'dd MMM yyyy')}</td>
                    <td className="table-cell">
                      <div className="flex gap-2">
                        <button onClick={() => setModal(s)} className="btn-ghost p-1.5"><Edit className="w-3.5 h-3.5" /></button>
                        <button onClick={() => remove(s.id, s.name)} className="btn-danger p-1.5"><Trash2 className="w-3.5 h-3.5" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
      {modal !== null && <StaffModal member={modal?.id ? modal : null} onClose={() => setModal(null)} onSave={() => { setModal(null); load(); }} />}
    </div>
  );
}
