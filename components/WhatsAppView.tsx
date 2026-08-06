'use client';

import React, { useState } from 'react';
import { usePms } from '@/context/PmsContext';
import { getTranslation } from '@/lib/i18n';
import type { House } from '@/types/pms';

const HOSTAL_DIRECCION = 'Cl. 48D #68-46, Medellín / Laureles';

const WIFI_INFO: Record<House, string> = {
  CASA_BLANCA: '📶 Red Wi-Fi: hostalsaveva\n🔑 Clave Wi-Fi: laureles.saveva',
  CASA_AMARILLA: '📶 Red Wi-Fi: Saveva-ext / Saveva\n🔑 Clave Wi-Fi: saveva2016',
};

function getWifiText(casa?: House | null): string {
  if (casa === 'CASA_BLANCA' || casa === 'CASA_AMARILLA') {
    return WIFI_INFO[casa];
  }
  return `Casa Blanca:\n${WIFI_INFO.CASA_BLANCA}\n\nCasa Amarilla:\n${WIFI_INFO.CASA_AMARILLA}`;
}
import {
  MessageSquare,
  Phone,
  Copy,
  Check,
  Send,
  User,
  Sparkles,
  ExternalLink,
} from 'lucide-react';

interface WhatsAppViewProps {
  initialResId?: string;
  // Cuando se llega desde una notificación (check-in/check-out/pago hoy),
  // indica qué plantilla resaltar para que la recepcionista no tenga que
  // buscarla entre las 6 — la ve destacada de inmediato.
  initialTemplateType?: string;
}

export const WhatsAppView: React.FC<WhatsAppViewProps> = ({ initialResId, initialTemplateType }) => {
  const { reservations, rooms, language } = usePms();
  const [selectedResId, setSelectedResId] = useState<string>(initialResId || reservations[0]?.id || '');
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  const selectedRes = reservations.find((r) => r.id === selectedResId) || reservations[0];
  const selectedCasa = selectedRes ? rooms.find((rm) => rm.id === selectedRes.roomId)?.casa : null;

  const templates = [
    {
      title: '1. Confirmación de Reserva',
      type: 'confirmacion',
      text: selectedRes
        ? `¡Hola ${selectedRes.guestName}! 👋 Confirmamos tu reserva ${selectedRes.code} en Hostal Saveva. 🏨\n\n📌 Habitación: ${selectedRes.roomId.replace('room-', '')}\n📅 Check-In: ${selectedRes.checkIn}\n📅 Check-Out: ${selectedRes.checkOut} (${selectedRes.nights} noches)\n💰 Total: $${selectedRes.totalAmount.toLocaleString('es-CO')} (Saldo pendiente: $${selectedRes.pendingAmount.toLocaleString('es-CO')})\n\n¡Te esperamos con el mejor servicio!`
        : '',
    },
    {
      title: '2. Recordatorio de Check-In & Llegada',
      type: 'llegada',
      text: selectedRes
        ? `Hola ${selectedRes.guestName} ✨ Te recordamos que tu Check-In en Hostal Saveva es el día ${selectedRes.checkIn} a partir de las 14:00 hrs.\n\n📍 Ubicación: Hostal Saveva, ${HOSTAL_DIRECCION}.\n🔑 Si llegas después de las 20:00 hrs, por favor avísanos por este medio para coordinar tu recepción.`
        : '',
    },
    {
      title: '3. Instrucciones de Llegada & WiFi',
      type: 'instrucciones',
      text: selectedRes
        ? `¡Bienvenido a Hostal Saveva, ${selectedRes.guestName}! 🏡\n\n${getWifiText(selectedCasa)}\n⏰ Horario Desayuno: 07:30 - 10:00 hrs\n🧹 Limpieza de habitación diaria previa solicitud.\n\n¡Que disfrutes tu estadía!`
        : '',
    },
    {
      title: '4. Recordatorio de Pago / Saldo Pendiente',
      type: 'cobro',
      text: selectedRes
        ? `Hola ${selectedRes.guestName}. Recordamos que tienes un saldo pendiente de $${selectedRes.pendingAmount.toLocaleString('es-CO')} correspondiente a tu reserva ${selectedRes.code}.\n\nPuedes pagar en recepción en efectivo, tarjeta o por transferencia bancaria (Banco Estado).\n\nCualquier duda quedamos atentos. ¡Gracias!`
        : '',
    },
    {
      title: '5. Recordatorio de Check-Out',
      type: 'checkout_reminder',
      text: selectedRes
        ? `Hola ${selectedRes.guestName} 👋 Te recordamos que tu Check-Out en Hostal Saveva es hoy antes de las 12:00 hrs.\n\nPor favor entrega las llaves en recepción antes de salir. Si necesitas dejar tu equipaje unas horas más, avísanos y con gusto lo guardamos. ¡Gracias por tu estadía!`
        : '',
    },
    {
      title: '6. Agradecimiento & Despedida',
      type: 'despedida',
      text: selectedRes
        ? `¡Muchas gracias por alojarte en Hostal Saveva, ${selectedRes.guestName}! 😊\nEsperamos que hayas disfrutado tu paso por Medellín. Te agradeceríamos mucho si nos dejas un comentario en Booking/Google. ¡Buen viaje de regreso!`
        : '',
    },
  ];

  // Store user-edited texts keyed by template index
  const [userEdits, setUserEdits] = useState<Record<string, string>>({});

  const getTemplateText = (index: number, defaultText: string) => {
    const key = `${selectedResId}-${index}`;
    return userEdits[key] !== undefined ? userEdits[key] : defaultText;
  };

  const handleTextChange = (index: number, newText: string) => {
    const key = `${selectedResId}-${index}`;
    setUserEdits((prev) => ({ ...prev, [key]: newText }));
  };

  const handleCopy = (text: string, index: number) => {
    const textToCopy = getTemplateText(index, text);
    navigator.clipboard.writeText(textToCopy);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const handleSendWhatsApp = (defaultText: string, index: number) => {
    if (!selectedRes) return;
    const textToSend = getTemplateText(index, defaultText);
    const cleanPhone = selectedRes.guestPhone.replace(/[^0-9]/g, '');
    const encodedText = encodeURIComponent(textToSend);
    const url = cleanPhone ? `https://wa.me/${cleanPhone}?text=${encodedText}` : `https://wa.me/?text=${encodedText}`;
    window.open(url, '_blank');
  };



  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <MessageSquare className="w-6 h-6 text-emerald-500" />
            <span>Plantillas de Mensajes WhatsApp</span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Generador de mensajes directos para huéspedes con autocompletado de datos de reserva.
          </p>
        </div>

        {/* Guest selector */}
        {reservations.length > 0 && (
          <div className="w-full md:w-auto">
            <label className="text-[11px] font-bold text-slate-400 block mb-1">
              Seleccionar Reserva / Huésped:
            </label>
            <select
              value={selectedResId}
              onChange={(e) => setSelectedResId(e.target.value)}
              className="w-full md:w-64 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-white"
            >
              {reservations.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.guestName} (Hab. {r.roomId.replace('room-', '')})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Templates List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {templates.map((tpl, idx) => {
          const isSuggested = !!initialTemplateType && tpl.type === initialTemplateType;
          return (
          <div
            key={idx}
            className={`bg-white dark:bg-slate-900 p-5 rounded-3xl border shadow-sm flex flex-col justify-between ${
              isSuggested
                ? 'border-emerald-500 ring-2 ring-emerald-400/60'
                : 'border-slate-200 dark:border-slate-800'
            }`}
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="font-bold text-sm text-slate-900 dark:text-white">{tpl.title}</span>
                {isSuggested ? (
                  <span className="text-[10px] font-bold px-2 py-0.5 bg-emerald-600 text-white rounded-full">
                    Sugerido
                  </span>
                ) : (
                  <span className="text-[10px] font-bold px-2 py-0.5 bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 rounded-full">
                    WhatsApp
                  </span>
                )}
              </div>

              <textarea
                value={getTemplateText(idx, tpl.text)}
                onChange={(e) => handleTextChange(idx, e.target.value)}
                rows={6}
                className="w-full p-3 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-slate-200 font-sans leading-relaxed focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />

            </div>

            <div className="flex items-center gap-2 mt-4 pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                onClick={() => handleCopy(tpl.text, idx)}
                className="flex-1 py-2 px-3 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-xs rounded-xl transition flex items-center justify-center gap-1.5"
              >
                {copiedIndex === idx ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-500" />
                    <span>¡Copiado!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>Copiar Texto</span>
                  </>
                )}
              </button>

              <button
                onClick={() => handleSendWhatsApp(tpl.text, idx)}
                className="py-2 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs rounded-xl transition shadow-sm flex items-center justify-center gap-1.5"
              >
                <ExternalLink className="w-4 h-4" />
                <span>Enviar Directo</span>
              </button>
            </div>
          </div>
          );
        })}
      </div>
    </div>
  );
};
