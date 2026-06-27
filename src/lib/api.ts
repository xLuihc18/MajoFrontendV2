/**
 * Cliente HTTP centralizado para conectar con el backend NestJS.
 * Todas las llamadas a la API pasan por aquí.
 *
 * Ubicación: src/lib/api.ts
 */

import axios from "axios";

export const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001",
  headers: {
    "Content-Type": "application/json",
  },
  // Tiempo máximo de espera por request: 10 segundos
  timeout: 10000,
});

// ---------------------------------------------------------------------------
// INTERCEPTOR DE REQUEST
// Aquí puedes inyectar el token de autenticación automáticamente
// cuando implementes login. Por ahora lo deja pasar sin token.
// ---------------------------------------------------------------------------
api.interceptors.request.use(
  (config) => {
    // Ejemplo para cuando tengas auth:
    // const token = localStorage.getItem("token");
    // if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  },
  (error) => Promise.reject(error),
);

// ---------------------------------------------------------------------------
// INTERCEPTOR DE RESPONSE
// Captura errores globales (401, 403, 500, etc.) en un solo lugar.
// ---------------------------------------------------------------------------
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;

    if (status === 401) {
      console.error("[API] No autorizado — redirigir a login");
      // router.push("/login") cuando tengas auth
    }

    if (status === 403) {
      console.error("[API] Acceso denegado");
    }

    if (status >= 500) {
      console.error("[API] Error del servidor:", error.response?.data);
    }

    return Promise.reject(error);
  },
);