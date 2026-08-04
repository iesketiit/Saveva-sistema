'use client';

import React from 'react';
import { usePms } from '@/context/PmsContext';
import { getTranslation } from '@/lib/i18n';
import {
  BedDouble,
  Users,
  CalendarCheck,
  ArrowUpRight,
  TrendingUp,
  DollarSign,
  AlertCircle,
  Clock,
  Sparkles,
  Wrench,
  Bug,
  CheckCircle2,
  ChevronRight,
  Phone,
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

  const totalRooms = rooms.length; // 22 total
  const availableRooms = rooms.filter((r) => r.status === 'disponible').length;
  const occupiedRooms = rooms.filter((r) => r.status === 'ocupada').length;
  const reservedRooms = rooms.filter((r) => r.status === 'reservada').length;
  const cleaningRooms = rooms.filter((r) => r.status === 'pendiente_limpieza').length;
  const maintenanceRooms = rooms.filter((r) => r.status === 'mantenimiento').length;
  const fumigationRooms = rooms.filter((r) => r.status === 'fumigacion').length;
  const checkinTodayCount = rooms.filter((r) => r.status === 'checkin_hoy').length;
  const checkoutTodayCount = rooms.filter((r) => r.status === 'checkout_hoy').length;

  const occupancyPercent = Math.round(((occupiedRooms + checkinTodayCount) / totalRooms) * 100);

  // Financial calculations
  const todayStr = new Date().toISOString().split('T')[0];
  const activeBookings = reservations.filter((r) => r.status !== 'cancelada');

  const todayRevenue = activeBookings
    .filter((r) => r.createdAt === todayStr || r.checkIn === todayStr)
    .reduce((sum, r) => sum + r.paidAmount, 0);

  const monthlyRevenue = activeBookings.reduce((sum, r) => sum + r.paidAmount, 0);
  const totalPendingPayments = activeBookings.reduce((sum, r) => sum + r.pendingAmount, 0);

  // Guests in house
  const guestsInHouse = activeBookings
    .filter((r) => r.status === 'ocupada')
    .reduce((sum, r) => sum + r.guestsCount, 0);

  // Filter today check-in & check-out list
  const checkinsTodayList = activeBookings.filter((r) => r.checkIn === todayStr && r.status !== 'ocupada');
  const checkoutsTodayList = activeBookings.filter((r) => r.checkOut === todayStr && r.status === 'ocupada');

  return (
    <div className="space-y-6 pb-12">
      {/* Top Banner & Quick Overview */}
      <div className="bg-gradient-to-r from-amber-500 via-amber-600 to-yellow-600 rounded-3xl p-6 text-white shadow-xl shadow-amber-500/15 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <span className="text-xs uppercase font-bold tracking-widest text-amber-100 bg-white/20 px-2.5 py-1 rounded-full">
            Hostal Saveva • Panel Principal
          </span>
          <h1 className="text-2xl sm:text-3xl font-black mt-2 tracking-tight">
            Control de Ocupación en Tiempo Real
          </h1>
          <p className="text-sm text-amber-100 mt-1 max-w-xl">
            Monitoreo diario de las 22 habitaciones divididas en Casa Blanca y Casa Amarilla.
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

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-3 sm:gap-4">
        {/* Disponible */}
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              {getTranslation(language, 'statAvailableRooms')}
            </span>
            <div className="p-2 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
              <BedDouble className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
              {availableRooms}
            </span>
            <span className="text-xs text-slate-400 ml-1">/ {totalRooms}</span>
          </div>
        </div>

        {/* Ocupadas */}
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              {getTranslation(language, 'statOccupiedRooms')}
            </span>
            <div className="p-2 rounded-xl bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400">
              <BedDouble className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-2xl sm:text-3xl font-black text-rose-600 dark:text-rose-400">
              {occupiedRooms}
            </span>
            <span className="text-xs text-slate-400 ml-1">hab.</span>
          </div>
        </div>

        {/* Reservadas */}
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              {getTranslation(language, 'statReservedRooms')}
            </span>
            <div className="p-2 rounded-xl bg-purple-100 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400">
              <CalendarCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-2xl sm:text-3xl font-black text-purple-600 dark:text-purple-400">
              {reservedRooms}
            </span>
            <span className="text-xs text-slate-400 ml-1">hab.</span>
          </div>
        </div>

        {/* Check-in Hoy */}
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              {getTranslation(language, 'statCheckinToday')}
            </span>
            <div className="p-2 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-2xl sm:text-3xl font-black text-amber-600 dark:text-amber-400">
              {checkinTodayCount}
            </span>
            <span className="text-xs text-slate-400 ml-1">llegadas</span>
          </div>
        </div>

        {/* Check-out Hoy */}
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              {getTranslation(language, 'statCheckoutToday')}
            </span>
            <div className="p-2 rounded-xl bg-blue-100 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-2xl sm:text-3xl font-black text-blue-600 dark:text-blue-400">
              {checkoutTodayCount}
            </span>
            <span className="text-xs text-slate-400 ml-1">salidas</span>
          </div>
        </div>

        {/* En Limpieza */}
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              {getTranslation(language, 'statCleaningRooms')}
            </span>
            <div className="p-2 rounded-xl bg-cyan-100 dark:bg-cyan-950/60 text-cyan-600 dark:text-cyan-400">
              <Sparkles className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-2xl sm:text-3xl font-black text-cyan-600 dark:text-cyan-400">
              {cleaningRooms}
            </span>
            <span className="text-xs text-slate-400 ml-1">hab.</span>
          </div>
        </div>
      </div>

      {/* Financial & Occupancy Key Highlights */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Occupancy % */}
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

        {/* Guests In House */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              {getTranslation(language, 'statGuestsInHouse')}
            </span>
            <Users className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-3xl font-black text-slate-900 dark:text-white">{guestsInHouse}</span>
            <span className="text-xs text-slate-400">personas</span>
          </div>
          <p className="text-xs text-slate-500 mt-2">Actualmente alojados en el hostal</p>
        </div>

        {/* Monthly Revenue */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              {getTranslation(language, 'statRevenueMonth')}
            </span>
            <DollarSign className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="mt-3">
            <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400">
              ${monthlyRevenue.toLocaleString('es-CL')}
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-2">Ingresos recaudados este mes</p>
        </div>

        {/* Pending Payments */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              {getTranslation(language, 'statPendingPayments')}
            </span>
            <AlertCircle className="w-4 h-4 text-amber-500" />
          </div>
          <div className="mt-3">
            <span className="text-2xl font-black text-amber-600 dark:text-amber-400">
              ${totalPendingPayments.toLocaleString('es-CL')}
            </span>
          </div>
          <button
            onClick={() => setActiveTab('pagos')}
            className="text-xs font-medium text-amber-600 hover:underline mt-2 flex items-center gap-1"
          >
            <span>Cobrar saldos</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Occupancy Trend & Operations Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Interactive Occupancy Chart */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-slate-900 dark:text-white">
                {getTranslation(language, 'occupancyTrend')}
              </h3>
              <p className="text-xs text-slate-500">Comportamiento estimado de ocupación por semana</p>
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
              Agosto 2026
            </span>
          </div>

          {/* Custom SVG Line / Bar Chart */}
          <div className="h-48 w-full flex items-end justify-between gap-2 pt-6 pb-2 px-2 border-b border-slate-100 dark:border-slate-800">
            {[
              { day: 'Lun', val: 65 },
              { day: 'Mar', val: 72 },
              { day: 'Mié', val: 80 },
              { day: 'Jue', val: 85 },
              { day: 'Vie', val: 95 },
              { day: 'Sáb', val: 100 },
              { day: 'Dom', val: 88 },
            ].map((bar, i) => (
              <div key={i} className="flex-1 flex flex-col items-center gap-2 h-full justify-end group">
                <div className="text-[10px] font-bold text-amber-600 opacity-0 group-hover:opacity-100 transition">
                  {bar.val}%
                </div>
                <div
                  className="w-full max-w-[36px] bg-gradient-to-t from-amber-500 to-yellow-400 rounded-t-xl group-hover:from-amber-600 group-hover:to-amber-500 transition-all shadow-sm"
                  style={{ height: `${bar.val}%` }}
                />
                <span className="text-xs font-medium text-slate-500">{bar.day}</span>
              </div>
            ))}
          </div>
          <div className="mt-4 flex items-center justify-between text-xs text-slate-500">
            <span>Promedio Ocupación Fines de Semana: <strong>97.5%</strong></span>
            <span>Canal Principal: <strong>Directo & Booking</strong></span>
          </div>
        </div>

        {/* Maintenance & Fumigation Status Widget */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="font-bold text-slate-900 dark:text-white mb-1">
              Estado Especial de Habitaciones
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Habitaciones en mantenimiento o fumigación preventiva
            </p>

            <div className="space-y-3">
              <div className="p-3 bg-amber-50 dark:bg-amber-950/30 rounded-2xl border border-amber-200 dark:border-amber-900/40 flex items-center gap-3">
                <div className="p-2 rounded-xl bg-amber-500 text-white">
                  <Bug className="w-4 h-4" />
                </div>
                <div>
                  <span className="font-semibold text-xs text-amber-900 dark:text-amber-200">
                    Habitación 12 (Casa Amarilla)
                  </span>
                  <p className="text-[11px] text-amber-700 dark:text-amber-300">
                    Fumigación programada en proceso. Libre mañana.
                  </p>
                </div>
              </div>

              <div className="p-3 bg-slate-100 dark:bg-slate-800/60 rounded-2xl border border-slate-200 dark:border-slate-700 flex items-center gap-3">
                <div className="p-2 rounded-xl bg-slate-600 text-white">
                  <Wrench className="w-4 h-4" />
                </div>
                <div>
                  <span className="font-semibold text-xs text-slate-900 dark:text-white">
                    Habitación 18 (Casa Amarilla)
                  </span>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Mantenimiento de grifería en baño.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <button
            onClick={() => setActiveTab('mapa')}
            className="w-full mt-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition text-center"
          >
            Ver Mapa Completo del Hostal →
          </button>
        </div>
      </div>

      {/* Today Check-in & Check-out Tables */}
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
              No hay más check-ins programados para el día de hoy.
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
                      Hab. {res.roomId.replace('room-', '')} • Saldo: ${res.pendingAmount.toLocaleString('es-CL')}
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
