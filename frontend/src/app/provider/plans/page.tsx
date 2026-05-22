'use client';
import { useState, useEffect, useCallback } from 'react';
import { plansApi } from '@/lib/api';
import TopBar from '@/components/provider/TopBar';
import toast from 'react-hot-toast';
import { Plus, X, Zap, Clock, Database, Infinity, Edit, Trash2, Power, Star } from 'lucide-react';

const QUICK: any[] = [
  { name: '1 Hour', price: 10, durationMinutes: 60, downloadSpeedKbps: 5120, uploadSpeedKbps: 2048, type: 'time_based' },
  { name: '3 Hours', price: 20, durationMinutes: 180, downloadSpeedKbps: 5120, uploadSpeedKbps: 2048, type: 'time_based' },
  { name: '24 Hours', price: 50, durationMinutes: 1440, downloadSpeedKbps: 10240, uploadSpeedKbps: 5120, type: 'time_based' },
  { name: 'Weekly', price: 200, durationMinutes: 10080, downloadSpeedKbps: 10240, uploadSpeedKbps: 5120, type: 'time_based' },
  { name: 'Monthly', price: 600, durationMinutes: 43200, downloadSpeedKbps: 20480, uploadSpeedKbps: 10240, type: 'time_based' },
  { name: 'Night Pack', price: 30, durationMinutes: 480, downloadSpeedKbps: 10240, uploadSpeedKbps: 5120, type: 'time_based' },
];

const dur = (m: number) => { if (!m) return '∞'; if (m < 60) return `${m}m`; if (m < 1440) return `${m/60}h`; if (m < 10080) return `${Math.round(m/1440)}d`; if (m < 43200) return `${Math.round(m/10080)}w`; return `${Math.round(m/43200)}mo`; };

function PlanModal({ plan, onClose, onSave }: any) {
  const [form, setForm] = useState<any>(plan || { name:'', type:'time_based', price:'', durationMinutes:'', dataLimitMb:'', downloadSpeedKbps:5120, uploadSpeedKbps:2048, deviceLimit:1, description:'', isFeatured:false });
  const [loading, setLoading] = useState(false);
  const upd = (k: string, v: any) => setForm((f: any) => ({...f,[k]:v}));
  const save = async () => {
    if (!form.name||!form.price){toast.error('Name and price are required');return;}
    setLoading(true);
    try { plan?.id ? await plansApi.update(plan.id,form) : await plansApi.create(form); toast.success('Saved'); onSave(); }
    catch(e:any){toast.error(e.response?.data?.message||'Error');}
    finally{setLoading(false);}
  };
  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="card w-full max-w-xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-5 border-b border-[#1a3526]">
          <h2 className="font-semibold text-white">{plan?.id?'Edit Plan':'Create Plan'}</h2>
          <button onClick={onClose} className="btn-ghost p-1"><X className="w-4 h-4"/></button>
        </div>
        <div className="p-5 space-y-4">
          {!plan?.id&&<div><label className="label">Quick Templates</label><div className="flex flex-wrap gap-2">{QUICK.map(q=><button key={q.name} onClick={()=>setForm((f:any)=>({...f,...q}))} className="btn-secondary text-xs px-3 py-1">{q.name}</button>)}</div></div>}
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2"><label className="label">Plan Name *</label><input value={form.name} onChange={e=>upd('name',e.target.value)} placeholder="e.g. 1 Hour Browsing" className="input"/></div>
            <div><label className="label">Type</label><select value={form.type} onChange={e=>upd('type',e.target.value)} className="input"><option value="time_based">Time Based</option><option value="data_based">Data Based</option><option value="unlimited">Unlimited</option><option value="speed_based">Speed Based</option></select></div>
            <div><label className="label">Price (KES) *</label><input type="number" value={form.price} onChange={e=>upd('price',e.target.value)} placeholder="50" className="input"/></div>
            {form.type!=='unlimited'&&form.type!=='data_based'&&<div><label className="label">Duration (mins)</label><input type="number" value={form.durationMinutes} onChange={e=>upd('durationMinutes',e.target.value)} placeholder="60" className="input"/></div>}
            {form.type==='data_based'&&<div><label className="label">Data Limit (MB)</label><input type="number" value={form.dataLimitMb} onChange={e=>upd('dataLimitMb',e.target.value)} placeholder="1024" className="input"/></div>}
            <div><label className="label">Download (Kbps)</label><input type="number" value={form.downloadSpeedKbps} onChange={e=>upd('downloadSpeedKbps',+e.target.value)} className="input"/><p className="text-xs text-[#6b9e7e] mt-0.5">{form.downloadSpeedKbps?(form.downloadSpeedKbps/1024).toFixed(1)+' Mbps':''}</p></div>
            <div><label className="label">Upload (Kbps)</label><input type="number" value={form.uploadSpeedKbps} onChange={e=>upd('uploadSpeedKbps',+e.target.value)} className="input"/></div>
            <div><label className="label">Max Devices</label><input type="number" value={form.deviceLimit} onChange={e=>upd('deviceLimit',+e.target.value)} min={1} className="input"/></div>
            <div className="flex items-center gap-3 self-end pb-2">
              <span className="label mb-0">Featured</span>
              <button onClick={()=>upd('isFeatured',!form.isFeatured)} className={`w-11 h-6 rounded-full transition-colors relative ${form.isFeatured?'bg-brand-500':'bg-[#1a3526]'}`}><span className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${form.isFeatured?'left-6':'left-1'}`}/></button>
            </div>
            <div className="col-span-2"><label className="label">Description</label><textarea value={form.description} onChange={e=>upd('description',e.target.value)} placeholder="Optional plan description" className="input resize-none" rows={2}/></div>
          </div>
          <div className="flex gap-3 pt-2 border-t border-[#1a3526]">
            <button onClick={onClose} className="btn-secondary flex-1">Cancel</button>
            <button onClick={save} disabled={loading} className="btn-primary flex-1">{loading?'Saving…':plan?.id?'Update':'Create Plan'}</button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function PlansPage() {
  const [plans, setPlans] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState<any>(null);
  const load = useCallback(async()=>{try{const{data}=await plansApi.getAll();setPlans(data);}catch{toast.error('Failed to load');}finally{setLoading(false);}}, []);
  useEffect(()=>{load();},[load]);
  const del = async(id:string,name:string)=>{if(!confirm(`Delete "${name}"?`))return;try{await plansApi.delete(id);setPlans(p=>p.filter(x=>x.id!==id));toast.success('Deleted');}catch{toast.error('Cannot delete — plan may be in use');}};
  const toggle = async(plan:any)=>{try{const{data}=await plansApi.toggle(plan.id);setPlans(p=>p.map(x=>x.id===plan.id?data:x));}catch{toast.error('Failed');}};

  return (
    <div className="flex flex-col min-h-full">
      <TopBar title="Internet Plans" subtitle="Manage your hotspot packages" onRefresh={load}/>
      <div className="p-6 space-y-6">
        <div className="flex justify-end"><button onClick={()=>setModal({})} className="btn-primary flex items-center gap-2"><Plus className="w-4 h-4"/>Create Plan</button></div>
        {loading?<div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">{[...Array(6)].map((_,i)=><div key={i} className="h-48 shimmer rounded-xl"/>)}</div>
        :plans.length===0?<div className="card p-12 text-center"><Zap className="w-16 h-16 text-[#3d6e52] mx-auto mb-4"/><h3 className="text-lg font-semibold text-white mb-2">No Plans Yet</h3><p className="text-[#6b9e7e] mb-4">Create internet packages for your customers.</p><button onClick={()=>setModal({})} className="btn-primary inline-flex items-center gap-2"><Plus className="w-4 h-4"/>Create First Plan</button></div>
        :<div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">{plans.map(plan=>(
          <div key={plan.id} className={`card card-hover p-5 relative ${!plan.isActive?'opacity-60':''}`}>
            {plan.isFeatured&&<Star className="absolute top-3 right-3 w-4 h-4 text-amber-400 fill-amber-400"/>}
            <div className="flex items-start justify-between mb-3">
              <div><h3 className="font-semibold text-white">{plan.name}</h3><span className="badge-blue text-xs mt-1 inline-block">{plan.type.replace('_',' ')}</span></div>
              <p className="text-2xl font-bold text-brand-400">KES {plan.price}</p>
            </div>
            {plan.description&&<p className="text-xs text-[#6b9e7e] mb-3">{plan.description}</p>}
            <div className="grid grid-cols-2 gap-2 text-xs mb-4">
              {[['Duration',dur(plan.durationMinutes)],['Speed',plan.downloadSpeedKbps?`${(plan.downloadSpeedKbps/1024).toFixed(0)} Mbps`:'∞'],['Devices',plan.deviceLimit],['Data',plan.dataLimitMb?`${plan.dataLimitMb}MB`:'∞']].map(([l,v])=>(
                <div key={l as string} className="bg-[#0d1a15] rounded-lg p-2"><p className="text-[#6b9e7e]">{l}</p><p className="text-white font-semibold">{v}</p></div>
              ))}
            </div>
            <div className="flex gap-2 pt-3 border-t border-[#1a3526]">
              <button onClick={()=>toggle(plan)} className={`flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg flex-1 justify-center ${plan.isActive?'text-brand-400 bg-brand-500/10':'text-[#6b9e7e] bg-[#1a3526]'}`}><Power className="w-3 h-3"/>{plan.isActive?'Active':'Inactive'}</button>
              <button onClick={()=>setModal(plan)} className="btn-ghost p-2"><Edit className="w-3.5 h-3.5"/></button>
              <button onClick={()=>del(plan.id,plan.name)} className="btn-danger p-2"><Trash2 className="w-3.5 h-3.5"/></button>
            </div>
          </div>
        ))}</div>}
      </div>
      {modal!==null&&<PlanModal plan={modal?.id?modal:null} onClose={()=>setModal(null)} onSave={()=>{setModal(null);load();}}/>}
    </div>
  );
}
