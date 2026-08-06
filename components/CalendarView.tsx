'use client';

import React, { useState } from 'react';
import { usePms } from '@/context/PmsContext';
import { Reservation, House } from '@/types/pms';
import { getTranslation } from '@/lib/i18n';
import { parseLocalDate } from '@/lib/date-utils';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  User,
  Building2,
  Plus,
  Info,
  X,
  Phone,
  CheckCircle2,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface CalendarViewProps {
  onOpenNewBookingWithDate?: (roomId: string, dateStr: string) => void;
  onOpenWhatsApp?: (resId: string) => void;
}

export const CalendarView: React.FC<CalendarViewProps> = ({
  onOpenNewBookingWithDate,
  onOpenWhatsApp,
}) => {
  const { rooms, reservations, language } = usePms();
  const [currentDate, setCurrentDate] = useState<Date>(new Date(2026, 7, 1)); // August 2026
  const [houseFilter, setHouseFilter] = useState<'ALL' | House>('ALL');
  const [selectedRes, setSelectedRes] = useState<Reservation | null>(null);

  // Helper for generating days of current month
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth(); // 0-indexed

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const daysArray = Array.from({ length: daysInMonth }, (_, i) => i + 1);

  const monthNames = [
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
  ];

  const handlePrevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  const handleToday = () => {
    setCurrentDate(new Date());
  };

  const filteredRooms = rooms.filter((r) => {
    if (houseFilter === 'ALL') return true;
    return r.casa === houseFilter;
  });

  // Calculate reservation bar style for grid cell placement
  const getReservationSpan = (res: Reservation) => {
    const checkInDate = parseLocalDate(res.checkIn);
    const checkOutDate = parseLocalDate(res.checkOut);

    // If reservation starts or ends in current visible month
    const startDay = checkInDate.getMonth() === month && checkInDate.getFullYear() === year ? checkInDate.getDate() : 1;
    const endDay = checkOutDate.getMonth() === month && checkOutDate.getFullYear() === year ? checkOutDate.getDate() : daysInMonth;

    const spanDays = Math.max(1, endDay - startDay);
    return { startDay, spanDays };
  };

  const getChannelColor = (channel: string) => {
    switch (channel) {
      case 'Booking.com':
        return 'bg-blue-600 text-white';
      case 'Airbnb':
        return 'bg-rose-500 text-white';
      case 'Expedia':
        return 'bg-yellow-600 text-white';
      case 'Hostelworld':
        return 'bg-orange-600 text-white';
      default:
        return 'bg-amber-600 text-white'; // Directo
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Top Controls Bar */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-4 sm:p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <CalendarIcon className="w-6 h-6 text-amber-500" />
            <span>Calendario de Ocupación Estilo Booking</span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Vista horizontal por habitación y días del mes. Haz clic en una celda vacía para reservar.
          </p>
        </div>

        {/* Date Navigator & Filters */}
        <div className="flex flex-wrap items-center gap-3">
          {/* House selector */}
          <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-2xl text-xs">
            <button
              onClick={() => setHouseFilter('ALL')}
              className={`px-3 py-1.5 rounded-xl font-semibold transition ${
                houseFilter === 'ALL'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-500'
              }`}
            >
              Todas ({rooms.length})
            </button>
            <button
              onClick={() => setHouseFilter('CASA_BLANCA')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-semibold transition ${
                houseFilter === 'CASA_BLANCA'
                  ? 'bg-white dark:bg-slate-700 text-blue-600 shadow-sm'
                  : 'text-slate-500'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-blue-500" />
              Casa Blanca
            </button>
            <button
              onClick={() => setHouseFilter('CASA_AMARILLA')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-semibold transition ${
                houseFilter === 'CASA_AMARILLA'
                  ? 'bg-white dark:bg-slate-700 text-yellow-600 shadow-sm'
                  : 'text-slate-500'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-yellow-500" />
              Casa Amarilla
            </button>
          </div>

          {/* Month Stepper */}
          <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-2xl">
            <button
              onClick={handlePrevMonth}
              className="p-1.5 rounded-xl hover:bg-white dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-3 text-xs font-bold text-slate-900 dark:text-white min-w-[110px] text-center">
              {monthNames[month]} {year}
            </span>
            <button
              onClick={handleNextMonth}
              className="p-1.5 rounded-xl hover:bg-white dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <button
            onClick={handleToday}
            className="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-white font-semibold text-xs rounded-2xl shadow-sm transition"
          >
            Hoy
          </button>
        </div>
      </div>

      {/* Booking Calendar Timeline Grid */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <div className="min-w-[1000px]">
            {/* Timeline Header Row (Days 1 to DaysInMonth) */}
            <div className="flex border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 sticky top-0 z-10">
              <div className="w-48 shrink-0 p-3 font-bold text-xs text-slate-700 dark:text-slate-300 border-r border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <span>Habitación</span>
                <span className="text-[10px] font-normal text-slate-400">Tipo</span>
              </div>
              <div className="flex-1 grid" style={{ gridTemplateColumns: `repeat(${daysInMonth}, minmax(32px, 1fr))` }}>
                {daysArray.map((day) => {
                  const dayDate = new Date(year, month, day);
                  const isWeekend = dayDate.getDay() === 0 || dayDate.getDay() === 6;
                  const isToday =
                    new Date().getDate() === day &&
                    new Date().getMonth() === month &&
                    new Date().getFullYear() === year;

                  return (
                    <div
                      key={day}
                      className={`p-1.5 text-center text-xs font-medium border-r border-slate-200 dark:border-slate-800 ${
                        isToday
                          ? 'bg-amber-500 text-white font-bold'
                          : isWeekend
                          ? 'bg-slate-100/70 dark:bg-slate-800/80 font-semibold text-slate-700 dark:text-slate-200'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      <div>{day}</div>
                      <div className="text-[9px] uppercase">
                        {['Do', 'Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá'][dayDate.getDay()]}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Room Rows */}
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredRooms.map((room) => {
                // Find all reservations belonging to this room for current month
                const roomResList = reservations.filter((res) => {
                  if (res.roomId !== room.id || res.status === 'cancelada') return false;
                  const inD = parseLocalDate(res.checkIn);
                  const outD = parseLocalDate(res.checkOut);
                  return (
                    (inD.getMonth() === month && inD.getFullYear() === year) ||
                    (outD.getMonth() === month && outD.getFullYear() === year)
                  );
                });

                return (
                  <div key={room.id} className="flex hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition min-h-[52px]">
                    {/* Room Info Label Cell */}
                    <div className="w-48 shrink-0 p-3 border-r border-slate-200 dark:border-slate-800 flex flex-col justify-center bg-white dark:bg-slate-900 z-10">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-xs text-slate-900 dark:text-white">
                          Hab. {room.number}
                        </span>
                        <span
                          className={`text-[10px] px-1.5 py-0.2 rounded font-bold ${
                            room.casa === 'CASA_BLANCA'
                              ? 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300'
                              : 'bg-yellow-100 text-yellow-700 dark:bg-yellow-950 dark:text-yellow-300'
                          }`}
                        >
                          {room.casa === 'CASA_BLANCA' ? 'CB' : 'CA'}
                        </span>
                      </div>
                      <span className="text-[10px] text-slate-400 truncate mt-0.5">{room.type}</span>
                    </div>

                    {/* Timeline Days Grid for this room */}
                    <div className="flex-1 relative grid" style={{ gridTemplateColumns: `repeat(${daysInMonth}, minmax(32px, 1fr))` }}>
                      {/* Grid background cells */}
                      {daysArray.map((day) => {
                        const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                        return (
                          <div
                            key={day}
                            onClick={() => {
                              if (onOpenNewBookingWithDate && room.bookable) onOpenNewBookingWithDate(room.id, dateStr);
                            }}
                            className={`border-r border-slate-100 dark:border-slate-800/60 h-full transition group relative ${
                              room.bookable ? 'hover:bg-amber-500/10 cursor-pointer' : 'cursor-not-allowed opacity-60'
                            }`}
                            title={
                              room.bookable
                                ? `Hab. ${room.number} - ${dateStr}. Click para reservar`
                                : `Hab. ${room.number} - Uso interno, no reservable`
                            }
                          />
                        );
                      })}

                      {/* Overlaid Reservation Bars */}
                      {roomResList.map((res) => {
                        const { startDay, spanDays } = getReservationSpan(res);
                        const channelColor = getChannelColor(res.channel);

                        return (
                          <motion.div
                            key={res.id}
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedRes(res);
                            }}
                            initial={{ opacity: 0, y: 4 }}
                            animate={{ opacity: 1, y: 0 }}
                            className={`absolute top-1 bottom-1 rounded-xl p-1.5 flex items-center justify-between shadow-md cursor-pointer hover:brightness-110 z-20 ${channelColor}`}
                            style={{
                              left: `calc(${((startDay - 1) / daysInMonth) * 100}% + 2px)`,
                              width: `calc(${(spanDays / daysInMonth) * 100}% - 4px)`,
                              minWidth: '72px',
                            }}
                          >
                            <div className="flex items-center gap-1 min-w-0 pr-1">
                              <User className="w-3 h-3 shrink-0" />
                              <span className="text-[11px] font-bold truncate">{res.guestName.split(' ')[0]}</span>
                            </div>
                            <span className="text-[9px] uppercase font-semibold px-1 py-0.2 bg-black/20 rounded hidden sm:inline">
                              {res.channel}
                            </span>
                          </motion.div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Reservation Details Modal */}
      <AnimatePresence>
        {selectedRes && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-lg overflow-hidden"
            >
              <div className="p-5 bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                    Reserva {selectedRes.code}
                  </h3>
                  <span className="text-xs text-slate-500">Canal: {selectedRes.channel}</span>
                </div>
                <button
                  onClick={() => setSelectedRes(null)}
                  className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 space-y-4 text-xs">
                <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-2xl flex items-center justify-between">
                  <span className="font-bold text-sm text-slate-900 dark:text-white">
                    {selectedRes.guestName}
                  </span>
                  <span className="text-xs font-semibold px-2 py-0.5 rounded bg-amber-500 text-white uppercase">
                    {selectedRes.status}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl">
                    <span className="text-slate-400 block">Check-In:</span>
                    <span className="font-bold text-slate-900 dark:text-white">{selectedRes.checkIn}</span>
                  </div>
                  <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl">
                    <span className="text-slate-400 block">Check-Out:</span>
                    <span className="font-bold text-slate-900 dark:text-white">{selectedRes.checkOut} ({selectedRes.nights} n.)</span>
                  </div>
                </div>

                <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Habitación:</span>
                    <span className="font-bold">Hab. {selectedRes.roomId.replace('room-', '')}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Total:</span>
                    <span className="font-bold">${selectedRes.totalAmount.toLocaleString('es-CO')}</span>
                  </div>
                  <div className="flex justify-between text-rose-600 font-bold">
                    <span>Saldo Pendiente:</span>
                    <span>${selectedRes.pendingAmount.toLocaleString('es-CO')}</span>
                  </div>
                </div>

                {selectedRes.notes && (
                  <p className="text-slate-500 italic">Notas: {selectedRes.notes}</p>
                )}

                <div className="flex gap-2 pt-2">
                  {onOpenWhatsApp && (
                    <button
                      onClick={() => {
                        onOpenWhatsApp(selectedRes.id);
                        setSelectedRes(null);
                      }}
                      className="flex-1 py-2.5 bg-emerald-600 text-white font-semibold rounded-xl flex items-center justify-center gap-2"
                    >
                      <Phone className="w-4 h-4" />
                      <span>WhatsApp</span>
                    </button>
                  )}
                  <button
                    onClick={() => setSelectedRes(null)}
                    className="py-2.5 px-4 bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold rounded-xl"
                  >
                    Cerrar
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
