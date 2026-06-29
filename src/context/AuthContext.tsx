"use client";

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
} from "react";

// --- TIPO DE USUARIO ---
interface Usuario {
  id: number;
  usuario: string;
  correo_empresarial: string | null;
  estado: string;
  creado_en: string;
  actualizado_en: string;
}

// --- TIPO DEL CONTEXTO ---
interface AuthContextType {
  usuario: Usuario | null;
  isLoading: boolean;
  login: (data: LoginData) => Promise<void>;
  logout: () => void;
  setUsuario: (usuario: Usuario | null) => void;
  isAuthenticated: boolean;
}

// --- TIPO PARA EL LOGIN ---
interface LoginData {
  usuario: string;
  password: string;
}

// --- CREAR EL CONTEXTO ---
const AuthContext = createContext<AuthContextType | undefined>(undefined);

// --- PROVIDER ---
export function AuthProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // --- CARGAR SESIÓN AL INICIAR ---
  useEffect(() => {
    const cargarSesion = () => {
      try {
        const sesion = localStorage.getItem("usuarioSesion");
        if (sesion) {
          const usuarioData = JSON.parse(sesion);
          // 🔥 Normalizar ID a number
          usuarioData.id = Number(usuarioData.id);
          setUsuario(usuarioData);
        }
      } catch (error) {
        console.error("Error al cargar sesión:", error);
      } finally {
        setIsLoading(false);
      }
    };

    cargarSesion();
  }, []);

  // --- LOGIN ---
  const login = async (data: LoginData) => {
    setIsLoading(true);
    try {
      const response = await fetch("http://localhost:3001/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          usuario: data.usuario,
          password: data.password,
        }),
      });

      const result = await response.json();
      result.usuario.id = Number(result.usuario.id);
      setUsuario(result.usuario);
      localStorage.setItem("usuarioSesion", JSON.stringify(result.usuario));

      if (!response.ok) {
        throw new Error(result.message || "Credenciales incorrectas");
      }

      // Guardar usuario en el estado y localStorage
      setUsuario(result.usuario);
      localStorage.setItem("usuarioSesion", JSON.stringify(result.usuario));
    } finally {
      setIsLoading(false);
    }
  };

  // --- LOGOUT ---
  const logout = () => {
    setUsuario(null);
    localStorage.removeItem("usuarioSesion");
  };

  const isAuthenticated = !!usuario;

  return (
    <AuthContext.Provider
      value={{
        usuario,
        isLoading,
        login,
        logout,
        setUsuario,
        isAuthenticated,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// --- HOOK PERSONALIZADO ---
export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth debe ser usado dentro de un AuthProvider");
  }
  return context;
}
