/**
 * Tipos de datos para el sistema de asistencia.
 * Estos deben coincidir con la estructura que devuelve tu NestJS API.
 */

// Estados posibles de la jornada laboral
export type ShiftState =
  | "NOT_STARTED"
  | "WORKING"
  | "BREAK"
  | "LUNCH"
  | "BATH"
  | "ENDED";

// Respuesta del endpoint GET /asistencia/estado/:id_empleado
export interface AsistenciaEstado {
  empleadoNombre: string;
  yaIngreso: boolean;
  enBreak: boolean;
  enAlmuerzo: boolean;
  enBano: boolean; // Necesario para la lógica de shiftState
  yaSalio: boolean;
  yaUsoBreakHoy: boolean;
  yaUsoAlmuerzoHoy: boolean;

  // Timestamps (estos coinciden con lo que retorna tu service)
  horaEntrada: string | null;
  horaSalida: string | null;
  horaBreakInicio: string | null;
  horaBreakFin: string | null;
  horaAlmuerzoInicio: string | null;
  horaAlmuerzoFin: string | null;
  // Agregamos estos para consistencia total
  horaBanoInicio?: string | null;
  horaBanoFin?: string | null;

  // Opcionales que mencionaste antes
  cargo?: string;
  area?: string;

  // ============================================
  // 🔥 NUEVOS CAMPOS - Cálculos en vivo desde el backend
  // ============================================
  
  /** ID del empleado */
  empleadoId?: number;

  /** Minutos de tardanza del día (calculado en vivo) */
  tardanzaHoy?: number;

  /** Minutos de exceso de break (calculado en vivo) */
  excesoBreakHoy?: number;

  /** Minutos de exceso de almuerzo (calculado en vivo) */
  excesoAlmuerzoHoy?: number;

  /** Minutos de exceso de baño (calculado en vivo, solo si está activo) */
  excesoBanoHoy?: number;

  /** Información del horario del empleado para el día actual */
  horario?: {
    horaEntrada: string;
    horaSalida: string;
    diaSemana: number;
    esLaborable: boolean;
  } | null;
}

// Representación de un evento de registro (Historial)
export interface RegistroLog {
  id: bigint;
  id_empleado: bigint;
  tipo_evento: string; // 'ingreso', 'break_inicio', etc.
  fecha_hora: Date;
}

// Representación de un baño del catálogo (GET /asistencia/banos/estado)
export interface BanoEstado {
  id: number;
  nombre: string;
  estado: "disponible" | "mantenimiento" | "ocupado";
  ocupadoPor?: string | null;
  url_imagen?: string | null;
}

// ============================================
// 🔥 NUEVO: Métricas de asistencia
// ============================================

export interface MetricasAsistencia {
  asistencias: number;
  puntualidad: number;            // Porcentaje (0-100)
  tardanzas: number;
  faltas: number;
  tiempoTardanzaSegundos: number;
  excesoBanoSegundos: number;
  horasLaboralesSegundos: number;
  horasExtrasSegundos: number;
  // Opcionales: datos del día actual
  horasLaboralesHoySegundos?: number;
  horasExtrasHoySegundos?: number;
  ultimoBanoDuracionSegundos?: number;
}

// ============================================
// 🔥 NUEVO: Día del calendario
// ============================================

export interface DiaCalendario {
  dia: number;
  mes: string;
  anio: string;
  diaSemana: number;
  tipo: 'asistencia' | 'tardanza' | 'falta';
  valor: string;
  esBuenRegistro: boolean;
  tardanzaMinutos?: number;
  excesoBreak?: number;
  excesoAlmuerzo?: number;
  excesoBano?: number;
  horasExtras?: number;
  horaEntrada?: string | null;
  horaSalida?: string | null;
  horaBreakInicio?: string | null;
  horaBreakFin?: string | null;
  horaAlmuerzoInicio?: string | null;
  horaAlmuerzoFin?: string | null;
  horaBanoInicio?: string | null;
  horaBanoFin?: string | null;
}