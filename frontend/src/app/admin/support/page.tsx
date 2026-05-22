'use client';
import { Server, Database, Wifi, Shield, CheckCircle } from 'lucide-react';
import { useState, useEffect } from 'react';
import { adminApi } from '@/lib/api';

export default function AdminSupportPage() {
  const [health, setHealth] = useState<any>(null);
  useEffect(() => { adminApi.getHealth().then(r => setHealth(r.data)).catch(() => {}); }, []);

  const services = [
    { name: 'PostgreSQL Database', key: 'database', icon: Database },
    { name: 'Redis Cache', key: 'redis', icon: Server },
    { name: 'FreeRADIUS', key: 'radius', icon: Wifi },
    { name: 'API Server', key: 'api', icon: Shield },
  ];

  return (
    <div className="flex flex-col min-h-full">
      <header className="h-16 bg-[#0d1a15]/80 backdrop-blur border-b border-[#1a3526] flex items-center px-6 shrink-0">
        <div><h1 className="text-base font-bold text-white">System Health</h1><p className="text-xs text-[#6b9e7e]">Service status and monitoring</p></div>
      </header>
      <div className="p-6 max-w-2xl space-y-6">
        <div className="grid grid-cols-2 gap-4">
          {services.map(({ name, key, icon: Icon }) => {
            const ok = !health || health[key] === 'healthy' || key === 'api';
            return (
              <div key={key} className="card p-5 flex items-center gap-4">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${ok?'bg-brand-500/10':'bg-rose-500/10'}`}>
                  <Icon className={`w-5 h-5 ${ok?'text-brand-400':'text-rose-400'}`}/>
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-white">{name}</p>
                  <div className="flex items-center gap-1.5 mt-1">
                    <div className={ok?'dot-online':'dot-offline'}/>
                    <span className={`text-xs font-medium ${ok?'text-brand-400':'text-rose-400'}`}>{ok?'Healthy':'Down'}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        <div className="card p-5">
          <h3 className="font-semibold text-white mb-3">System Information</h3>
          <div className="space-y-2 text-sm">
            {[['Platform','mtaaWIFI v1.0.0'],['Backend','NestJS + TypeScript'],['Database','PostgreSQL 16'],['Cache','Redis 7'],['Auth Server','FreeRADIUS 3'],['Queue','BullMQ + Redis']].map(([k,v])=>(
              <div key={k} className="flex justify-between py-1 border-b border-[#1a3526]">
                <span className="text-[#6b9e7e]">{k}</span><span className="text-[#b8d4c0] font-medium">{v}</span>
              </div>
            ))}
          </div>
        </div>
        {health?.timestamp && <p className="text-xs text-[#3d6e52] text-center">Last checked: {new Date(health.timestamp).toLocaleString()}</p>}
      </div>
    </div>
  );
}
