'use client';

import React, { useState } from 'react';
import { usePms } from '@/context/PmsContext';
import { Room, RoomState, House } from '@/types/pms';
import { getTranslation } from '@/lib/i18n';
import {
  BedDouble,
  User,
  Clock,
  Sparkles,
  Wrench,
  Bug,
  Phone,
  CheckCircle2,
  XCircle,
  Building2,
  Calendar,
  DollarSign,
  ArrowRightLeft,
  X,
  Plus,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface VisualMapViewProps {
  onOpenCheckIn?: (resId: string) => void;
  onOpenCheckOut?: (resId: string) => void;
  onOpenWhatsApp?: (resId: string) => void;
  onOpenNewBookingWithRoom?: (roomId: string) => void;
}

export const VisualMapView: React.FC<VisualMapViewProps> = ({
  onOpenCheckIn,
  onOpenCheckOut,
  onOpenWhatsApp,
  onOpenNewBookingWithRoom,
}) => {
  const { rooms, reservations, updateRoomStatus, updateRoom, updateCleaningStatus, cleaningTasks, language } = usePms();
  const [selectedHouse, setSelectedHouse] = useState<'ALL' | House>('ALL');
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);

  // Status Color Mapping Helper
  const getStatusStyle = (status: RoomState) => {
    switch (status) {
      case 'disponible':
        return {
          bg: 'bg-emerald-50 dark:bg-emerald-950/40',
          border: 'border-emerald-300 dark:border-emerald-800',
          badge: 'bg-emerald-500 text-white',
          text: 'text-emerald-700 dark:text-emerald-300',
          label: 'Disponible',
        };
      case 'ocupada':
        return {
          bg: 'bg-rose-50 dark:bg-rose-950/40',
          border: 'border-rose-300 dark:border-rose-800',
          badge: 'bg-rose-500 text-white',
          text: 'text-rose-700 dark:text-rose-300',
          label: 'Ocupada',
        };
      case 'reservada':
        return {
          bg: 'bg-purple-50 dark:bg-purple-950/40',
          border: 'border-purple-300 dark:border-purple-800',
          badge: 'bg-purple-600 text-white',
          text: 'text-purple-700 dark:text-purple-300',
          label: 'Reservada',
        };
      case 'checkin_hoy':
        return {
          bg: 'bg-amber-50 dark:bg-amber-950/40',
          border: 'border-amber-300 dark:border-amber-800',
          badge: 'bg-amber-500 text-white',
          text: 'text-amber-700 dark:text-amber-300',
          label: 'Check-in Hoy',
        };
      case 'checkout_hoy':
        return {
          bg: 'bg-blue-50 dark:bg-blue-950/40',
          border: 'border-blue-300 dark:border-blue-800',
          badge: 'bg-blue-600 text-white',
          text: 'text-blue-700 dark:text-blue-300',
          label: 'Check-out Hoy',
        };
      case 'pendiente_limpieza':
      case 'limpia':
        return {
          bg: 'bg-cyan-50 dark:bg-cyan-950/40',
          border: 'border-cyan-300 dark:border-cyan-800',
          badge: 'bg-cyan-500 text-white',
          text: 'text-cyan-700 dark:text-cyan-300',
          label: status === 'limpia' ? 'Limpia' : 'Limpieza',
        };
      case 'fumigacion':
        return {
          bg: 'bg-orange-50 dark:bg-orange-950/40',
          border: 'border-orange-300 dark:border-orange-800',
          badge: 'bg-orange-500 text-white',
          text: 'text-orange-700 dark:text-orange-300',
          label: 'Fumigación',
        };
      case 'mantenimiento':
      case 'fuera_de_servicio':
        return {
          bg: 'bg-slate-100 dark:bg-slate-800/60',
          border: 'border-slate-300 dark:border-slate-700',
          badge: 'bg-slate-600 text-white',
          text: 'text-slate-700 dark:text-slate-300',
          label: status === 'mantenimiento' ? 'Mantenimiento' : 'Fuera Servicio',
        };
      case 'uso_interno':
        return {
          bg: 'bg-violet-50 dark:bg-violet-950/40',
          border: 'border-violet-300 dark:border-violet-800',
          badge: 'bg-violet-600 text-white',
          text: 'text-violet-700 dark:text-violet-300',
          label: 'Uso Interno',
        };
      default:
        return {
          bg: 'bg-slate-50 dark:bg-slate-800',
          border: 'border-slate-200 dark:border-slate-700',
          badge: 'bg-slate-500 text-white',
          text: 'text-slate-700',
          label: status,
        };
    }
  };

  const filteredRooms = rooms.filter((r) => {
    if (selectedHouse === 'ALL') return true;
    return r.casa === selectedHouse;
  });

  const casaBlancaRooms = filteredRooms.filter((r) => r.casa === 'CASA_BLANCA');
  const casaAmarillaRooms = filteredRooms.filter((r) => r.casa === 'CASA_AMARILLA');

  const renderRoomGrid = (roomList: Room[], houseName: string) => (
    <div className="space-y-4">
      <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2">
        <h2 className="font-bold text-lg text-slate-900 dark:text-white flex items-center gap-2">
          <Building2 className={`w-5 h-5 ${houseName === 'CASA BLANCA' ? 'text-blue-500' : 'text-yellow-500'}`} />
          <span>{houseName}</span>
          <span className="text-xs font-normal text-slate-500">({roomList.length} habitaciones)</span>
        </h2>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {roomList.map((room) => {
          const style = getStatusStyle(room.status);

          // Reservas activas en esta habitación ahora mismo (puede haber más
          // de una en habitaciones compartidas).
          const activeReservations = reservations.filter(
            (r) => r.roomId === room.id && (r.status === 'ocupada' || r.status === 'confirmada')
          );
          const activeRes = activeReservations[0];
          const occupiedGuests = activeReservations.reduce((sum, r) => sum + r.guestsCount, 0);
          const freeSpots = Math.max(0, room.capacity - occupiedGuests);

          return (
            <motion.div
              key={room.id}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => setSelectedRoom(room)}
              className={`p-4 rounded-2xl border-2 ${style.bg} ${style.border} shadow-sm hover:shadow-md cursor-pointer transition flex flex-col justify-between min-h-[160px] relative overflow-hidden`}
            >
              {/* Header: Room Number & Badge */}
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-xl font-black text-slate-900 dark:text-white">
                    Hab. {room.number}
                  </span>
                  <span className="text-xs text-slate-500 block">{room.type}</span>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${style.badge}`}>
                    {style.label}
                  </span>
                  {!room.bookable && (
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-slate-500 text-white">
                      Uso Interno
                    </span>
                  )}
                </div>
              </div>

              {/* Guest & Detail Info */}
              <div className="my-3">
                {activeRes ? (
                  <div className="space-y-1">
                    {activeReservations.map((r) => (
                      <div key={r.id} className="flex items-center gap-1.5 font-bold text-xs text-slate-900 dark:text-white truncate">
                        <User className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                        <span className="truncate">{r.guestName}</span>
                        {r.pendingAmount > 0 && (
                          <span className="text-[9px] font-bold text-rose-600 bg-rose-100 dark:bg-rose-950 px-1 py-0.5 rounded shrink-0">
                            Debe ${r.pendingAmount.toLocaleString('es-CO')}
                          </span>
                        )}
                      </div>
                    ))}
                    <div className="flex items-center gap-2 text-[11px] text-slate-500">
                      <span>In: {activeRes.checkIn.slice(5)}</span>
                      <span>Out: {activeRes.checkOut.slice(5)}</span>
                    </div>
                    {freeSpots > 0 && (
                      <span className="inline-block text-[10px] font-bold text-emerald-700 bg-emerald-100 dark:bg-emerald-950 dark:text-emerald-300 px-1.5 py-0.5 rounded">
                        {freeSpots} cupo(s) libres aún
                      </span>
                    )}
                  </div>
                ) : !room.bookable ? (
                  <div className="text-xs text-slate-500 italic">
                    No disponible para reservas — uso interno.
                  </div>
                ) : (
                  <div className="text-xs text-slate-500 italic">
                    Capacidad: {room.capacity} pers. •{' '}
                    {room.pricePerNight != null
                      ? `$${room.pricePerNight.toLocaleString('es-CO')}/persona/noche`
                      : 'precio sin configurar'}
                  </div>
                )}
              </div>

              {/* Bottom bar */}
              <div className="pt-2 border-t border-slate-200/50 dark:border-slate-700/50 flex items-center justify-between text-[11px] text-slate-500">
                <span className="flex items-center gap-1.5">
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      room.casa === 'CASA_BLANCA' ? 'bg-blue-500' : 'bg-yellow-500'
                    }`}
                  />
                  {room.casa === 'CASA_BLANCA' ? 'Casa Blanca' : 'Casa Amarilla'}
                </span>
                <span className="font-semibold hover:underline">Ver ficha →</span>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );

  // Active reservation for modal
  const selectedRoomActiveRes = selectedRoom
    ? reservations.find((r) => r.roomId === selectedRoom.id && (r.status === 'ocupada' || r.status === 'confirmada'))
    : null;

  return (
    <div className="space-y-6 pb-12">
      {/* Header & House Filter */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-4 sm:p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
            {getTranslation(language, 'navVisualMap')}
          </h1>
          <p className="text-xs text-slate-500">
            Representación gráfica en tiempo real de las habitaciones del hostal.
          </p>
        </div>

        {/* House filter toggle */}
        <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-2xl">
          <button
            onClick={() => setSelectedHouse('ALL')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
              selectedHouse === 'ALL'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {getTranslation(language, 'allHouses')} ({rooms.length})
          </button>
          <button
            onClick={() => setSelectedHouse('CASA_BLANCA')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
              selectedHouse === 'CASA_BLANCA'
                ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-sm'
                : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-blue-500" />
            Casa Blanca ({rooms.filter((r) => r.casa === 'CASA_BLANCA').length})
          </button>
          <button
            onClick={() => setSelectedHouse('CASA_AMARILLA')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
              selectedHouse === 'CASA_AMARILLA'
                ? 'bg-white dark:bg-slate-700 text-yellow-600 dark:text-yellow-400 shadow-sm'
                : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-yellow-500" />
            Casa Amarilla ({rooms.filter((r) => r.casa === 'CASA_AMARILLA').length})
          </button>
        </div>
      </div>

      {/* State Legend Bar */}
      <div className="flex flex-wrap items-center gap-2 text-xs bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
        <span className="font-semibold text-slate-500 mr-2">Leyenda de Estados:</span>
        <span className="px-2.5 py-1 rounded-full bg-emerald-500 text-white font-semibold text-[11px]">
          Verde = Disponible
        </span>
        <span className="px-2.5 py-1 rounded-full bg-rose-500 text-white font-semibold text-[11px]">
          Rojo = Ocupada
        </span>
        <span className="px-2.5 py-1 rounded-full bg-purple-600 text-white font-semibold text-[11px]">
          Morado = Reservada
        </span>
        <span className="px-2.5 py-1 rounded-full bg-amber-500 text-white font-semibold text-[11px]">
          Amarillo = Check-in hoy
        </span>
        <span className="px-2.5 py-1 rounded-full bg-blue-600 text-white font-semibold text-[11px]">
          Azul = Check-out hoy
        </span>
        <span className="px-2.5 py-1 rounded-full bg-cyan-500 text-white font-semibold text-[11px]">
          Celeste = Limpieza
        </span>
        <span className="px-2.5 py-1 rounded-full bg-orange-500 text-white font-semibold text-[11px]">
          Naranja = Fumigación
        </span>
        <span className="px-2.5 py-1 rounded-full bg-slate-600 text-white font-semibold text-[11px]">
          Gris = Mantenimiento
        </span>
      </div>

      {/* House Sections */}
      {selectedHouse === 'ALL' || selectedHouse === 'CASA_BLANCA' ? renderRoomGrid(casaBlancaRooms, 'CASA BLANCA') : null}

      {selectedHouse === 'ALL' || selectedHouse === 'CASA_AMARILLA' ? renderRoomGrid(casaAmarillaRooms, 'CASA AMARILLA') : null}

      {/* Room Quick Action Modal */}
      <AnimatePresence>
        {selectedRoom && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-lg overflow-hidden"
            >
              {/* Modal Header */}
              <div className="p-5 bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
                <div>
                  <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                    Habitación {selectedRoom.number}
                  </h3>
                  <p className="text-xs text-slate-500 flex items-center gap-1.5">
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        selectedRoom.casa === 'CASA_BLANCA' ? 'bg-blue-500' : 'bg-yellow-500'
                      }`}
                    />
                    {selectedRoom.casa === 'CASA_BLANCA' ? 'Casa Blanca' : 'Casa Amarilla'} • {selectedRoom.type}
                  </p>
                </div>
                <button
                  onClick={() => setSelectedRoom(null)}
                  className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-700 transition"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Modal Content */}
              <div className="p-6 space-y-5">
                {/* Room Info */}
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-700/50">
                    <span className="text-slate-400 block">Capacidad:</span>
                    <span className="font-bold text-slate-900 dark:text-white">{selectedRoom.capacity} Personas</span>
                  </div>
                  <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-700/50">
                    <span className="text-slate-400 block">Precio / Noche:</span>
                    <span className="font-bold text-slate-900 dark:text-white">
                      {selectedRoom.pricePerNight != null
                        ? `$${selectedRoom.pricePerNight.toLocaleString('es-CO')}`
                        : 'Sin configurar'}
                    </span>
                  </div>
                </div>

                {/* Features */}
                <div>
                  <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block mb-1">
                    Comodidades:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedRoom.features.map((f, idx) => (
                      <span
                        key={idx}
                        className="text-[11px] px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                      >
                        {f}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Internal-use banner (Habitación 6) */}
                {!selectedRoom.bookable && (
                  <div className="p-4 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs text-slate-600 dark:text-slate-300">
                    Esta habitación es de uso interno y no está disponible para reservas de huéspedes.
                  </div>
                )}

                {/* Active Guest Banner if occupied */}
                {selectedRoomActiveRes ? (
                  <div className="p-4 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-2xl space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-sm text-slate-900 dark:text-white">
                        Huésped: {selectedRoomActiveRes.guestName}
                      </span>
                      <span className="text-[10px] uppercase font-bold px-2 py-0.5 bg-amber-500 text-white rounded-md">
                        {selectedRoomActiveRes.status}
                      </span>
                    </div>
                    <div className="text-xs text-slate-600 dark:text-slate-300 space-y-0.5">
                      <p>Check-In: {selectedRoomActiveRes.checkIn}</p>
                      <p>Check-Out: {selectedRoomActiveRes.checkOut} ({selectedRoomActiveRes.nights} noches)</p>
                      <p>Total: ${selectedRoomActiveRes.totalAmount.toLocaleString('es-CO')} | Pendiente: ${selectedRoomActiveRes.pendingAmount.toLocaleString('es-CO')}</p>
                    </div>
                  </div>
                ) : selectedRoom.bookable ? (
                  <div className="p-4 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-2xl text-xs text-emerald-800 dark:text-emerald-200">
                    Habitación libre. Lista para recibir una nueva reserva.
                  </div>
                ) : null}

                {/* Action Buttons Grid */}
                <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <span className="text-xs font-semibold text-slate-400 block">Acciones Rápidas:</span>

                  <div className="grid grid-cols-2 gap-2">
                    {/* Check-In Action */}
                    {selectedRoomActiveRes && (selectedRoom.status === 'checkin_hoy' || selectedRoom.status === 'reservada') && (
                      <button
                        onClick={() => {
                          if (onOpenCheckIn) onOpenCheckIn(selectedRoomActiveRes.id);
                          setSelectedRoom(null);
                        }}
                        className="py-2.5 px-3 bg-amber-500 hover:bg-amber-600 text-white font-semibold text-xs rounded-xl transition flex items-center justify-center gap-1.5"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Hacer Check-In</span>
                      </button>
                    )}

                    {/* Check-Out Action */}
                    {selectedRoomActiveRes && selectedRoom.status === 'ocupada' && (
                      <button
                        onClick={() => {
                          if (onOpenCheckOut) onOpenCheckOut(selectedRoomActiveRes.id);
                          setSelectedRoom(null);
                        }}
                        className="py-2.5 px-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs rounded-xl transition flex items-center justify-center gap-1.5"
                      >
                        <Clock className="w-4 h-4" />
                        <span>Hacer Check-Out</span>
                      </button>
                    )}

                    {/* Send WhatsApp */}
                    {selectedRoomActiveRes && (
                      <button
                        onClick={() => {
                          if (onOpenWhatsApp) onOpenWhatsApp(selectedRoomActiveRes.id);
                          setSelectedRoom(null);
                        }}
                        className="py-2.5 px-3 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs rounded-xl transition flex items-center justify-center gap-1.5"
                      >
                        <Phone className="w-4 h-4" />
                        <span>Enviar WhatsApp</span>
                      </button>
                    )}

                    {/* Create New Booking for this room */}
                    {!selectedRoomActiveRes && selectedRoom.bookable && (
                      <button
                        onClick={() => {
                          if (onOpenNewBookingWithRoom) onOpenNewBookingWithRoom(selectedRoom.id);
                          setSelectedRoom(null);
                        }}
                        className="py-2.5 px-3 bg-amber-500 hover:bg-amber-600 text-white font-semibold text-xs rounded-xl transition flex items-center justify-center gap-1.5 col-span-2"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Crear Reserva en esta Habitación</span>
                      </button>
                    )}
                  </div>

                  {/* Cleaning state toggles */}
                  <div className="pt-2 flex flex-wrap gap-1.5">
                    <span className="text-[11px] text-slate-400 w-full">Cambiar estado directo:</span>
                    <button
                      onClick={() => {
                        updateRoomStatus(selectedRoom.id, 'disponible');
                        setSelectedRoom(null);
                      }}
                      className="px-2.5 py-1 bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200 text-[11px] font-semibold rounded-lg"
                    >
                      Disponible
                    </button>
                    <button
                      onClick={() => {
                        updateRoomStatus(selectedRoom.id, 'pendiente_limpieza');
                        setSelectedRoom(null);
                      }}
                      className="px-2.5 py-1 bg-cyan-100 text-cyan-800 dark:bg-cyan-950 dark:text-cyan-200 text-[11px] font-semibold rounded-lg"
                    >
                      Limpieza
                    </button>
                    <button
                      onClick={() => {
                        updateRoomStatus(selectedRoom.id, 'fumigacion');
                        setSelectedRoom(null);
                      }}
                      className="px-2.5 py-1 bg-orange-100 text-orange-800 dark:bg-orange-950 dark:text-orange-200 text-[11px] font-semibold rounded-lg"
                    >
                      Fumigación
                    </button>
                    <button
                      onClick={() => {
                        updateRoomStatus(selectedRoom.id, 'mantenimiento');
                        setSelectedRoom(null);
                      }}
                      className="px-2.5 py-1 bg-slate-200 text-slate-800 dark:bg-slate-700 dark:text-slate-200 text-[11px] font-semibold rounded-lg"
                    >
                      Mantenimiento
                    </button>
                    {selectedRoom.bookable ? (
                      <button
                        onClick={() => {
                          if (
                            !confirm(
                              `¿Pasar la Habitación ${selectedRoom.number} a Uso Interno? No aparecerá disponible para reservas de huéspedes hasta que la reactives.`
                            )
                          )
                            return;
                          updateRoom({ ...selectedRoom, bookable: false, status: 'uso_interno' });
                          setSelectedRoom(null);
                        }}
                        className="px-2.5 py-1 bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-200 text-[11px] font-semibold rounded-lg"
                      >
                        Activar Uso Interno
                      </button>
                    ) : (
                      <button
                        onClick={() => {
                          updateRoom({ ...selectedRoom, bookable: true, status: 'disponible' });
                          setSelectedRoom(null);
                        }}
                        className="px-2.5 py-1 bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200 text-[11px] font-semibold rounded-lg"
                      >
                        Reactivar para Huéspedes
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
