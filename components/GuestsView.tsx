'use client';

import React, { useState } from 'react';
import { usePms } from '@/context/PmsContext';
import { Guest } from '@/types/pms';
import { getTranslation } from '@/lib/i18n';
import { exportGuestsPDF, exportGuestsExcel } from '@/lib/export-utils';
import { FileManager } from '@/components/FileManager';
import { WhatsAppModal } from '@/components/modals/WhatsAppModal';
import { NewGuestModal } from '@/components/modals/NewGuestModal';
import {
  Users,
  Search,
  Plus,
  UserCheck,
  Phone,
  Mail,
  FileText,
  Calendar,
  Globe,
  Download,
  FileSpreadsheet,
  X,
  History,
  MessageSquare,
  FolderOpen,
  Trash2,
  Edit,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface GuestsViewProps {
  onOpenNewGuestModal?: () => void;
}

export const GuestsView: React.FC<GuestsViewProps> = ({ onOpenNewGuestModal }) => {
  const { guests, reservations, rooms, deleteGuest, language } = usePms();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedGuest, setSelectedGuest] = useState<Guest | null>(null);
  const [whatsAppGuest, setWhatsAppGuest] = useState<Guest | null>(null);
  const [isWhatsAppOpen, setIsWhatsAppOpen] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [guestToEdit, setGuestToEdit] = useState<Guest | null>(null);

  const handleDeleteGuest = (guest: Guest) => {
    if (!confirm(`¿Eliminar a ${guest.name} ${guest.surname} de forma permanente?`)) return;
    const result = deleteGuest(guest.id);
    if (!result.success) {
      setDeleteError(result.message || 'No se pudo eliminar el huésped.');
      return;
    }
    setDeleteError('');
    setSelectedGuest(null);
  };

  const filteredGuests = guests.filter((g) => {
    const term = searchTerm.toLowerCase();
    return (
      g.name.toLowerCase().includes(term) ||
      g.surname.toLowerCase().includes(term) ||
      g.passport.toLowerCase().includes(term) ||
      g.nationality.toLowerCase().includes(term) ||
      g.phone.includes(term) ||
      g.email.toLowerCase().includes(term)
    );
  });

  const handleOpenWhatsApp = (guest: Guest, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setWhatsAppGuest(guest);
    setIsWhatsAppOpen(true);
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-4 sm:p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Users className="w-6 h-6 text-amber-500" />
            <span>Directorio de Huéspedes ({guests.length})</span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Registro con detección automática de clientes frecuentes, pasaportes y documentos.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => exportGuestsPDF(filteredGuests)}
            className="px-3 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold rounded-2xl text-xs flex items-center gap-1.5 transition"
          >
            <Download className="w-4 h-4 text-rose-500" />
            <span>PDF</span>
          </button>
          <button
            onClick={() => exportGuestsExcel(filteredGuests)}
            className="px-3 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold rounded-2xl text-xs flex items-center gap-1.5 transition"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-500" />
            <span>Excel</span>
          </button>
          <button
            onClick={onOpenNewGuestModal}
            className="px-4 py-2 bg-gradient-to-r from-amber-500 to-amber-600 text-white font-semibold rounded-2xl shadow-md hover:from-amber-600 hover:to-amber-700 text-xs flex items-center gap-1.5 transition"
          >
            <Plus className="w-4 h-4" />
            <span>Nuevo Huésped</span>
          </button>
        </div>
      </div>

      {/* Instant Search Bar */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Escribe el nombre del huésped, pasaporte, teléfono o nacionalidad..."
            className="w-full pl-9 pr-4 py-2.5 text-xs sm:text-sm bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
        </div>
      </div>

      {/* Guest Directory Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredGuests.map((guest) => (
          <div
            key={guest.id}
            onClick={() => setSelectedGuest(guest)}
            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm hover:border-amber-500/50 hover:shadow-md cursor-pointer transition flex flex-col justify-between"
          >
            <div>
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-amber-500 to-yellow-400 text-white font-black text-base flex items-center justify-center shadow-sm">
                    {guest.name[0]}
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                      {guest.name} {guest.surname}
                    </h3>
                    <span className="text-xs text-slate-500 flex items-center gap-1">
                      <Globe className="w-3 h-3 text-slate-400" />
                      {guest.nationality}
                    </span>
                  </div>
                </div>

                {guest.totalStays > 1 && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300">
                    Frecuente ({guest.totalStays}x)
                  </span>
                )}
              </div>

              <div className="mt-4 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Pasaporte / Doc:</span>
                  <span className="font-mono font-bold">{guest.passport}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Teléfono / WA:</span>
                  <span className="font-semibold">{guest.phone}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Email:</span>
                  <span className="truncate max-w-[160px]">{guest.email}</span>
                </div>
              </div>

              {guest.notes && (
                <p className="mt-3 text-[11px] text-slate-500 italic bg-slate-50 dark:bg-slate-800 p-2 rounded-xl">
                  &quot;{guest.notes}&quot;
                </p>
              )}
            </div>

            <div className="pt-3 mt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px]">
              <button
                onClick={(e) => handleOpenWhatsApp(guest, e)}
                className="px-2.5 py-1 bg-emerald-100 hover:bg-emerald-200 dark:bg-emerald-950 dark:hover:bg-emerald-900 text-emerald-800 dark:text-emerald-200 font-bold rounded-lg transition flex items-center gap-1"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Enviar WhatsApp</span>
              </button>

              <span className="text-amber-600 dark:text-amber-400 font-semibold flex items-center gap-1">
                <span>Ver Ficha</span>
                <span>→</span>
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Guest Detail Modal */}
      <AnimatePresence>
        {selectedGuest && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-2xl overflow-hidden max-h-[90vh] flex flex-col"
            >
              {/* Header */}
              <div className="p-5 bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-amber-500 text-white font-black text-lg flex items-center justify-center">
                    {selectedGuest.name[0]}
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                      {selectedGuest.name} {selectedGuest.surname}
                    </h3>
                    <p className="text-xs text-slate-500">Pasaporte: {selectedGuest.passport} • {selectedGuest.nationality}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleOpenWhatsApp(selectedGuest)}
                    className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl transition flex items-center gap-1.5 shadow-sm"
                  >
                    <MessageSquare className="w-4 h-4" />
                    <span>Enviar WhatsApp</span>
                  </button>

                  <button
                    onClick={() => setGuestToEdit(selectedGuest)}
                    className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl transition flex items-center gap-1.5 shadow-sm"
                  >
                    <Edit className="w-4 h-4" />
                    <span>Editar</span>
                  </button>

                  <button
                    onClick={() => handleDeleteGuest(selectedGuest)}
                    className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl transition flex items-center gap-1.5 shadow-sm"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>Eliminar</span>
                  </button>

                  <button
                    onClick={() => setSelectedGuest(null)}
                    className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-white"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {deleteError && (
                <div className="mx-6 mt-4 p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 rounded-xl text-xs font-semibold">
                  {deleteError}
                </div>
              )}

              {/* Body */}
              <div className="p-6 overflow-y-auto space-y-6 text-xs">
                {/* Contact Data Card */}
                <div className="grid grid-cols-2 gap-3 p-4 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-100 dark:border-slate-700">
                  <div>
                    <span className="text-slate-400 block">Teléfono / WA:</span>
                    <span className="font-bold text-slate-900 dark:text-white">{selectedGuest.phone}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Email:</span>
                    <span className="font-bold text-slate-900 dark:text-white truncate block">{selectedGuest.email}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Fecha Nacimiento:</span>
                    <span className="font-semibold text-slate-900 dark:text-white">{selectedGuest.dob || 'No registrada'}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Estadías en Saveva:</span>
                    <span className="font-black text-amber-600 dark:text-amber-400">{selectedGuest.totalStays} vez(ces)</span>
                  </div>
                </div>

                {/* Real Independent Document Management for Guest (Pasaporte, Cédula, Contratos) */}
                <div className="border border-slate-200 dark:border-slate-800 rounded-2xl p-4 bg-white dark:bg-slate-900">
                  <h4 className="font-bold text-slate-900 dark:text-white mb-3 flex items-center gap-1.5 text-xs">
                    <FolderOpen className="w-4 h-4 text-amber-500" />
                    <span>Documentos & Fotografía de Cédula / Pasaporte</span>
                  </h4>
                  <FileManager
                    entityType="huesped"
                    entityId={selectedGuest.id}
                    entityName={`${selectedGuest.name} ${selectedGuest.surname}`}
                    allowedCategories={['cedula_pasaporte', 'contrato', 'documento_pdf']}
                  />
                </div>

                {/* Booking History in Hostal Saveva */}
                <div>
                  <h4 className="font-bold text-slate-900 dark:text-white mb-2 flex items-center gap-1.5">
                    <History className="w-4 h-4 text-amber-500" />
                    <span>Historial de Reservas en Hostal Saveva</span>
                  </h4>

                  {reservations.filter((r) => r.guestId === selectedGuest.id).length === 0 ? (
                    <p className="text-slate-400 italic">No hay historial de reservas previas registradas.</p>
                  ) : (
                    <div className="space-y-2">
                      {reservations
                        .filter((r) => r.guestId === selectedGuest.id)
                        .map((res) => (
                          <div
                            key={res.id}
                            className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-100 dark:border-slate-700 flex items-center justify-between"
                          >
                            <div>
                              <span className="font-bold text-slate-900 dark:text-white block">
                                Reserva {res.code} (Hab. {res.roomId.replace('room-', '')})
                              </span>
                              <span className="text-[11px] text-slate-500">
                                {res.checkIn} al {res.checkOut} ({res.nights} noches)
                              </span>
                            </div>
                            <div className="text-right">
                              <span className="font-bold text-emerald-600 dark:text-emerald-400 block">
                                ${res.totalAmount.toLocaleString('es-CO')}
                              </span>
                              <span className="text-[10px] uppercase font-bold text-slate-400">
                                {res.status}
                              </span>
                            </div>
                          </div>
                        ))}
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* WhatsApp Modal Component */}
      <WhatsAppModal
        isOpen={isWhatsAppOpen}
        onClose={() => setIsWhatsAppOpen(false)}
        guest={whatsAppGuest}
        reservation={
          whatsAppGuest
            ? reservations.find((r) => r.guestId === whatsAppGuest.id)
            : null
        }
        casa={
          whatsAppGuest
            ? rooms.find(
                (rm) => rm.id === reservations.find((r) => r.guestId === whatsAppGuest.id)?.roomId
              )?.casa
            : null
        }
      />

      <NewGuestModal
        isOpen={!!guestToEdit}
        onClose={() => setGuestToEdit(null)}
        guestToEdit={guestToEdit}
      />
    </div>
  );
};

