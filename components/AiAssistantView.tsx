'use client';

import React, { useState } from 'react';
import { usePms } from '@/context/PmsContext';
import { getTranslation } from '@/lib/i18n';
import { Sparkles, Send, Bot, User, RefreshCw } from 'lucide-react';

interface ChatMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  time: string;
}

export const AiAssistantView: React.FC = () => {
  const { rooms, reservations, guests, payments, cleaningTasks, language } = usePms();
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: '1',
      sender: 'ai',
      text: '¡Hola! Soy Saveva AI, el asistente virtual inteligente de Hostal Saveva. 🏨✨\n\nPuedo responder preguntas en tiempo real sobre la ocupación de Casa Blanca y Casa Amarilla, ingresos del mes, check-ins de hoy o sugerencias de asignación de habitaciones.\n\n¿En qué te puedo ayudar hoy?',
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);
  const [inputQuery, setInputQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const suggestedQuestions = [
    '¿Cuál es la ocupación actual del hostal?',
    '¿Cuántas salidas (check-out) tenemos para hoy?',
    '¿Cuánto dinero ha ingresado en caja este mes?',
    '¿Qué habitaciones están en estado de limpieza?',
  ];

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
      const systemContext = {
        roomsCount: rooms.length,
        availableRooms: rooms.filter((r) => r.status === 'disponible').length,
        occupiedRooms: rooms.filter((r) => r.status === 'ocupada').length,
        cleaningRooms: rooms.filter((r) => r.status === 'pendiente_limpieza').length,
        activeReservationsCount: reservations.filter((r) => r.status !== 'cancelada').length,
        todayCheckinsCount: reservations.filter((r) => r.checkIn === new Date().toISOString().split('T')[0]).length,
        todayCheckoutsCount: reservations.filter((r) => r.checkOut === new Date().toISOString().split('T')[0]).length,
        totalRevenueMonth: payments.filter((p) => p.type === 'ingreso').reduce((sum, p) => sum + p.amount, 0),
        pendingPaymentsSum: reservations.reduce((sum, r) => sum + r.pendingAmount, 0),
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
    <div className="space-y-6 pb-12 flex flex-col h-[calc(100vh-6rem)]">
      {/* Top Header */}
      <div className="bg-white dark:bg-slate-900 p-4 sm:p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm shrink-0 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-purple-100 dark:bg-purple-950 text-purple-600 dark:text-purple-300 rounded-2xl">
            <Sparkles className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">
              Saveva AI Concierge & Asistente Inteligente
            </h1>
            <p className="text-xs text-slate-500">
              Consultas en lenguaje natural con acceso en tiempo real a la ocupación y finanzas del hostal.
            </p>
          </div>
        </div>
      </div>

      {/* Suggested Chips */}
      <div className="flex flex-wrap gap-2 shrink-0">
        <span className="text-xs font-semibold text-slate-400 py-1">Preguntas Frecuentes:</span>
        {suggestedQuestions.map((q, idx) => (
          <button
            key={idx}
            onClick={() => handleSendMessage(q)}
            className="text-xs px-3 py-1.5 rounded-full bg-purple-50 hover:bg-purple-100 dark:bg-purple-950/40 dark:hover:bg-purple-900/60 text-purple-700 dark:text-purple-300 font-medium transition"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Chat Messages Container */}
      <div className="flex-1 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-4 sm:p-6 overflow-y-auto space-y-4 shadow-sm">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex items-start gap-3 ${msg.sender === 'user' ? 'flex-row-reverse' : ''}`}
          >
            <div
              className={`w-8 h-8 rounded-2xl flex items-center justify-center shrink-0 text-white font-bold text-xs ${
                msg.sender === 'user'
                  ? 'bg-amber-500'
                  : 'bg-purple-600'
              }`}
            >
              {msg.sender === 'user' ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
            </div>

            <div
              className={`max-w-[80%] p-4 rounded-3xl text-xs sm:text-sm whitespace-pre-wrap leading-relaxed ${
                msg.sender === 'user'
                  ? 'bg-amber-500 text-white rounded-tr-none'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white rounded-tl-none border border-slate-200/60 dark:border-slate-700/50'
              }`}
            >
              <div>{msg.text}</div>
              <span
                className={`text-[10px] mt-2 block text-right font-medium ${
                  msg.sender === 'user' ? 'text-amber-100' : 'text-slate-400'
                }`}
              >
                {msg.time}
              </span>
            </div>
          </div>
        ))}

        {isLoading && (
          <div className="flex items-center gap-3 text-xs text-slate-400 italic">
            <RefreshCw className="w-4 h-4 animate-spin text-purple-500" />
            <span>Saveva AI está analizando los datos del hostal...</span>
          </div>
        )}
      </div>

      {/* Input Box */}
      <div className="bg-white dark:bg-slate-900 p-2 sm:p-3 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm shrink-0">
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
            placeholder="Escribe tu consulta sobre reservas, ocupación o finanzas..."
            className="flex-1 px-4 py-2.5 text-xs sm:text-sm bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
          />
          <button
            type="submit"
            disabled={isLoading || !inputQuery.trim()}
            className="px-5 py-2.5 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white font-semibold text-xs rounded-xl shadow-md transition flex items-center gap-1.5"
          >
            <Send className="w-4 h-4" />
            <span className="hidden sm:inline">Enviar</span>
          </button>
        </form>
      </div>
    </div>
  );
};
