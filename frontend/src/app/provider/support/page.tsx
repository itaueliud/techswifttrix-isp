'use client';
import { useState, useEffect, useCallback } from 'react';
import { notificationsApi } from '@/lib/api';
import TopBar from '@/components/provider/TopBar';
import toast from 'react-hot-toast';
import { Bell, CheckCheck, MessageSquare, AlertCircle, Info, CheckCircle } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

const icon = (type: string) => {
  if (type.includes('payment')) return <CheckCircle className="w-4 h-4 text-brand-400"/>;
  if (type.includes('fail')) return <AlertCircle className="w-4 h-4 text-rose-400"/>;
  return <Info className="w-4 h-4 text-blue-400"/>;
};

export default function SupportPage() {
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try { const { data } = await notificationsApi.getAll({ limit: 50 }); setNotifications(data.items || []); }
    catch { toast.error('Failed to load'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const markAll = async () => {
    await notificationsApi.markAllRead();
    setNotifications(n => n.map(x => ({...x, isRead: true})));
    toast.success('All marked as read');
  };
  const markOne = async (id: string) => {
    await notificationsApi.markRead(id);
    setNotifications(n => n.map(x => x.id===id ? {...x,isRead:true} : x));
  };

  const unreadCount = notifications.filter(n => !n.isRead).length;

  return (
    <div className="flex flex-col min-h-full">
      <TopBar title="Notifications & Support" subtitle="Activity feed and alerts" onRefresh={load}/>
      <div className="p-6 space-y-6 max-w-3xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bell className="w-5 h-5 text-brand-400"/>
            <span className="text-white font-semibold">Notifications</span>
            {unreadCount > 0 && <span className="badge-green text-xs">{unreadCount} unread</span>}
          </div>
          {unreadCount > 0 && <button onClick={markAll} className="btn-secondary flex items-center gap-2 text-sm"><CheckCheck className="w-4 h-4"/>Mark All Read</button>}
        </div>

        <div className="card divide-y divide-[#1a3526]">
          {loading ? [...Array(6)].map((_,i)=><div key={i} className="p-4"><div className="h-4 shimmer rounded"/></div>)
          : notifications.length === 0 ? (
            <div className="p-12 text-center"><Bell className="w-12 h-12 text-[#3d6e52] mx-auto mb-3"/><p className="text-[#6b9e7e]">No notifications yet</p></div>
          ) : notifications.map(n => (
            <div key={n.id} onClick={() => !n.isRead && markOne(n.id)} className={`flex items-start gap-3 p-4 cursor-pointer transition-colors ${n.isRead?'opacity-60':'bg-brand-500/5 hover:bg-brand-500/10'}`}>
              <div className="w-8 h-8 rounded-full bg-[#1a3526] flex items-center justify-center shrink-0 mt-0.5">{icon(n.type)}</div>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <p className={`text-sm font-medium ${n.isRead?'text-[#6b9e7e]':'text-white'}`}>{n.title}</p>
                  {!n.isRead && <div className="w-2 h-2 rounded-full bg-brand-400 shrink-0 mt-1"/>}
                </div>
                {n.message && <p className="text-xs text-[#6b9e7e] mt-0.5">{n.message}</p>}
                <p className="text-xs text-[#3d6e52] mt-1">{formatDistanceToNow(new Date(n.createdAt),{addSuffix:true})}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Contact Support */}
        <div className="card p-5">
          <h3 className="font-semibold text-white mb-3 flex items-center gap-2"><MessageSquare className="w-4 h-4 text-brand-400"/>Contact Support</h3>
          <p className="text-sm text-[#6b9e7e] mb-4">Need help? Reach our support team:</p>
          <div className="space-y-2 text-sm">
            <a href="mailto:support@mtaawifi.com" className="flex items-center gap-2 text-brand-400 hover:text-brand-300">📧 support@mtaawifi.com</a>
            <a href="tel:+254700000000" className="flex items-center gap-2 text-brand-400 hover:text-brand-300">📞 +254 700 000 000</a>
            <p className="text-[#6b9e7e]">⏰ Mon–Fri 8am–6pm EAT</p>
          </div>
        </div>
      </div>
    </div>
  );
}
