// src/components/auth/AuthHeaderActions.tsx
"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { signIn, signOut, useSession } from "next-auth/react";
import {
  User,
  LogOut,
  MonitorPlay,
  Settings,
  GraduationCap,
  ChevronDown,
  Loader2,
} from "lucide-react";

interface AuthHeaderActionsProps {
  modoTransparente?: boolean;
}

function GoogleGIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

export default function AuthHeaderActions({
  modoTransparente = false,
}: AuthHeaderActionsProps) {
  const { data: session, status } = useSession();
  const [menuAbierto, setMenuAbierto] = useState(false);
  const contenedorRef = useRef<HTMLDivElement>(null);

  // Cerrar menú desplegable al hacer clic fuera
  useEffect(() => {
    function handleClickFuera(e: MouseEvent) {
      if (
        contenedorRef.current &&
        !contenedorRef.current.contains(e.target as Node)
      ) {
        setMenuAbierto(false);
      }
    }
    document.addEventListener("mousedown", handleClickFuera);
    return () => document.removeEventListener("mousedown", handleClickFuera);
  }, []);

  if (status === "loading") {
    return (
      <div
        className={`flex h-10 w-10 items-center justify-center rounded-full border ${modoTransparente
            ? "border-white/25 bg-black/25 text-white"
            : "border-zinc-200 bg-zinc-100 text-zinc-500"
          }`}
      >
        <Loader2 className="h-4 w-4 animate-spin" />
      </div>
    );
  }

  // SIN SESIÓN: Solo el ícono limpio de la "G" de Google
  if (!session?.user) {
    return (
      <button
        type="button"
        onClick={() => signIn("google")}
        title="Ingresar con Google"
        aria-label="Ingresar con Google"
        className={`group flex h-10 w-10 items-center justify-center rounded-full border transition active:scale-95 ${modoTransparente
            ? "border-white/30 bg-black/30 hover:bg-black/55 backdrop-blur-sm shadow-md"
            : "border-zinc-200 bg-white hover:bg-zinc-50 shadow-sm"
          }`}
      >
        <GoogleGIcon className="h-5 w-5 transition-transform group-hover:scale-110" />
      </button>
    );
  }

  // CON SESIÓN: Solo el ícono/foto de usuario que despliega el menú
  const rol = String((session.user as any).rol || "ESTUDIANTE");
  const esAdmin =
    rol === "ADMINISTRADOR" ||
    rol === "ASISTENTE_ADMINISTRATIVO" ||
    rol === "CONTADURIA" ||
    rol === "SECRETARIA";
  const esDocente = rol === "PROFESOR" || rol === "ADMINISTRADOR";

  return (
    <div ref={contenedorRef} className="relative">
      <button
        type="button"
        onClick={() => setMenuAbierto((prev) => !prev)}
        aria-label="Menú de usuario"
        aria-expanded={menuAbierto}
        className={`flex items-center gap-1.5 rounded-full p-1 pr-2 border transition ${modoTransparente
            ? "border-white/30 bg-black/30 text-white hover:bg-black/50 backdrop-blur-sm"
            : "border-zinc-200 bg-zinc-50 text-zinc-900 hover:bg-zinc-100"
          }`}
      >
        {session.user.image ? (
          <img
            src={session.user.image}
            alt={session.user.name || "Usuario"}
            referrerPolicy="no-referrer"
            className="h-8 w-8 rounded-full object-cover"
          />
        ) : (
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-zinc-900 text-amber-400">
            <User className="h-4 w-4" />
          </div>
        )}
        <ChevronDown
          className={`h-3.5 w-3.5 transition-transform ${menuAbierto ? "rotate-180" : ""
            }`}
        />
      </button>

      {/* Menú Desplegable Responsive (PC y Celular) */}
      {menuAbierto && (
        <div className="absolute right-0 mt-2 w-64 max-w-[calc(100vw-1.5rem)] overflow-hidden rounded-2xl border border-zinc-200 bg-white text-zinc-900 shadow-2xl z-50">
          {/* Datos del usuario */}
          <div className="border-b border-zinc-100 bg-zinc-50 px-4 py-3">
            <div className="truncate text-xs font-extrabold text-zinc-950">
              {session.user.name || "Usuario"}
            </div>
            <div className="truncate text-[11px] text-zinc-500">
              {session.user.email}
            </div>
            <span className="mt-1.5 inline-block rounded-md bg-zinc-950 px-2 py-0.5 text-[10px] font-extrabold uppercase text-amber-400">
              {rol.replace(/_/g, " ")}
            </span>
          </div>

          {/* Accesos según rol */}
          <div className="p-1.5 space-y-0.5 text-xs font-bold">
            {esAdmin && (
              <Link
                href="/admin/configuracion"
                onClick={() => setMenuAbierto(false)}
                className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-zinc-800 hover:bg-zinc-100 transition"
              >
                <Settings className="h-4 w-4 text-zinc-950" />
                <span>Panel de Administración</span>
              </Link>
            )}

            {esDocente && (
              <Link
                href="/docente"
                onClick={() => setMenuAbierto(false)}
                className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-zinc-800 hover:bg-zinc-100 transition"
              >
                <GraduationCap className="h-4 w-4 text-zinc-950" />
                <span>Panel Docente</span>
              </Link>
            )}

            <Link
              href="/aula-virtual"
              onClick={() => setMenuAbierto(false)}
              className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-zinc-800 hover:bg-zinc-100 transition"
            >
              <MonitorPlay className="h-4 w-4 text-zinc-950" />
              <span>Mi Aula Virtual</span>
            </Link>
          </div>

          {/* Botón Salir */}
          <div className="border-t border-zinc-100 p-1.5">
            <button
              type="button"
              onClick={() => {
                setMenuAbierto(false);
                signOut({ callbackUrl: "/?vista=publica" });
              }}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-extrabold text-red-600 hover:bg-red-50 transition"
            >
              <LogOut className="h-4 w-4" />
              <span>Cerrar sesión</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}