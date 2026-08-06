'use client';

import React, { useState } from 'react';
import { usePms } from '@/context/PmsContext';
import { getTodayStr } from '@/lib/date-utils';
import { X, Clock, CheckCircle2, AlertTriangle, DollarSign } from 'lucide-react';
import { motion } from 'motion/react';

interface CheckOutModalProps {
  isOpen: boolean;
  onClose: () => void;
  reservationId: string;
}

export const CheckOutModal: React.FC<CheckOutModalProps> = ({
  isOpen,
  onClose,
  reservationId,
}) => {
  const { reservations, performCheckOut, addPayment, language } = usePms();
  const [payPendingNow, setPayPendingNow] = useState(true);

  if (!isOpen) return null;

  const res = reservations.find((r) => r.id === reservationId);
  if (!res) return null;

  const handleConfirmCheckOut = () => {
    if (res.pendingAmount > 0 && payPendingNow) {
      addPayment({
        reservationId: res.id,
        type: 'ingreso',
        amount: res.pendingAmount,
        method: 'Efectivo',
        date: getTodayStr(),
        recordedBy: 'Recepción Saveva',
        notes: `Cobro final en Check-Out (${res.code})`,
      });
    }

    performCheckOut(res.id);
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
        <div className="p-5 bg-blue-600 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clock className="w-6 h-6" />
            <h3 className="font-bold text-lg">Procesar Check-Out</h3>
          </div>
          <button onClick={onClose} className="p-1 text-white hover:bg-white/20 rounded-xl">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4 text-xs">
          <div className="p-4 bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 rounded-2xl space-y-1">
            <span className="font-bold text-slate-900 dark:text-white text-base block">
              {res.guestName}
            </span>
            <p className="text-slate-600 dark:text-slate-300">
              Salida de <strong>Habitación {res.roomId.replace('room-', '')}</strong>
            </p>
            <p className="text-slate-500">Reserva: {res.code}</p>
          </div>

          {res.pendingAmount > 0 ? (
            <div className="p-4 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-2xl space-y-2">
              <div className="flex items-center gap-2 text-rose-800 dark:text-rose-200 font-bold">
                <AlertTriangle className="w-5 h-5 shrink-0 text-rose-600" />
                <span>¡Atención! El huésped tiene un saldo pendiente de ${res.pendingAmount.toLocaleString('es-CO')}</span>
              </div>
              <label className="flex items-center gap-2 font-semibold text-slate-900 dark:text-white cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={payPendingNow}
                  onChange={(e) => setPayPendingNow(e.target.checked)}
                  className="rounded text-blue-600 focus:ring-blue-500"
                />
                <span>Cobrar el saldo pendiente completo (${res.pendingAmount.toLocaleString('es-CO')})</span>
              </label>
            </div>
          ) : (
            <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl text-emerald-800 dark:text-emerald-200 font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              <span>La reserva se encuentra pagada al 100%. Sin saldos pendientes.</span>
            </div>
          )}

          <p className="text-[11px] text-slate-500 italic bg-slate-50 dark:bg-slate-800 p-3 rounded-xl">
            💡 Al confirmar la salida, la Habitación {res.roomId.replace('room-', '')} pasará automáticamente a estado &quot;Pendiente de Limpieza&quot; en el módulo de Camareras.
          </p>

          <div className="flex gap-2 pt-2">
            <button
              onClick={handleConfirmCheckOut}
              className="flex-1 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-2xl shadow-md transition"
            >
              Confirmar Salida (Check-Out)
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
