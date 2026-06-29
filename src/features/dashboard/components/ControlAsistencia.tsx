"use client";
import * as React from "react";
import { useState, useEffect } from "react";

// --- Hooks y Utilidades Propias ---
import { useClock } from "@/features/dashboard/hooks/useClock";
import { useBanoTimer } from "@/features/banos/hooks/useBanoTimer";
import { api } from "@/lib/api";

// --- Tipos de Datos (Fuente de verdad) ---
import { AsistenciaEstado, ShiftState } from "@/types/asistencia.types";
import type { Bano } from "@/types/bano.types";
import { Metricas } from "@/types/metricas.types";

// --- Iconos (Lucide React) ---
import {
  Users,
  Clock,
  XCircle,
  FileText,
  Receipt,
  Award,
  LogIn,
  CheckCircle2,
  HelpCircle,
  LogOut,
  Coffee,
  Utensils,
  Smile,
  Trash2,
  Plus,
  Download,
  Send,
  UploadCloud,
} from "lucide-react";

// --- Componentes UI (Shadcn/UI) ---
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { Separator } from "@/components/ui/separator";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogClose,
} from "@/components/ui/dialog";

// --- Componentes de Feature Específicos ---
import { BanosModal } from "@/features/banos/components/BanosModal";
import { toast } from "sonner";

// AGREGADO: Importar AuthContext
import { useAuth } from "@/context/AuthContext";

// --- CONSTANTES GLOBALES ---
const MESES = [
  { value: "01", label: "Enero" },
  { value: "02", label: "Febrero" },
  { value: "03", label: "Marzo" },
  { value: "04", label: "Abril" },
  { value: "05", label: "Mayo" },
  { value: "06", label: "Junio" },
  { value: "07", label: "Julio" },
  { value: "08", label: "Agosto" },
  { value: "09", label: "Septiembre" },
  { value: "10", label: "Octubre" },
  { value: "11", label: "Noviembre" },
  { value: "12", label: "Diciembre" },
];

export function ControlAsistencia() {
  const { currentTime } = useClock();

  // 🔥 OBTENER USUARIO DEL CONTEXTO
  const { usuario } = useAuth();

  // 🔥 ID DEL EMPLEADO AUTENTICADO (FALLBACK A 1 PARA PRUEBAS)
  const empleadoId = Number(usuario?.id) || 1;

  // --- ESTADOS DE FILTRO (Reactivo) ---
  const [anio, setAnio] = useState(new Date().getFullYear().toString());
  const [mes, setMes] = useState(
    (new Date().getMonth() + 1).toString().padStart(2, "0"),
  );
  const [_dia, setDia] = useState(new Date().getDate().toString());

  // --- ESTADO DE DATOS (Conectado a Backend) ---
  const [estado, setEstado] = useState<AsistenciaEstado | null>(null);
  const [metricas, setMetricas] = useState<Metricas | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // --- HOOKS DE GESTIÓN ---
  const {
    startBanoUsage,
    endBanoUsage,
    duracion: _banoSegundos,
    formatDuracion: banoFormatDuracion,
  } = useBanoTimer();
  const [banosModalOpen, setBanosModalOpen] = useState(false);
  const [actionInProgress, setActionInProgress] = useState(false);

  const [calendarData, setCalendarData] = useState<any[]>([]);
  const firstWeekday = new Date(Number(anio), Number(mes) - 1, 1).getDay();
  const daysInMonth = new Date(Number(anio), Number(mes), 0).getDate();

  // --- ESTADOS DE UI ---
  const [timeFilter, _setTimeFilter] = useState<"Hoy" | "Semana" | "Mes">(
    "Mes",
  );
  const [userRole] = useState<"empleado" | "admin">("empleado");
  const [selectedEmployee, setSelectedEmployee] =
    useState<string>("Colaborador");

  const [selectedDayInfo, setSelectedDayInfo] = useState<{
    day: number;
    mes: string;
    anio: string;
  } | null>(null);
  const [banos, setBanos] = useState<Bano[]>([]);

  // --- ESTADOS MODALES DOCUMENTOS / RECIBOS ---
  const [showDocsModal, setShowDocsModal] = useState(false);
  const [showReceiptsModal, setShowReceiptsModal] = useState(false);
  const [documentsList, setDocumentsList] = useState<any[]>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("majo_documents");
      return saved ? JSON.parse(saved) : [];
    }
    return [];
  });
  const [receiptsList, setReceiptsList] = useState<any[]>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("majo_receipts");
      return saved ? JSON.parse(saved) : [];
    }
    return [];
  });
  const [newDocName, setNewDocName] = useState("");
  const [newDocCategory, setNewDocCategory] = useState("Otros");
  const [receiptNumber, setReceiptNumber] = useState("");
  const [receiptAmount, setReceiptAmount] = useState("");
  const [receiptMonth, setReceiptMonth] = useState(
    (new Date().getMonth() + 1).toString().padStart(2, "0"),
  );

  // --- DERIVADOS DE CALENDARIO ---
  const monthLabel = MESES.find((m) => m.value === mes)?.label ?? "";
  const displayedAnio = anio;

  // --- 1. FUNCIONES PARA SINCRONIZAR CON LA BD ---
  // 🔥 TODAS USAN empleadoId EN LUGAR DE 1
  const fetchAsistencia = async () => {
    try {
      const { data } = await api.get(`/asistencia/estado/${empleadoId}`);
      setEstado(data);
    } catch (error) {
      console.error("Error al sincronizar estado:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchCalendario = async () => {
    try {
      const { data } = await api.get(
        `/asistencia/calendario/${empleadoId}?mes=${mes}&anio=${anio}`,
      );
      setCalendarData(data);
    } catch (error) {
      console.error("Error al cargar calendario:", error);
    }
  };

  const fetchMetricas = async () => {
    try {
      const { data } = await api.get(
        `/asistencia/metricas/${empleadoId}?mes=${mes}&anio=${anio}`,
      );
      setMetricas(data);
    } catch (error) {
      console.error("Error al cargar métricas:", error);
    }
  };

  // Actualizar cuando cambie mes o año
  useEffect(() => {
    fetchMetricas();
  }, [mes, anio, empleadoId]);

  const fetchBanos = async () => {
    try {
      const { data } = await api.get("/banos");
      setBanos(data);
    } catch (error) {
      console.error("Error al cargar baños:", error);
    }
  };

  // --- 2. EFECTO DE POLLING (Tiempo Real) ---
  useEffect(() => {
    const init = async () => {
      await Promise.all([
        fetchAsistencia(),
        fetchMetricas(),
        fetchCalendario(),
        fetchBanos(),
      ]);
    };
    init();
    const interval = setInterval(init, 30000);
    return () => clearInterval(interval);
  }, [mes, anio, empleadoId]);

  // --- 3. LÓGICA DE ACCIONES (POST al Backend) ---
  const handleMarkAction = async (action: string, id_bano?: number) => {
    const endpointMap: Record<string, string> = {
      entrada: "/asistencia/ingreso",
      break_start: "/asistencia/break/inicio",
      break_fin: "/asistencia/break/fin",
      almuerzo_start: "/asistencia/almuerzo/inicio",
      almuerzo_fin: "/asistencia/almuerzo/fin",
      salida: "/asistencia/salida",
      baño_start: "/asistencia/bano/inicio",
      baño_fin: "/asistencia/bano/fin",
    };

    try {
      setIsLoading(true);
      setActionInProgress(true);

      // 🔥 FIX: Forzar conversión a número
      const payload: any = { id_empleado: Number(empleadoId) };
      if (id_bano) payload.id_bano = Number(id_bano);

      const response = await api.post(endpointMap[action], payload);

      if (action === "entrada" && response.data?.tardanzaMinutos > 0) {
        toast.warning(
          `⚠️ Llegaste ${response.data.tardanzaMinutos} minutos tarde`,
        );
      } else if (action === "entrada") {
        toast.success("✅ Llegaste puntual");
      }

      await Promise.all([fetchAsistencia(), fetchMetricas()]);
    } catch (error) {
      console.error("Error al registrar:", error);
      toast.error("❌ Error al registrar la acción");
    } finally {
      setIsLoading(false);
      setActionInProgress(false);
    }
  };

  const formattedTime = currentTime.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });

  // Sincronizar nombre del empleado cuando llega del backend
  useEffect(() => {
    if (estado?.empleadoNombre) {
      setSelectedEmployee(estado.empleadoNombre);
    }
  }, [estado?.empleadoNombre]);

  // --- EL RESTO DEL COMPONENTE ES IDÉNTICO AL ORIGINAL ---
  // (No cambio nada más, todo lo demás sigue igual)

  // Determina el estado del turno basándose en el backend
  const shiftState: ShiftState = estado?.enBano
    ? "BATH"
    : estado?.enBreak
      ? "BREAK"
      : estado?.enAlmuerzo
        ? "LUNCH"
        : estado?.yaSalio
          ? "ENDED"
          : estado?.yaIngreso
            ? "WORKING"
            : "NOT_STARTED";

  // Formateador para horas, minutos y segundos (HMS)
  const formatTimeHM = (totalSeconds: number | null | undefined) => {
    const s = totalSeconds || 0;
    const hrs = Math.floor(s / 3600);
    const mins = Math.floor((s % 3600) / 60);
    return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
  };

  const parseTimeToSeconds = (time?: string | null) => {
    if (!time) return null;
    const parts = time.split(":");
    const hrs = Number(parts[0] ?? 0);
    const mins = Number(parts[1] ?? 0);
    const secs = Number(parts[2] ?? 0);
    return hrs * 3600 + mins * 60 + secs;
  };

  const addMinutesToTime = (
    time: string | null | undefined,
    minutesToAdd: number,
  ) => {
    if (!time) return null;
    const s = parseTimeToSeconds(time);
    if (s == null) return null;
    const newS = s + minutesToAdd * 60;
    const hrs = Math.floor(newS / 3600);
    const mins = Math.floor((newS % 3600) / 60);
    return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
  };

  // --- LÓGICA DE BAÑO ---
  const handleReturnBano = async () => {
    endBanoUsage();
    await handleMarkAction("baño_fin");
  };

  // --- GESTIÓN DE MÉTRICAS ---
  const getMetricsValue = (metricType: string) => {
    if (!estado && !metricas) return "---";

    switch (metricType) {
      case "Asistencias":
        if (estado?.yaIngreso) return "1";
        if (metricas?.asistencias != null) return String(metricas.asistencias);
        return "0";

      case "Puntual":
        if (metricas?.puntual != null) return String(metricas.puntual);
        return "0";

      case "Tardanza":
        if (metricas?.tardanzas != null && metricas.tardanzas > 0) {
          return String(metricas.tardanzas);
        }
        return "0";

      case "Faltas":
        if (metricas?.faltas != null) return String(metricas.faltas);
        return "0";

      case "Tiempo Tardanza":
        if (estado?.tardanzaHoy) {
          return formatTimeHM(estado.tardanzaHoy * 60);
        }
        if (metricas?.tiempoTardanzaSegundos != null) {
          return formatTimeHM(metricas.tiempoTardanzaSegundos);
        }
        return "00:00";

      case "Exceso de Baño":
        if (estado?.excesoBanoHoy !== undefined && estado.excesoBanoHoy > 0) {
          return formatTimeHM(estado.excesoBanoHoy * 60);
        }
        if (metricas?.excesoBanoSegundos != null) {
          return formatTimeHM(metricas.excesoBanoSegundos);
        }
        return "0:00";

      case "Horas Laborales Mes":
        if (metricas?.horasLaboralesSegundos != null) {
          return formatTimeHM(metricas.horasLaboralesSegundos);
        }
        return "00:00";

      case "Horas Extras Mes":
        if (metricas?.horasExtrasSegundos != null) {
          return formatTimeHM(metricas.horasExtrasSegundos);
        }
        return "00:00";

      default:
        return "";
    }
  };

  const filteredCalendarData = calendarData;

  const isSemanaExitosa = (dayNumber: number, mes: string, anio: string) => {
    const diaSemana = new Date(
      Number(anio),
      Number(mes) - 1,
      dayNumber,
    ).getDay();
    const diff = dayNumber - diaSemana + (diaSemana === 0 ? -6 : 1);
    const lunes = new Date(Number(anio), Number(mes) - 1, diff);

    for (let i = 0; i < 5; i++) {
      const fechaIter = new Date(
        lunes.getFullYear(),
        lunes.getMonth(),
        lunes.getDate() + i,
      );

      const registro = filteredCalendarData.find(
        (d: any) =>
          d.dia === fechaIter.getDate() &&
          d.mes === String(fechaIter.getMonth() + 1).padStart(2, "0"),
      );

      if (!registro || registro.tipo === "falta") return false;
    }
    return true;
  };

  const timestampEntries = [
    {
      label: "Entrada",
      start: estado?.horaEntrada ?? null,
      end: null,
      estimateMins: 0,
      color: "border-emerald-500/30",
      active: false,
      subtext: null,
    },
    {
      label: "Break",
      start: estado?.horaBreakInicio ?? null,
      end: estado?.horaBreakFin ?? null,
      estimateMins: 15,
      color: "border-amber-500/30",
      active: shiftState === "BREAK",
      subtext:
        estado?.excesoBreakHoy && estado.excesoBreakHoy > 0
          ? `+${estado.excesoBreakHoy} min`
          : null,
    },
    {
      label: "Almuerzo",
      start: estado?.horaAlmuerzoInicio ?? null,
      end: estado?.horaAlmuerzoFin ?? null,
      estimateMins: 45,
      color: "border-cyan-500/30",
      active: shiftState === "LUNCH",
      subtext:
        estado?.excesoAlmuerzoHoy && estado.excesoAlmuerzoHoy > 0
          ? `+${estado.excesoAlmuerzoHoy} min`
          : null,
    },
    {
      label: "Salida",
      start: estado?.horaSalida ?? null,
      end: null,
      estimateMins: 0,
      color: "border-rose-500/30",
      active: false,
      subtext: null,
    },
    {
      label: "Baño",
      start:
        shiftState === "BATH"
          ? banoFormatDuracion
          : metricas?.ultimoBanoDuracionSegundos != null
            ? formatTimeHM(metricas.ultimoBanoDuracionSegundos)
            : null,
      end: null,
      estimateMins: 0,
      color: "border-purple-500/30",
      active: shiftState === "BATH",
      subtext:
        estado?.excesoBanoHoy && estado.excesoBanoHoy > 0
          ? `+${estado.excesoBanoHoy} min`
          : null,
    },
    {
      label: "Horas Laborales",
      start: (() => {
        if (estado?.horaEntrada && estado?.horaSalida) {
          const entrada = parseTimeToSeconds(estado.horaEntrada);
          const salida = parseTimeToSeconds(estado.horaSalida);
          if (entrada !== null && salida !== null) {
            let total = salida - entrada;
            if (estado?.horaBreakInicio && estado?.horaBreakFin) {
              const breakInicio = parseTimeToSeconds(estado.horaBreakInicio);
              const breakFin = parseTimeToSeconds(estado.horaBreakFin);
              if (breakInicio !== null && breakFin !== null) {
                total -= breakFin - breakInicio;
              }
            }
            if (estado?.horaAlmuerzoInicio && estado?.horaAlmuerzoFin) {
              const almuerzoInicio = parseTimeToSeconds(
                estado.horaAlmuerzoInicio,
              );
              const almuerzoFin = parseTimeToSeconds(estado.horaAlmuerzoFin);
              if (almuerzoInicio !== null && almuerzoFin !== null) {
                total -= almuerzoFin - almuerzoInicio;
              }
            }
            return formatTimeHM(total);
          }
        }
        return null;
      })(),
      end: null,
      estimateMins: 0,
      color: "border-sky-500/30",
      active: shiftState === "WORKING",
      subtext: null,
    },
    {
      label: "Horas Extras",
      start: (() => {
        if (estado?.horaSalida && estado?.horario?.horaSalida) {
          const salida = parseTimeToSeconds(estado.horaSalida);
          const horaSalidaLimite = parseTimeToSeconds(
            estado.horario.horaSalida,
          );

          // 🔥 AGREGA ESTO PARA DEBUG
          console.log("🕐 DEBUG Horas Extras:", {
            horaSalida: estado.horaSalida,
            horarioSalida: estado.horario.horaSalida,
            salidaSeconds: salida,
            limiteSeconds: horaSalidaLimite,
            esMayor:
              salida !== null &&
              horaSalidaLimite !== null &&
              salida > horaSalidaLimite,
          });

          if (
            salida !== null &&
            horaSalidaLimite !== null &&
            salida > horaSalidaLimite
          ) {
            const extras = salida - horaSalidaLimite;
            return formatTimeHM(extras);
          }
        }
        return null;
      })(),
      end: null,
      estimateMins: 0,
      color: "border-indigo-500/30",
      active: false,
      subtext: null,
    },
  ];

  // --- JSX ---
  return (
    <div className="w-full min-h-[calc(100vh-1rem)] p-4 md:p-8 flex flex-col gap-6 font-inter bg-slate-50 text-slate-900 dark:bg-[#0b0f19] dark:text-white transition-colors duration-300">
      {/* 1. ENCABEZADO */}
      <header className="flex flex-wrap justify-between items-start gap-4 bg-white dark:bg-[#151c2c] border border-slate-200 dark:border-[#243049] rounded-xl p-5 shadow-lg">
        <div className="space-y-1">
          <p className="text-xs font-black text-sky-500 dark:text-[#00e5ff] tracking-widest uppercase">
            Módulo de Control de Asistencia
          </p>
          <h1 className="text-3xl font-black tracking-tight text-slate-900 dark:text-white leading-none">
            ¡Hola, {estado?.empleadoNombre || usuario?.usuario || "Colaborador"}
            !
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-bold mt-1">
            Cargo:{" "}
            <span className="text-sky-500 dark:text-[#00e5ff]">
              Asesor de Ventas
            </span>{" "}
            · Área:{" "}
            <span className="text-sky-500 dark:text-[#00e5ff]">RRHH</span> ·
            Fecha:{" "}
            <span className="text-slate-700 dark:text-slate-200 capitalize">
              {currentTime.toLocaleDateString("es-PE", {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </span>
          </p>
        </div>

        <div className="text-right flex flex-col items-end">
          <div className="bg-slate-100 dark:bg-[#0b0f19] border border-slate-200 dark:border-[#243049] rounded-lg px-4 py-2 flex items-center justify-center shadow-inner">
            <p className="text-3xl font-black text-sky-600 dark:text-[#00e5ff] leading-none tracking-wider tabular-nums font-mono">
              {formattedTime}
            </p>
          </div>
          <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 mt-1 uppercase tracking-widest">
            Hora Oficial de Servidor
          </span>
        </div>
      </header>

      {/* 2. BOTONES DE ACCIÓN */}
      <section className="bg-white dark:bg-[#151c2c] border border-slate-200 dark:border-[#243049] rounded-xl p-5 shadow-lg flex flex-col gap-4 text-slate-900 dark:text-white">
        <h3 className="text-xs font-bold uppercase tracking-widest text-sky-600 dark:text-[#00e5ff] flex items-center gap-1.5">
          <LogIn size={14} /> Panel de Acciones de Jornada
        </h3>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          {/* ENTRADA BUTTON */}
          <Button
            onClick={() => handleMarkAction("entrada")}
            disabled={shiftState !== "NOT_STARTED" || actionInProgress}
            className={`h-20 font-black uppercase text-[10px] tracking-wider rounded-xl shadow-md transition-all duration-300 hover:scale-105 cursor-pointer flex flex-col justify-center items-center gap-1.5 ${
              shiftState === "NOT_STARTED"
                ? "bg-gradient-to-br from-emerald-500 to-teal-700 hover:from-emerald-400 hover:to-teal-600 text-white shadow-emerald-950/20"
                : "bg-gradient-to-br from-emerald-500 to-teal-700 opacity-60 text-white cursor-not-allowed"
            }`}
          >
            <LogIn
              size={22}
              className={
                shiftState === "NOT_STARTED"
                  ? "text-white"
                  : "text-white opacity-60"
              }
            />
            <span>ENTRADA</span>
          </Button>

          {/* BAÑO BUTTON */}
          <Button
            onClick={() =>
              shiftState === "BATH"
                ? handleReturnBano()
                : setBanosModalOpen(true)
            }
            disabled={
              (shiftState !== "WORKING" && shiftState !== "BATH") ||
              actionInProgress
            }
            className={`h-20 font-black uppercase text-[10px] tracking-wider rounded-xl shadow-md transition-all duration-300 hover:scale-105 cursor-pointer flex flex-col justify-center items-center gap-1.5 ${
              shiftState === "WORKING"
                ? "bg-gradient-to-br from-purple-500 to-indigo-700 hover:from-purple-400 hover:to-indigo-600 text-white"
                : shiftState === "BATH"
                  ? "bg-gradient-to-br from-green-500 to-emerald-600 hover:from-green-400 hover:to-emerald-500 text-white animate-pulse"
                  : "bg-gradient-to-br from-purple-500 to-indigo-700 opacity-60 text-white cursor-not-allowed"
            }`}
          >
            <Smile
              size={22}
              className={
                shiftState === "WORKING" || shiftState === "BATH"
                  ? "text-white"
                  : "text-white opacity-60"
              }
            />
            <span>{shiftState === "BATH" ? "RETORNO BAÑO" : "IR AL BAÑO"}</span>
            {shiftState === "BATH" && (
              <span className="text-[8px] font-mono tracking-widest text-emerald-200">
                Corriendo...
              </span>
            )}
          </Button>

          {/* BREAK BUTTON */}
          <Button
            onClick={() =>
              handleMarkAction(
                shiftState === "BREAK" ? "break_fin" : "break_start",
              )
            }
            disabled={
              (shiftState !== "WORKING" && shiftState !== "BREAK") ||
              actionInProgress ||
              (shiftState === "WORKING" && estado?.yaUsoBreakHoy)
            }
            className={`h-20 font-black uppercase text-[10px] tracking-wider rounded-xl shadow-md transition-all duration-300 hover:scale-105 cursor-pointer flex flex-col justify-center items-center gap-1.5 ${
              shiftState === "WORKING"
                ? "bg-gradient-to-br from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-white"
                : shiftState === "BREAK"
                  ? "bg-gradient-to-br from-green-500 to-emerald-600 hover:from-green-400 hover:to-emerald-500 text-white animate-pulse"
                  : "bg-gradient-to-br from-amber-500 to-orange-600 opacity-60 text-white cursor-not-allowed"
            }`}
          >
            <Coffee
              size={22}
              className={
                shiftState === "WORKING" || shiftState === "BREAK"
                  ? "text-white"
                  : "text-white opacity-60"
              }
            />
            <span>
              {shiftState === "BREAK" ? "FIN BREAK" : "INICIAR BREAK"}
            </span>
            {shiftState === "BREAK" && (
              <span className="text-[8px] font-mono tracking-widest text-emerald-200">
                Corriendo...
              </span>
            )}
          </Button>

          {/* ALMUERZO BUTTON */}
          <Button
            onClick={() =>
              handleMarkAction(
                shiftState === "LUNCH" ? "almuerzo_fin" : "almuerzo_start",
              )
            }
            disabled={
              (shiftState !== "WORKING" && shiftState !== "LUNCH") ||
              actionInProgress ||
              (shiftState === "WORKING" && estado?.yaUsoAlmuerzoHoy)
            }
            className={`h-20 font-black uppercase text-[10px] tracking-wider rounded-xl shadow-md transition-all duration-300 hover:scale-105 cursor-pointer flex flex-col justify-center items-center gap-1.5 ${
              shiftState === "WORKING"
                ? "bg-gradient-to-br from-cyan-500 to-sky-700 hover:from-cyan-400 hover:to-sky-600 text-white"
                : shiftState === "LUNCH"
                  ? "bg-gradient-to-br from-green-500 to-emerald-600 hover:from-green-400 hover:to-emerald-500 text-white animate-pulse"
                  : "bg-gradient-to-br from-cyan-500 to-sky-700 opacity-60 text-white cursor-not-allowed"
            }`}
          >
            <Utensils
              size={22}
              className={
                shiftState === "WORKING" || shiftState === "LUNCH"
                  ? "text-white"
                  : "text-white opacity-60"
              }
            />
            <span>
              {shiftState === "LUNCH" ? "FIN ALMUERZO" : "INICIAR ALMUERZO"}
            </span>
            {shiftState === "LUNCH" && (
              <span className="text-[8px] font-mono tracking-widest text-emerald-200">
                Corriendo...
              </span>
            )}
          </Button>

          {/* SALIDA BUTTON */}
          <Button
            onClick={() => handleMarkAction("salida")}
            disabled={
              !["WORKING", "BREAK", "LUNCH", "BATH"].includes(shiftState) ||
              actionInProgress
            }
            className={`h-20 font-black uppercase text-[10px] tracking-wider rounded-xl shadow-md transition-all duration-300 hover:scale-105 cursor-pointer flex flex-col justify-center items-center gap-1.5 ${
              ["WORKING", "BREAK", "LUNCH", "BATH"].includes(shiftState)
                ? "bg-gradient-to-br from-rose-500 to-red-700 hover:from-rose-400 hover:to-red-600 text-white shadow-rose-950/20"
                : shiftState === "ENDED"
                  ? "bg-gradient-to-br from-rose-500 to-red-700 opacity-60 text-white cursor-not-allowed"
                  : "bg-slate-100 dark:bg-[#1f293d] border border-slate-200 dark:border-[#2e3f58] text-slate-400 dark:text-slate-500 cursor-not-allowed"
            }`}
          >
            <LogOut
              size={22}
              className={
                ["WORKING", "BREAK", "LUNCH", "BATH"].includes(shiftState)
                  ? "text-white"
                  : shiftState === "ENDED"
                    ? "text-white opacity-60"
                    : "text-slate-300 dark:text-slate-600"
              }
            />
            <span>SALIDA</span>
          </Button>

          {/* DOCUMENTOS BUTTON */}
          <Button
            onClick={() => setShowDocsModal(true)}
            className="h-20 w-full font-black uppercase text-[10px] tracking-wider rounded-xl shadow-md bg-gradient-to-br from-blue-600 to-indigo-800 hover:from-blue-500 hover:to-indigo-700 text-white transition-all duration-300 hover:scale-105 flex flex-col justify-center items-center gap-1.5 cursor-pointer border border-blue-500/20"
          >
            <FileText size={22} className="text-white" />
            <span>DOCUMENTOS</span>
          </Button>

          {/* RECIBOS POR HONORARIOS BUTTON */}
          <Button
            onClick={() => setShowReceiptsModal(true)}
            className="h-20 w-full font-black uppercase text-[10px] tracking-wider rounded-xl shadow-md bg-gradient-to-br from-violet-600 to-fuchsia-800 hover:from-violet-500 hover:to-fuchsia-700 text-white transition-all duration-300 hover:scale-105 flex flex-col justify-center items-center gap-1.5 cursor-pointer border border-violet-500/20"
          >
            <Receipt size={22} className="text-white" />
            <span>REC. HONORARIOS</span>
          </Button>
        </div>
      </section>

      {/* 3. TABLA DE REGISTROS (CENTRO) */}
      <section className="bg-white dark:bg-[#151c2c] border border-slate-200 dark:border-[#243049] rounded-xl p-5 shadow-lg text-slate-900 dark:text-white">
        <h3 className="text-xs font-bold uppercase tracking-widest text-sky-600 dark:text-[#00e5ff] mb-4 flex items-center gap-1.5">
          <Clock size={14} /> Historial de Timestamps del Día de Hoy
        </h3>

        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
          {timestampEntries.map((t, idx) => (
            <div
              key={idx}
              className={`bg-slate-50 dark:bg-[#0b0f19] border-t-4 ${t.color} rounded-lg p-3 text-center shadow-inner flex flex-col justify-center relative`}
            >
              <span className="text-[9px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-1.5 flex items-center justify-center gap-1">
                {t.label}
                {t.active && (
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                )}
              </span>

              <div className="flex flex-col items-center">
                <span
                  className={`text-xs font-bold font-mono ${t.active ? "text-emerald-500" : "text-slate-800 dark:text-white"}`}
                >
                  {t.start ? (
                    t.end ? (
                      <>
                        <span className="text-slate-800 dark:text-white">
                          {t.start}
                        </span>
                        <span className="text-slate-400 px-1">-</span>
                        <span className="text-slate-800 dark:text-white">
                          {t.end}
                        </span>
                      </>
                    ) : t.estimateMins > 0 ? (
                      <>
                        <span className="text-slate-800 dark:text-white">
                          {t.start}
                        </span>
                        <span className="text-slate-400 px-1">-</span>
                        <span className="text-slate-400">
                          {addMinutesToTime(t.start, t.estimateMins)}
                        </span>
                      </>
                    ) : (
                      <span className="text-slate-800 dark:text-white">
                        {t.start}
                      </span>
                    )
                  ) : (
                    <span className="text-slate-400">--:--</span>
                  )}
                </span>
                {t.subtext && (
                  <span className="text-[8px] font-bold text-rose-500 dark:text-rose-400 mt-0.5">
                    {t.subtext}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 4. PANEL GRID: MÉTRICAS + CALENDARIO */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch text-slate-900 dark:text-white">
        {/* MÉTRICAS */}
        <aside className="lg:col-span-5 flex flex-col gap-3">
          <div className="bg-white dark:bg-[#151c2c] border border-slate-200 dark:border-[#243049] rounded-xl p-4 flex items-center justify-between shadow-md">
            <h3 className="text-xs font-bold uppercase tracking-widest text-sky-600 dark:text-[#00e5ff] flex items-center gap-1.5">
              <Award size={14} /> Métricas de Desempeño
            </h3>
            <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 capitalize">
              Filtro: {timeFilter}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1">
            {[
              {
                t: "Asistencias",
                i: (
                  <Users
                    size={20}
                    className="text-emerald-500 dark:text-emerald-400"
                  />
                ),
                bg: "bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/20",
              },
              {
                t: "Puntual",
                i: (
                  <CheckCircle2
                    size={20}
                    className="text-cyan-600 dark:text-cyan-400"
                  />
                ),
                bg: "bg-cyan-50 dark:bg-cyan-500/10 border-cyan-200 dark:border-cyan-500/20",
              },
              {
                t: "Tardanza",
                i: (
                  <Clock
                    size={20}
                    className="text-amber-600 dark:text-amber-400"
                  />
                ),
                bg: "bg-amber-50 dark:bg-amber-500/10 border-amber-200 dark:border-amber-500/20",
              },
              {
                t: "Faltas",
                i: (
                  <XCircle
                    size={20}
                    className="text-rose-600 dark:text-rose-400"
                  />
                ),
                bg: "bg-rose-50 dark:bg-rose-500/10 border-rose-200 dark:border-rose-500/20",
              },
              {
                t: "Tiempo Tardanza",
                i: (
                  <Clock
                    size={20}
                    className="text-[#4f46e5] dark:text-[#818cf8]"
                  />
                ),
                bg: "bg-indigo-50 dark:bg-indigo-500/10 border-indigo-200 dark:border-indigo-500/20",
                runs: shiftState === "BREAK" || shiftState === "LUNCH",
              },
              {
                t: "Exceso de Baño",
                i: (
                  <HelpCircle
                    size={20}
                    className="text-purple-600 dark:text-purple-400"
                  />
                ),
                bg: "bg-purple-50 dark:bg-purple-500/10 border-purple-200 dark:border-purple-500/20",
                runs: shiftState === "BATH",
              },
              ...(userRole === "empleado"
                ? [
                    {
                      t: "Horas Laborales Mes",
                      i: (
                        <Clock
                          size={20}
                          className="text-sky-600 dark:text-sky-400"
                        />
                      ),
                      bg: "bg-sky-50 dark:bg-sky-500/10 border-sky-200 dark:border-sky-500/20",
                    },
                    {
                      t: "Horas Extras Mes",
                      i: (
                        <Clock
                          size={20}
                          className="text-violet-600 dark:text-violet-400"
                        />
                      ),
                      bg: "bg-violet-50 dark:bg-violet-500/10 border-violet-200 dark:border-violet-500/20",
                    },
                  ]
                : []),
            ].map((s, idx) => (
              <Card
                key={idx}
                className="border border-slate-200 dark:border-[#243049] shadow-md rounded-xl p-4 bg-white dark:bg-[#151c2c] flex flex-col justify-between transition-all duration-300 hover:shadow-xl hover:scale-[1.02]"
              >
                <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-3 block">
                  {s.t}
                </span>
                <div className="flex items-center justify-between w-full">
                  <span
                    className={`text-2xl xl:text-3xl font-black leading-none tracking-tighter tabular-nums ${
                      s.runs
                        ? "text-emerald-500 dark:text-emerald-400 font-mono animate-pulse"
                        : "text-sky-600 dark:text-[#00e5ff]"
                    }`}
                  >
                    {getMetricsValue(s.t)}
                  </span>
                  <div
                    className={`p-2.5 rounded-full border ${s.bg} flex-shrink-0 shadow-inner`}
                  >
                    {s.i}
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </aside>

        {/* CALENDARIO */}
        <main className="lg:col-span-7 bg-white dark:bg-[#151c2c] border border-slate-200 dark:border-[#243049] rounded-xl shadow-xl overflow-hidden flex flex-col min-h-[450px]">
          <div className="p-4 border-b border-slate-200 dark:border-[#243049] flex justify-between items-center bg-white dark:bg-[#151c2c]">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-sky-600 dark:text-[#00e5ff]">
                Registro Mensual
              </p>
              <h2 className="text-lg font-black text-slate-900 dark:text-white">
                {monthLabel} {displayedAnio}
              </h2>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  const nuevoMes = Number(mes) === 1 ? 12 : Number(mes) - 1;
                  const nuevoAnio =
                    Number(mes) === 1 ? Number(anio) - 1 : Number(anio);
                  setMes(String(nuevoMes).padStart(2, "0"));
                  setAnio(String(nuevoAnio));
                }}
                className="text-[10px] font-black uppercase px-3 h-9 rounded-lg border border-slate-200 dark:border-[#243049] bg-white dark:bg-[#0b0f19] hover:bg-slate-100 dark:hover:bg-[#1a2336] text-slate-700 dark:text-slate-200"
              >
                ← Anterior
              </button>
              <button
                onClick={() => {
                  const hoyMes = (new Date().getMonth() + 1)
                    .toString()
                    .padStart(2, "0");
                  const hoyAnio = new Date().getFullYear().toString();
                  if (mes === hoyMes && anio === hoyAnio) return;
                  const nuevoMes = Number(mes) === 12 ? 1 : Number(mes) + 1;
                  const nuevoAnio =
                    Number(mes) === 12 ? Number(anio) + 1 : Number(anio);
                  setMes(String(nuevoMes).padStart(2, "0"));
                  setAnio(String(nuevoAnio));
                }}
                disabled={
                  mes ===
                    (new Date().getMonth() + 1).toString().padStart(2, "0") &&
                  anio === new Date().getFullYear().toString()
                }
                className="text-[10px] font-black uppercase px-3 h-9 rounded-lg border border-slate-200 dark:border-[#243049] bg-white dark:bg-[#0b0f19] hover:bg-slate-100 dark:hover:bg-[#1a2336] text-slate-700 dark:text-slate-200 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Siguiente →
              </button>
            </div>
          </div>

          {/* Días de la semana */}
          <div className="grid grid-cols-7 bg-slate-50 dark:bg-[#0b0f19]/70 border-b border-slate-200 dark:border-[#243049] uppercase">
            {["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"].map((d) => (
              <div
                key={d}
                className="text-center py-2 text-[9px] font-black text-slate-500 dark:text-slate-400"
              >
                {d}
              </div>
            ))}
          </div>

          {/* Grid de días */}
          <div className="grid grid-cols-7 divide-x divide-y divide-slate-200 dark:divide-[#243049]/50 bg-white dark:bg-[#151c2c] flex-1">
            {Array.from({ length: 42 }).map((_, index) => {
              const dayNumber = index - firstWeekday + 1;
              const esDiaValido = dayNumber > 0 && dayNumber <= daysInMonth;
              const info = esDiaValido
                ? calendarData.find((d: any) => d.dia === dayNumber)
                : null;

              const fecha = new Date(Number(anio), Number(mes) - 1, dayNumber);
              const esFinDeSemana = [0, 6].includes(fecha.getDay());
              const esHoy =
                esDiaValido &&
                dayNumber === new Date().getDate() &&
                mes ===
                  (new Date().getMonth() + 1).toString().padStart(2, "0") &&
                anio === new Date().getFullYear().toString();
              const esFuturo = esDiaValido && fecha > new Date() && !esHoy;

              const getClaseColor = () => {
                if (!esDiaValido) return "bg-transparent";
                if (esFuturo) return "bg-transparent"; // Días futuros sin color

                if (info) {
                  switch (info.color) {
                    case "emerald":
                      return "bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800";
                    case "amber":
                      return "bg-amber-100 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800";
                    case "rose":
                      return "bg-rose-100 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800";
                    case "purple":
                      return "bg-purple-100 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-800";
                    default:
                      return "bg-slate-50/50 dark:bg-transparent";
                  }
                }

                return "bg-slate-50/50 dark:bg-transparent";
              };

              return (
                <div
                  key={index}
                  onClick={() => {
                    if (!esDiaValido || esFuturo) return;
                    setSelectedDayInfo({ day: dayNumber, mes, anio });
                  }}
                  className={`p-2.5 transition-all flex flex-col justify-between min-h-[52px]
                    ${!esDiaValido ? "opacity-0 pointer-events-none" : ""}
                    ${esDiaValido && !esFuturo ? "cursor-pointer hover:brightness-95 dark:hover:bg-white/5" : ""}
                    ${esHoy ? "ring-2 ring-inset ring-sky-500 dark:ring-[#00e5ff]" : ""}
                    ${getClaseColor()}`}
                >
                  <span
                    className={`text-[10px] font-black ${esHoy ? "text-sky-600 dark:text-[#00e5ff]" : "text-slate-400 dark:text-slate-500"}`}
                  >
                    {esDiaValido ? dayNumber : ""}
                  </span>
                  {info && info.valor && (
                    <div className="text-[8px] font-black uppercase text-center mt-1 leading-tight">
                      {info.valor}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </main>
      </div>

      {/* MODALES */}
      <BanosModal
        open={banosModalOpen}
        onOpenChange={setBanosModalOpen}
        banos={banos}
        currentUserName={selectedEmployee}
        onBanoSelected={(bano) => {
          startBanoUsage(bano.id, bano.nombre, selectedEmployee);
          setBanos((prev) =>
            prev.map((item) =>
              item.id === bano.id
                ? {
                    ...item,
                    estado: "ocupado",
                    usuarioActual: selectedEmployee,
                  }
                : item,
            ),
          );
          handleMarkAction("baño_start");
        }}
      />

      {/* MODAL DOCUMENTOS */}
      <Dialog open={showDocsModal} onOpenChange={setShowDocsModal}>
        <DialogContent className="max-w-2xl bg-white dark:bg-[#151c2c] border border-slate-200 dark:border-[#243049] text-slate-900 dark:text-white rounded-xl shadow-2xl p-6">
          <DialogHeader className="border-b border-slate-200 dark:border-[#243049] pb-4">
            <DialogTitle className="text-xl font-black text-sky-600 dark:text-[#00e5ff] flex items-center gap-2">
              <FileText size={24} />
              Gestión de Documentos Personales
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Aquí puedes ver, descargar y cargar tus documentos y constancias
              de trabajo oficiales.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 my-4 max-h-[250px] overflow-y-auto pr-1">
            <h4 className="text-xs font-black uppercase text-slate-500 dark:text-slate-400 tracking-wider">
              Mis Documentos Registrados ({documentsList.length})
            </h4>
            <div className="flex flex-col gap-2">
              {documentsList.map((doc) => (
                <div
                  key={doc.id}
                  className="flex justify-between items-center bg-slate-50 dark:bg-[#0b0f19] border border-slate-200 dark:border-[#243049] rounded-lg p-3 hover:shadow-sm transition-shadow"
                >
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-sky-100 dark:bg-sky-950/40 rounded-lg text-sky-600 dark:text-sky-400">
                      <FileText size={18} />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-800 dark:text-white truncate max-w-[250px]">
                        {doc.name}
                      </p>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold">
                        {doc.category} · {doc.size} · Subido el {doc.date}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() =>
                        alert(`Simulando descarga de: ${doc.name}`)
                      }
                      className="text-slate-500 dark:text-slate-400 hover:text-sky-600 dark:hover:text-[#00e5ff] hover:bg-slate-100 dark:hover:bg-[#1a2336] h-8 w-8 rounded-lg cursor-pointer"
                      title="Descargar documento"
                    >
                      <Download size={16} />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => {
                        const filtered = documentsList.filter(
                          (d) => d.id !== doc.id,
                        );
                        setDocumentsList(filtered);
                        localStorage.setItem(
                          "majo_documents",
                          JSON.stringify(filtered),
                        );
                      }}
                      className="text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-[#1a2336] h-8 w-8 rounded-lg cursor-pointer"
                      title="Eliminar documento"
                    >
                      <Trash2 size={16} />
                    </Button>
                  </div>
                </div>
              ))}
              {documentsList.length === 0 && (
                <div className="text-center py-6 text-slate-400 border border-dashed border-slate-200 dark:border-[#243049] rounded-lg">
                  <p className="text-xs font-semibold">
                    No tienes documentos registrados en este momento.
                  </p>
                </div>
              )}
            </div>
          </div>

          <Separator className="bg-slate-200 dark:bg-[#243049] my-2" />

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newDocName.trim()) return;
              const newDoc = {
                id: Date.now().toString(),
                name: newDocName.endsWith(".pdf")
                  ? newDocName
                  : `${newDocName}.pdf`,
                category: newDocCategory,
                date: new Date().toISOString().split("T")[0],
                size: `${(Math.random() * 2 + 0.5).toFixed(1)} MB`,
              };
              const updated = [...documentsList, newDoc];
              setDocumentsList(updated);
              localStorage.setItem("majo_documents", JSON.stringify(updated));
              setNewDocName("");
              setNewDocCategory("Otros");
            }}
            className="space-y-4"
          >
            <h4 className="text-xs font-black uppercase text-slate-500 dark:text-slate-400 tracking-wider">
              Cargar Nuevo Documento (Simulado)
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-500 dark:text-slate-300 uppercase">
                  Nombre del Documento
                </label>
                <input
                  type="text"
                  placeholder="Ej. Constancia_Estudios"
                  value={newDocName}
                  onChange={(e) => setNewDocName(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-[#0b0f19] border border-slate-200 dark:border-[#243049] text-xs font-bold text-slate-800 dark:text-white rounded-lg h-9 px-3 outline-none focus:ring-1 focus:ring-sky-500 dark:focus:ring-[#00e5ff]"
                  required
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-500 dark:text-slate-300 uppercase">
                  Categoría
                </label>
                <Select
                  onValueChange={setNewDocCategory}
                  value={newDocCategory}
                >
                  <SelectTrigger className="w-full bg-slate-50 dark:bg-[#0b0f19] border border-slate-200 dark:border-[#243049] text-xs font-semibold text-slate-800 dark:text-white h-9 rounded-lg">
                    <SelectValue placeholder="Seleccione..." />
                  </SelectTrigger>
                  <SelectContent className="bg-white dark:bg-[#151c2c] border border-slate-200 dark:border-[#243049] text-slate-800 dark:text-white">
                    {[
                      "Contrato",
                      "CV",
                      "Identificación",
                      "Certificado",
                      "Otros",
                    ].map((cat) => (
                      <SelectItem
                        key={cat}
                        value={cat}
                        className="font-bold text-[11px] hover:bg-slate-100 dark:hover:bg-[#24334a]"
                      >
                        {cat}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="border border-dashed border-slate-200 dark:border-[#243049] rounded-lg p-3 text-center bg-slate-50 dark:bg-[#0b0f19]/30 flex flex-col justify-center items-center gap-1 hover:bg-slate-100/50 dark:hover:bg-[#0b0f19]/50 transition-colors">
              <UploadCloud
                size={24}
                className="text-slate-400 dark:text-slate-500"
              />
              <p className="text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase">
                Selección de Archivo Simulada
              </p>
              <p className="text-[9px] text-slate-400">
                El sistema procesará el archivo cargado de forma local.
              </p>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <DialogClose asChild>
                <Button
                  type="button"
                  variant="outline"
                  className="text-xs font-black uppercase tracking-wider rounded-lg h-9 px-4 border-slate-200 dark:border-[#243049] bg-white dark:bg-[#0b0f19] hover:bg-slate-100 dark:hover:bg-[#1e293b] cursor-pointer"
                >
                  Cerrar
                </Button>
              </DialogClose>
              <Button
                type="submit"
                className="text-xs font-black uppercase tracking-wider bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white rounded-lg h-9 px-5 flex items-center gap-1.5 shadow-md shadow-sky-950/20 hover:scale-[1.02] transition-transform cursor-pointer"
              >
                <Plus size={14} />
                Agregar Documento
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* MODAL RECIBOS POR HONORARIOS */}
      <Dialog open={showReceiptsModal} onOpenChange={setShowReceiptsModal}>
        <DialogContent className="max-w-2xl bg-white dark:bg-[#151c2c] border border-slate-200 dark:border-[#243049] text-slate-900 dark:text-white rounded-xl shadow-2xl p-6">
          <DialogHeader className="border-b border-slate-200 dark:border-[#243049] pb-4">
            <DialogTitle className="text-xl font-black text-violet-600 dark:text-[#c084fc] flex items-center gap-2">
              <Receipt size={24} />
              Declaración de Recibos por Honorarios
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Registra tu facturación mensual de recibos por honorarios emitidos
              para la empresa.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 my-4 max-h-[180px] overflow-y-auto pr-1">
            <h4 className="text-xs font-black uppercase text-slate-500 dark:text-slate-400 tracking-wider">
              Historial de Recibos Registrados ({receiptsList.length})
            </h4>
            <div className="flex flex-col gap-2">
              {receiptsList.map((rec) => (
                <div
                  key={rec.id}
                  className="flex justify-between items-center bg-slate-50 dark:bg-[#0b0f19] border border-slate-200 dark:border-[#243049] rounded-lg p-3 hover:shadow-sm transition-shadow"
                >
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-violet-100 dark:bg-violet-950/40 rounded-lg text-violet-600 dark:text-violet-400">
                      <Receipt size={18} />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-800 dark:text-white">
                        {rec.number} ·{" "}
                        <span className="text-emerald-600 dark:text-emerald-400 font-mono font-bold">
                          S/. {rec.amount.toLocaleString()}
                        </span>
                      </p>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold font-mono">
                        Mes: {rec.month} · Declarado el {rec.date}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span
                      className={`text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                        rec.status === "Aprobado"
                          ? "bg-emerald-50 dark:bg-emerald-950/45 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800"
                          : "bg-amber-50 dark:bg-amber-950/45 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800"
                      }`}
                    >
                      {rec.status}
                    </span>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() =>
                        alert(`Descargando comprobante fiscal: ${rec.number}`)
                      }
                      className="text-slate-500 dark:text-slate-400 hover:text-violet-600 dark:hover:text-violet-400 hover:bg-slate-100 dark:hover:bg-[#1a2336] h-8 w-8 rounded-lg cursor-pointer"
                      title="Descargar Comprobante"
                    >
                      <Download size={15} />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <Separator className="bg-slate-200 dark:bg-[#243049] my-2" />

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!receiptNumber.trim() || !receiptAmount) return;
              const newRec = {
                id: Date.now().toString(),
                month:
                  MESES.find((m) => m.value === receiptMonth)?.label ??
                  "Octubre",
                number: receiptNumber,
                amount: parseFloat(receiptAmount),
                date: new Date().toISOString().split("T")[0],
                status: "Pendiente",
              };
              const updated = [newRec, ...receiptsList];
              setReceiptsList(updated);
              localStorage.setItem("majo_receipts", JSON.stringify(updated));
              setReceiptNumber("");
              setReceiptAmount("");
            }}
            className="space-y-4"
          >
            <h4 className="text-xs font-black uppercase text-slate-500 dark:text-slate-400 tracking-wider">
              Declarar Nuevo Recibo por Honorarios
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-500 dark:text-slate-300 uppercase">
                  Mes de Facturación
                </label>
                <Select onValueChange={setReceiptMonth} value={receiptMonth}>
                  <SelectTrigger className="w-full bg-slate-50 dark:bg-[#0b0f19] border border-slate-200 dark:border-[#243049] text-xs font-semibold text-slate-800 dark:text-white h-9 rounded-lg">
                    <SelectValue placeholder="Seleccione..." />
                  </SelectTrigger>
                  <SelectContent className="bg-white dark:bg-[#151c2c] border border-slate-200 dark:border-[#243049] text-slate-800 dark:text-white">
                    {MESES.map((m) => (
                      <SelectItem
                        key={m.value}
                        value={m.value}
                        className="font-bold text-[11px] hover:bg-slate-100 dark:hover:bg-[#24334a]"
                      >
                        {m.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-500 dark:text-slate-300 uppercase">
                  Número de Recibo
                </label>
                <input
                  type="text"
                  placeholder="Ej. E001-0062"
                  value={receiptNumber}
                  onChange={(e) => setReceiptNumber(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-[#0b0f19] border border-slate-200 dark:border-[#243049] text-xs font-bold text-slate-800 dark:text-white rounded-lg h-9 px-3 outline-none focus:ring-1 focus:ring-violet-500 dark:focus:ring-[#c084fc]"
                  required
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-500 dark:text-slate-300 uppercase">
                  Monto Total (S/.)
                </label>
                <input
                  type="number"
                  placeholder="1500"
                  value={receiptAmount}
                  onChange={(e) => setReceiptAmount(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-[#0b0f19] border border-slate-200 dark:border-[#243049] text-xs font-bold text-slate-800 dark:text-white rounded-lg h-9 px-3 outline-none focus:ring-1 focus:ring-violet-500 dark:focus:ring-[#c084fc]"
                  min="1"
                  required
                />
              </div>
            </div>

            <div className="border border-dashed border-slate-200 dark:border-[#243049] rounded-lg p-2.5 text-center bg-slate-50 dark:bg-[#0b0f19]/30 flex justify-center items-center gap-2 hover:bg-slate-100/50 dark:hover:bg-[#0b0f19]/50 transition-colors">
              <UploadCloud
                size={24}
                className="text-slate-400 dark:text-slate-500"
              />
              <div>
                <p className="text-[9px] font-black text-slate-500 dark:text-slate-400 uppercase leading-none">
                  Adjuntar Archivo XML / PDF (Simulado)
                </p>
                <p className="text-[8px] text-slate-400 mt-1">
                  El archivo se guardará virtualmente para RRHH.
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <DialogClose asChild>
                <Button
                  type="button"
                  variant="outline"
                  className="text-xs font-black uppercase tracking-wider rounded-lg h-9 px-4 border-slate-200 dark:border-[#243049] bg-white dark:bg-[#0b0f19] hover:bg-slate-100 dark:hover:bg-[#1e293b] cursor-pointer"
                >
                  Cerrar
                </Button>
              </DialogClose>
              <Button
                type="submit"
                className="text-xs font-black uppercase tracking-wider bg-gradient-to-r from-violet-600 to-fuchsia-700 hover:from-violet-500 hover:to-fuchsia-600 text-white rounded-lg h-9 px-5 flex items-center gap-1.5 shadow-md shadow-violet-950/20 hover:scale-[1.02] transition-transform cursor-pointer"
              >
                <Send size={14} />
                Registrar Recibo
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* MODAL DETALLE DEL DÍA */}
      <Dialog
        open={!!selectedDayInfo}
        onOpenChange={(open) => {
          if (!open) setSelectedDayInfo(null);
        }}
      >
        <DialogContent className="max-w-md bg-white dark:bg-[#151c2c] border border-slate-200 dark:border-[#243049] text-slate-900 dark:text-white rounded-xl shadow-2xl p-6">
          <DialogHeader className="border-b border-slate-200 dark:border-[#243049] pb-4">
            <DialogTitle className="text-xl font-black text-sky-600 dark:text-[#00e5ff] flex items-center gap-2">
              <Clock size={22} />
              Registros del día {selectedDayInfo?.day}
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {selectedDayInfo && (
                <>
                  {MESES.find((m) => m.value === selectedDayInfo.mes)?.label}{" "}
                  {selectedDayInfo.anio} ·{" "}
                  <span className="font-bold text-slate-600 dark:text-slate-300">
                    {selectedEmployee}
                  </span>
                </>
              )}
            </DialogDescription>
          </DialogHeader>

          <div className="mt-4 space-y-3">
            {(() => {
              if (!selectedDayInfo) return null;
              const dayEntry = (calendarData || []).find(
                (c: any) =>
                  c.dia === selectedDayInfo.day &&
                  c.mes === selectedDayInfo.mes &&
                  c.anio === selectedDayInfo.anio,
              );
              const reg = estado || {};

              const todayDay = new Date().getDate();
              const todayMes = (new Date().getMonth() + 1)
                .toString()
                .padStart(2, "0");
              const todayAnio = new Date().getFullYear().toString();
              const isCurrentActiveDay =
                selectedDayInfo.day === todayDay &&
                selectedDayInfo.mes === todayMes &&
                selectedDayInfo.anio === todayAnio;

              const estadoHoy = reg as AsistenciaEstado;
              const records = [
                {
                  label: "Entrada",
                  icon: <LogIn size={15} className="text-emerald-500" />,
                  value: isCurrentActiveDay
                    ? estadoHoy.horaEntrada
                    : (dayEntry?.horaEntrada ?? null),
                  color: "emerald",
                },
                {
                  label: "Inicio Break",
                  icon: <Coffee size={15} className="text-amber-500" />,
                  value: isCurrentActiveDay
                    ? estadoHoy.horaBreakInicio
                    : (dayEntry?.horaBreakInicio ?? null),
                  color: "amber",
                },
                {
                  label: "Fin Break",
                  icon: <Coffee size={15} className="text-amber-400" />,
                  value: isCurrentActiveDay
                    ? estadoHoy.horaBreakFin
                    : (dayEntry?.horaBreakFin ?? null),
                  color: "amber",
                },
                {
                  label: "Inicio Almuerzo",
                  icon: <Utensils size={15} className="text-orange-500" />,
                  value: isCurrentActiveDay
                    ? estadoHoy.horaAlmuerzoInicio
                    : (dayEntry?.horaAlmuerzoInicio ?? null),
                  color: "orange",
                },
                {
                  label: "Fin Almuerzo",
                  icon: <Utensils size={15} className="text-orange-400" />,
                  value: isCurrentActiveDay
                    ? estadoHoy.horaAlmuerzoFin
                    : (dayEntry?.horaAlmuerzoFin ?? null),
                  color: "orange",
                },
                {
                  label: "Inicio Baño",
                  icon: <Smile size={15} className="text-purple-500" />,
                  value: isCurrentActiveDay
                    ? estadoHoy.horaBanoInicio
                    : (dayEntry?.horaBanoInicio ?? null),
                  color: "purple",
                },
                {
                  label: "Fin Baño",
                  icon: <Smile size={15} className="text-purple-400" />,
                  value: isCurrentActiveDay
                    ? estadoHoy.horaBanoFin
                    : (dayEntry?.horaBanoFin ?? null),
                  color: "purple",
                },
                {
                  label: "Salida",
                  icon: <LogOut size={15} className="text-rose-500" />,
                  value: isCurrentActiveDay
                    ? estadoHoy.horaSalida
                    : (dayEntry?.horaSalida ?? null),
                  color: "rose",
                },
              ];

              const hasAny = records.some((r) => r.value);

              if (!hasAny || dayEntry?.tipo === "falta") {
                return (
                  <div className="flex flex-col items-center justify-center py-8 gap-3 text-center">
                    <XCircle
                      size={36}
                      className="text-slate-300 dark:text-slate-600"
                    />
                    <p className="text-sm font-bold text-slate-400 dark:text-slate-500">
                      Sin registros para este día
                    </p>
                    <p className="text-[11px] text-slate-400 dark:text-slate-600">
                      Falto.
                    </p>
                  </div>
                );
              }

              return (
                <div className="flex flex-col gap-2">
                  {dayEntry && (
                    <div
                      className={`text-[9px] font-black uppercase tracking-widest px-3 py-1.5 rounded-full border w-fit mb-1 ${
                        dayEntry.tipo === "asistencia"
                          ? "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-600/30"
                          : dayEntry.tipo === "tardanza"
                            ? "bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-600/30"
                            : "bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-600/30"
                      }`}
                    >
                      Estado: {dayEntry.tipo}
                    </div>
                  )}

                  {(() => {
                    const excesoBano = isCurrentActiveDay
                      ? (estado?.excesoBanoHoy ?? 0)
                      : (dayEntry?.excesoBano ?? 0);
                    const excesoBreak = isCurrentActiveDay
                      ? (estado?.excesoBreakHoy ?? 0)
                      : (dayEntry?.excesoBreak ?? 0);
                    const excesoAlmuerzo = isCurrentActiveDay
                      ? (estado?.excesoAlmuerzoHoy ?? 0)
                      : (dayEntry?.excesoAlmuerzo ?? 0);
                    const horasExtras = isCurrentActiveDay
                      ? (dayEntry?.horasExtras ?? 0)
                      : (dayEntry?.horasExtras ?? 0);
                    const tardanza = isCurrentActiveDay
                      ? (estado?.tardanzaHoy ?? 0)
                      : (dayEntry?.tardanzaMinutos ?? 0);

                    const hasExcesos =
                      excesoBano > 0 ||
                      excesoBreak > 0 ||
                      excesoAlmuerzo > 0 ||
                      horasExtras > 0 ||
                      tardanza > 0;

                    if (!hasExcesos) return null;

                    return (
                      <div className="mt-2 grid grid-cols-1 gap-2">
                        {tardanza > 0 && (
                          <div className="flex items-center justify-between bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/30 rounded-lg px-4 py-2">
                            <div className="flex items-center gap-2">
                              <Clock size={16} className="text-amber-600" />
                              <span className="text-xs font-bold">
                                Tardanza
                              </span>
                            </div>
                            <span className="text-xs font-mono font-black text-amber-700 dark:text-amber-400">
                              {tardanza} min
                            </span>
                          </div>
                        )}
                        {excesoBreak > 0 && (
                          <div className="flex items-center justify-between bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/30 rounded-lg px-4 py-2">
                            <div className="flex items-center gap-2">
                              <Coffee size={16} className="text-amber-600" />
                              <span className="text-xs font-bold">
                                Exceso Break
                              </span>
                            </div>
                            <span className="text-xs font-mono font-black text-amber-700 dark:text-amber-400">
                              {excesoBreak} min
                            </span>
                          </div>
                        )}
                        {excesoAlmuerzo > 0 && (
                          <div className="flex items-center justify-between bg-orange-50 dark:bg-orange-950/30 border border-orange-200 dark:border-orange-800/30 rounded-lg px-4 py-2">
                            <div className="flex items-center gap-2">
                              <Utensils size={16} className="text-orange-600" />
                              <span className="text-xs font-bold">
                                Exceso Almuerzo
                              </span>
                            </div>
                            <span className="text-xs font-mono font-black text-orange-700 dark:text-orange-400">
                              {excesoAlmuerzo} min
                            </span>
                          </div>
                        )}
                        {excesoBano > 0 && (
                          <div className="flex items-center justify-between bg-purple-50 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-800/30 rounded-lg px-4 py-2">
                            <div className="flex items-center gap-2">
                              <HelpCircle
                                size={16}
                                className="text-purple-600"
                              />
                              <span className="text-xs font-bold">
                                Exceso Baño
                              </span>
                            </div>
                            <span className="text-xs font-mono font-black text-purple-700 dark:text-purple-400">
                              {excesoBano} min
                            </span>
                          </div>
                        )}
                        {horasExtras > 0 && (
                          <div className="flex items-center justify-between bg-violet-50 dark:bg-violet-950/30 border border-violet-200 dark:border-violet-800/30 rounded-lg px-4 py-2">
                            <div className="flex items-center gap-2">
                              <Clock size={16} className="text-violet-600" />
                              <span className="text-xs font-bold">
                                Horas Extras
                              </span>
                            </div>
                            <span className="text-xs font-mono font-black text-violet-700 dark:text-violet-400">
                              {horasExtras} min
                            </span>
                          </div>
                        )}
                      </div>
                    );
                  })()}

                  {records.map((r, i) =>
                    r.value ? (
                      <div
                        key={i}
                        className="flex items-center justify-between bg-slate-50 dark:bg-[#0b0f19] border border-slate-200 dark:border-[#243049] rounded-lg px-4 py-2.5"
                      >
                        <div className="flex items-center gap-2.5">
                          {r.icon}
                          <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
                            {r.label}
                          </span>
                        </div>
                        <span className="text-xs font-black text-slate-800 dark:text-white font-mono tabular-nums">
                          {r.value}
                        </span>
                      </div>
                    ) : null,
                  )}
                </div>
              );
            })()}
          </div>

          <div className="flex justify-end mt-5 pt-4 border-t border-slate-200 dark:border-[#243049]">
            <DialogClose asChild>
              <Button
                type="button"
                variant="outline"
                className="text-xs font-black uppercase tracking-wider rounded-lg h-9 px-5 border-slate-200 dark:border-[#243049] bg-white dark:bg-[#0b0f19] hover:bg-slate-100 dark:hover:bg-[#1e293b] cursor-pointer"
              >
                Cerrar
              </Button>
            </DialogClose>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Pencil({ size }: { size: number }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
    </svg>
  );
}
