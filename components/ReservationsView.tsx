'use client';

import React, { useState } from 'react';
import { usePms } from '@/context/PmsContext';
import { Reservation, BookingChannel, ReservationStatus } from '@/types/pms';
import { getTranslation } from '@/lib/i18n';
import { exportReservationsPDF, exportReservationsExcel, exportReceiptPDF } from '@/lib/export-utils';
import {
  BookmarkCheck,
  Plus,
  Search,
  Download,
  FileSpreadsheet,
  User,
  Calendar,
  DollarSign,
  Phone,
  Trash2,
  Edit,
  CheckCircle2,
  Clock,
  Printer,
  X,
  FolderOpen,
} from 'lucide-react';
import { FileManager } from '@/components/FileManager';
import { EditReservationModal } from '@/components/modals/EditReservationModal';
import { motion, AnimatePresence } from 'motion/react';

interface ReservationsViewProps {
  onOpenNewBookingModal?: () => void;
  onOpenCheckIn?: (resId: string) => void;
  onOpenCheckOut?: (resId: string) => void;
  onOpenWhatsApp?: (resId: string) => void;
  onOpenPaymentModal?: (resId: string) => void;
}

export const ReservationsView: React.FC<ReservationsViewProps> = ({
  onOpenNewBookingModal,
  onOpenCheckIn,
  onOpenCheckOut,
  onOpenWhatsApp,
  onOpenPaymentModal,
}) => {
  const { reservations, deleteReservation, language, currentRole } = usePms();
  const [searchTerm, setSearchTerm] = useState('');
  const [channelFilter, setChannelFilter] = useState<'ALL' | BookingChannel>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | ReservationStatus>('ALL');
  const [resToDelete, setResToDelete] = useState<Reservation | null>(null);
  const [resToEdit, setResToEdit] = useState<Reservation | null>(null);
  const [resForDocs, setResForDocs] = useState<Reservation | null>(null);

  const filteredReservations = reservations.filter((r) => {
    const matchesSearch =
      r.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.guestName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.guestPassport.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesChannel = channelFilter === 'ALL' || r.channel === channelFilter;
    const matchesStatus = statusFilter === 'ALL' || r.status === statusFilter;

    return matchesSearch && matchesChannel && matchesStatus;
  });

  const getStatusBadge = (status: ReservationStatus) => {
    switch (status) {
      case 'ocupada':
        return <span className="px-2.5 py-0.5 rounded-full bg-rose-500 text-white font-bold text-[10px] uppercase">Ocupada</span>;
      case 'confirmada':
        return <span className="px-2.5 py-0.5 rounded-full bg-purple-600 text-white font-bold text-[10px] uppercase">Confirmada</span>;
      case 'finalizada':
        return <span className="px-2.5 py-0.5 rounded-full bg-slate-500 text-white font-bold text-[10px] uppercase font-mono">Finalizada</span>;
      case 'cancelada':
        return <span className="px-2.5 py-0.5 rounded-full bg-red-800 text-white font-bold text-[10px] uppercase">Cancelada</span>;
      default:
        return <span className="px-2.5 py-0.5 rounded-full bg-slate-500 text-white font-bold text-[10px] uppercase">{status}</span>;
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-4 sm:p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <BookmarkCheck className="w-6 h-6 text-amber-500" />
            <span>Gestión de Reservas ({reservations.length})</span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Registro de reservas con cálculo automático de noches, saldos y comprobantes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => exportReservationsPDF(filteredReservations)}
            className="px-3 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 font-semibold rounded-2xl text-xs flex items-center gap-1.5 transition"
          >
            <Download className="w-4 h-4 text-rose-500" />
            <span>PDF</span>
          </button>
          <button
            onClick={() => exportReservationsExcel(filteredReservations)}
            className="px-3 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 font-semibold rounded-2xl text-xs flex items-center gap-1.5 transition"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-500" />
            <span>Excel</span>
          </button>
          <button
            onClick={onOpenNewBookingModal}
            className="px-4 py-2 bg-gradient-to-r from-amber-500 to-amber-600 text-white font-semibold rounded-2xl shadow-md hover:from-amber-600 text-xs flex items-center gap-1.5 transition"
          >
            <Plus className="w-4 h-4" />
            <span>Nueva Reserva</span>
          </button>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="flex flex-col md:flex-row gap-3 items-center justify-between bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar por código, huésped o pasaporte..."
            className="w-full pl-9 pr-4 py-2 text-xs bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {/* Channel selector */}
          <select
            value={channelFilter}
            onChange={(e) => setChannelFilter(e.target.value as any)}
            className="p-2 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-semibold text-slate-700 dark:text-slate-200"
          >
            <option value="ALL">Todos los Canales</option>
            <option value="Directo">Directo</option>
            <option value="Booking.com">Booking.com</option>
            <option value="Airbnb">Airbnb</option>
            <option value="Expedia">Expedia</option>
            <option value="Hostelworld">Hostelworld</option>
          </select>

          {/* Status selector */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className="p-2 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-semibold text-slate-700 dark:text-slate-200"
          >
            <option value="ALL">Todos los Estados</option>
            <option value="ocupada">Ocupada</option>
            <option value="confirmada">Confirmada</option>
            <option value="finalizada">Finalizada</option>
          </select>
        </div>
      </div>

      {/* Bookings Table View */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="p-4">Código / Huésped</th>
                <th className="p-4">Habitación</th>
                <th className="p-4">Fechas</th>
                <th className="p-4">Canal</th>
                <th className="p-4">Monto / Saldo</th>
                <th className="p-4">Estado</th>
                <th className="p-4 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {filteredReservations.map((res) => (
                <tr key={res.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition">
                  {/* Code & Guest */}
                  <td className="p-4">
                    <span className="font-mono font-bold text-slate-900 dark:text-white block">
                      {res.code}
                    </span>
                    <span className="font-semibold text-amber-600 dark:text-amber-400 block">
                      {res.guestName}
                    </span>
                    <span className="text-[10px] text-slate-400">{res.guestPassport}</span>
                  </td>

                  {/* Room */}
                  <td className="p-4 font-bold text-slate-900 dark:text-white">
                    Hab. {res.roomId.replace('room-', '')}
                    <span className="text-[10px] font-normal text-slate-400 block">{res.guestsCount} pers.</span>
                  </td>

                  {/* Dates */}
                  <td className="p-4">
                    <div className="font-semibold text-slate-900 dark:text-white">
                      {res.checkIn} al {res.checkOut}
                    </div>
                    <span className="text-[10px] text-slate-400 font-medium">({res.nights} noche(s))</span>
                  </td>

                  {/* Channel */}
                  <td className="p-4">
                    <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-semibold text-[11px] text-slate-700 dark:text-slate-300">
                      {res.channel}
                    </span>
                  </td>

                  {/* Financial Amounts */}
                  <td className="p-4">
                    <div className="font-bold text-slate-900 dark:text-white">
                      ${res.totalAmount.toLocaleString('es-CO')}
                    </div>
                    {res.pendingAmount > 0 ? (
                      <span className="text-[10px] font-bold text-rose-600 block">
                        Debe: ${res.pendingAmount.toLocaleString('es-CO')}
                      </span>
                    ) : (
                      <span className="text-[10px] font-bold text-emerald-600 block">Pagado 100%</span>
                    )}
                  </td>

                  {/* Status */}
                  <td className="p-4">{getStatusBadge(res.status)}</td>

                  {/* Actions */}
                  <td className="p-4 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      {/* Register Payment */}
                      {res.pendingAmount > 0 && onOpenPaymentModal && (
                        <button
                          onClick={() => onOpenPaymentModal(res.id)}
                          className="px-2.5 py-1 bg-emerald-500 hover:bg-emerald-600 text-white font-semibold text-[11px] rounded-lg transition shadow-sm"
                          title="Registrar Pago"
                        >
                          + Pago
                        </button>
                      )}

                      {/* Receipt Print */}
                      <button
                        onClick={() => exportReceiptPDF(res)}
                        className="p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition"
                        title="Imprimir Recibo PDF"
                      >
                        <Printer className="w-4 h-4" />
                      </button>

                      {/* WhatsApp */}
                      {onOpenWhatsApp && (
                        <button
                          onClick={() => onOpenWhatsApp(res.id)}
                          className="p-1.5 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950 rounded-lg transition"
                          title="Enviar WhatsApp"
                        >
                          <Phone className="w-4 h-4" />
                        </button>
                      )}

                      {/* Document Attachments */}
                      <button
                        onClick={() => setResForDocs(res)}
                        className="p-1.5 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950 rounded-lg transition"
                        title="Adjuntar Contrato / Documentos PDF"
                      >
                        <FolderOpen className="w-4 h-4" />
                      </button>

                      {/* Edit */}
                      <button
                        onClick={() => setResToEdit(res)}
                        className="p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition"
                        title="Editar Reserva"
                      >
                        <Edit className="w-4 h-4" />
                      </button>

                      {/* Delete */}
                      {currentRole === 'admin' && (
                        <button
                          onClick={() => setResToDelete(res)}
                          className="p-1.5 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950 rounded-lg transition"
                          title="Eliminar Reserva"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Reservation Documents & Contracts Modal */}
      <AnimatePresence>
        {resForDocs && (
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
                    Contratos & Documentos de Reserva {resForDocs.code}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Huésped: {resForDocs.guestName} • Habitación {resForDocs.roomId.replace('room-', '')}
                  </p>
                </div>
                <button
                  onClick={() => setResForDocs(null)}
                  className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <FileManager
                entityType="reserva"
                entityId={resForDocs.id}
                entityName={`Reserva ${resForDocs.code}`}
                allowedCategories={['contrato', 'comprobante_pago', 'documento_pdf']}
              />
            </motion.div>
          </div>
        )}
      </AnimatePresence>


      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {resToDelete && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-sm text-center"
            >
              <h3 className="font-bold text-lg text-slate-900 dark:text-white mb-2">
                ¿Eliminar Reserva {resToDelete.code}?
              </h3>
              <p className="text-xs text-slate-500 mb-4">
                Se eliminará permanentemente la reserva de {resToDelete.guestName}.
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    deleteReservation(resToDelete.id);
                    setResToDelete(null);
                  }}
                  className="flex-1 py-2 bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs rounded-xl"
                >
                  Eliminar
                </button>
                <button
                  onClick={() => setResToDelete(null)}
                  className="py-2 px-4 bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-xs rounded-xl"
                >
                  Cancelar
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {resToEdit && <EditReservationModal reservation={resToEdit} onClose={() => setResToEdit(null)} />}
    </div>
  );
};
