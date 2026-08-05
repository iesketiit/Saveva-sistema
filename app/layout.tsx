import type { Metadata } from 'next';
import './globals.css';
import { PmsProvider } from '@/context/PmsContext';
import { AuthProvider } from '@/context/AuthContext';

export const metadata: Metadata = {
  title: 'Hostal Saveva • Sistema de Gestión Hotelera (PMS)',
  description: 'Sistema empresarial para administración de Casa Blanca y Casa Amarilla en Hostal Saveva.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body suppressHydrationWarning className="font-sans antialiased bg-slate-50 dark:bg-slate-950">
        <AuthProvider>
          <PmsProvider>{children}</PmsProvider>
        </AuthProvider>
      </body>
    </html>
  );
}

