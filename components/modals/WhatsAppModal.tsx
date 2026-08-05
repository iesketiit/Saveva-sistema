'use client';

import React, { useState, useEffect } from 'react';
import { Reservation, Guest, House } from '@/types/pms';
import {
  MessageSquare,
  X,
  Send,
  Copy,
  Check,
  ExternalLink,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

const HOSTAL_DIRECCION = 'Cl. 48D #68-46, Medellín / Laureles';

const WIFI_INFO: Record<House, string> = {
  CASA_BLANCA: '📶 Red Wi-Fi: hostalsaveva\n🔑 Clave Wi-Fi: laureles.saveva',
  CASA_AMARILLA: '📶 Red Wi-Fi: Saveva-ext / Saveva\n🔑 Clave Wi-Fi: saveva2016',
};

function getWifiText(casa?: House | null): string {
  if (casa === 'CASA_BLANCA' || casa === 'CASA_AMARILLA') {
    return WIFI_INFO[casa];
  }
  // Sin casa asignada: se muestran ambas redes para que recepción borre la que no aplique.
  return `Casa Blanca:\n${WIFI_INFO.CASA_BLANCA}\n\nCasa Amarilla:\n${WIFI_INFO.CASA_AMARILLA}`;
}

interface WhatsAppModalProps {
  isOpen: boolean;
  onClose: () => void;
  guest?: Guest | null;
  reservation?: Reservation | null;
  casa?: House | null;
}

export type TemplateType =
  | 'confirmacion'
  | 'bienvenida'
  | 'wifi'
  | 'checkin'
  | 'checkout'
  | 'agradecimiento';

export const TEMPLATES_CONFIG: {
  id: TemplateType;
  title: string;
  icon: string;
  generateText: (guestName: string, res?: Reservation | null, casa?: House | null) => string;
}[] = [
  {
    id: 'confirmacion',
    title: '1. Confirmación de Reserva',
    icon: '🏨',
    generateText: (guestName, res) =>
      `¡Hola ${guestName}! 👋 Confirmamos tu reserva ${res?.code || 'HSV-2026'} en Hostal Saveva. 🏨\n\n📌 Habitación: ${
        res?.roomId ? res.roomId.replace('room-', '') : 'Asignada en recepción'
      }\n📅 Check-In: ${res?.checkIn || '14:00 hrs'}\n📅 Check-Out: ${res?.checkOut || '11:00 hrs'}\n💰 Total: $${
        res?.totalAmount ? res.totalAmount.toLocaleString('es-CL') : '0'
      } (Saldo pendiente: $${res?.pendingAmount ? res.pendingAmount.toLocaleString('es-CL') : '0'})\n\n¡Te esperamos con el mejor servicio en Hostal Saveva!`,
  },
  {
    id: 'bienvenida',
    title: '2. Bienvenida',
    icon: '🏡',
    generateText: (guestName) =>
      `¡Bienvenido/a a Hostal Saveva, ${guestName}! 🏡✨\n\nEstamos muy alegres de tenerte con nosotros. Todo el equipo de recepción queda a tu entera disposición para recomendarte planes, mapas, restaurantes y actividades en la zona.\n\n¡Que tengas una estadía maravillosa e inolvidable!`,
  },
  {
    id: 'wifi',
    title: '3. Información del WiFi',
    icon: '📶',
    generateText: (guestName, res, casa) =>
      `Hola ${guestName} 📶 Aquí tienes los datos de conectividad de Hostal Saveva:\n\n${getWifiText(casa)}\n\nCualquier consulta nos escribes por aquí.`,
  },
  {
    id: 'checkin',
    title: '4. Recordatorio de Check-In',
    icon: '🔑',
    generateText: (guestName, res) =>
      `Hola ${guestName} ✨ Te recordamos que tu fecha de llegada (Check-In) en Hostal Saveva es el día ${
        res?.checkIn || 'hoy'
      } a partir de las 14:00 hrs.\n\n📍 Ubicación: Hostal Saveva, ${HOSTAL_DIRECCION}.\n🔑 Si tu llegada está prevista para después de las 20:00 hrs, por favor respóndenos a este mensaje para dejar coordinada tu recepción nocturna.`,
  },
  {
    id: 'checkout',
    title: '5. Recordatorio de Check-Out',
    icon: '🧳',
    generateText: (guestName, res) =>
      `Hola ${guestName} ⏰ Te recordamos amable y respetuosamente que la salida (Check-Out) de la habitación es el día ${
        res?.checkOut || 'hoy'
      } hasta las 11:00 hrs.\n\nSi necesitas custodiar tu equipaje antes de tu tour o bus de salida, con gusto te guardamos las maletas en recepción sin costo adicional.`,
  },
  {
    id: 'agradecimiento',
    title: '6. Agradecimiento',
    icon: '⭐',
    generateText: (guestName) =>
      `¡Muchas gracias por haberte hospedado con nosotros en Hostal Saveva, ${guestName}! 😊\n\nEsperamos de corazón que hayas disfrutado tu paso por Medellín. Si tuviste una grata experiencia, te agradeceríamos enormemente dejarnos un breve comentario en Google / Booking.\n\n¡Te deseamos un excelente y seguro viaje de retorno!`,
  },
];

export const WhatsAppModal: React.FC<WhatsAppModalProps> = ({
  isOpen,
  onClose,
  guest,
  reservation,
  casa,
}) => {
  const [selectedTemplate, setSelectedTemplate] = useState<TemplateType>('confirmacion');
  const [customText, setCustomText] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const guestName = guest
    ? `${guest.name} ${guest.surname}`
    : reservation?.guestName || 'Huésped';

  const guestPhone = guest?.phone || reservation?.guestPhone || '';

  const activeTemplate = TEMPLATES_CONFIG.find((t) => t.id === selectedTemplate) || TEMPLATES_CONFIG[0];
  const defaultText = activeTemplate.generateText(guestName, reservation, casa);
  const textToDisplay = customText !== null ? customText : defaultText;

  if (!isOpen) return null;

  const handleSelectTemplate = (id: TemplateType) => {
    setSelectedTemplate(id);
    setCustomText(null);
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(textToDisplay);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleOpenWhatsApp = () => {
    const cleanPhone = guestPhone.replace(/[^0-9]/g, '');
    const encodedText = encodeURIComponent(textToDisplay);
    const url = cleanPhone
      ? `https://wa.me/${cleanPhone}?text=${encodedText}`
      : `https://wa.me/?text=${encodedText}`;

    window.open(url, '_blank');
  };


  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]"
        >
          {/* Header */}
          <div className="p-5 bg-gradient-to-r from-emerald-600 to-teal-600 text-white flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-white/20 rounded-2xl">
                <MessageSquare className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-bold text-base">Preparar Mensaje de WhatsApp</h3>
                <p className="text-xs text-emerald-100">
                  Para: <span className="font-bold">{guestName}</span> ({guestPhone || 'Sin número'})
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Notice banner strictly following specification */}
          <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border-b border-amber-200 dark:border-amber-900 flex items-center gap-2 text-xs text-amber-800 dark:text-amber-200">
            <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              <strong>Envío Manual Seguro:</strong> El sistema nunca envía mensajes de manera automática. Edita el mensaje prediseñado a tu gusto y presiona el botón para abrir la conversación en WhatsApp Web / App.
            </span>
          </div>

          {/* Body */}
          <div className="p-5 overflow-y-auto space-y-4 flex-1">
            {/* Template Selector Grid */}
            <div>
              <label className="text-xs font-bold text-slate-500 block mb-2">
                Seleccionar Plantilla Prediseñada:
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {TEMPLATES_CONFIG.map((tpl) => (
                  <button
                    key={tpl.id}
                    onClick={() => handleSelectTemplate(tpl.id)}
                    className={`p-2.5 rounded-2xl text-left border text-xs font-semibold transition flex items-center gap-2 ${
                      selectedTemplate === tpl.id
                        ? 'border-emerald-500 bg-emerald-50 text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200 shadow-sm'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300'
                    }`}
                  >
                    <span className="text-base">{tpl.icon}</span>
                    <span className="truncate">{tpl.title.replace(/^\d+\.\s*/, '')}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Editable Text Area */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Edita el Mensaje antes de Enviar:
                </label>
                <span className="text-[10px] text-slate-400">Puedes modificar cualquier palabra</span>
              </div>
              <textarea
                value={textToDisplay}
                onChange={(e) => setCustomText(e.target.value)}
                rows={7}
                className="w-full p-3 text-xs sm:text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 font-sans leading-relaxed"
              />
            </div>

          </div>

          {/* Footer Actions */}
          <div className="p-4 bg-slate-50 dark:bg-slate-800/80 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between gap-3">
            <button
              onClick={handleCopy}
              className="px-4 py-2.5 bg-slate-200 hover:bg-slate-300 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-800 dark:text-slate-200 font-bold text-xs rounded-xl transition flex items-center gap-1.5"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? '¡Copiado!' : 'Copiar Texto'}</span>
            </button>

            <button
              onClick={handleOpenWhatsApp}
              className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-md transition flex items-center gap-2"
            >
              <ExternalLink className="w-4 h-4" />
              <span>Abrir Conversación en WhatsApp</span>
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
