'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/auth.store';
import { Wifi, LayoutDashboard, Users, Router, CreditCard, BarChart3, Settings, HelpCircle, LogOut, ChevronLeft, ChevronRight, Shield, Activity } from 'lucide-react';
import { useState } from 'react';
import toast from 'react-hot-toast';

const navItems = [
  { href: '/admin/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { href: '/admin/providers', icon: Users, label: 'Providers' },
  { href: '/admin/sessions', icon: Activity, label: 'Sessions' },
  { href: '/admin/payments', icon: CreditCard, label: 'Payments' },
  { href: '/admin/analytics', icon: BarChart3, label: 'Analytics' },
  { href: '/admin/settings', icon: Settings, label: 'Settings' },
  { href: '/admin/support', icon: HelpCircle, label: 'Support' },
];

export default function AdminSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuthStore();
  const [collapsed, setCollapsed] = useState(false);

  const handleLogout = () => { logout(); toast.success('Logged out'); router.push('/auth/login'); };

  return (
    <aside className={`${collapsed?'w-16':'w-60'} h-screen bg-[#0a1410] border-r border-[#1a3526] flex flex-col transition-all duration-200 shrink-0 relative`}>
      <div className="h-16 flex items-center px-4 border-b border-[#1a3526]">
        <div className="w-8 h-8 bg-brand-500 rounded-lg flex items-center justify-center shadow-[0_0_12px_#14b86e40] shrink-0"><Wifi className="w-4 h-4 text-white"/></div>
        {!collapsed && <div className="ml-2.5"><span className="font-bold text-white">mtaaWIFI</span><div className="flex items-center gap-1"><Shield className="w-2.5 h-2.5 text-amber-400"/><span className="text-xs text-amber-400 font-medium">Super Admin</span></div></div>}
      </div>
      <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
        {navItems.map(({ href, icon: Icon, label }) => {
          const currentPath = pathname ?? '';
          const active = currentPath === href || currentPath.startsWith(href+'/');
          return (
            <Link key={href} href={href} className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all group ${active?'bg-brand-500/10 text-brand-400':'text-[#6b9e7e] hover:text-[#e8f5ee] hover:bg-[#1a3526]'}`} title={collapsed?label:undefined}>
              <Icon className={`w-4 h-4 shrink-0 ${active?'text-brand-400':'text-[#6b9e7e] group-hover:text-[#e8f5ee]'}`}/>
              {!collapsed && label}
            </Link>
          );
        })}
      </nav>
      <div className="p-3 border-t border-[#1a3526]">
        {!collapsed && <div className="flex items-center gap-2 px-3 py-2 mb-2"><div className="w-7 h-7 bg-amber-500/20 rounded-full flex items-center justify-center text-xs font-bold text-amber-400">SA</div><div><p className="text-xs font-semibold text-white truncate">{user?.name||'Super Admin'}</p><p className="text-xs text-amber-400">Administrator</p></div></div>}
        <button onClick={handleLogout} className="flex items-center gap-3 w-full px-3 py-2 rounded-lg text-sm text-[#6b9e7e] hover:text-rose-400 hover:bg-rose-500/10 transition-all" title={collapsed?'Logout':undefined}>
          <LogOut className="w-4 h-4 shrink-0"/>{!collapsed&&'Sign Out'}
        </button>
      </div>
      <button onClick={() => setCollapsed(!collapsed)} className="absolute -right-3 top-20 w-6 h-6 bg-[#1a3526] border border-[#1a3526] rounded-full flex items-center justify-center text-[#6b9e7e] hover:text-white hover:bg-brand-500 transition-all z-10">
        {collapsed?<ChevronRight className="w-3 h-3"/>:<ChevronLeft className="w-3 h-3"/>}
      </button>
    </aside>
  );
}
