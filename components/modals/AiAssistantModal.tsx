'use client';

import React, { useState } from 'react';
import { usePms } from '@/context/PmsContext';
import { getTodayStr } from '@/lib/date-utils';
import { Sparkles, Send, Bot, User, RefreshCw, X, ExternalLink } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface AiAssistantModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenFullView?: () => void;
}

interface ChatMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  time: string;
}

export const AiAssistantModal: React.FC<AiAssistantModalProps> = ({
  isOpen,
  onClose,
  onOpenFullView,
}) => {
  const { rooms, reservations, guests, payments, cleaningTasks, language } = usePms();
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: '1',
      sender: 'ai',
      text: '¡Hola! Soy Saveva AI, el asistente virtual del Hostal Saveva. 🏨✨\n\nPuedo informarte al instante sobre la ocupación en Casa Blanca y Casa Amarilla, salidas y entradas de hoy, o total recaudado.',
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);
  const [inputQuery, setInputQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const suggestedQuestions = [
    '¿Ocupación actual del hostal?',
    '¿Entradas y salidas de hoy?',
    '¿Ingresos registrados este mes?',
    '¿Habitaciones pendientes de limpieza?',
  ];

  if (!isOpen) return null;

  const handleSendMessage = async (queryText?: string) => {
    const textToSend = queryText || inputQuery;
    if (!textToSend.trim() || isLoading) return;

    const msgId = String(new Date().getTime());
    const userMsg: ChatMessage = {
      id: msgId,
      sender: 'user',
      text: textToSend,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputQuery('');
    setIsLoading(true);

    try {
      const todayStr = getTodayStr();
      const systemContext = {
        roomsCount: rooms.length,
        availableRooms: rooms.filter((r) => r.status === 'disponible').length,
        occupiedRooms: rooms.filter((r) => r.status === 'ocupada').length,
        cleaningRooms: rooms.filter((r) => r.status === 'pendiente_limpieza').length,
        activeReservationsCount: reservations.filter((r) => r.status !== 'cancelada').length,
        todayCheckinsCount: reservations.filter((r) => r.checkIn === todayStr).length,
        todayCheckoutsCount: reservations.filter((r) => r.checkOut === todayStr).length,
        totalRevenueMonth: payments.filter((p) => p.type === 'ingreso').reduce((sum, p) => sum + p.amount, 0),
        pendingPaymentsSum: reservations.reduce((sum, r) => sum + r.pendingAmount, 0),
        casaBlancaAvailable: rooms.filter((r) => r.casa === 'CASA_BLANCA' && r.status === 'disponible').length,
        casaAmarillaAvailable: rooms.filter((r) => r.casa === 'CASA_AMARILLA' && r.status === 'disponible').length,
      };

      const res = await fetch('/api/ai/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: textToSend,
          context: systemContext,
          language,
        }),
      });

      const data = await res.json();

      const replyId = String(new Date().getTime() + 1);
      const aiMsg: ChatMessage = {
        id: replyId,
        sender: 'ai',
        text: data.answer || data.text || 'No pude obtener una respuesta en este momento.',
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages((prev) => [...prev, aiMsg]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          sender: 'ai',
          text: 'Ocurrió un error al consultar al asistente IA. Por favor, reintenta.',
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-sm">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-xl h-[85vh] max-h-[680px] flex flex-col overflow-hidden"
        >
          {/* Header */}
          <div className="p-4 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-gradient-to-r from-amber-500 to-purple-600 rounded-xl text-white shadow-sm">
                <Sparkles className="w-5 h-5 animate-pulse" />
              </div>
              <div>
                <h3 className="font-bold text-sm sm:text-base flex items-center gap-2">
                  Saveva AI Asistente
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-semibold border border-emerald-500/30">
                    En Línea
                  </span>
                </h3>
                <p className="text-[11px] text-slate-400">
                  Responde consultas sobre ocupación, cobros y operaciones
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              {onOpenFullView && (
                <button
                  onClick={() => {
                    onClose();
                    onOpenFullView();
                  }}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition text-xs flex items-center gap-1 font-medium"
                  title="Abrir vista completa"
                >
                  <ExternalLink className="w-4 h-4" />
                </button>
              )}
              <button
                onClick={onClose}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Quick Suggestions */}
          <div className="p-3 bg-slate-50 dark:bg-slate-800/50 border-b border-slate-100 dark:border-slate-800 flex gap-1.5 overflow-x-auto text-[11px]">
            {suggestedQuestions.map((q, idx) => (
              <button
                key={idx}
                onClick={() => handleSendMessage(q)}
                className="whitespace-nowrap px-2.5 py-1 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-purple-700 dark:text-purple-300 font-medium hover:bg-purple-50 dark:hover:bg-purple-950/50 transition shrink-0"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Chat Messages */}
          <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-slate-50/50 dark:bg-slate-950/50">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex items-start gap-2.5 ${msg.sender === 'user' ? 'flex-row-reverse' : ''}`}
              >
                <div
                  className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 text-white font-bold text-xs ${
                    msg.sender === 'user' ? 'bg-amber-500' : 'bg-purple-600'
                  }`}
                >
                  {msg.sender === 'user' ? <User className="w-3.5 h-3.5" /> : <Bot className="w-3.5 h-3.5" />}
                </div>

                <div
                  className={`max-w-[85%] p-3 rounded-2xl text-xs whitespace-pre-wrap leading-relaxed ${
                    msg.sender === 'user'
                      ? 'bg-amber-500 text-white rounded-tr-none'
                      : 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-tl-none border border-slate-200 dark:border-slate-700 shadow-sm'
                  }`}
                >
                  <div>{msg.text}</div>
                  <span
                    className={`text-[9px] mt-1.5 block text-right font-medium ${
                      msg.sender === 'user' ? 'text-amber-100' : 'text-slate-400'
                    }`}
                  >
                    {msg.time}
                  </span>
                </div>
              </div>
            ))}

            {isLoading && (
              <div className="flex items-center gap-2 text-xs text-purple-600 dark:text-purple-400 italic bg-purple-50 dark:bg-purple-950/30 p-2.5 rounded-xl border border-purple-100 dark:border-purple-900">
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span>Saveva AI está analizando los datos del hostal...</span>
              </div>
            )}
          </div>

          {/* Footer Input Form */}
          <div className="p-3 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendMessage();
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                value={inputQuery}
                onChange={(e) => setInputQuery(e.target.value)}
                placeholder="Pregunta sobre reservas, habitaciones, caja o huéspedes..."
                className="flex-1 px-3.5 py-2 text-xs bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
              <button
                type="submit"
                disabled={isLoading || !inputQuery.trim()}
                className="px-4 py-2 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 disabled:opacity-50 text-white font-semibold text-xs rounded-xl shadow-md transition flex items-center gap-1 shrink-0"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Enviar</span>
              </button>
            </form>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
