'use client';
import TopBar from '@/components/provider/TopBar';
import { Shield, Server, Globe, Bell } from 'lucide-react';

export default function AdminSettingsPage() {
  return (
    <div className="flex flex-col min-h-full">
      <header className="h-16 bg-[#0d1a15]/80 backdrop-blur border-b border-[#1a3526] flex items-center px-6 shrink-0">
        <div><h1 className="text-base font-bold text-white">Platform Settings</h1><p className="text-xs text-[#6b9e7e]">Global configuration</p></div>
      </header>
      <div className="p-6 max-w-2xl space-y-6">
        {[
          { icon: Globe, title: 'Platform Commission', desc: 'Default 15% on all transactions', value: '15%' },
          { icon: Bell, title: 'Min Withdrawal', desc: 'Minimum provider withdrawal amount', value: 'KES 100' },
          { icon: Server, title: 'RADIUS Server', desc: 'FreeRADIUS host address', value: 'freeradius:1812' },
          { icon: Shield, title: 'M-Pesa Environment', desc: 'Daraja API environment', value: 'Sandbox' },
        ].map(({ icon: Icon, title, desc, value }) => (
          <div key={title} className="card p-5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-brand-500/10 rounded-xl flex items-center justify-center"><Icon className="w-5 h-5 text-brand-400"/></div>
              <div><p className="font-medium text-white text-sm">{title}</p><p className="text-xs text-[#6b9e7e]">{desc}</p></div>
            </div>
            <span className="badge-blue">{value}</span>
          </div>
        ))}
        <div className="card p-5">
          <p className="text-sm text-[#6b9e7e]">To change platform settings, update <code className="text-brand-400 bg-brand-500/10 px-1 rounded">.env</code> and restart the backend service.</p>
        </div>
      </div>
    </div>
  );
}
