'use client';

import React, { useState } from 'react';
import { usePms } from '@/context/PmsContext';
import { Room, House, RoomType, RoomState } from '@/types/pms';
import { getTranslation } from '@/lib/i18n';
import {
  BedDouble,
  Plus,
  Edit,
  Trash2,
  Building2,
  DollarSign,
  Users,
  Search,
  CheckCircle2,
  X,
  ShieldAlert,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export const RoomsView: React.FC = () => {
  const { rooms, addRoom, updateRoom, deleteRoom, currentRole, language } = usePms();
  const [houseFilter, setHouseFilter] = useState<'ALL' | House>('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [editingRoom, setEditingRoom] = useState<Room | null>(null);
  const [isAddingModalOpen, setIsAddingModalOpen] = useState(false);
  const [roomToDelete, setRoomToDelete] = useState<Room | null>(null);

  // New room form state
  const [newNumber, setNewNumber] = useState('');
  const [newCasa, setNewCasa] = useState<House>('CASA_BLANCA');
  const [newType, setNewType] = useState<RoomType>('Matrimonial');
  const [newCapacity, setNewCapacity] = useState(2);
  const [newPrice, setNewPrice] = useState(45000);
  const [newNotes, setNewNotes] = useState('');

  const filteredRooms = rooms.filter((r) => {
    const matchesHouse = houseFilter === 'ALL' || r.casa === houseFilter;
    const matchesSearch =
      r.number.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.type.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesHouse && matchesSearch;
  });

  const handleSaveNewRoom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNumber.trim()) return;

    addRoom({
      number: newNumber,
      casa: newCasa,
      type: newType,
      capacity: newCapacity,
      pricePerNight: newPrice,
      status: 'disponible',
      notes: newNotes,
      features: ['Wi-Fi', 'Baño Privado'],
      bookable: true,
      // Las habitaciones agregadas manualmente nunca son "fijas": el inventario
      // fijo del hostal (1–18, 20–23) se precarga en lib/pms-initial-data.ts.
      fixed: false,
    });

    setIsAddingModalOpen(false);
    setNewNumber('');
    setNewNotes('');
  };

  const handleSaveEditRoom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRoom) return;

    updateRoom(editingRoom);
    setEditingRoom(null);
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-4 sm:p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <BedDouble className="w-6 h-6 text-amber-500" />
            <span>Inventario de Habitaciones ({rooms.length})</span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Administra precios, capacidad y equipamiento de Casa Blanca y Casa Amarilla.
          </p>
        </div>

        {currentRole === 'admin' && (
          <button
            onClick={() => setIsAddingModalOpen(true)}
            className="px-4 py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 text-white font-semibold rounded-2xl shadow-md hover:from-amber-600 hover:to-amber-700 active:scale-95 transition text-xs flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            <span>Agregar Habitación</span>
          </button>
        )}
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row gap-3 items-center justify-between bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar por número o tipo..."
            className="w-full pl-9 pr-4 py-2 text-xs bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
        </div>

        <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl text-xs">
          <button
            onClick={() => setHouseFilter('ALL')}
            className={`px-3 py-1.5 rounded-lg font-semibold transition ${
              houseFilter === 'ALL'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-500'
            }`}
          >
            Todas ({rooms.length})
          </button>
          <button
            onClick={() => setHouseFilter('CASA_BLANCA')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition ${
              houseFilter === 'CASA_BLANCA'
                ? 'bg-white dark:bg-slate-700 text-blue-600 shadow-sm'
                : 'text-slate-500'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-blue-500" />
            Casa Blanca ({rooms.filter((r) => r.casa === 'CASA_BLANCA').length})
          </button>
          <button
            onClick={() => setHouseFilter('CASA_AMARILLA')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition ${
              houseFilter === 'CASA_AMARILLA'
                ? 'bg-white dark:bg-slate-700 text-yellow-600 shadow-sm'
                : 'text-slate-500'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-yellow-500" />
            Casa Amarilla ({rooms.filter((r) => r.casa === 'CASA_AMARILLA').length})
          </button>
        </div>
      </div>

      {/* Rooms Table / Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredRooms.map((room) => (
          <div
            key={room.id}
            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm p-5 flex flex-col justify-between hover:border-amber-500/50 transition"
          >
            <div>
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-lg font-black text-slate-900 dark:text-white">
                    Hab. {room.number}
                  </span>
                  <span className="text-xs text-slate-500 block">{room.type}</span>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <span
                    className={`flex items-center gap-1.5 text-[10px] font-bold px-2.5 py-1 rounded-full uppercase ${
                      room.casa === 'CASA_BLANCA'
                        ? 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-200'
                        : 'bg-yellow-100 text-yellow-800 dark:bg-yellow-950 dark:text-yellow-200'
                    }`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full ${
                        room.casa === 'CASA_BLANCA' ? 'bg-blue-500' : 'bg-yellow-500'
                      }`}
                    />
                    {room.casa === 'CASA_BLANCA' ? 'Casa Blanca' : 'Casa Amarilla'}
                  </span>
                  {!room.bookable && (
                    <span className="text-[10px] font-bold px-2.5 py-1 rounded-full uppercase bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                      Uso Interno
                    </span>
                  )}
                </div>
              </div>

              <div className="my-3 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-amber-500" />
                  <span>Capacidad: {room.capacity} persona(s)</span>
                </div>
                <div className="flex items-center gap-2">
                  <DollarSign className="w-4 h-4 text-emerald-500" />
                  {room.pricePerNight != null ? (
                    <span className="font-bold text-emerald-600 dark:text-emerald-400">
                      ${room.pricePerNight.toLocaleString('es-CO')} / persona / noche
                    </span>
                  ) : (
                    <span className="font-semibold text-amber-600 dark:text-amber-400">
                      Precio sin configurar
                    </span>
                  )}
                </div>
                {room.notes && <p className="text-[11px] text-slate-500 italic mt-1">{room.notes}</p>}
              </div>

              <div className="flex flex-wrap gap-1 mt-2">
                {room.features.map((f, i) => (
                  <span
                    key={i}
                    className="text-[10px] px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                  >
                    {f}
                  </span>
                ))}
              </div>
            </div>

            {currentRole === 'admin' && (
              <div className="pt-4 mt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2">
                <button
                  onClick={() => setEditingRoom(room)}
                  className="p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition text-xs flex items-center gap-1 font-semibold"
                >
                  <Edit className="w-3.5 h-3.5" />
                  <span>Editar</span>
                </button>
                {room.fixed ? (
                  <span
                    title="Habitación fija de la distribución real del hostal: no puede eliminarse"
                    className="p-2 text-slate-300 dark:text-slate-700 rounded-xl text-xs flex items-center gap-1 font-semibold cursor-not-allowed"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Eliminar</span>
                  </span>
                ) : (
                  <button
                    onClick={() => setRoomToDelete(room)}
                    className="p-2 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950 rounded-xl transition text-xs flex items-center gap-1 font-semibold"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Eliminar</span>
                  </button>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Modal: Edit Room */}
      <AnimatePresence>
        {editingRoom && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-md p-6"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  Editar Habitación {editingRoom.number}
                </h3>
                <button onClick={() => setEditingRoom(null)} className="text-slate-400 hover:text-slate-600">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSaveEditRoom} className="space-y-4 text-xs">
                <div>
                  <label className="font-semibold block mb-1">Precio por Persona/Noche ($)</label>
                  <input
                    type="number"
                    placeholder="Sin configurar"
                    value={editingRoom.pricePerNight ?? ''}
                    onChange={(e) =>
                      setEditingRoom({
                        ...editingRoom,
                        pricePerNight: e.target.value === '' ? null : Number(e.target.value),
                      })
                    }
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-bold"
                  />
                </div>

                <div>
                  <label className="font-semibold block mb-1">Capacidad (Personas)</label>
                  {editingRoom.fixed ? (
                    <div className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/60 text-sm font-bold text-slate-500 dark:text-slate-400">
                      {editingRoom.capacity} persona(s) — información física fija, no editable
                    </div>
                  ) : (
                    <input
                      type="number"
                      value={editingRoom.capacity}
                      onChange={(e) => setEditingRoom({ ...editingRoom, capacity: Number(e.target.value) })}
                      className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-bold"
                    />
                  )}
                </div>

                <div>
                  <label className="font-semibold block mb-1">Observaciones</label>
                  <textarea
                    rows={3}
                    value={editingRoom.notes}
                    onChange={(e) => setEditingRoom({ ...editingRoom, notes: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                  />
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    type="submit"
                    className="flex-1 py-2.5 bg-amber-500 hover:bg-amber-600 text-white font-semibold rounded-xl"
                  >
                    Guardar Cambios
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingRoom(null)}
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

      {/* Modal: Add Room */}
      <AnimatePresence>
        {isAddingModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-md p-6"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  Crear Nueva Habitación
                </h3>
                <button onClick={() => setIsAddingModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSaveNewRoom} className="space-y-4 text-xs">
                <div>
                  <label className="font-semibold block mb-1">Número de Habitación</label>
                  <input
                    type="text"
                    required
                    value={newNumber}
                    onChange={(e) => setNewNumber(e.target.value)}
                    placeholder="Ej. 24"
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-bold"
                  />
                </div>

                <div>
                  <label className="font-semibold block mb-1">Casa</label>
                  <select
                    value={newCasa}
                    onChange={(e) => setNewCasa(e.target.value as House)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold"
                  >
                    <option value="CASA_BLANCA">Casa Blanca</option>
                    <option value="CASA_AMARILLA">Casa Amarilla</option>
                  </select>
                </div>

                <div>
                  <label className="font-semibold block mb-1">Tipo de Habitación</label>
                  <select
                    value={newType}
                    onChange={(e) => setNewType(e.target.value as RoomType)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold"
                  >
                    <option value="Sencilla">Sencilla</option>
                    <option value="Matrimonial">Matrimonial</option>
                    <option value="Camarote">Camarote</option>
                    <option value="Sencilla + Sofá Cama">Sencilla + Sofá Cama</option>
                    <option value="Semi Matrimonial + Sofá Cama">Semi Matrimonial + Sofá Cama</option>
                    <option value="Matrimonial + Sofá">Matrimonial + Sofá</option>
                    <option value="Apartaestudio">Apartaestudio</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-semibold block mb-1">Capacidad</label>
                    <input
                      type="number"
                      value={newCapacity}
                      onChange={(e) => setNewCapacity(Number(e.target.value))}
                      className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-bold"
                    />
                  </div>
                  <div>
                    <label className="font-semibold block mb-1">Precio por Persona/Noche ($)</label>
                    <input
                      type="number"
                      value={newPrice}
                      onChange={(e) => setNewPrice(Number(e.target.value))}
                      className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-bold"
                    />
                  </div>
                </div>

                <div>
                  <label className="font-semibold block mb-1">Observaciones</label>
                  <textarea
                    rows={2}
                    value={newNotes}
                    onChange={(e) => setNewNotes(e.target.value)}
                    placeholder="Detalles sobre equipamiento o vista..."
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                  />
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    type="submit"
                    className="flex-1 py-2.5 bg-amber-500 hover:bg-amber-600 text-white font-semibold rounded-xl"
                  >
                    Crear Habitación
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsAddingModalOpen(false)}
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

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {roomToDelete && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-sm p-6 text-center"
            >
              <div className="w-12 h-12 bg-rose-100 text-rose-600 rounded-2xl flex items-center justify-center mx-auto mb-3">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-lg text-slate-900 dark:text-white">¿Eliminar Habitación?</h3>
              <p className="text-xs text-slate-500 mt-1 mb-4">
                ¿Estás seguro de eliminar la Habitación {roomToDelete.number}? Esta acción no se puede deshacer.
              </p>

              <div className="flex gap-2">
                <button
                  onClick={() => {
                    deleteRoom(roomToDelete.id);
                    setRoomToDelete(null);
                  }}
                  className="flex-1 py-2 bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs rounded-xl"
                >
                  Eliminar Definitivamente
                </button>
                <button
                  onClick={() => setRoomToDelete(null)}
                  className="py-2 px-4 bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-xs rounded-xl"
                >
                  Cancelar
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
