'use client';

import React, { useState } from 'react';
import { usePms } from '@/context/PmsContext';
import { getTodayStr } from '@/lib/date-utils';
import { X, CheckCircle2, User, DollarSign, BedDouble, AlertCircle } from 'lucide-react';
import { motion } from 'motion/react';

interface CheckInModalProps {
  isOpen: boolean;
  onClose: () => void;
  reservationId: string;
}

export const CheckInModal: React.FC<CheckInModalProps> = ({
  isOpen,
  onClose,
  reservationId,
}) => {
  const { reservations, performCheckIn, addPayment, language } = usePms();
  const [payPendingNow, setPayPendingNow] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState(0);

  if (!isOpen) return null;

  const res = reservations.find((r) => r.id === reservationId);
  if (!res) return null;

  // Aviso (no bloqueante) si la fecha de entrada de la reserva todavía no
  // ha llegado — antes no había ninguna señal de esto y era fácil hacer
  // check-in "adelantado" sin darse cuenta.
  const isEarlyCheckIn = res.checkIn > getTodayStr();

  const handleConfirmCheckIn = () => {
    if (payPendingNow && paymentAmount > 0) {
      addPayment({
        reservationId: res.id,
        type: 'ingreso',
        amount: paymentAmount,
        method: 'Efectivo',
        date: getTodayStr(),
        recordedBy: 'Recepción Saveva',
        notes: `Pago al realizar Check-In (${res.code})`,
      });
    }

    performCheckIn(res.id);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-md overflow-hidden"
      >
        <div className="p-5 bg-amber-500 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-6 h-6" />
            <h3 className="font-bold text-lg">Procesar Check-In</h3>
          </div>
          <button onClick={onClose} className="p-1 text-white hover:bg-white/20 rounded-xl">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4 text-xs">
          <div className="p-4 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-2xl space-y-1">
            <span className="font-bold text-slate-900 dark:text-white text-base block">
              {res.guestName}
            </span>
            <p className="text-slate-600 dark:text-slate-300">
              Reserva: <strong>{res.code}</strong> • Habitación: <strong>Hab. {res.roomId.replace('room-', '')}</strong>
            </p>
            <p className="text-slate-500">
              Estadía: {res.checkIn} al {res.checkOut} ({res.nights} noches)
            </p>
          </div>

          {isEarlyCheckIn && (
            <div className="p-3 bg-amber-100 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-800 rounded-xl flex items-start gap-2 text-amber-800 dark:text-amber-200">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                Esta reserva tiene entrada programada para el <strong>{res.checkIn}</strong>, que aún no ha llegado.
                Puedes continuar si es un check-in anticipado autorizado.
              </span>
            </div>
          )}

          <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl space-y-1">
            <div className="flex justify-between">
              <span className="text-slate-400">Total Reserva:</span>
              <span className="font-bold">${res.totalAmount.toLocaleString('es-CO')}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Pagado previo:</span>
              <span className="font-bold text-emerald-600">${res.paidAmount.toLocaleString('es-CO')}</span>
            </div>
            <div className="flex justify-between text-sm font-black text-rose-600">
              <span>Saldo Pendiente:</span>
              <span>${res.pendingAmount.toLocaleString('es-CO')}</span>
            </div>
          </div>

          {res.pendingAmount > 0 && (
            <div className="p-3 bg-slate-100 dark:bg-slate-800 rounded-xl space-y-2">
              <label className="flex items-center gap-2 font-semibold text-slate-900 dark:text-white cursor-pointer">
                <input
                  type="checkbox"
                  checked={payPendingNow}
                  onChange={(e) => {
                    setPayPendingNow(e.target.checked);
                    if (e.target.checked) setPaymentAmount(res.pendingAmount);
                  }}
                  className="rounded text-amber-500 focus:ring-amber-500"
                />
                <span>Cobrar saldo pendiente ahora al Check-In</span>
              </label>

              {payPendingNow && (
                <input
                  type="number"
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(Number(e.target.value))}
                  className="w-full p-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl font-bold text-sm"
                />
              )}
            </div>
          )}

          <div className="flex gap-2 pt-2">
            <button
              onClick={handleConfirmCheckIn}
              className="flex-1 py-3 bg-amber-500 hover:bg-amber-600 text-white font-bold rounded-2xl shadow-md transition"
            >
              Confirmar Entrada (Check-In)
            </button>
            <button
              onClick={onClose}
              className="py-3 px-4 bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold rounded-2xl"
            >
              Cancelar
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
