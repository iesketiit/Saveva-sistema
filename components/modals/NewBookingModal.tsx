'use client';

import React, { useState, useEffect } from 'react';
import { usePms } from '@/context/PmsContext';
import { BookingChannel, PaymentMethod } from '@/types/pms';
import { StorageService } from '@/lib/storage-service';
import { getAvailableCapacity, isExclusiveRoomType } from '@/lib/room-availability';
import { X, Calendar, User, BedDouble, DollarSign, Plus, AlertCircle, CheckCircle2, Paperclip } from 'lucide-react';
import { motion } from 'motion/react';

interface NewBookingModalProps {
  isOpen: boolean;
  onClose: () => void;
  preselectedRoomId?: string;
  preselectedDateStr?: string;
}

export const NewBookingModal: React.FC<NewBookingModalProps> = ({
  isOpen,
  onClose,
  preselectedRoomId,
  preselectedDateStr,
}) => {
  const { rooms, guests, reservations, addReservation, addGuest, addPayment, language } = usePms();

  const todayStr = new Date().toISOString().split('T')[0];
  const tomorrowStr = new Date(Date.parse(todayStr) + 86400000).toISOString().split('T')[0];

  const [roomId, setRoomId] = useState(preselectedRoomId || rooms[0]?.id || 'room-1');
  const [guestId, setGuestId] = useState(guests[0]?.id || 'guest-1');
  const [checkIn, setCheckIn] = useState(preselectedDateStr || todayStr);
  const [checkOut, setCheckOut] = useState(
    preselectedDateStr
      ? new Date(Date.parse(preselectedDateStr) + 86400000).toISOString().split('T')[0]
      : tomorrowStr
  );
  const [guestsCount, setGuestsCount] = useState(2);
  const [channel, setChannel] = useState<BookingChannel>('Directo');
  const [initialPayment, setInitialPayment] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Efectivo');
  const [depositReceipt, setDepositReceipt] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [notes, setNotes] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Quick inline creation for new guest if not in list
  const [isCreatingNewGuest, setIsCreatingNewGuest] = useState(false);
  const [newGuestName, setNewGuestName] = useState('');
  const [newGuestSurname, setNewGuestSurname] = useState('');
  const [newGuestPassport, setNewGuestPassport] = useState('');
  const [newGuestPhone, setNewGuestPhone] = useState('');


  const [prevPreselectedRoom, setPrevPreselectedRoom] = useState(preselectedRoomId);
  const [prevPreselectedDate, setPrevPreselectedDate] = useState(preselectedDateStr);

  if (preselectedRoomId !== prevPreselectedRoom) {
    setPrevPreselectedRoom(preselectedRoomId);
    if (preselectedRoomId) setRoomId(preselectedRoomId);
  }

  if (preselectedDateStr !== prevPreselectedDate) {
    setPrevPreselectedDate(preselectedDateStr);
    if (preselectedDateStr) {
      setCheckIn(preselectedDateStr);
      setCheckOut(new Date(Date.parse(preselectedDateStr) + 86400000).toISOString().split('T')[0]);
    }
  }


  if (!isOpen) return null;

  const selectedRoom = rooms.find((r) => r.id === roomId) || rooms[0];
  const selectedGuest = guests.find((g) => g.id === guestId) || guests[0];

  // Calculate nights
  const dIn = new Date(checkIn);
  const dOut = new Date(checkOut);
  const diffTime = dOut.getTime() - dIn.getTime();
  const nights = Math.max(1, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));
  const roomPriceConfigured = selectedRoom?.pricePerNight != null;
  // El valor es por persona, no por habitación.
  const totalAmount = (selectedRoom?.pricePerNight ?? 0) * nights * guestsCount;
  const pendingAmount = Math.max(0, totalAmount - initialPayment);
  const availableCapacity = selectedRoom
    ? getAvailableCapacity(selectedRoom, checkIn, checkOut, reservations)
    : 0;
  const roomIsExclusive = selectedRoom ? isExclusiveRoomType(selectedRoom.type) : false;

  const handleCreateInlineGuest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGuestName.trim() || !newGuestPassport.trim()) return;

    const created = addGuest({
      name: newGuestName,
      surname: newGuestSurname,
      passport: newGuestPassport,
      phone: newGuestPhone || '+57 300 000 0000',
      email: `${newGuestName.toLowerCase().replace(/\s+/g, '')}@gmail.com`,
      nationality: 'Colombia',
      notes: 'Huésped creado rápido en nueva reserva',
    });

    setGuestId(created.id);
    setIsCreatingNewGuest(false);
  };

  const handleSubmitBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!roomPriceConfigured) {
      setErrorMsg(
        `La Habitación ${selectedRoom.number} no tiene un precio configurado. Ve a Habitaciones y define el precio por noche antes de crear la reserva.`
      );
      return;
    }

    // Check for available capacity (cupos) in the selected date range
    if (!selectedRoom) {
      setErrorMsg('Selecciona una habitación válida.');
      return;
    }
    const available = getAvailableCapacity(selectedRoom, checkIn, checkOut, reservations);
    if (available < guestsCount) {
      setErrorMsg(
        available > 0
          ? `La Habitación ${selectedRoom.number} solo tiene ${available} cupo(s) disponible(s) en esas fechas (pediste ${guestsCount}).`
          : `¡Atención! La Habitación ${selectedRoom.number} ya está completa en el rango de fechas seleccionado.`
      );
      return;
    }

    setIsSubmitting(true);
    try {
      // La reserva se crea SIN abono directo — el abono se registra aparte
      // como un pago real (para que aparezca en Pagos y quede el comprobante).
      const result = addReservation({
        roomId,
        guestId: selectedGuest?.id || 'guest-1',
        guestName: `${selectedGuest?.name || 'Huésped'} ${selectedGuest?.surname || ''}`,
        guestPassport: selectedGuest?.passport || 'PASAPORTE',
        guestPhone: selectedGuest?.phone || '+57 300 000 0000',
        checkIn,
        checkOut,
        nights,
        guestsCount,
        pricePerNight: selectedRoom?.pricePerNight ?? 0,
        paidAmount: 0,
        channel,
        status: 'confirmada',
        receptionist: 'Recepción Saveva',
        notes,
      });

      if (!result.success || !result.reservation) {
        setErrorMsg(result.message || 'No se pudo crear la reserva.');
        setIsSubmitting(false);
        return;
      }

      if (initialPayment > 0) {
        const payment = addPayment({
          reservationId: result.reservation.id,
          type: 'ingreso',
          amount: initialPayment,
          method: paymentMethod,
          date: new Date().toISOString().split('T')[0],
          recordedBy: 'Recepción Saveva',
          notes: 'Abono inicial de reserva',
        });

        if (depositReceipt && payment?.id) {
          try {
            await StorageService.saveDocument(depositReceipt, {
              entityType: 'pago',
              entityId: payment.id,
              category: 'comprobante_pago',
              notes: `Comprobante de abono - Reserva ${result.reservation.code}`,
            });
          } catch (uploadErr) {
            // La reserva y el pago ya quedaron guardados; solo avisamos que
            // el comprobante no se pudo subir, para que lo intenten desde Pagos.
            console.error('Error subiendo comprobante de abono:', uploadErr);
            alert(
              'La reserva y el abono se guardaron bien, pero el comprobante no se pudo subir. Puedes adjuntarlo luego desde el módulo de Pagos.'
            );
          }
        }
      }

      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-2xl overflow-hidden max-h-[90vh] flex flex-col"
      >
        {/* Header */}
        <div className="p-5 bg-gradient-to-r from-amber-500 to-yellow-600 text-white flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold flex items-center gap-2">
              <Plus className="w-5 h-5" />
              <span>Nueva Reserva - Hostal Saveva</span>
            </h2>
            <p className="text-xs text-amber-100">
              Cálculo automático de noches, tarifas y prevención de doble reserva.
            </p>
          </div>
          <button onClick={onClose} className="p-1 rounded-xl text-white hover:bg-white/20">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-5 text-xs">
          {errorMsg && (
            <div className="p-3 bg-rose-100 border border-rose-300 text-rose-800 rounded-2xl flex items-center gap-2 font-semibold">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmitBooking} className="space-y-4">
            {/* Room selection */}
            <div>
              <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                Habitación Solicitada:
              </label>
              <select
                value={roomId}
                onChange={(e) => setRoomId(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-white"
              >
                {rooms
                  .filter((r) => r.bookable)
                  .map((r) => {
                    const cap = getAvailableCapacity(r, checkIn, checkOut, reservations);
                    const capLabel =
                      cap <= 0 ? 'Completa' : isExclusiveRoomType(r.type) ? 'Libre' : `${cap} cupo(s) libres`;
                    return (
                      <option key={r.id} value={r.id} disabled={cap <= 0}>
                        Hab. {r.number} ({r.casa === 'CASA_BLANCA' ? 'Casa Blanca' : 'Casa Amarilla'}) - {r.type} (
                        {r.pricePerNight != null ? `$${r.pricePerNight.toLocaleString('es-CO')}/persona/noche` : 'precio sin configurar'}
                        ) — {capLabel}
                      </option>
                    );
                  })}
              </select>
            </div>

            {/* Guest selection or inline creation */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="font-bold text-slate-700 dark:text-slate-300">Huésped Titular:</label>
                <button
                  type="button"
                  onClick={() => setIsCreatingNewGuest(!isCreatingNewGuest)}
                  className="text-amber-600 dark:text-amber-400 font-semibold text-[11px] hover:underline"
                >
                  {isCreatingNewGuest ? '← Seleccionar de lista' : '+ Crear nuevo huésped'}
                </button>
              </div>

              {!isCreatingNewGuest ? (
                <select
                  value={guestId}
                  onChange={(e) => setGuestId(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-white"
                >
                  {guests.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name} {g.surname} - Pasaporte: {g.passport} ({g.nationality})
                    </option>
                  ))}
                </select>
              ) : (
                <div className="p-3 bg-slate-50 dark:bg-slate-800/80 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="Nombre *"
                      value={newGuestName}
                      onChange={(e) => setNewGuestName(e.target.value)}
                      className="p-2 rounded-xl border bg-white dark:bg-slate-900"
                    />
                    <input
                      type="text"
                      placeholder="Apellido"
                      value={newGuestSurname}
                      onChange={(e) => setNewGuestSurname(e.target.value)}
                      className="p-2 rounded-xl border bg-white dark:bg-slate-900"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="Pasaporte / Rut *"
                      value={newGuestPassport}
                      onChange={(e) => setNewGuestPassport(e.target.value)}
                      className="p-2 rounded-xl border bg-white dark:bg-slate-900 font-mono"
                    />
                    <input
                      type="text"
                      placeholder="Teléfono / WA"
                      value={newGuestPhone}
                      onChange={(e) => setNewGuestPhone(e.target.value)}
                      className="p-2 rounded-xl border bg-white dark:bg-slate-900"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleCreateInlineGuest}
                    className="w-full py-2 bg-emerald-600 text-white font-bold rounded-xl text-xs"
                  >
                    Guardar Huésped Rápido
                  </button>
                </div>
              )}
            </div>

            {/* Dates Grid */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Check-In</label>
                <input
                  type="date"
                  required
                  value={checkIn}
                  onChange={(e) => setCheckIn(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-semibold"
                />
              </div>
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Check-Out</label>
                <input
                  type="date"
                  required
                  value={checkOut}
                  onChange={(e) => setCheckOut(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-semibold"
                />
              </div>
            </div>

            {/* Channel & Guests Count */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Canal Origen</label>
                <select
                  value={channel}
                  onChange={(e) => setChannel(e.target.value as BookingChannel)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-semibold"
                >
                  <option value="Directo">Directo (Recepción)</option>
                  <option value="Booking.com">Booking.com</option>
                  <option value="Airbnb">Airbnb</option>
                  <option value="Expedia">Expedia</option>
                  <option value="Hostelworld">Hostelworld</option>
                </select>
              </div>
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Huéspedes</label>
                <input
                  type="number"
                  min={1}
                  max={roomIsExclusive ? selectedRoom.capacity : Math.max(1, availableCapacity)}
                  value={guestsCount}
                  onChange={(e) => setGuestsCount(Number(e.target.value))}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold"
                />
                {!roomIsExclusive && (
                  <span className="text-[10px] text-slate-500 block mt-1">
                    {availableCapacity} cupo(s) libres en esta habitación para esas fechas.
                  </span>
                )}
              </div>
            </div>

            {/* Financial Calculations Box */}
            <div className="p-4 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-2xl space-y-2">
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-600 dark:text-slate-300">Noches calculadas:</span>
                <span className="font-bold text-slate-900 dark:text-white">{nights} noche(s)</span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-600 dark:text-slate-300">Valor por persona/noche:</span>
                <span className="font-bold text-slate-900 dark:text-white">
                  ${(selectedRoom?.pricePerNight ?? 0).toLocaleString('es-CO')} x {guestsCount} huésped(es)
                </span>
              </div>
              <div className="flex justify-between items-center text-sm font-bold">
                <span className="text-slate-800 dark:text-white">Total Reserva:</span>
                <span className="text-amber-600 dark:text-amber-400 font-black text-base">
                  ${totalAmount.toLocaleString('es-CO')}
                </span>
              </div>
            </div>

            {/* Initial Payment */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Abono Inicial ($)</label>
                <input
                  type="number"
                  value={initialPayment === 0 ? '' : initialPayment}
                  onChange={(e) => setInitialPayment(e.target.value === '' ? 0 : Number(e.target.value))}
                  placeholder="0"
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold text-emerald-600"
                />
              </div>
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Medio de Pago Abono</label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-semibold"
                >
                  <option value="Efectivo">Efectivo</option>
                  <option value="Nequi / Daviplata">Nequi / Daviplata</option>
                  <option value="Tarjeta (Datáfono)">Tarjeta (Datáfono)</option>
                  <option value="Dólares USD">Dólares USD</option>
                </select>
              </div>
            </div>

            {initialPayment > 0 && (
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1 flex items-center gap-1.5">
                  <Paperclip className="w-3.5 h-3.5" />
                  <span>Comprobante del Abono (opcional)</span>
                </label>
                <input
                  type="file"
                  accept="image/*,.pdf"
                  onChange={(e) => setDepositReceipt(e.target.files?.[0] || null)}
                  className="w-full text-xs p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                />
              </div>
            )}

            {/* Notes */}
            <div>
              <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Notas Adicionales</label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Ej. Requiere cama matrimonial extra suave..."
                className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
            </div>

            {/* Actions */}
            <div className="flex gap-2 pt-2">
              <button
                type="submit"
                disabled={isSubmitting}
                className="flex-1 py-3 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 text-white font-bold rounded-2xl shadow-lg transition disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {isSubmitting ? 'Guardando...' : 'Confirmar & Crear Reserva'}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="py-3 px-5 bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold rounded-2xl"
              >
                Cancelar
              </button>
            </div>
          </form>
        </div>
      </motion.div>
    </div>
  );
};
