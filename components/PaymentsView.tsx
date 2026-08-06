'use client';

import React, { useState } from 'react';
import { usePms } from '@/context/PmsContext';
import { PaymentRecord, PaymentMethod } from '@/types/pms';
import { getTranslation } from '@/lib/i18n';
import { exportPaymentsPDF, exportPaymentsExcel } from '@/lib/export-utils';
import { getTodayStr } from '@/lib/date-utils';
import { FileManager } from '@/components/FileManager';
import { StorageService } from '@/lib/storage-service';
import {
  CreditCard,
  DollarSign,
  Plus,
  Download,
  FileSpreadsheet,
  ArrowUpRight,
  ArrowDownRight,
  Lock,
  Unlock,
  Building,
  CheckCircle2,
  FileText,
  X,
  FolderOpen,
  Paperclip,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useAuth } from '@/context/AuthContext';

export const PaymentsView: React.FC = () => {
  const { payments, addPayment, reservations, language, currentRole, currentCashShift, openCashShift, closeCashShift, cashShifts } = usePms();
  const { currentUser } = useAuth();
  const [isAddPaymentModalOpen, setIsAddPaymentModalOpen] = useState(false);
  const [selectedPaymentForDocs, setSelectedPaymentForDocs] = useState<PaymentRecord | null>(null);
  const [showShiftHistory, setShowShiftHistory] = useState(false);

  // New Payment Form
  const [selectedResId, setSelectedResId] = useState(reservations[0]?.id || '');
  const [amount, setAmount] = useState<number>(50000);
  const [method, setMethod] = useState<PaymentMethod>('Efectivo');
  const [notes, setNotes] = useState('');
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [isRegistering, setIsRegistering] = useState(false);

  const totalIncome = payments
    .filter((p) => p.type === 'ingreso')
    .reduce((sum, p) => sum + p.amount, 0);

  const totalExpense = payments
    .filter((p) => p.type === 'egreso')
    .reduce((sum, p) => sum + p.amount, 0);

  const netBalance = totalIncome - totalExpense;

  const handleRegisterPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (amount <= 0) return;

    setIsRegistering(true);
    try {
      const payment = addPayment({
        reservationId: selectedResId || undefined,
        type: 'ingreso',
        amount,
        method,
        date: getTodayStr(),
        recordedBy: currentUser?.name || (currentRole === 'admin' ? 'Administrador Saveva' : 'Recepción Saveva'),
        notes: notes || 'Abono / Pago de reserva',
      });

      if (receiptFile && payment?.id) {
        try {
          await StorageService.saveDocument(receiptFile, {
            entityType: 'pago',
            entityId: payment.id,
            category: 'comprobante_pago',
            notes,
          });
        } catch (uploadErr) {
          console.error('Error subiendo comprobante:', uploadErr);
          const msg = uploadErr instanceof Error ? uploadErr.message : 'Error desconocido.';
          alert(`El pago se registró bien, pero el comprobante no se pudo subir: ${msg}`);
        }
      }

      setIsAddPaymentModalOpen(false);
      setAmount(50000);
      setNotes('');
      setReceiptFile(null);
    } finally {
      setIsRegistering(false);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-4 sm:p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <CreditCard className="w-6 h-6 text-amber-500" />
            <span>Módulo de Pagos & Caja Diaria</span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Arqueo de caja en efectivo, transferencias (Nequi/Daviplata) y tarjeta.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => exportPaymentsPDF(payments)}
            className="px-3 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 font-semibold rounded-2xl text-xs flex items-center gap-1.5 transition"
          >
            <Download className="w-4 h-4 text-rose-500" />
            <span>PDF Arqueo</span>
          </button>
          <button
            onClick={() => exportPaymentsExcel(payments)}
            className="px-3 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 font-semibold rounded-2xl text-xs flex items-center gap-1.5 transition"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-500" />
            <span>Excel</span>
          </button>
          <button
            onClick={() => setIsAddPaymentModalOpen(true)}
            className="px-4 py-2 bg-gradient-to-r from-amber-500 to-amber-600 text-white font-semibold rounded-2xl shadow-md hover:from-amber-600 text-xs flex items-center gap-1.5 transition"
          >
            <Plus className="w-4 h-4" />
            <span>Registrar Ingreso</span>
          </button>
        </div>
      </div>

      {/* Financial Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Total Income */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Ingresos Totales</span>
            <div className="p-1.5 rounded-lg bg-emerald-100 text-emerald-600">
              <ArrowUpRight className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-black text-emerald-600 dark:text-emerald-400">
            ${totalIncome.toLocaleString('es-CO')}
          </div>
          <span className="text-[10px] text-slate-400">Pagos recibidos acumulados</span>
        </div>

        {/* Total Expenses */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Egresos / Gastos</span>
            <div className="p-1.5 rounded-lg bg-rose-100 text-rose-600">
              <ArrowDownRight className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-black text-rose-600 dark:text-rose-400">
            ${totalExpense.toLocaleString('es-CO')}
          </div>
          <span className="text-[10px] text-slate-400">Insumos y gastos menores</span>
        </div>

        {/* Net Cash Balance */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Balance de Caja</span>
            <DollarSign className="w-4 h-4 text-amber-500" />
          </div>
          <div className="mt-3 text-2xl font-black text-slate-900 dark:text-white">
            ${netBalance.toLocaleString('es-CO')}
          </div>
          <span className="text-[10px] text-slate-400">Efectivo + Transferencias</span>
        </div>

        {/* Shift Control */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">Estado Turno Caja</span>
            {currentCashShift ? (
              <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-700 text-[10px] font-bold">
                Abierta
              </span>
            ) : (
              <span className="px-2 py-0.5 rounded bg-slate-200 text-slate-700 text-[10px] font-bold">
                Cerrada
              </span>
            )}
          </div>
          {currentCashShift && (
            <span className="text-[10px] text-slate-400 mt-1">
              Desde {new Date(currentCashShift.openedAt).toLocaleString('es-CO')}
            </span>
          )}
          <button
            onClick={() =>
              currentCashShift
                ? closeCashShift(currentUser?.name || 'Recepción Saveva')
                : openCashShift(currentUser?.name || 'Recepción Saveva')
            }
            className="w-full mt-3 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 font-semibold text-xs rounded-xl flex items-center justify-center gap-1.5 transition text-slate-700 dark:text-slate-200"
          >
            {currentCashShift ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
            <span>{currentCashShift ? 'Cerrar Turno de Caja' : 'Abrir Turno de Caja'}</span>
          </button>
          {cashShifts.length > 0 && (
            <button
              onClick={() => setShowShiftHistory(true)}
              className="w-full mt-1.5 py-1.5 text-[10px] font-semibold text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              Ver historial de cierres
            </button>
          )}
        </div>
      </div>

      {/* Cash Shift History Modal */}
      <AnimatePresence>
        {showShiftHistory && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-lg max-h-[80vh] overflow-y-auto"
            >
              <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between sticky top-0 bg-white dark:bg-slate-900">
                <h3 className="font-bold text-sm text-slate-900 dark:text-white">Historial de Turnos de Caja</h3>
                <button onClick={() => setShowShiftHistory(false)} className="p-1.5 text-slate-400 hover:text-slate-600">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-4 space-y-2">
                {cashShifts.length === 0 ? (
                  <p className="text-xs text-slate-500 text-center py-6">Sin turnos registrados aún.</p>
                ) : (
                  cashShifts
                    .slice()
                    .sort((a, b) => new Date(b.openedAt).getTime() - new Date(a.openedAt).getTime())
                    .map((s) => (
                      <div key={s.id} className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 text-xs">
                        <div className="flex justify-between items-center">
                          <span className="font-bold text-slate-800 dark:text-white">
                            {new Date(s.openedAt).toLocaleDateString('es-CO')}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              s.status === 'abierto'
                                ? 'bg-emerald-100 text-emerald-700'
                                : s.autoClosed
                                ? 'bg-amber-100 text-amber-700'
                                : 'bg-slate-200 text-slate-700'
                            }`}
                          >
                            {s.status === 'abierto' ? 'Abierta' : s.autoClosed ? 'Cierre automático' : 'Cerrada'}
                          </span>
                        </div>
                        <div className="text-slate-500 mt-1">
                          Apertura: {new Date(s.openedAt).toLocaleTimeString('es-CO')} ({s.openedBy})
                          {s.closedAt && (
                            <> • Cierre: {new Date(s.closedAt).toLocaleTimeString('es-CO')} ({s.closedBy})</>
                          )}
                        </div>
                        {s.status === 'cerrado' && (
                          <div className="flex justify-between mt-1.5 font-semibold">
                            <span className="text-emerald-600">+${s.totalIngresos.toLocaleString('es-CO')}</span>
                            <span className="text-rose-600">-${s.totalEgresos.toLocaleString('es-CO')}</span>
                            <span className="text-slate-800 dark:text-white">
                              Balance: ${s.balance.toLocaleString('es-CO')}
                            </span>
                          </div>
                        )}
                      </div>
                    ))
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Transactions Table */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-200 dark:border-slate-800 font-bold text-slate-900 dark:text-white">
          Historial de Movimientos de Caja
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/60 text-[11px] font-bold text-slate-500 uppercase border-b border-slate-200 dark:border-slate-800">
                <th className="p-4">Fecha</th>
                <th className="p-4">Tipo</th>
                <th className="p-4">Reserva / Concepto</th>
                <th className="p-4">Medio de Pago</th>
                <th className="p-4">Registrado Por</th>
                <th className="p-4 text-right">Monto</th>
                <th className="p-4 text-center">Comprobante</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {payments.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                  <td className="p-4 font-mono text-slate-500">{p.date}</td>
                  <td className="p-4">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                        p.type === 'ingreso'
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200'
                          : 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-200'
                      }`}
                    >
                      {p.type}
                    </span>
                  </td>
                  <td className="p-4 font-semibold text-slate-900 dark:text-white">
                    {p.notes}
                  </td>
                  <td className="p-4">
                    <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 font-medium">
                      {p.method}
                    </span>
                  </td>
                  <td className="p-4 text-slate-500">{p.recordedBy}</td>
                  <td className="p-4 text-right font-black text-sm text-slate-900 dark:text-white">
                    ${p.amount.toLocaleString('es-CO')}
                  </td>
                  <td className="p-4 text-center">
                    <button
                      onClick={() => setSelectedPaymentForDocs(p)}
                      className="px-2.5 py-1 bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/40 dark:hover:bg-amber-900/60 text-amber-700 dark:text-amber-300 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 transition"
                    >
                      <FolderOpen className="w-3.5 h-3.5" />
                      <span>Comprobante</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Payment Receipts Modal */}
      <AnimatePresence>
        {selectedPaymentForDocs && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-xl max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800 mb-4">
                <div>
                  <h3 className="font-bold text-base text-slate-900 dark:text-white">
                    Comprobantes de Pago / Transferencia
                  </h3>
                  <p className="text-xs text-slate-500">
                    Monto: ${selectedPaymentForDocs.amount.toLocaleString('es-CO')} • {selectedPaymentForDocs.notes}
                  </p>
                </div>
                <button
                  onClick={() => setSelectedPaymentForDocs(null)}
                  className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <FileManager
                entityType="pago"
                entityId={selectedPaymentForDocs.id}
                entityName={`Pago ${selectedPaymentForDocs.id}`}
                allowedCategories={['comprobante_pago', 'documento_pdf']}
              />
            </motion.div>
          </div>
        )}
      </AnimatePresence>


      {/* Modal: Register Payment */}
      <AnimatePresence>
        {isAddPaymentModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-md"
            >
              <h3 className="font-bold text-lg text-slate-900 dark:text-white mb-4">
                Registrar Pago de Reserva
              </h3>

              <form onSubmit={handleRegisterPayment} className="space-y-4 text-xs">
                <div>
                  <label className="font-semibold block mb-1">Seleccionar Reserva</label>
                  <select
                    value={selectedResId}
                    onChange={(e) => setSelectedResId(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-semibold"
                  >
                    {reservations.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.code} - {r.guestName} (Hab. {r.roomId.replace('room-', '')}) - Debe ${r.pendingAmount.toLocaleString('es-CO')}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="font-semibold block mb-1">Monto a Ingresar ($)</label>
                  <input
                    type="number"
                    value={amount}
                    onChange={(e) => setAmount(Number(e.target.value))}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-bold"
                  />
                </div>

                <div>
                  <label className="font-semibold block mb-1">Medio de Pago</label>
                  <select
                    value={method}
                    onChange={(e) => setMethod(e.target.value as PaymentMethod)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-semibold"
                  >
                    <option value="Efectivo">Efectivo</option>
                    <option value="Nequi / Daviplata">Nequi / Daviplata</option>
                    <option value="Tarjeta (Datáfono)">Tarjeta (Datáfono)</option>
                    <option value="Dólares USD">Dólares USD</option>
                  </select>
                </div>

                <div>
                  <label className="font-semibold block mb-1">Concepto / Comentario</label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Ej. Abono 50% anticipado"
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>

                <div>
                  <label className="font-semibold block mb-1 flex items-center gap-1.5">
                    <Paperclip className="w-3.5 h-3.5" />
                    <span>Comprobante del Pago (opcional)</span>
                  </label>
                  <input
                    type="file"
                    accept="image/*,.pdf"
                    onChange={(e) => setReceiptFile(e.target.files?.[0] || null)}
                    className="w-full text-xs p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    type="submit"
                    disabled={isRegistering}
                    className="flex-1 py-2.5 bg-amber-500 hover:bg-amber-600 disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold rounded-xl"
                  >
                    {isRegistering ? 'Guardando...' : 'Guardar Pago'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsAddPaymentModalOpen(false)}
                    className="py-2.5 px-4 bg-slate-200 dark:bg-slate-800 rounded-xl font-semibold"
                  >
                    Cancelar
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
