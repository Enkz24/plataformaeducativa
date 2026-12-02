// src/app/membresias/page.tsx
import React from "react";
import Link from "next/link";
import HeaderPublico from "@/components/home/HeaderPublico";
import FooterPublico from "@/components/home/FooterPublico";
import BotonesFlotantesAyuda from "@/components/home/BotonesFlotantesAyuda";
import { cargarDatosPublicosSitio } from "@/lib/publico/cargarDatosPublicos";
import { Crown, CheckCircle, ShieldCheck } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function MembresiasPublicoPage() {
    const { configSitio, slidersActivos, planesMembresiaBD } =
        await cargarDatosPublicosSitio();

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

            {/* Hero dedicado a Membresías */}
            <section className="relative overflow-hidden bg-zinc-950 text-white -mt-[73px] pt-[125px] pb-16">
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
                                alt="Planes de Membresía"
                                className="h-full w-full object-cover opacity-30"
                            />
                        )}
                        <div className="absolute inset-0 bg-gradient-to-b from-zinc-950/80 via-zinc-950/65 to-zinc-950" />
                    </div>
                )}

                <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-3">
                    <span className="inline-flex items-center gap-2 rounded-full bg-amber-400 px-3 py-1 text-[11px] font-extrabold text-zinc-950">
                        <Crown className="h-3.5 w-3.5" />
                        ACCESO ILIMITADO SEGÚN TU PLAN
                    </span>
                    <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight">
                        Planes de Membresía y Suscripción
                    </h1>
                    <p className="text-sm sm:text-base text-zinc-300 max-w-2xl">
                        Capacítate de forma continua con acceso a las secciones habilitadas
                        de tu plan, simuladores OECE y certificados con código QR único.
                    </p>
                </div>
            </section>

            <main className="flex-1 py-16 bg-white">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-12">
                    {planesMembresiaBD.length > 0 ? (
                        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                            {planesMembresiaBD.map((m) => (
                                <div
                                    key={m.id}
                                    className={`flex flex-col justify-between overflow-hidden rounded-3xl border-2 transition ${m.destacado
                                            ? "border-zinc-950 bg-zinc-950 text-white shadow-2xl"
                                            : "border-zinc-200 bg-zinc-50 text-zinc-950 shadow-sm"
                                        }`}
                                >
                                    <div>
                                        {m.imagenPortada && (
                                            <div className="h-44 w-full overflow-hidden bg-zinc-900">
                                                <img
                                                    src={m.imagenPortada}
                                                    alt={m.nombre}
                                                    className="h-full w-full object-cover"
                                                />
                                            </div>
                                        )}

                                        <div className="p-7">
                                            <div className="flex items-center justify-between">
                                                <span
                                                    className={`rounded-full px-3 py-1 text-[11px] font-extrabold ${m.destacado
                                                            ? "bg-amber-400 text-zinc-950"
                                                            : "bg-zinc-200 text-zinc-900"
                                                        }`}
                                                >
                                                    {m.etiquetaDuracionTexto}
                                                </span>
                                                <span className="text-xs font-bold opacity-75">
                                                    {m.duracionDias} días de vigencia
                                                </span>
                                            </div>

                                            <h2 className="mt-4 text-xl font-extrabold">{m.nombre}</h2>
                                            <div className="mt-3 flex items-baseline gap-2">
                                                <span className="text-3xl font-extrabold">
                                                    S/ {m.precio.toFixed(2)}
                                                </span>
                                            </div>

                                            <p
                                                className={`mt-3 text-xs leading-relaxed ${m.destacado ? "text-zinc-300" : "text-zinc-600"
                                                    }`}
                                            >
                                                {m.descripcion}
                                            </p>

                                            <ul className="mt-5 space-y-2.5 text-xs">
                                                <li className="flex items-center gap-2">
                                                    <CheckCircle className="h-4 w-4 shrink-0 text-emerald-500" />
                                                    <span>
                                                        Acceso a todas las secciones habilitadas para este
                                                        plan
                                                    </span>
                                                </li>
                                                {m.incluyeSimuladorOECE && (
                                                    <li className="flex items-center gap-2">
                                                        <CheckCircle className="h-4 w-4 shrink-0 text-emerald-500" />
                                                        <span>
                                                            Simuladores OECE vinculados (
                                                            {m.cantidadPreguntasSimulador} preguntas)
                                                        </span>
                                                    </li>
                                                )}
                                                {m.incluyeCertificados && (
                                                    <li className="flex items-center gap-2">
                                                        <CheckCircle className="h-4 w-4 shrink-0 text-emerald-500" />
                                                        <span>
                                                            Emisión de certificados verificables con código QR
                                                        </span>
                                                    </li>
                                                )}
                                            </ul>
                                        </div>
                                    </div>

                                    <div className="p-7 pt-0">
                                        <Link
                                            href={`/checkout?suscripcion=${encodeURIComponent(
                                                m.codigo
                                            )}`}
                                            className={`block w-full rounded-xl py-3.5 text-center text-xs font-extrabold transition ${m.destacado
                                                    ? "bg-amber-400 text-zinc-950 hover:bg-amber-300"
                                                    : "bg-zinc-950 text-white hover:bg-zinc-800"
                                                }`}
                                        >
                                            Adquirir {m.nombre}
                                        </Link>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="rounded-2xl border border-dashed border-zinc-300 p-12 text-center text-xs text-zinc-500">
                            Aún no se han creado planes de membresía desde el panel de
                            administración.
                        </div>
                    )}

                    <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-6 flex flex-wrap items-center justify-between gap-4 text-xs">
                        <div className="flex items-center gap-3">
                            <ShieldCheck className="h-6 w-6 text-zinc-950 shrink-0" />
                            <div>
                                <strong className="block text-sm">
                                    Pago seguro por Pasarela Automática o Yape / Transferencia
                                </strong>
                                <span className="text-zinc-600">
                                    Recibe tus accesos directamente en tu Aula Virtual al
                                    confirmar tu inscripción.
                                </span>
                            </div>
                        </div>
                        <Link
                            href="/aula-virtual"
                            className="rounded-xl bg-zinc-950 px-5 py-2.5 font-extrabold text-white"
                        >
                            Ir a mi Aula Virtual
                        </Link>
                    </div>
                </div>
            </main>

            <BotonesFlotantesAyuda
                telefonoWhatsapp={configSitio.telefonoWhatsappAsesoria}
                nombreEmpresa={configSitio.nombreEmpresa}
            />
            <FooterPublico nombreEmpresa={configSitio.nombreEmpresa} />
        </div>
    );
}