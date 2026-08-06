'use client';

import React, { useState } from 'react';
import { usePms } from '@/context/PmsContext';
import { Reservation, BookingChannel } from '@/types/pms';
import { X, Edit, AlertCircle } from 'lucide-react';
import { motion } from 'motion/react';
import { getAvailableCapacity, isExclusiveRoomType } from '@/lib/room-availability';

interface EditReservationModalProps {
  reservation: Reservation;
  onClose: () => void;
}

export const EditReservationModal: React.FC<EditReservationModalProps> = ({ reservation, onClose }) => {
  const { rooms, reservations, updateReservation } = usePms();
  const room = rooms.find((r) => r.id === reservation.roomId);

  const [checkIn, setCheckIn] = useState(reservation.checkIn);
  const [checkOut, setCheckOut] = useState(reservation.checkOut);
  const [guestsCount, setGuestsCount] = useState(reservation.guestsCount);
  const [pricePerNight, setPricePerNight] = useState(reservation.pricePerNight);
  const [channel, setChannel] = useState<BookingChannel>(reservation.channel);
  const [notes, setNotes] = useState(reservation.notes || '');
  const [errorMsg, setErrorMsg] = useState('');

  const nights = Math.max(
    1,
    Math.ceil((new Date(checkOut).getTime() - new Date(checkIn).getTime()) / (1000 * 60 * 60 * 24))
  );
  const totalAmount = pricePerNight * nights * guestsCount;
  const pendingAmount = Math.max(0, totalAmount - reservation.paidAmount);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!room) return;

    if (new Date(checkIn).getTime() >= new Date(checkOut).getTime()) {
      setErrorMsg('La fecha de salida debe ser posterior a la de entrada.');
      return;
    }

    const available = getAvailableCapacity(room, checkIn, checkOut, reservations, reservation.id);
    if (available < guestsCount) {
      setErrorMsg(
        available > 0
          ? `Esta habitación solo tiene ${available} cupo(s) disponible(s) en esas fechas (pediste ${guestsCount}).`
          : 'La habitación ya está completa en el rango de fechas seleccionado.'
      );
      return;
    }

    updateReservation({
      ...reservation,
      checkIn,
      checkOut,
      nights,
      guestsCount,
      pricePerNight,
      totalAmount,
      pendingAmount,
      channel,
      notes,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-lg max-h-[90vh] overflow-y-auto"
      >
        <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between sticky top-0 bg-white dark:bg-slate-900 z-10">
          <div className="flex items-center gap-2">
            <Edit className="w-5 h-5 text-blue-500" />
            <div>
              <h3 className="font-bold text-slate-900 dark:text-white text-sm">Editar Reserva {reservation.code}</h3>
              <p className="text-[11px] text-slate-500">
                {reservation.guestName} • Hab. {room?.number}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-5 space-y-4 text-xs">
          {errorMsg && (
            <div className="p-2.5 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 rounded-xl flex items-center gap-2 font-semibold">
              <AlertCircle className="w-4 h-4 shrink-0" />
              {errorMsg}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Check-In</label>
              <input
                type="date"
                value={checkIn}
                onChange={(e) => setCheckIn(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold"
              />
            </div>
            <div>
              <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Check-Out</label>
              <input
                type="date"
                value={checkOut}
                onChange={(e) => setCheckOut(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Huéspedes</label>
              <input
                type="number"
                min={1}
                max={room ? (isExclusiveRoomType(room.type) ? room.capacity : room.capacity) : 10}
                value={guestsCount}
                onChange={(e) => setGuestsCount(Number(e.target.value))}
                className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold"
              />
            </div>
            <div>
              <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Precio/persona/noche ($)</label>
              <input
                type="number"
                min={0}
                value={pricePerNight === 0 ? '' : pricePerNight}
                onChange={(e) => setPricePerNight(e.target.value === '' ? 0 : Number(e.target.value))}
                className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold"
              />
            </div>
          </div>

          <div>
            <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Canal</label>
            <select
              value={channel}
              onChange={(e) => setChannel(e.target.value as BookingChannel)}
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold"
            >
              <option value="Directo">Directo</option>
              <option value="Booking.com">Booking.com</option>
              <option value="Airbnb">Airbnb</option>
              <option value="Expedia">Expedia</option>
              <option value="Hostelworld">Hostelworld</option>
            </select>
          </div>

          <div>
            <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Notas</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
            />
          </div>

          <div className="p-3 bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 rounded-2xl space-y-1">
            <div className="flex justify-between">
              <span className="text-slate-600 dark:text-slate-300">Noches:</span>
              <span className="font-bold">{nights}</span>
            </div>
            <div className="flex justify-between font-bold">
              <span className="text-slate-800 dark:text-white">Total:</span>
              <span className="text-blue-600 dark:text-blue-400">${totalAmount.toLocaleString('es-CO')}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600 dark:text-slate-300">Saldo pendiente:</span>
              <span className="font-bold text-rose-600">${pendingAmount.toLocaleString('es-CO')}</span>
            </div>
          </div>

          <div className="flex gap-2 pt-1">
            <button type="submit" className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl transition">
              Guardar Cambios
            </button>
            <button type="button" onClick={onClose} className="py-2.5 px-4 bg-slate-200 dark:bg-slate-800 rounded-xl font-semibold">
              Cancelar
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
};
