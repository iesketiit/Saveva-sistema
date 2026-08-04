import { GoogleGenAI } from "@google/genai";
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const prompt = body.prompt || body.query || body.message;
    const context = body.context || body.systemContext || {};

    if (!prompt) {
      return NextResponse.json({ error: "Prompt is required" }, { status: 400 });
    }

    const apiKey = process.env.GEMINI_API_KEY;

    // Helper for intelligent local response when API key is unavailable or fails
    const generateSmartLocalAnswer = (userPrompt: string, ctx: Record<string, unknown>) => {
      const lower = userPrompt.toLowerCase();
      const occupied = ctx.occupiedRooms ?? 'N/A';
      const available = ctx.availableRooms ?? 'N/A';
      const cleaning = ctx.cleaningRooms ?? 'N/A';
      const totalRooms = ctx.roomsCount ?? 'N/A';
      const checkins = ctx.todayCheckinsCount ?? 0;
      const checkouts = ctx.todayCheckoutsCount ?? 0;
      const revenue = ctx.totalRevenueMonth ? `$${Number(ctx.totalRevenueMonth).toLocaleString('es-CL')}` : 'N/A';
      const pending = ctx.pendingPaymentsSum ? `$${Number(ctx.pendingPaymentsSum).toLocaleString('es-CL')}` : '$0';

      if (lower.includes('ocupación') || lower.includes('ocupada') || lower.includes('disponible') || lower.includes('habitacion')) {
        return `📊 **Ocupación Actual de Hostal Saveva**:\n\n• **Habitaciones Ocupadas**: ${occupied} de ${totalRooms}\n• **Habitaciones Disponibles**: ${available}\n• **En Limpieza / Mantenimiento**: ${cleaning}\n\n*Información generada en tiempo real desde el sistema PMS del hostal.*`;
      } else if (lower.includes('salida') || lower.includes('check-out') || lower.includes('checkout') || lower.includes('llegada') || lower.includes('check-in') || lower.includes('checkin')) {
        return `📋 **Movimientos para el día de Hoy**:\n\n• **Llegadas (Check-in)**: ${checkins} huéspedes previstos\n• **Salidas (Check-out)**: ${checkouts} habitaciones a entregar\n\nPuedes ver el detalle completo en la pestaña **Mapa Visual** o **Reservas**.`;
      } else if (lower.includes('ingreso') || lower.includes('dinero') || lower.includes('caja') || lower.includes('pago') || lower.includes('finanza') || lower.includes('pendiente')) {
        return `💰 **Resumen Financiero del Mes**:\n\n• **Ingresos Totales Registrados**: ${revenue}\n• **Saldos Pendientes por Cobrar**: ${pending}\n\nPuedes revisar todos los cobros en la sección **Caja & Pagos**.`;
      } else if (lower.includes('limpieza') || lower.includes('mantenimiento') || lower.includes('aseo')) {
        return `🧹 **Estado de Limpieza (Housekeeping)**:\n\n• **Habitaciones Pendientes de Aseo**: ${cleaning}\n\nPuedes asignar camareras y actualizar estados en el módulo **Limpieza**.`;
      } else {
        return `✨ **Resumen Ejecutivo Hostal Saveva**:\n\n• **Total Habitaciones**: ${totalRooms}\n• **Ocupadas**: ${occupied} | **Disponibles**: ${available} | **Limpieza**: ${cleaning}\n• **Check-ins Hoy**: ${checkins} | **Check-outs Hoy**: ${checkouts}\n• **Ingresos Mes**: ${revenue} | **Pendientes de Cobro**: ${pending}\n\n¿Deseas información específica sobre alguna reserva, habitación o huésped?`;
      }
    };

    if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
      const fallbackAnswer = generateSmartLocalAnswer(prompt, context);
      return NextResponse.json({
        answer: fallbackAnswer,
        text: fallbackAnswer,
      });
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build",
          },
        },
      });

      const systemInstruction = `
Eres Saveva AI, el Asistente Virtual e Inteligente oficial del Hostal Saveva (PMS).
Tu función es ayudar al equipo de recepción y administración a gestionar el hostal de forma eficiente, amable, precisa y ejecutiva.

El Hostal Saveva consta de dos sectores principales:
- Casa Blanca: Habitaciones 1 a 8, y Habitación 9 Apartaestudio.
- Casa Amarilla: Habitaciones 10 a 14, 15 Apartaestudio, 16 a 18, 20 a 23.

Contexto actual del sistema en tiempo real:
${JSON.stringify(context, null, 2)}

Instrucciones:
- Responde siempre de forma clara, directa, profesional y amigable.
- Utiliza viñetas (bullet points) y formato markdown para legibilidad.
- Si el usuario pregunta en español o inglés, responde en el mismo idioma.
- Brinda datos concretos basados en el contexto proporcionado.
`;

      const response = await ai.models.generateContent({
        model: "gemini-3.6-flash",
        contents: prompt,
        config: {
          systemInstruction,
          temperature: 0.2,
        },
      });

      const replyText = response.text || generateSmartLocalAnswer(prompt, context);
      return NextResponse.json({
        answer: replyText,
        text: replyText,
      });
    } catch (geminiErr) {
      console.warn("Gemini API call failed, using smart local fallback:", geminiErr);
      const fallbackAnswer = generateSmartLocalAnswer(prompt, context);
      return NextResponse.json({
        answer: fallbackAnswer,
        text: fallbackAnswer,
      });
    }
  } catch (err: unknown) {
    const error = err as Error;
    console.error("AI Assistant API error:", error);
    return NextResponse.json(
      { error: "Error procesando consulta: " + (error?.message || "Internal error") },
      { status: 500 }
    );
  }
}

