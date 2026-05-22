'use client';
import { useState, useRef } from 'react';
import TopBar from '@/components/provider/TopBar';
import { uploadApi, providerApi } from '@/lib/api';
import toast from 'react-hot-toast';
import { Bell, Smartphone, Upload, FileText, CheckCircle, X, Loader2 } from 'lucide-react';
import { useAuthStore } from '@/store/auth.store';

export default function NotificationsSettingsPage() {
  const { user, updateUser } = useAuthStore();
  const [tab, setTab] = useState<'sms' | 'kyc' | 'alerts'>('sms');
  const [smsSettings, setSmsSettings] = useState({ sessionExpiry: true, paymentReceived: true, lowBalance: true, newCustomer: false });
  const [kycFiles, setKycFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadedUrls, setUploadedUrls] = useState<string[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);

  const toggleSms = (key: string) => setSmsSettings(s => ({ ...s, [key]: !(s as any)[key] }));

  const handleFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length + kycFiles.length > 5) { toast.error('Max 5 documents'); return; }
    setKycFiles(prev => [...prev, ...files]);
  };

  const removeFile = (i: number) => setKycFiles(prev => prev.filter((_, idx) => idx !== i));

  const uploadKyc = async () => {
    if (kycFiles.length === 0) { toast.error('Select at least 1 document'); return; }
    setUploading(true);
    try {
      const { data } = await uploadApi.kyc(kycFiles);
      setUploadedUrls(data.urls);
      // Update provider KYC documents
      await providerApi.updateProfile({ kycDocuments: data.urls });
      updateUser({ kycStatus: 'submitted' } as any);
      toast.success(`${data.count} document(s) uploaded! KYC submitted for review.`);
      setKycFiles([]);
    } catch (e: any) { toast.error(e.response?.data?.message || 'Upload failed'); }
    finally { setUploading(false); }
  };

  const SMS_ALERTS = [
    { key: 'paymentReceived', label: 'Payment Received', desc: 'Get SMS when a customer pays' },
    { key: 'sessionExpiry', label: 'Session Expiry Warning', desc: 'Alerts when sessions are about to expire' },
    { key: 'lowBalance', label: 'Low Wallet Balance', desc: 'Alert when wallet drops below KES 500' },
    { key: 'newCustomer', label: 'New Customer', desc: 'Alert on each new customer connection' },
  ];

  const PUSH_ALERTS = [
    { key: 'routerOffline', label: 'Router Goes Offline', enabled: true },
    { key: 'paymentFailed', label: 'Payment Failure', enabled: true },
    { key: 'highUsage', label: 'High Traffic Alert', enabled: false },
    { key: 'withdrawalProcessed', label: 'Withdrawal Processed', enabled: true },
  ];

  const kycStatusColor = (user as any)?.kycStatus === 'approved' ? 'text-brand-400' : (user as any)?.kycStatus === 'submitted' ? 'text-amber-400' : 'text-rose-400';

  return (
    <div className="flex flex-col min-h-full">
      <TopBar title="Notifications & KYC" subtitle="Configure alerts and verify your business" />
      <div className="p-6 max-w-2xl space-y-6">
        {/* Tab Switch */}
        <div className="flex bg-[#0d1a15] border border-[#1a3526] rounded-lg p-1 w-fit">
          {[{ id: 'sms', label: '📱 SMS Alerts' }, { id: 'alerts', label: '🔔 Push Alerts' }, { id: 'kyc', label: '📄 KYC Upload' }].map(t => (
            <button key={t.id} onClick={() => setTab(t.id as any)} className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${tab === t.id ? 'bg-brand-500 text-white' : 'text-[#6b9e7e] hover:text-white'}`}>{t.label}</button>
          ))}
        </div>

        {/* SMS Alerts */}
        {tab === 'sms' && (
          <div className="card p-5 space-y-4">
            <div className="flex items-center gap-2 mb-2"><Smartphone className="w-4 h-4 text-brand-400" /><h3 className="font-semibold text-white">SMS Notification Settings</h3></div>
            <p className="text-[#6b9e7e] text-sm">SMS alerts sent to your registered phone: <span className="text-white font-medium">{(user as any)?.phone || '—'}</span></p>
            <div className="space-y-3">
              {SMS_ALERTS.map(({ key, label, desc }) => (
                <div key={key} className="flex items-center justify-between p-3 bg-[#0d1a15] rounded-lg">
                  <div><p className="text-sm font-medium text-white">{label}</p><p className="text-xs text-[#6b9e7e] mt-0.5">{desc}</p></div>
                  <button onClick={() => toggleSms(key)} className={`w-11 h-6 rounded-full transition-colors relative ${(smsSettings as any)[key] ? 'bg-brand-500' : 'bg-[#1a3526]'}`}>
                    <span className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${(smsSettings as any)[key] ? 'left-6' : 'left-1'}`} />
                  </button>
                </div>
              ))}
            </div>
            <button className="btn-primary w-full" onClick={() => toast.success('SMS settings saved')}>Save SMS Settings</button>
          </div>
        )}

        {/* Push Alerts */}
        {tab === 'alerts' && (
          <div className="card p-5 space-y-4">
            <div className="flex items-center gap-2 mb-2"><Bell className="w-4 h-4 text-brand-400" /><h3 className="font-semibold text-white">In-App Push Notifications</h3></div>
            <div className="space-y-3">
              {PUSH_ALERTS.map(({ key, label, enabled }) => (
                <div key={key} className="flex items-center justify-between p-3 bg-[#0d1a15] rounded-lg">
                  <p className="text-sm font-medium text-white">{label}</p>
                  <span className={enabled ? 'badge-green' : 'badge-gray'}>{enabled ? 'On' : 'Off'}</span>
                </div>
              ))}
            </div>
            <p className="text-xs text-[#6b9e7e]">Push notifications are sent to your dashboard in real-time via WebSocket.</p>
          </div>
        )}

        {/* KYC Upload */}
        {tab === 'kyc' && (
          <div className="card p-5 space-y-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2"><FileText className="w-4 h-4 text-brand-400" /><h3 className="font-semibold text-white">KYC Verification</h3></div>
              <span className={`text-xs font-semibold ${kycStatusColor}`}>Status: {(user as any)?.kycStatus || 'pending'}</span>
            </div>

            {(user as any)?.kycStatus === 'approved' ? (
              <div className="bg-brand-500/10 border border-brand-500/20 rounded-xl p-4 flex items-center gap-3">
                <CheckCircle className="w-6 h-6 text-brand-400 shrink-0" />
                <div><p className="text-brand-400 font-semibold">KYC Approved</p><p className="text-[#6b9e7e] text-sm">Your business is fully verified.</p></div>
              </div>
            ) : (
              <>
                <div className="bg-[#0d1a15] rounded-lg p-4 text-sm space-y-2">
                  <p className="text-white font-medium">Required Documents:</p>
                  {['National ID or Passport (front & back)', 'Business registration certificate', 'Utility bill or bank statement (proof of address)', 'Safaricom M-Pesa statement (optional but recommended)'].map(d => (
                    <p key={d} className="text-[#6b9e7e] flex items-center gap-2"><span className="text-brand-400">•</span>{d}</p>
                  ))}
                </div>

                <div>
                  <label className="label">Upload Documents (PDF, JPG, PNG · Max 5MB each · Up to 5 files)</label>
                  <div onClick={() => fileRef.current?.click()} className="border-2 border-dashed border-[#1a3526] hover:border-brand-500/50 rounded-xl p-8 text-center cursor-pointer transition-colors group">
                    <Upload className="w-8 h-8 text-[#3d6e52] group-hover:text-brand-400 mx-auto mb-2 transition-colors" />
                    <p className="text-sm text-[#6b9e7e]">Click to browse or drag files here</p>
                    <p className="text-xs text-[#3d6e52] mt-1">PDF, JPG, PNG, WEBP accepted</p>
                  </div>
                  <input ref={fileRef} type="file" multiple accept=".pdf,.jpg,.jpeg,.png,.webp" className="hidden" onChange={handleFiles} />
                </div>

                {kycFiles.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-[#6b9e7e] uppercase tracking-wide">Selected ({kycFiles.length})</p>
                    {kycFiles.map((f, i) => (
                      <div key={i} className="flex items-center gap-3 p-2.5 bg-[#0d1a15] rounded-lg">
                        <FileText className="w-4 h-4 text-brand-400 shrink-0" />
                        <span className="text-sm text-white flex-1 truncate">{f.name}</span>
                        <span className="text-xs text-[#6b9e7e]">{(f.size / 1024).toFixed(0)} KB</span>
                        <button onClick={() => removeFile(i)} className="text-rose-400 hover:text-rose-300"><X className="w-3.5 h-3.5" /></button>
                      </div>
                    ))}
                  </div>
                )}

                {uploadedUrls.length > 0 && (
                  <div className="bg-brand-500/10 border border-brand-500/20 rounded-lg p-3">
                    <p className="text-brand-400 text-sm font-medium">✅ {uploadedUrls.length} document(s) submitted for review</p>
                    <p className="text-[#6b9e7e] text-xs mt-1">You'll receive an email when KYC is approved (usually within 24 hours).</p>
                  </div>
                )}

                <button onClick={uploadKyc} disabled={uploading || kycFiles.length === 0} className="btn-primary w-full flex items-center justify-center gap-2">
                  {uploading ? <><Loader2 className="w-4 h-4 animate-spin" />Uploading…</> : <><Upload className="w-4 h-4" />Submit KYC Documents</>}
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
