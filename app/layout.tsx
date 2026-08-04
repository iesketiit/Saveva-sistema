import type { Metadata } from 'next';
import './globals.css';
import { PmsProvider } from '@/context/PmsContext';

export const metadata: Metadata = {
  title: 'Hostal Saveva • Sistema de Gestión Hotelera (PMS)',
  description: 'Sistema empresarial para administración de Casa Blanca y Casa Amarilla en Hostal Saveva, San Pedro de Atacama.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body suppressHydrationWarning className="font-sans antialiased bg-slate-50 dark:bg-slate-950">
        <PmsProvider>{children}</PmsProvider>
      </body>
    </html>
  );
}

