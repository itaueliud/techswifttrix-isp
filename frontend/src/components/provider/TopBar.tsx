'use client';
import { Bell, Search, RefreshCw, Wifi } from 'lucide-react';
import { useAuthStore } from '@/store/auth.store';
import { useEffect, useState } from 'react';
import { notificationsApi } from '@/lib/api';
import Link from 'next/link';

export default function TopBar({ title, subtitle, onRefresh }: { title: string; subtitle?: string; onRefresh?: () => void }) {
  const { user } = useAuthStore();
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    notificationsApi.getUnreadCount().then(r => setUnread(r.data.count)).catch(() => {});
  }, []);

  return (
    <header className="h-16 bg-[#0d1a15]/80 backdrop-blur border-b border-[#1a3526] flex items-center justify-between px-6 shrink-0 sticky top-0 z-20">
      <div>
        <h1 className="text-base font-bold text-white">{title}</h1>
        {subtitle && <p className="text-xs text-[#6b9e7e]">{subtitle}</p>}
      </div>
      <div className="flex items-center gap-2">
        {onRefresh && (
          <button onClick={onRefresh} className="btn-ghost p-2" title="Refresh">
            <RefreshCw className="w-4 h-4" />
          </button>
        )}
        <Link href="/provider/support" className="btn-ghost p-2 relative">
          <Bell className="w-4 h-4" />
          {unread > 0 && <span className="absolute top-1 right-1 w-2 h-2 bg-brand-500 rounded-full" />}
        </Link>
        <div className="flex items-center gap-2 ml-2">
          <div className="w-8 h-8 bg-brand-500/20 rounded-full flex items-center justify-center text-xs font-bold text-brand-400">
            {(user?.businessName || 'P').slice(0, 2).toUpperCase()}
          </div>
          <div className="hidden sm:block">
            <p className="text-xs font-semibold text-white">{user?.businessName}</p>
            <span className={`text-xs font-medium px-1.5 py-0.5 rounded-full ${user?.status === 'active' ? 'badge-green' : 'badge-amber'}`}>
              {user?.status || 'pending'}
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}
