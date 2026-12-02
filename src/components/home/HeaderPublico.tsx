// src/components/home/HeaderPublico.tsx
"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import AuthHeaderActions from "@/components/auth/AuthHeaderActions";
import {
    GraduationCap,
    ShieldCheck,
    Menu,
    X,
    BookOpen,
    ClipboardCheck,
    Crown,
    MonitorPlay,
    PhoneCall,
} from "lucide-react";

interface HeaderPublicoProps {
    nombreEmpresa: string;
    subtituloEmpresa: string;
    logoUrl: string | null;
    sobreVideoHero?: boolean;
}

export default function HeaderPublico({
    nombreEmpresa,
    subtituloEmpresa,
    logoUrl,
    sobreVideoHero = false,
}: HeaderPublicoProps) {
    const pathname = usePathname();
    const [menuMovilAbierto, setMenuMovilAbierto] = useState(false);
    const [errorLogo, setErrorLogo] = useState(false);
    const [conScroll, setConScroll] = useState(false);

    useEffect(() => {
        const onScroll = () => setConScroll(window.scrollY > 30);
        onScroll();
        window.addEventListener("scroll", onScroll, { passive: true });
        return () => window.removeEventListener("scroll", onScroll);
    }, []);

    const mostrarImagenLogo = Boolean(logoUrl) && !errorLogo;
    const modoTransparente = sobreVideoHero && !conScroll && !menuMovilAbierto;

    const navItems = [
        { href: "/cursos", label: "Cursos y Diplomados", icon: BookOpen },
        { href: "/simulador-oece", label: "Simulador OECE", icon: ClipboardCheck },
        { href: "/membresias", label: "Membresías", icon: Crown },
        { href: "/aula-virtual", label: "Aula Virtual", icon: MonitorPlay },
    ];

    return (
        <header
            className={`sticky top-0 z-40 transition-all duration-300 ${modoTransparente
                ? "bg-gradient-to-b from-black/55 to-transparent text-white"
                : "border-b border-zinc-200 bg-white/95 backdrop-blur-md text-zinc-950 shadow-sm"
                }`}
        >
            <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
                {/* Logo + Nombre */}
                <div className="flex items-center gap-6 min-w-0">
                    <Link
                        href="/?vista=publica"
                        className="flex items-center gap-2.5 sm:gap-3 min-w-0"
                    >
                        {mostrarImagenLogo ? (
                            <img
                                src={logoUrl!}
                                alt={nombreEmpresa}
                                onError={() => setErrorLogo(true)}
                                className="h-10 sm:h-11 w-auto max-w-[130px] rounded-lg object-contain drop-shadow"
                            />
                        ) : (
                            <div
                                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl shadow-sm ${modoTransparente
                                    ? "bg-amber-400 text-zinc-950"
                                    : "bg-zinc-950 text-white"
                                    }`}
                            >
                                <GraduationCap className="h-5 w-5" />
                            </div>
                        )}
                        <div className="leading-tight min-w-0">
                            <span
                                className={`block truncate text-sm sm:text-base font-extrabold tracking-tight ${modoTransparente ? "text-white drop-shadow" : "text-zinc-950"
                                    }`}
                            >
                                {nombreEmpresa}
                            </span>
                            <span
                                className={`hidden md:block truncate text-[11px] font-semibold ${modoTransparente ? "text-zinc-200" : "text-zinc-500"
                                    }`}
                            >
                                {subtituloEmpresa}
                            </span>
                        </div>
                    </Link>

                    {/* Navegación Escritorio */}
                    <nav
                        aria-label="Menú Principal"
                        className="hidden xl:flex xl:items-center xl:gap-1.5 text-sm font-bold"
                    >
                        {navItems.map((item) => {
                            const activo = pathname === item.href;
                            return (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    className={`rounded-lg px-3 py-1.5 transition ${modoTransparente
                                        ? activo
                                            ? "bg-amber-400 text-zinc-950 font-extrabold"
                                            : "text-white drop-shadow hover:bg-black/30"
                                        : activo
                                            ? "bg-zinc-950 text-white font-extrabold"
                                            : "text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950"
                                        }`}
                                >
                                    {item.label}
                                </Link>
                            );
                        })}

                        <Link
                            href="/diplomas-verificacion"
                            className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 transition ${modoTransparente
                                ? pathname === "/diplomas-verificacion"
                                    ? "bg-emerald-400 text-zinc-950 font-extrabold"
                                    : "text-emerald-300 drop-shadow hover:bg-black/30"
                                : pathname === "/diplomas-verificacion"
                                    ? "bg-emerald-600 text-white font-extrabold"
                                    : "text-emerald-700 hover:bg-emerald-50"
                                }`}
                        >
                            <ShieldCheck className="h-4 w-4" />
                            <span>Certificados QR</span>
                        </Link>

                        <Link
                            href="/?vista=publica#contacto-soporte"
                            className={`rounded-lg px-3 py-1.5 transition ${modoTransparente
                                ? "text-white/95 drop-shadow hover:bg-black/30"
                                : "text-zinc-700 hover:bg-zinc-100"
                                }`}
                        >
                            Ayuda
                        </Link>
                    </nav>
                </div>

                {/* Botón "G" o Avatar desplegable + Botón Menú Móvil */}
                <div className="flex items-center gap-2 shrink-0">
                    <AuthHeaderActions modoTransparente={modoTransparente} />

                    <button
                        type="button"
                        onClick={() => setMenuMovilAbierto(!menuMovilAbierto)}
                        aria-label="Abrir menú de navegación"
                        className={`xl:hidden inline-flex h-10 w-10 items-center justify-center rounded-full border transition ${modoTransparente
                            ? "border-white/30 bg-black/30 text-white hover:bg-black/50 backdrop-blur-sm"
                            : "border-zinc-200 bg-zinc-50 text-zinc-900 hover:bg-zinc-100"
                            }`}
                    >
                        {menuMovilAbierto ? (
                            <X className="h-5 w-5" />
                        ) : (
                            <Menu className="h-5 w-5" />
                        )}
                    </button>
                </div>
            </div>

            {/* Menú Móvil Desplegable */}
            {menuMovilAbierto && (
                <div className="xl:hidden border-t border-zinc-200 bg-white px-4 py-4 shadow-xl space-y-1.5 text-sm font-bold text-zinc-800">
                    {navItems.map((item) => {
                        const Icon = item.icon;
                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                onClick={() => setMenuMovilAbierto(false)}
                                className="flex items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-zinc-100"
                            >
                                <Icon className="h-4 w-4 text-zinc-950" />
                                <span>{item.label}</span>
                            </Link>
                        );
                    })}
                    <Link
                        href="/diplomas-verificacion"
                        onClick={() => setMenuMovilAbierto(false)}
                        className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-emerald-700 hover:bg-emerald-50"
                    >
                        <ShieldCheck className="h-4 w-4" />
                        <span>Verificar Certificados / QR</span>
                    </Link>
                    <Link
                        href="/?vista=publica#contacto-soporte"
                        onClick={() => setMenuMovilAbierto(false)}
                        className="flex items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-zinc-100"
                    >
                        <PhoneCall className="h-4 w-4 text-zinc-950" />
                        <span>Soporte y Cambio de Correo</span>
                    </Link>
                </div>
            )}
        </header>
    );
}