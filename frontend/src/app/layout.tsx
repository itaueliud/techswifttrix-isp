import type { Metadata } from 'next';
import { Toaster } from 'react-hot-toast';
import '@/styles/globals.css';

export const metadata: Metadata = {
  title: { default: 'mtaaWIFI', template: '%s | mtaaWIFI' },
  description: 'Multi-tenant ISP Hotspot Management Platform',
  icons: { icon: '/favicon.ico' },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head />
      <body className="bg-[#080f0c] text-[#e8f5ee] antialiased" suppressHydrationWarning>
        {children}
        <Toaster
          position="top-right"
          toastOptions={{
            style: { background: '#0f2018', border: '1px solid #1a3526', color: '#e8f5ee', fontSize: '14px' },
            success: { iconTheme: { primary: '#14b86e', secondary: '#080f0c' } },
            error: { iconTheme: { primary: '#f43f5e', secondary: '#080f0c' } },
          }}
        />
      </body>
    </html>
  );
}
