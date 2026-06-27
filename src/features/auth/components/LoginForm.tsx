"use client";

import Image from "next/image";
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Checkbox } from "@/components/ui/checkbox"
import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";  

export function LoginForm({ className }: { className?: string }) {
  const router = useRouter();
  const { login, isLoading: authLoading } = useAuth(); 
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMsg("");

    const form = e.target as HTMLFormElement;
    const inputValue = (form.elements.namedItem("email") as HTMLInputElement).value;
    const passwordValue = (form.elements.namedItem("password") as HTMLInputElement).value;

    try {
      //USAR EL CONTEXTO EN LUGAR DE FETCH DIRECTO
      await login({ 
        usuario: inputValue, 
        password: passwordValue 
      });
      
      //Si el login es exitoso, el contexto ya guardó el usuario
      // Solo redirigimos
      router.push("/menu_principal");
      
    } catch (error: any) {
      // El error viene del contexto
      setErrorMsg(error.message || "Credenciales inválidas");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleLogin} className={cn("flex flex-col gap-6", className)}>
      <FieldGroup className="space-y-6">
        <div className="flex flex-col items-center gap-1 text-center">
          <div className="mx-auto w-60 h-12 relative flex items-center justify-center mb-6">
            <Image
              src="/images/logo-completo.png"
              alt="Logo Majo"
              fill
              priority
              sizes="(max-width: 768px) 100vw, 240px"
              className="object-contain"
            />
          </div>

          <h1 className="text-3xl font-bold tracking-tight">INICIO DE SESIÓN</h1>
          <p className="text-sm text-muted-foreground">
            Bienvenido a MajoCovisians
          </p>
        </div>
        <div className="space-y-4">
          <Field className="space-y-1">
            <FieldLabel htmlFor="email" className="font-bold text-muted-foreground ml-1">USUARIO</FieldLabel>
            <Input
              id="email"
              name="email"
              type="text"
              placeholder="Ingrese su usuario"
              required
              className="h-12 border-gray-300 rounded-md focus-visible:ring-1 focus-visible:ring-gray-400 bg-background"
            />
          </Field>
          <Field>
            <div className="flex items-center">
              <FieldLabel htmlFor="password" className="font-bold text-muted-foreground ml-1">CONTRASEÑA</FieldLabel>
            </div>
            <Input
              id="password"
              name="password"
              type="password"
              placeholder="Ingrese su contraseña"
              required
              className="h-12 border-gray-300 rounded-md focus-visible:ring-1 focus-visible:ring-gray-400 bg-background"
            />
            <div className="flex items-center justify-between mt-2 px-1">
              <label className="flex items-center gap-2 cursor-pointer group">
                <Checkbox id="remember" className="border-gray-300 data-[state=checked]:bg-black"/>
                <span className="text-xs text-gray-500 group-hover:text-gray-700">Recuerdame</span>
              </label>
              <a href="#"
                className="relative text-xs text-gray-500 font-medium group py-1">
                  ¿Olvidaste tu contraseña?
                  <span className="absolute left-0 bottom-0 w-0 h-[1.5px] bg-black transition-all duration-300 group-hover:w-full"></span>
              </a>
            </div>
          </Field>

          {errorMsg && (
            <div className="text-red-500 text-sm font-semibold text-center mt-2">
              {errorMsg}
            </div>
          )}

        </div>

        <Field>
          <Button type="submit"
          disabled={isLoading || authLoading}
          className="relative overflow-hidden w-full h-12 bg-[#0056b3] text-white font-semibold rounded-md transition-colors duration-500 group cursor-pointer disabled:opacity-70">
            <span className="absolute inset-0 w-full h-full bg-gray-200 transition-all duration-500 ease-out transform scale-0 rounded-full group-hover:scale-150 group-hover:rounded-none"></span>
            <span className="relative z-10 group-hover:text-black transition-colors duration-500">
              {isLoading || authLoading ? "Iniciando..." : "Iniciar sesión"}
            </span>
          </Button>
        </Field>

        <Field>
          <FieldDescription className="text-center mt-2">
            ¿No tienes cuenta?{" "}
            <a href="/register" className="relative font-bold text-[#0070f3] group inline-block no-underline">
              Regístrate
              <span className="absolute left-0 bottom-0 w-0 h-0.5 bg-[#0070f3] transition-all duration-300 group-hover:w-full"></span>
            </a>
          </FieldDescription>
        </Field>

        <div className="flex flex-col items-center gap-6 mt-6">
          <div className="flex items-center gap-6">
            <a href="https://www.facebook.com/Majocovisiangroup/" target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-[#1877F2] transition-colors" title="Facebook">
              <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" /></svg>
            </a>
            <a href="https://www.instagram.com/majocovisian/" target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-[#E4405F] transition-colors" title="Instagram">
              <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="20" height="20" x="2" y="2" rx="5" ry="5" /><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" /><line x1="17.5" x2="17.51" y1="6.5" y2="6.5" /></svg>
            </a>
            <a href="https://www.tiktok.com/@majocovisiangroup" target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-black dark:hover:text-white transition-colors" title="TikTok">
              <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5" /></svg>
            </a>
          </div>

          <div className="text-center -mt-2.5">
            <p className="text-[10px] text-muted-foreground/60 leading-tight">
              © 2021. - 2026 MajoCovisians <br />
            </p>
          </div>
        </div>
      </FieldGroup>
    </form>
  )
}