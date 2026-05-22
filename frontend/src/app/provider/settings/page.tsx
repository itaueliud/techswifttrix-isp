'use client';
import { useState, useEffect } from 'react';
import { providerApi } from '@/lib/api';
import TopBar from '@/components/provider/TopBar';
import toast from 'react-hot-toast';
import { useAuthStore } from '@/store/auth.store';
import { Save, User, Building, Palette, Bell } from 'lucide-react';

export default function SettingsPage() {
  const { user, updateUser } = useAuthStore();
  const [tab, setTab] = useState('profile');
  const [loading, setLoading] = useState(false);
  const [profile, setProfile] = useState<any>({ businessName: '', contactName: '', phone: '', county: '', country: 'Kenya', address: '', website: '', mpesaShortcode: '' });

  useEffect(() => {
    providerApi.getProfile().then(({ data }) => setProfile({ businessName: data.businessName, contactName: data.contactName, phone: data.phone, county: data.county||'', country: data.country||'Kenya', address: data.address||'', website: data.website||'', mpesaShortcode: data.mpesaShortcode||'' })).catch(() => {});
  }, []);

  const save = async () => {
    setLoading(true);
    try { const { data } = await providerApi.updateProfile(profile); updateUser({ businessName: data.businessName }); toast.success('Settings saved'); }
    catch (e: any) { toast.error(e.response?.data?.message || 'Failed'); }
    finally { setLoading(false); }
  };

  const TABS = [{ id: 'profile', label: 'Profile', icon: User }, { id: 'business', label: 'Business', icon: Building }, { id: 'payment', label: 'Payment', icon: Bell }];

  return (
    <div className="flex flex-col min-h-full">
      <TopBar title="Settings" subtitle="Manage your provider account"/>
      <div className="p-6 max-w-3xl space-y-6">
        <div className="flex bg-[#0d1a15] border border-[#1a3526] rounded-lg p-1 w-fit">
          {TABS.map(t => <button key={t.id} onClick={() => setTab(t.id)} className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all ${tab===t.id?'bg-brand-500 text-white':'text-[#6b9e7e] hover:text-white'}`}><t.icon className="w-4 h-4"/>{t.label}</button>)}
        </div>

        <div className="card p-6 space-y-4">
          {tab === 'profile' && (<>
            <h3 className="font-semibold text-white">Personal Information</h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2"><label className="label">Contact Name</label><input value={profile.contactName} onChange={e => setProfile((p: any) => ({...p,contactName:e.target.value}))} className="input"/></div>
              <div><label className="label">Phone</label><input value={profile.phone} onChange={e => setProfile((p: any) => ({...p,phone:e.target.value}))} placeholder="+254…" className="input"/></div>
              <div><label className="label">County</label><input value={profile.county} onChange={e => setProfile((p: any) => ({...p,county:e.target.value}))} placeholder="Nairobi" className="input"/></div>
              <div className="col-span-2"><label className="label">Address</label><textarea value={profile.address} onChange={e => setProfile((p: any) => ({...p,address:e.target.value}))} rows={2} className="input resize-none"/></div>
            </div>
          </>)}
          {tab === 'business' && (<>
            <h3 className="font-semibold text-white">Business Information</h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2"><label className="label">Business Name</label><input value={profile.businessName} onChange={e => setProfile((p: any) => ({...p,businessName:e.target.value}))} className="input"/></div>
              <div><label className="label">Website</label><input value={profile.website} onChange={e => setProfile((p: any) => ({...p,website:e.target.value}))} placeholder="https://…" className="input"/></div>
              <div><label className="label">Country</label><select value={profile.country} onChange={e => setProfile((p: any) => ({...p,country:e.target.value}))} className="input"><option>Kenya</option><option>Uganda</option><option>Tanzania</option><option>Rwanda</option></select></div>
            </div>
          </>)}
          {tab === 'payment' && (<>
            <h3 className="font-semibold text-white">Payment Settings</h3>
            <div className="bg-[#0d1a15] rounded-lg p-4 text-sm space-y-2">
              <p className="text-[#6b9e7e]">Platform Commission: <span className="text-amber-400 font-bold">{user && (user as any).commissionRate || 15}%</span></p>
              <p className="text-[#6b9e7e]">Your Share: <span className="text-brand-400 font-bold">{100 - ((user as any)?.commissionRate || 15)}%</span></p>
            </div>
            <div><label className="label">M-Pesa Shortcode / Paybill</label><input value={profile.mpesaShortcode} onChange={e => setProfile((p: any) => ({...p,mpesaShortcode:e.target.value}))} placeholder="e.g. 174379" className="input"/></div>
          </>)}
          <div className="pt-2 border-t border-[#1a3526]">
            <button onClick={save} disabled={loading} className="btn-primary flex items-center gap-2">
              <Save className="w-4 h-4"/>{loading ? 'Saving…' : 'Save Changes'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
