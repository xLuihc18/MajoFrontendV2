"use client";

import { useState, useEffect } from "react";
import { AdminDashboard } from "@/features/dashboard/components/AdminDashboard";
import { ControlAsistencia } from "@/features/dashboard/components/ControlAsistencia";
import { useRouter } from "next/navigation";

/** * --- CONFIGURACIÓN DE ROLES ---
 * Edita este objeto si necesitas añadir nuevos niveles de acceso 
 * en el futuro o si cambian los nombres en tu base de datos.
 */
const ROLES = {
    ADMIN: "admin",
    SUPERVISOR: "supervisor",
    EMPLEADO: "empleado",
    PRACTICANTE: "practicante"
};

function DashboardLoading() {
    return (
        <div className="flex min-h-[calc(100vh-64px)] items-center justify-center bg-slate-100 font-inter dark:bg-[#0b0f19]">
            <div className="rounded-md border border-slate-200 bg-white px-6 py-5 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-[#0061bd] border-t-transparent" />
                <p className="mt-4 text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-300">
                    Cargando panel
                </p>
            </div>
        </div>
    );
}

export default function DashboardPage() {
    const router = useRouter();
    const [isLoading, setIsLoading] = useState(true);
    const [userRole, setUserRole] = useState<string | null>(null);

    useEffect(() => {
        try {
            const sesion = localStorage.getItem("usuarioSesion");
            
            if (!sesion) {
                console.log("⚠️ No hay sesión, redirigiendo al login...");
                router.push("/login");
                return;
            }

            const usuario = JSON.parse(sesion);
            
            /** * --- LÓGICA DE DETECCIÓN DE ROL ---
             * Extrae el rol del JSON de sesión. 
             * Ajusta esta lógica si la estructura de tu objeto 'usuario' cambia.
             */
            const rol = usuario.roles?.nombre || 
                       (usuario.id_rol === "1" ? ROLES.ADMIN : ROLES.EMPLEADO);
            
            setUserRole(rol);
            setIsLoading(false);
            
        } catch (error) {
            console.error("❌ Error en DashboardPage:", error);
            router.push("/login");
        }
    }, [router]);

    if (isLoading) return <DashboardLoading />;

    if (!userRole) {
        return (
            <div className="flex min-h-screen items-center justify-center">
                <p className="text-red-500 font-bold">Error: Rol no identificado</p>
            </div>
        );
    }

    /** * --- RENDERIZADO CONDICIONAL ---
     * EDITABLE: Aquí defines quién ve qué panel.
     * Los roles operativos (Supervisor, Practicante, Empleado) acceden a ControlAsistencia.
     */
    return (
        <>
            {userRole === ROLES.ADMIN ? (
                <AdminDashboard />
            ) : (
                /* Todos los roles operativos acceden aquí */
                <ControlAsistencia />
            )}
        </>
    );
}