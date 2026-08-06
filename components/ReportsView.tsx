'use client';

import React, { useMemo, useState } from 'react';
import { usePms } from '@/context/PmsContext';
import {
  exportReservationsPDF,
  exportReservationsExcel,
  exportGuestsPDF,
  exportGuestsExcel,
  exportPaymentsPDF,
  exportPaymentsExcel,
} from '@/lib/export-utils';
import { parseLocalDate } from '@/lib/date-utils';
import {
  FileSpreadsheet,
  FileText,
  Download,
  BarChart3,
  PieChart,
  Calendar,
  Building,
  Sparkles,
} from 'lucide-react';

const MONTH_NAMES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

export const ReportsView: React.FC = () => {
  const { rooms, reservations, guests, payments, language } = usePms();

  const now = new Date();
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth()); // 0-11
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());

  const periodLabel = `${MONTH_NAMES[selectedMonth]} ${selectedYear}`;

  const availableYears = useMemo(() => {
    const years = new Set<number>([now.getFullYear()]);
    [...reservations.map((r) => r.checkIn), ...payments.map((p) => p.date)].forEach((d) => {
      const y = parseLocalDate(d).getFullYear();
      if (!isNaN(y)) years.add(y);
    });
    return Array.from(years).sort((a, b) => b - a);
  }, [reservations, payments]);

  const isInSelectedMonth = (dateStr?: string) => {
    if (!dateStr) return false;
    const d = parseLocalDate(dateStr);
    return d.getMonth() === selectedMonth && d.getFullYear() === selectedYear;
  };

  const monthReservations = useMemo(
    () => reservations.filter((r) => isInSelectedMonth(r.checkIn)),
    [reservations, selectedMonth, selectedYear]
  );

  const monthPayments = useMemo(
    () => payments.filter((p) => isInSelectedMonth(p.date)),
    [payments, selectedMonth, selectedYear]
  );

  const monthGuestIds = new Set(monthReservations.map((r) => r.guestId));
  const monthGuests = useMemo(
    () => guests.filter((g) => monthGuestIds.has(g.id)),
    [guests, monthReservations]
  );

  const occupiedCount = rooms.filter((r) => r.status === 'ocupada').length;
  const occupancyPercent = Math.round((occupiedCount / rooms.length) * 100);
  const monthRevenue = monthPayments.filter((p) => p.type === 'ingreso').reduce((sum, p) => sum + p.amount, 0);

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <FileSpreadsheet className="w-6 h-6 text-amber-500" />
          <span>Centro de Reportes & Exportación Oficial</span>
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Generación de documentos PDF formateados para contabilidad y libros oficiales en Excel, por mes.
        </p>
      </div>

      {/* Selector de Periodo */}
      <div className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-700 dark:text-slate-300">
          <Calendar className="w-5 h-5 text-indigo-500" />
          <span>Periodo del reporte:</span>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(Number(e.target.value))}
            className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-semibold text-sm"
          >
            {MONTH_NAMES.map((m, idx) => (
              <option key={m} value={idx}>
                {m}
              </option>
            ))}
          </select>
          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(Number(e.target.value))}
            className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-semibold text-sm"
          >
            {availableYears.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>
        <span className="text-xs text-slate-500 sm:ml-auto">
          Todos los reportes de esta pantalla se generan solo con los datos de <b>{periodLabel}</b>.
        </span>
      </div>

      {/* Quick Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800">
          <span className="text-xs font-semibold text-slate-400 block">Reservas en {periodLabel}</span>
          <span className="text-3xl font-black text-slate-900 dark:text-white mt-1 block">{monthReservations.length}</span>
          <span className="text-[11px] text-slate-500">Con check-in dentro del mes</span>
        </div>
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800">
          <span className="text-xs font-semibold text-slate-400 block">Tasa Ocupación Actual</span>
          <span className="text-3xl font-black text-amber-600 dark:text-amber-400 mt-1 block">{occupancyPercent}%</span>
          <span className="text-[11px] text-slate-500">{occupiedCount} habitaciones ocupadas hoy</span>
        </div>
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800">
          <span className="text-xs font-semibold text-slate-400 block">Recaudación de {periodLabel}</span>
          <span className="text-3xl font-black text-emerald-600 dark:text-emerald-400 mt-1 block">
            ${monthRevenue.toLocaleString('es-CO')}
          </span>
          <span className="text-[11px] text-slate-500">Ingresos registrados en el mes</span>
        </div>
      </div>

      {/* Export Modules Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Module 1: Reservations */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
          <div>
            <div className="p-3 bg-purple-100 dark:bg-purple-950/60 text-purple-600 dark:text-purple-300 rounded-2xl w-fit mb-3">
              <Calendar className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-base text-slate-900 dark:text-white">Reporte de Reservas</h3>
            <p className="text-xs text-slate-500 mt-1">
              Reservas de {periodLabel}: fechas de check-in/out, canal de origen y saldos pendientes.
            </p>
          </div>

          <div className="space-y-2 mt-6">
            <button
              onClick={() => exportReservationsPDF(monthReservations, `Reservas de ${periodLabel} - Hostal Saveva`, periodLabel)}
              disabled={monthReservations.length === 0}
              className="w-full py-2.5 bg-rose-600 hover:bg-rose-700 disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold text-xs rounded-xl shadow-sm transition flex items-center justify-center gap-2"
            >
              <FileText className="w-4 h-4" />
              <span>Descargar PDF ({monthReservations.length})</span>
            </button>
            <button
              onClick={() => exportReservationsExcel(monthReservations, periodLabel)}
              disabled={monthReservations.length === 0}
              className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold text-xs rounded-xl shadow-sm transition flex items-center justify-center gap-2"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Descargar Excel ({monthReservations.length})</span>
            </button>
          </div>
        </div>

        {/* Module 2: Guests Directory */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
          <div>
            <div className="p-3 bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-300 rounded-2xl w-fit mb-3">
              <FileText className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-base text-slate-900 dark:text-white">Huéspedes del Mes</h3>
            <p className="text-xs text-slate-500 mt-1">
              Huéspedes que se hospedaron (check-in) durante {periodLabel}.
            </p>
          </div>

          <div className="space-y-2 mt-6">
            <button
              onClick={() => exportGuestsPDF(monthGuests, periodLabel)}
              disabled={monthGuests.length === 0}
              className="w-full py-2.5 bg-rose-600 hover:bg-rose-700 disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold text-xs rounded-xl shadow-sm transition flex items-center justify-center gap-2"
            >
              <FileText className="w-4 h-4" />
              <span>Descargar PDF ({monthGuests.length})</span>
            </button>
            <button
              onClick={() => exportGuestsExcel(monthGuests, periodLabel)}
              disabled={monthGuests.length === 0}
              className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold text-xs rounded-xl shadow-sm transition flex items-center justify-center gap-2"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Descargar Excel ({monthGuests.length})</span>
            </button>
          </div>
        </div>

        {/* Module 3: Cash & Financials */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
          <div>
            <div className="p-3 bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-300 rounded-2xl w-fit mb-3">
              <BarChart3 className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-base text-slate-900 dark:text-white">Arqueo de Caja & Contabilidad</h3>
            <p className="text-xs text-slate-500 mt-1">
              Movimientos de {periodLabel}: ingresos y egresos por medio de pago.
            </p>
          </div>

          <div className="space-y-2 mt-6">
            <button
              onClick={() => exportPaymentsPDF(monthPayments, periodLabel)}
              disabled={monthPayments.length === 0}
              className="w-full py-2.5 bg-rose-600 hover:bg-rose-700 disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold text-xs rounded-xl shadow-sm transition flex items-center justify-center gap-2"
            >
              <FileText className="w-4 h-4" />
              <span>Descargar PDF ({monthPayments.length})</span>
            </button>
            <button
              onClick={() => exportPaymentsExcel(monthPayments, periodLabel)}
              disabled={monthPayments.length === 0}
              className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold text-xs rounded-xl shadow-sm transition flex items-center justify-center gap-2"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Descargar Excel ({monthPayments.length})</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
