export interface Metricas {
  asistencias: number;
  puntual: number;
  tardanzas: number;
  faltas: number;
  tiempoTardanzaSegundos: number;
  excesoBanoSegundos: number;
  horasLaboralesSegundos: number;
  horasExtrasSegundos: number;
  ultimoBanoDuracionSegundos?: number | null;
}