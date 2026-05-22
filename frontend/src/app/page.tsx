'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/auth.store';

export default function Home() {
  const router = useRouter();
  const { isAuthenticated, user } = useAuthStore();

  useEffect(() => {
    if (isAuthenticated && user) {
      router.replace(user.userType === 'admin' ? '/admin/dashboard' : '/provider/dashboard');
    } else {
      router.replace('/auth/login');
    }
  }, [isAuthenticated, user, router]);

  return (
    <div className="min-h-screen bg-[#080f0c] flex items-center justify-center">
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
        <span className="text-[#6b9e7e] text-sm">Loading mtaaWIFI…</span>
      </div>
    </div>
  );
}
