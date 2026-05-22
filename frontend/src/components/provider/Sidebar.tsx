'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/auth.store';
import { Wifi, LayoutDashboard, Router, ListOrdered, Users, Clock, CreditCard, BarChart3, Ticket, Wallet, Settings, HelpCircle, LogOut, ChevronLeft, ChevronRight, Tag, UserPlus, Gift, Bell } from 'lucide-react';
import { useState } from 'react';
import toast from 'react-hot-toast';

const navItems = [
  { href: '/provider/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { href: '/provider/routers', icon: Router, label: 'Routers' },
  { href: '/provider/plans', icon: ListOrdered, label: 'Plans' },
  { href: '/provider/sessions', icon: Clock, label: 'Sessions' },
  { href: '/provider/users', icon: Users, label: 'Customers' },
  { href: '/provider/payments', icon: CreditCard, label: 'Payments' },
  { href: '/provider/vouchers', icon: Ticket, label: 'Vouchers' },
  { href: '/provider/promo', icon: Tag, label: 'Promo Codes' },
  { href: '/provider/referrals', icon: Gift, label: 'Referrals' },
  { href: '/provider/wallet', icon: Wallet, label: 'Wallet' },
  { href: '/provider/analytics', icon: BarChart3, label: 'Analytics' },
  { href: '/provider/staff', icon: UserPlus, label: 'Staff' },
  { href: '/provider/notifications-settings', icon: Bell, label: 'Notifications' },
  { href: '/provider/support', icon: HelpCircle, label: 'Support' },
  { href: '/provider/settings', icon: Settings, label: 'Settings' },
];

export default function ProviderSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuthStore();
  const [collapsed, setCollapsed] = useState(false);

  const handleLogout = () => { logout(); toast.success('Logged out'); router.push('/auth/login'); };
  const initials = (user?.businessName || user?.email || 'P').slice(0, 2).toUpperCase();

  return (
    <aside className={`${collapsed ? 'w-16' : 'w-60'} h-screen bg-[#0d1a15] border-r border-[#1a3526] flex flex-col transition-all duration-200 shrink-0 relative`}>
      <div className="h-16 flex items-center px-4 border-b border-[#1a3526]">
        <div className="w-8 h-8 bg-brand-500 rounded-lg flex items-center justify-center shadow-[0_0_12px_#14b86e40] shrink-0">
          <Wifi className="w-4 h-4 text-white" />
        </div>
        {!collapsed && <span className="ml-2.5 font-bold text-white text-lg tracking-tight">mtaaWIFI</span>}
      </div>

      <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
        {navItems.map(({ href, icon: Icon, label }) => {
          const currentPath = pathname ?? '';
          const active = currentPath === href || currentPath.startsWith(href + '/');
          return (
            <Link key={href} href={href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 group ${active ? 'bg-brand-500/10 text-brand-400 border-r-2 border-brand-500' : 'text-[#6b9e7e] hover:text-[#e8f5ee] hover:bg-[#1a3526]'}`}
              title={collapsed ? label : undefined}>
              <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-brand-400' : 'text-[#6b9e7e] group-hover:text-[#e8f5ee]'}`} />
              {!collapsed && <span className="truncate">{label}</span>}
            </Link>
          );
        })}
      </nav>

      <div className="p-3 border-t border-[#1a3526]">
        {!collapsed && (
          <div className="flex items-center gap-3 px-3 py-2 mb-2">
            <div className="w-8 h-8 bg-brand-500/20 rounded-full flex items-center justify-center text-xs font-bold text-brand-400 shrink-0">{initials}</div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-white truncate">{user?.businessName || 'Provider'}</p>
              <span className={`text-xs font-medium ${(user as any)?.status === 'active' ? 'text-brand-400' : 'text-amber-400'}`}>{(user as any)?.status || 'pending'}</span>
            </div>
          </div>
        )}
        <button onClick={handleLogout}
          className="flex items-center gap-3 w-full px-3 py-2 rounded-lg text-sm text-[#6b9e7e] hover:text-rose-400 hover:bg-rose-500/10 transition-all"
          title={collapsed ? 'Logout' : undefined}>
          <LogOut className="w-4 h-4 shrink-0" />
          {!collapsed && 'Sign Out'}
        </button>
      </div>

      <button onClick={() => setCollapsed(!collapsed)}
        className="absolute -right-3 top-20 w-6 h-6 bg-[#1a3526] border border-[#1a3526] rounded-full flex items-center justify-center text-[#6b9e7e] hover:text-white hover:bg-brand-500 transition-all z-10">
        {collapsed ? <ChevronRight className="w-3 h-3" /> : <ChevronLeft className="w-3 h-3" />}
      </button>
    </aside>
  );
}
