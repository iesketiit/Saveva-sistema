'use client';

import React from 'react';
import { usePms } from '@/context/PmsContext';
import { getTranslation } from '@/lib/i18n';
import {
  LayoutDashboard,
  Grid,
  CalendarDays,
  BedDouble,
  Users,
  BookmarkCheck,
  CreditCard,
  FileSpreadsheet,
  MessageSquare,
  History,
  Sparkles,
  X,
  PlusCircle,
  Building,
  UserCog,
} from 'lucide-react';

interface SidebarProps {
  isMobileOpen?: boolean;
  onCloseMobile?: () => void;
  onOpenNewBookingModal?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  isMobileOpen = false,
  onCloseMobile,
  onOpenNewBookingModal,
}) => {
  const { activeTab, setActiveTab, language, currentRole } = usePms();

  const menuItems = [
    { id: 'dashboard', label: getTranslation(language, 'navDashboard'), icon: LayoutDashboard },
    { id: 'mapa', label: getTranslation(language, 'navVisualMap'), icon: Grid },
    { id: 'calendario', label: getTranslation(language, 'navCalendar'), icon: CalendarDays },
    { id: 'habitaciones', label: getTranslation(language, 'navRooms'), icon: BedDouble },
    { id: 'huespedes', label: getTranslation(language, 'navGuests'), icon: Users },
    { id: 'reservas', label: getTranslation(language, 'navReservations'), icon: BookmarkCheck },
    { id: 'limpieza', label: getTranslation(language, 'navHousekeeping'), icon: Sparkles },
    { id: 'pagos', label: getTranslation(language, 'navPayments'), icon: CreditCard },
    { id: 'reportes', label: getTranslation(language, 'navReports'), icon: FileSpreadsheet },
    { id: 'whatsapp', label: getTranslation(language, 'navWhatsApp'), icon: MessageSquare },
    { id: 'bitacora', label: getTranslation(language, 'navAuditLog'), icon: History },
    { id: 'asistente', label: getTranslation(language, 'navAiAssistant'), icon: Sparkles, highlight: true },
    ...(currentRole === 'admin'
      ? [{ id: 'usuarios', label: 'Usuarios', icon: UserCog }]
      : []),
  ];

  const handleSelect = (id: string) => {
    setActiveTab(id);
    if (onCloseMobile) onCloseMobile();
  };

  const navContent = (
    <div className="flex flex-col h-full bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 w-64 p-4 select-none">
      {/* Brand */}
      <div className="mb-4 px-1 hidden md:block">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/saveva-logo-full.png" alt="Hostal Saveva" className="h-8 w-auto object-contain" />
      </div>

      {/* Quick Action + Booking Button */}
      <div className="mb-4">
        <button
          onClick={() => {
            if (onOpenNewBookingModal) onOpenNewBookingModal();
            if (onCloseMobile) onCloseMobile();
          }}
          className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white font-semibold text-sm rounded-xl shadow-lg shadow-amber-500/25 active:scale-98 transition"
        >
          <PlusCircle className="w-4 h-4" />
          <span>{getTranslation(language, 'newBooking')}</span>
        </button>
      </div>

      {/* Navigation List */}
      <nav className="flex-1 space-y-1 overflow-y-auto pr-1">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => handleSelect(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl font-medium text-sm transition-all ${
                isActive
                  ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 font-semibold'
                  : item.highlight
                  ? 'text-purple-600 dark:text-purple-400 hover:bg-purple-50 dark:hover:bg-purple-950/40'
                  : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              <div
                className={`p-1.5 rounded-lg transition ${
                  isActive
                    ? 'bg-amber-500 text-white'
                    : item.highlight
                    ? 'bg-purple-100 dark:bg-purple-900/60 text-purple-600 dark:text-purple-300'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Icon className="w-4 h-4" />
              </div>
              <span className="flex-1 text-left">{item.label}</span>
              {isActive && <div className="w-1.5 h-4 bg-amber-500 rounded-full" />}
            </button>
          );
        })}
      </nav>

      {/* House Selector Badge & Footnote */}
      <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-800">
        <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-100 dark:border-slate-700/50">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">
            <Building className="w-4 h-4 text-amber-500" />
            <span>Hostal Saveva</span>
          </div>
          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
            <span>Casa Blanca: 9 Hab</span>
            <span>Casa Amarilla: 13 Hab</span>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden md:block shrink-0 sticky top-16 h-[calc(100vh-4rem)]">
        {navContent}
      </aside>

      {/* Mobile Drawer */}
      {isMobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            onClick={onCloseMobile}
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity"
          />
          <div className="relative w-72 max-w-full bg-white dark:bg-slate-900 h-full shadow-2xl flex flex-col z-10">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/saveva-logo-full.png" alt="Hostal Saveva" className="h-7 w-auto object-contain" />
              <button
                onClick={onCloseMobile}
                className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">{navContent}</div>
          </div>
        </div>
      )}
    </>
  );
};
