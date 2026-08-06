'use client';

import React, { useState } from 'react';
import { usePms } from '@/context/PmsContext';
import { X, UserPlus, Globe, Phone, Mail, FileText } from 'lucide-react';
import { motion } from 'motion/react';
import { NATIONALITIES } from '@/lib/nationalities';
import { Guest } from '@/types/pms';

interface NewGuestModalProps {
  isOpen: boolean;
  onClose: () => void;
  guestToEdit?: Guest | null;
}

export const NewGuestModal: React.FC<NewGuestModalProps> = ({ isOpen, onClose, guestToEdit }) => {
  const { addGuest, updateGuest } = usePms();
  const isEditMode = !!guestToEdit;

  const [name, setName] = useState(guestToEdit?.name || '');
  const [surname, setSurname] = useState(guestToEdit?.surname || '');
  const [passport, setPassport] = useState(guestToEdit?.passport || '');
  const [phone, setPhone] = useState(guestToEdit?.phone || '+57');
  const [email, setEmail] = useState(guestToEdit?.email || '');
  const [nationality, setNationality] = useState(guestToEdit?.nationality || 'Colombia');
  const [dob, setDob] = useState(guestToEdit?.dob || '1990-01-01');
  const [notes, setNotes] = useState(guestToEdit?.notes || '');

  const [prevGuestToEdit, setPrevGuestToEdit] = useState(guestToEdit);
  if (guestToEdit?.id !== prevGuestToEdit?.id) {
    setPrevGuestToEdit(guestToEdit);
    setName(guestToEdit?.name || '');
    setSurname(guestToEdit?.surname || '');
    setPassport(guestToEdit?.passport || '');
    setPhone(guestToEdit?.phone || '+57');
    setEmail(guestToEdit?.email || '');
    setNationality(guestToEdit?.nationality || 'Colombia');
    setDob(guestToEdit?.dob || '1990-01-01');
    setNotes(guestToEdit?.notes || '');
  }

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !passport.trim()) return;

    if (isEditMode && guestToEdit) {
      updateGuest({
        ...guestToEdit,
        name,
        surname,
        passport,
        phone,
        email: email || `${name.toLowerCase()}@guest.com`,
        nationality,
        dob,
        notes,
      });
    } else {
      addGuest({
        name,
        surname,
        passport,
        phone,
        email: email || `${name.toLowerCase()}@guest.com`,
        nationality,
        dob,
        notes,
      });
    }

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-lg overflow-hidden"
      >
        <div className="p-5 bg-amber-500 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <UserPlus className="w-6 h-6" />
            <h3 className="font-bold text-lg">{isEditMode ? 'Editar Huésped' : 'Registrar Nuevo Huésped'}</h3>
          </div>
          <button onClick={onClose} className="p-1 text-white hover:bg-white/20 rounded-xl">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Nombre *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej. Mateo"
                className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold"
              />
            </div>
            <div>
              <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Apellido</label>
              <input
                type="text"
                value={surname}
                onChange={(e) => setSurname(e.target.value)}
                placeholder="Ej. Silva"
                className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Pasaporte / Rut *</label>
              <input
                type="text"
                required
                value={passport}
                onChange={(e) => setPassport(e.target.value)}
                placeholder="Ej. 18.990.123-K"
                className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono font-bold"
              />
            </div>
            <div>
              <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Nacionalidad</label>
              <select
                value={nationality}
                onChange={(e) => setNationality(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-semibold"
              >
                {NATIONALITIES.map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Teléfono / WhatsApp</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-semibold"
              />
            </div>
            <div>
              <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ejemplo@email.com"
                className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-semibold"
              />
            </div>
          </div>

          <div>
            <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Notas / Preferencias</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ej. Alérgico a las plumas, prefiere piso alto..."
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
            />
          </div>

          <div className="flex gap-2 pt-2">
            <button
              type="submit"
              className="flex-1 py-3 bg-amber-500 hover:bg-amber-600 text-white font-bold rounded-2xl shadow-md transition"
            >
              {isEditMode ? 'Guardar Cambios' : 'Guardar Huésped'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="py-3 px-4 bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold rounded-2xl"
            >
              Cancelar
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
};