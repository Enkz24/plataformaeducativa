// src/app/simulador-oece/page.tsx
import React from "react";
import Link from "next/link";
import HeaderPublico from "@/components/home/HeaderPublico";
import FooterPublico from "@/components/home/FooterPublico";
import BotonesFlotantesAyuda from "@/components/home/BotonesFlotantesAyuda";
import { cargarDatosPublicosSitio } from "@/lib/publico/cargarDatosPublicos";
import {
    ClipboardCheck,
    Clock,
    BookOpenCheck,
    CheckCircle2,
    BarChart3,
    Shuffle,
    ArrowRight,
    Sparkles,
} from "lucide-react";

export const dynamic = "force-dynamic";

export default async function SimuladorOecePublicoPage() {
    const { configSitio, slidersActivos, planesSimulacroBD } =
        await cargarDatosPublicosSitio();

    const simulacroConDemo = planesSimulacroBD.find(
        (s) => s.habilitarDemoEnInicio
    );
    const fondoHero = slidersActivos[0]?.imagenFondoUrl || null;
    const esVideo = Boolean(
        fondoHero &&
        (fondoHero.toLowerCase().endsWith(".mp4") ||
            fondoHero.toLowerCase().endsWith(".webm"))
    );

    return (
        <div className="flex min-h-screen flex-col bg-zinc-50 text-zinc-950 pb-16 md:pb-0">
            <HeaderPublico
                nombreEmpresa={configSitio.nombreEmpresa}
                subtituloEmpresa={configSitio.subtituloEmpresa}
                logoUrl={configSitio.logoUrl}
                sobreVideoHero={true}
            />

            {/* Hero dedicado exclusivamente al Simulador OECE */}
            <section className="relative overflow-hidden bg-zinc-950 text-white -mt-[73px] pt-[130px] pb-20">
                {fondoHero && (
                    <div className="absolute inset-0 z-0">
                        {esVideo ? (
                            <video
                                src={fondoHero}
                                autoPlay
                                loop
                                muted
                                playsInline
                                className="h-full w-full object-cover opacity-40"
                            />
                        ) : (
                            <img
                                src={fondoHero}
                                alt="Simulador OECE"
                                className="h-full w-full object-cover opacity-30"
                            />
                        )}
                        <div className="absolute inset-0 bg-gradient-to-b from-zinc-950/85 via-zinc-950/70 to-zinc-950" />
                    </div>
                )}

                <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6">
                    <span className="inline-flex items-center gap-2 rounded-full bg-amber-400 px-3.5 py-1 text-xs font-extrabold text-zinc-950">
                        <ClipboardCheck className="h-4 w-4" />
                        PREPARACIÓN OFICIAL • NUEVA LEY N.° 32069
                    </span>
                    <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight max-w-3xl leading-tight">
                        Simulador de Examen de Certificación OECE
                    </h1>
                    <p className="text-sm sm:text-base text-zinc-300 max-w-2xl leading-relaxed">
                        Entrena con preguntas actualizadas por competencias, temporizador
                        real, modo práctica con explicación normativa inmediata y
                        diagnóstico automático de los temas que debes reforzar.
                    </p>

                    <div className="flex flex-wrap gap-3 pt-2">
                        <Link
                            href={
                                simulacroConDemo
                                    ? `/simulador-demo?plan=${encodeURIComponent(
                                        simulacroConDemo.codigo
                                    )}`
                                    : "/simulador-demo"
                            }
                            className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-6 py-3.5 text-xs sm:text-sm font-extrabold text-zinc-950 shadow-xl hover:bg-amber-300 transition"
                        >
                            <Sparkles className="h-4 w-4" />
                            <span>
                                {simulacroConDemo
                                    ? `Probar Demo Gratis (${simulacroConDemo.cantidadPreguntasDemo} preguntas)`
                                    : "Probar Demo Gratuita"}
                            </span>
                        </Link>
                        <a
                            href="#planes-simulador"
                            className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-6 py-3.5 text-xs sm:text-sm font-bold text-white hover:bg-white/20 transition"
                        >
                            <span>Ver Planes Disponibles</span>
                            <ArrowRight className="h-4 w-4" />
                        </a>
                    </div>
                </div>
            </section>

            <main className="flex-1">
                {/* Beneficios clave del Simulador */}
                <section className="py-14 bg-white border-b border-zinc-200">
                    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                            {[
                                {
                                    icon: Clock,
                                    titulo: "Simulacro por Tiempo",
                                    desc: "Temporizador real y navegación entre preguntas como en el examen oficial.",
                                },
                                {
                                    icon: BookOpenCheck,
                                    titulo: "Modo Práctica Guiada",
                                    desc: "Sin límite de tiempo y con sustento normativo inmediato en cada respuesta.",
                                },
                                {
                                    icon: BarChart3,
                                    titulo: "Diagnóstico de Errores",
                                    desc: "Te indica exactamente qué fases y temas debes reforzar para aprobar.",
                                },
                                {
                                    icon: Shuffle,
                                    titulo: "Banco Actualizado",
                                    desc: "Preguntas aleatorias por niveles y especialidades bajo la Ley N.° 32069.",
                                },
                            ].map((b, i) => {
                                const Icon = b.icon;
                                return (
                                    <div
                                        key={i}
                                        className="rounded-2xl border border-zinc-200 bg-zinc-50 p-5 space-y-2"
                                    >
                                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-zinc-950 text-amber-400">
                                            <Icon className="h-5 w-5" />
                                        </div>
                                        <h3 className="text-sm font-extrabold">{b.titulo}</h3>
                                        <p className="text-xs text-zinc-600 leading-relaxed">
                                            {b.desc}
                                        </p>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </section>

                {/* Planes de Simulador OECE */}
                <section id="planes-simulador" className="py-16 bg-zinc-950 text-white">
                    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
                        <div className="text-center max-w-2xl mx-auto">
                            <h2 className="text-2xl sm:text-3xl font-extrabold">
                                Elige tu Plan de Simulador OECE
                            </h2>
                            <p className="mt-2 text-sm text-zinc-400">
                                Paga con tarjeta, Yape, Plin o transferencia bancaria y activa
                                tu acceso al banco de preguntas.
                            </p>
                        </div>

                        {planesSimulacroBD.length > 0 ? (
                            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                                {planesSimulacroBD.map((plan) => (
                                    <div
                                        key={plan.id}
                                        className="flex flex-col justify-between overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-900 shadow-xl"
                                    >
                                        <div>
                                            {plan.imagenPortada && (
                                                <div className="h-44 w-full overflow-hidden bg-zinc-950">
                                                    <img
                                                        src={plan.imagenPortada}
                                                        alt={plan.nombre}
                                                        className="h-full w-full object-cover"
                                                    />
                                                </div>
                                            )}
                                            <div className="p-6 space-y-3">
                                                <span className="rounded-md bg-zinc-800 px-2.5 py-1 text-[11px] font-extrabold text-amber-400">
                                                    NIVEL {plan.nivel}
                                                </span>
                                                <h3 className="text-xl font-extrabold text-white">
                                                    {plan.nombre}
                                                </h3>
                                                <div className="flex items-baseline gap-2">
                                                    <span className="text-3xl font-extrabold text-white">
                                                        S/ {(plan.precioOferta ?? plan.precio).toFixed(2)}
                                                    </span>
                                                    <span className="text-xs text-zinc-400">
                                                        / {plan.duracionDiasVigencia} días
                                                    </span>
                                                </div>
                                                <p className="text-xs text-zinc-300 leading-relaxed">
                                                    {plan.descripcion}
                                                </p>
                                                <ul className="space-y-2 pt-2 text-xs text-zinc-200">
                                                    <li className="flex items-center gap-2">
                                                        <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                                                        <span>
                                                            {plan.cantidadPreguntasHabilitadas} preguntas
                                                            habilitadas
                                                        </span>
                                                    </li>
                                                    <li className="flex items-center gap-2">
                                                        <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                                                        <span>
                                                            Hasta {plan.intentosMaximosSimulacro} intentos
                                                            calificados
                                                        </span>
                                                    </li>
                                                    <li className="flex items-center gap-2">
                                                        <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                                                        <span>
                                                            Modo Práctica + Modo Examen con Cronómetro
                                                        </span>
                                                    </li>
                                                </ul>
                                            </div>
                                        </div>

                                        <div className="p-6 pt-0 space-y-2">
                                            <Link
                                                href={`/checkout?simulacro=${encodeURIComponent(
                                                    plan.codigo
                                                )}`}
                                                className="block w-full rounded-xl bg-amber-400 py-3 text-center text-xs font-extrabold text-zinc-950 hover:bg-amber-300 transition"
                                            >
                                                Adquirir {plan.nombre}
                                            </Link>
                                            {plan.habilitarDemoEnInicio && (
                                                <Link
                                                    href={`/simulador-demo?plan=${encodeURIComponent(
                                                        plan.codigo
                                                    )}`}
                                                    className="block w-full rounded-xl border border-zinc-700 py-2.5 text-center text-xs font-bold text-zinc-200 hover:bg-zinc-800 transition"
                                                >
                                                    Probar {plan.cantidadPreguntasDemo} preguntas gratis
                                                </Link>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="rounded-2xl border border-zinc-800 p-8 text-center text-xs text-zinc-400">
                                Aún no se han publicado planes de Simulador OECE.
                            </div>
                        )}
                    </div>
                </section>
            </main>

            <BotonesFlotantesAyuda
                telefonoWhatsapp={configSitio.telefonoWhatsappAsesoria}
                nombreEmpresa={configSitio.nombreEmpresa}
            />
            <FooterPublico nombreEmpresa={configSitio.nombreEmpresa} />
        </div>
    );
}