'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/auth.store';
import AdminSidebar from '@/components/admin/Sidebar';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, user } = useAuthStore();
  const router = useRouter();
  useEffect(() => {
    if (!isAuthenticated) { router.replace('/auth/login?role=admin'); return; }
    if (user?.userType !== 'admin') { router.replace('/provider/dashboard'); }
  }, [isAuthenticated, user, router]);
  if (!isAuthenticated || user?.userType !== 'admin') return null;
  return (
    <div className="flex h-screen bg-[#080f0c] overflow-hidden">
      <AdminSidebar/>
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <div className="flex-1 overflow-y-auto">{children}</div>
      </main>
    </div>
  );
}
