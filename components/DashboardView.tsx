'use client';

import React from 'react';
import { usePms } from '@/context/PmsContext';
import { getTranslation } from '@/lib/i18n';
import { getTodayStr } from '@/lib/date-utils';
import {
  BedDouble,
  TrendingUp,
  AlertCircle,
  Clock,
  Sparkles,
  Phone,
  CalendarX,
} from 'lucide-react';

interface DashboardViewProps {
  onOpenNewBooking?: () => void;
  onOpenCheckIn?: (resId: string) => void;
  onOpenCheckOut?: (resId: string) => void;
  onOpenWhatsApp?: (resId: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  onOpenNewBooking,
  onOpenCheckIn,
  onOpenCheckOut,
  onOpenWhatsApp,
}) => {
  const { rooms, reservations, language, setActiveTab } = usePms();

  const bookableRooms = rooms.filter((r) => r.bookable);
  const totalRooms = rooms.length;
  const availableRooms = bookableRooms.filter((r) => r.status === 'disponible').length;
  const occupiedRooms = bookableRooms.filter((r) => r.status === 'ocupada').length;
  const cleaningRooms = bookableRooms.filter((r) => r.status === 'pendiente_limpieza').length;
  const checkinTodayCount = bookableRooms.filter((r) => r.status === 'checkin_hoy').length;
  const checkoutTodayCount = bookableRooms.filter((r) => r.status === 'checkout_hoy').length;

  const occupancyPercent =
    totalRooms > 0 ? Math.round(((occupiedRooms + checkinTodayCount) / totalRooms) * 100) : 0;

  const activeBookings = reservations.filter((r) => r.status !== 'cancelada');
  const totalPendingPayments = activeBookings.reduce((sum, r) => sum + r.pendingAmount, 0);

  const todayStr = getTodayStr();
  const checkinsTodayList = activeBookings.filter((r) => r.checkIn === todayStr && r.status !== 'ocupada');
  const checkoutsTodayList = activeBookings.filter((r) => r.checkOut === todayStr && r.status === 'ocupada');

  const hasNoReservations = reservations.length === 0;

  const kpis = [
    {
      label: getTranslation(language, 'statAvailableRooms'),
      value: availableRooms,
      suffix: `/ ${totalRooms}`,
      icon: BedDouble,
      color: 'emerald',
    },
    {
      label: getTranslation(language, 'statOccupiedRooms'),
      value: occupiedRooms,
      suffix: 'hab.',
      icon: BedDouble,
      color: 'rose',
    },
    {
      label: getTranslation(language, 'statCheckinToday'),
      value: checkinTodayCount,
      suffix: 'llegadas',
      icon: Clock,
      color: 'amber',
    },
    {
      label: getTranslation(language, 'statCheckoutToday'),
      value: checkoutTodayCount,
      suffix: 'salidas',
      icon: CalendarX,
      color: 'blue',
    },
    {
      label: getTranslation(language, 'statCleaningRooms'),
      value: cleaningRooms,
      suffix: 'hab.',
      icon: Sparkles,
      color: 'cyan',
    },
  ] as const;

  const colorMap: Record<string, { bg: string; text: string }> = {
    emerald: { bg: 'bg-emerald-100 dark:bg-emerald-950/60', text: 'text-emerald-600 dark:text-emerald-400' },
    rose: { bg: 'bg-rose-100 dark:bg-rose-950/60', text: 'text-rose-600 dark:text-rose-400' },
    amber: { bg: 'bg-amber-100 dark:bg-amber-950/60', text: 'text-amber-600 dark:text-amber-400' },
    blue: { bg: 'bg-blue-100 dark:bg-blue-950/60', text: 'text-blue-600 dark:text-blue-400' },
    cyan: { bg: 'bg-cyan-100 dark:bg-cyan-950/60', text: 'text-cyan-600 dark:text-cyan-400' },
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Top Banner & Quick Action */}
      <div className="bg-gradient-to-r from-amber-500 via-amber-600 to-yellow-600 rounded-3xl p-6 text-white shadow-xl shadow-amber-500/15 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <span className="text-xs uppercase font-bold tracking-widest text-amber-100 bg-white/20 px-2.5 py-1 rounded-full">
            Hostal Saveva • Panel Principal
          </span>
          <h1 className="text-2xl sm:text-3xl font-black mt-2 tracking-tight">
            Control de Ocupación en Tiempo Real
          </h1>
          <p className="text-sm text-amber-100 mt-1 max-w-xl">
            Vista rápida de Casa Blanca y Casa Amarilla.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={onOpenNewBooking}
            className="px-5 py-2.5 bg-white text-amber-800 font-bold rounded-2xl shadow-lg hover:bg-amber-50 active:scale-95 transition text-sm flex items-center gap-2"
          >
            <Sparkles className="w-4 h-4 text-amber-600" />
            <span>{getTranslation(language, 'newBooking')}</span>
          </button>
        </div>
      </div>

      {hasNoReservations && (
        <div className="bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-4 flex items-center gap-3 text-sm text-slate-500">
          <AlertCircle className="w-4 h-4 shrink-0 text-slate-400" />
          <span>No existen reservas todavía. Crea la primera reserva para empezar a ver movimiento en el panel.</span>
        </div>
      )}

      {/* KPI Cards Grid — únicamente las métricas esenciales */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          const c = colorMap[kpi.color];
          return (
            <div
              key={kpi.label}
              className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">{kpi.label}</span>
                <div className={`p-2 rounded-xl ${c.bg} ${c.text}`}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-3">
                <span className={`text-2xl sm:text-3xl font-black ${kpi.value > 0 ? 'text-slate-900 dark:text-white' : 'text-slate-300 dark:text-slate-700'}`}>
                  {kpi.value}
                </span>
                <span className="text-xs text-slate-400 ml-1">{kpi.suffix}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Occupancy % & Pending Payments */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              {getTranslation(language, 'statOccupancyRate')}
            </span>
            <TrendingUp className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-3xl font-black text-slate-900 dark:text-white">{occupancyPercent}%</span>
            <span className="text-xs font-semibold text-emerald-600 bg-emerald-50 dark:bg-emerald-950 px-2 py-0.5 rounded-full">
              Hostal Saveva
            </span>
          </div>
          <div className="w-full bg-slate-100 dark:bg-slate-800 h-2.5 rounded-full mt-3 overflow-hidden">
            <div
              className="bg-amber-500 h-full rounded-full transition-all duration-500"
              style={{ width: `${occupancyPercent}%` }}
            />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              {getTranslation(language, 'statPendingPayments')}
            </span>
            <AlertCircle className="w-4 h-4 text-amber-500" />
          </div>
          <div className="mt-3">
            {totalPendingPayments > 0 ? (
              <span className="text-2xl font-black text-amber-600 dark:text-amber-400">
                ${totalPendingPayments.toLocaleString('es-CO')}
              </span>
            ) : (
              <span className="text-sm text-slate-400">No existen pagos pendientes.</span>
            )}
          </div>
          <button
            onClick={() => setActiveTab('pagos')}
            className="text-xs font-medium text-amber-600 hover:underline mt-2 flex items-center gap-1"
          >
            <span>Ir a Pagos</span>
          </button>
        </div>
      </div>

      {/* Today Check-in & Check-out Lists */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Check-ins Today */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-amber-500 animate-ping" />
              <h3 className="font-bold text-slate-900 dark:text-white">
                {getTranslation(language, 'todayArrivals')} ({checkinsTodayList.length})
              </h3>
            </div>
            <button
              onClick={() => setActiveTab('reservas')}
              className="text-xs text-amber-600 dark:text-amber-400 font-semibold hover:underline"
            >
              Ver todas
            </button>
          </div>

          {checkinsTodayList.length === 0 ? (
            <div className="py-8 text-center text-sm text-slate-400">
              No hay check-ins programados para hoy.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {checkinsTodayList.map((res) => (
                <div key={res.id} className="py-3 flex items-center justify-between gap-3">
                  <div>
                    <span className="font-bold text-sm text-slate-900 dark:text-white block">
                      {res.guestName}
                    </span>
                    <span className="text-xs text-slate-500">
                      Hab. {res.roomId.replace('room-', '')} • {res.nights} noche(s) • Canal: {res.channel}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => onOpenWhatsApp && onOpenWhatsApp(res.id)}
                      className="p-2 text-emerald-600 bg-emerald-50 dark:bg-emerald-950 hover:bg-emerald-100 rounded-xl transition"
                      title="Enviar WhatsApp"
                    >
                      <Phone className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => onOpenCheckIn && onOpenCheckIn(res.id)}
                      className="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-white font-semibold text-xs rounded-xl shadow-sm transition"
                    >
                      Check-In
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Check-outs Today */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-blue-500 animate-ping" />
              <h3 className="font-bold text-slate-900 dark:text-white">
                {getTranslation(language, 'todayDepartures')} ({checkoutsTodayList.length})
              </h3>
            </div>
            <button
              onClick={() => setActiveTab('reservas')}
              className="text-xs text-blue-600 dark:text-blue-400 font-semibold hover:underline"
            >
              Ver todas
            </button>
          </div>

          {checkoutsTodayList.length === 0 ? (
            <div className="py-8 text-center text-sm text-slate-400">
              No hay salidas pendientes registradas para hoy.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {checkoutsTodayList.map((res) => (
                <div key={res.id} className="py-3 flex items-center justify-between gap-3">
                  <div>
                    <span className="font-bold text-sm text-slate-900 dark:text-white block">
                      {res.guestName}
                    </span>
                    <span className="text-xs text-slate-500">
                      Hab. {res.roomId.replace('room-', '')} • Saldo: ${res.pendingAmount.toLocaleString('es-CO')}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => onOpenCheckOut && onOpenCheckOut(res.id)}
                      className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs rounded-xl shadow-sm transition"
                    >
                      Check-Out
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
