import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { Reservation, Guest, Room, CleaningTask, PaymentRecord } from '@/types/pms';

export const exportReservationsPDF = (reservations: Reservation[], title = 'Reporte de Reservas - Hostal Saveva', periodLabel?: string) => {
  const doc = new jsPDF();

  // Header
  doc.setFontSize(18);
  doc.setTextColor(30, 41, 59); // slate-800
  doc.text(title, 14, 20);

  doc.setFontSize(10);
  doc.setTextColor(100, 116, 139);
  doc.text(`Fecha de generación: ${new Date().toLocaleDateString('es-ES')} | Hostal Saveva PMS`, 14, 28);

  const tableData = reservations.map((r) => [
    r.code,
    r.guestName,
    `Hab. ${r.roomId.replace('room-', '')}`,
    r.checkIn,
    r.checkOut,
    `${r.nights} n.`,
    r.channel,
    `$${r.totalAmount.toLocaleString('es-CL')}`,
    `$${r.paidAmount.toLocaleString('es-CL')}`,
    `$${r.pendingAmount.toLocaleString('es-CL')}`,
    r.status.toUpperCase(),
  ]);

  autoTable(doc, {
    startY: 34,
    head: [
      ['Código', 'Huésped', 'Habitación', 'Check-In', 'Check-Out', 'Noches', 'Canal', 'Total', 'Pagado', 'Saldo', 'Estado'],
    ],
    body: tableData,
    theme: 'grid',
    headStyles: { fillColor: [79, 70, 229], textColor: [255, 255, 255], fontStyle: 'bold' },
    styles: { fontSize: 8, cellPadding: 2 },
  });

  const suffix = periodLabel ? periodLabel.replace(/\s+/g, '_') : new Date().toISOString().split('T')[0];
  doc.save(`Reservas_Hostal_Saveva_${suffix}.pdf`);
};

export const exportReservationsExcel = (reservations: Reservation[], periodLabel?: string) => {
  const data = reservations.map((r) => ({
    'Código Reserva': r.code,
    'Huésped': r.guestName,
    'Pasaporte / Doc': r.guestPassport,
    'Teléfono': r.guestPhone,
    'Habitación ID': r.roomId,
    'Check-In': r.checkIn,
    'Check-Out': r.checkOut,
    'Noches': r.nights,
    'Huéspedes': r.guestsCount,
    'Canal de Venta': r.channel,
    'Precio x Noche': r.pricePerNight,
    'Total ($)': r.totalAmount,
    'Pagado ($)': r.paidAmount,
    'Pendiente ($)': r.pendingAmount,
    'Estado': r.status,
    'Recepcionista': r.receptionist,
    'Notas': r.notes || '',
  }));

  const worksheet = XLSX.utils.json_to_sheet(data);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Reservas');

  const suffix = periodLabel ? periodLabel.replace(/\s+/g, '_') : new Date().toISOString().split('T')[0];
  XLSX.writeFile(workbook, `Reporte_Reservas_Saveva_${suffix}.xlsx`);
};

export const exportGuestsPDF = (guests: Guest[], periodLabel?: string) => {
  const doc = new jsPDF();
  doc.setFontSize(18);
  doc.text('Directorio de Huéspedes - Hostal Saveva', 14, 20);
  doc.setFontSize(10);
  doc.text(`Generado: ${new Date().toLocaleDateString('es-ES')}`, 14, 27);

  const tableData = guests.map((g) => [
    `${g.name} ${g.surname}`,
    g.passport,
    g.nationality,
    g.phone,
    g.email,
    g.totalStays.toString(),
  ]);

  autoTable(doc, {
    startY: 34,
    head: [['Nombre', 'Pasaporte/ID', 'Nacionalidad', 'Teléfono', 'Email', 'Estadías Total']],
    body: tableData,
    theme: 'striped',
    headStyles: { fillColor: [16, 185, 129] },
  });

  const suffix = periodLabel ? periodLabel.replace(/\s+/g, '_') : new Date().toISOString().split('T')[0];
  doc.save(`Huespedes_Hostal_Saveva_${suffix}.pdf`);
};

export const exportGuestsExcel = (guests: Guest[], periodLabel?: string) => {
  const data = guests.map((g) => ({
    'Nombre': g.name,
    'Apellido': g.surname,
    'Pasaporte / Doc': g.passport,
    'Nacionalidad': g.nationality,
    'Teléfono': g.phone,
    'WhatsApp': g.whatsapp,
    'Email': g.email,
    'Fecha Nacimiento': g.dob || '',
    'Estadías Registradas': g.totalStays,
    'Notas': g.notes || '',
  }));

  const worksheet = XLSX.utils.json_to_sheet(data);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Huéspedes');

  const suffix = periodLabel ? periodLabel.replace(/\s+/g, '_') : new Date().toISOString().split('T')[0];
  XLSX.writeFile(workbook, `Directorio_Huespedes_Saveva_${suffix}.xlsx`);
};

export const exportReceiptPDF = (reservation: Reservation) => {
  const doc = new jsPDF();
  doc.setFontSize(22);
  doc.setTextColor(30, 41, 59);
  doc.text('HOSTAL SAVEVA', 14, 25);
  doc.setFontSize(12);
  doc.setTextColor(100, 116, 139);
  doc.text('Comprobante Oficial de Reserva / Pago', 14, 32);

  doc.line(14, 36, 196, 36);

  doc.setFontSize(10);
  doc.setTextColor(0, 0, 0);
  doc.text(`Código de Reserva: ${reservation.code}`, 14, 46);
  doc.text(`Fecha de Emisión: ${new Date().toLocaleDateString('es-ES')}`, 130, 46);

  doc.text(`Huésped: ${reservation.guestName}`, 14, 56);
  doc.text(`Documento: ${reservation.guestPassport}`, 14, 63);
  doc.text(`Teléfono: ${reservation.guestPhone}`, 14, 70);

  doc.text(`Check-In: ${reservation.checkIn}`, 130, 56);
  doc.text(`Check-Out: ${reservation.checkOut}`, 130, 63);
  doc.text(`Duración: ${reservation.nights} noche(s)`, 130, 70);

  autoTable(doc, {
    startY: 80,
    head: [['Detalle / Habitación', 'Noches', 'Precio Noche', 'Total']],
    body: [
      [
        `Habitación ${reservation.roomId.replace('room-', '')}`,
        `${reservation.nights}`,
        `$${reservation.pricePerNight.toLocaleString('es-CL')}`,
        `$${reservation.totalAmount.toLocaleString('es-CL')}`,
      ],
    ],
  });

  // Financial summary
  const finalY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 15;

  doc.setFontSize(11);
  doc.text(`Monto Total: $${reservation.totalAmount.toLocaleString('es-CL')}`, 130, finalY);
  doc.text(`Monto Pagado: $${reservation.paidAmount.toLocaleString('es-CL')}`, 130, finalY + 7);
  doc.setFontSize(12);
  doc.setTextColor(reservation.pendingAmount > 0 ? 220 : 0, reservation.pendingAmount > 0 ? 38 : 128, 38);
  doc.text(`Saldo Pendiente: $${reservation.pendingAmount.toLocaleString('es-CL')}`, 130, finalY + 16);

  doc.setTextColor(100, 116, 139);
  doc.setFontSize(9);
  doc.text('¡Gracias por hospedarse en Hostal Saveva!', 14, finalY + 30);
  doc.text('Atendido por: ' + reservation.receptionist, 14, finalY + 36);

  doc.save(`Recibo_${reservation.code}.pdf`);
};

export const exportPaymentsPDF = (payments: PaymentRecord[], periodLabel?: string) => {
  const doc = new jsPDF();
  doc.setFontSize(18);
  doc.text('Arqueo de Caja & Pagos - Hostal Saveva', 14, 20);
  doc.setFontSize(10);
  doc.text(`Generado: ${new Date().toLocaleDateString('es-ES')}`, 14, 27);

  const tableData = payments.map((p) => [
    p.date,
    p.type.toUpperCase(),
    p.notes || 'Sin nota',
    p.method,
    p.recordedBy || 'Recepción',
    `$${p.amount.toLocaleString('es-CL')}`,
  ]);

  autoTable(doc, {
    startY: 34,
    head: [['Fecha', 'Tipo', 'Concepto / Reserva', 'Medio de Pago', 'Registrado Por', 'Monto ($)']],
    body: tableData,
    theme: 'grid',
    headStyles: { fillColor: [245, 158, 11] },
  });

  const suffix = periodLabel ? periodLabel.replace(/\s+/g, '_') : new Date().toISOString().split('T')[0];
  doc.save(`Arqueo_Caja_Saveva_${suffix}.pdf`);
};

export const exportPaymentsExcel = (payments: PaymentRecord[], periodLabel?: string) => {
  const data = payments.map((p) => ({
    'Fecha': p.date,
    'Tipo Movimiento': p.type,
    'Reserva ID': p.reservationId || '',
    'Monto ($)': p.amount,
    'Medio de Pago': p.method,
    'Registrado Por': p.recordedBy,
    'Notas': p.notes,
  }));

  const worksheet = XLSX.utils.json_to_sheet(data);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Caja');

  const suffix = periodLabel ? periodLabel.replace(/\s+/g, '_') : new Date().toISOString().split('T')[0];
  XLSX.writeFile(workbook, `Arqueo_Caja_Saveva_${suffix}.xlsx`);
};

