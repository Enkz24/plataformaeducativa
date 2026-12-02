// src/app/simulador-demo/page.tsx
import React from "react";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { cargarDatosPublicosSitio } from "@/lib/publico/cargarDatosPublicos";
import HeaderPublico from "@/components/home/HeaderPublico";
import FooterPublico from "@/components/home/FooterPublico";
import BotonesFlotantesAyuda from "@/components/home/BotonesFlotantesAyuda";
import SimuladorDemoInteractivo from "@/components/simulador/SimuladorDemoInteractivo";
import { ArrowLeft } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function SimuladorDemoPage({
    searchParams,
}: {
    searchParams: { plan?: string; id?: string };
}) {
    const planParam = (searchParams?.plan || searchParams?.id || "").trim();

    const [{ configSitio }, simuladorEncontrado] = await Promise.all([
        cargarDatosPublicosSitio(),
        planParam
            ? prisma.planSimulacroOECE.findFirst({
                where: {
                    OR: [{ codigo: planParam }, { id: planParam }],
                },
                include: {
                    evaluacionesSimulacro: {
                        include: {
                            preguntas: {
                                orderBy: { orden: "asc" },
                                include: { opciones: { orderBy: { orden: "asc" } } },
                            },
                        },
                    },
                },
            })
            : prisma.planSimulacroOECE.findFirst({
                where: { activo: true, habilitarDemoEnInicio: true },
                orderBy: { precio: "asc" },
                include: {
                    evaluacionesSimulacro: {
                        include: {
                            preguntas: {
                                orderBy: { orden: "asc" },
                                include: { opciones: { orderBy: { orden: "asc" } } },
                            },
                        },
                    },
                },
            }),
    ]);

    if (!simuladorEncontrado) {
        return (
            <div className="flex min-h-screen flex-col bg-zinc-50 text-zinc-950">
                <HeaderPublico
                    nombreEmpresa={configSitio.nombreEmpresa}
                    subtituloEmpresa={configSitio.subtituloEmpresa}
                    logoUrl={configSitio.logoUrl}
                />
                <main className="mx-auto flex-1 max-w-2xl px-4 py-16 text-center space-y-4">
                    <h1 className="text-2xl font-extrabold">Simulador no encontrado</h1>
                    <p className="text-sm text-zinc-600">
                        No encontramos un simulador activo con el código{" "}
                        <span className="font-mono font-bold">
                            {planParam || "(sin especificar)"}
                        </span>
                        .
                    </p>
                    <Link
                        href="/simulador-oece"
                        className="inline-flex items-center gap-2 rounded-xl bg-zinc-950 px-5 py-2.5 text-xs font-extrabold text-white hover:bg-zinc-800"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        <span>Ver Simuladores Disponibles</span>
                    </Link>
                </main>
                <FooterPublico nombreEmpresa={configSitio.nombreEmpresa} />
            </div>
        );
    }

    const todasLasPreguntas = simuladorEncontrado.evaluacionesSimulacro.flatMap(
        (ev) => ev.preguntas
    );

    const limiteDemo = Math.max(
        1,
        Number(simuladorEncontrado.cantidadPreguntasDemo || 5)
    );

    // Prioriza las marcadas como Demo; si faltan, completa con las primeras del banco
    const marcadasDemo = todasLasPreguntas.filter((p) => p.esPreguntaDemo);
    const restantes = todasLasPreguntas.filter((p) => !p.esPreguntaDemo);
    const seleccionadas = [...marcadasDemo, ...restantes].slice(0, limiteDemo);

    const preguntasSerializadas = seleccionadas.map((p) => ({
        id: p.id,
        enunciado: p.enunciado,
        categoriaTematica: p.categoriaTematica || "General",
        referenciaNormativa: p.referenciaNormativa || "",
        explicacionSolucion: p.explicacionSolucion || "",
        opciones: p.opciones.map((o) => ({
            id: o.id,
            letraOpcion: o.letraOpcion || "A",
            textoOpcion: o.textoOpcion,
            esCorrecta: o.esCorrecta,
        })),
    }));

    const simuladorSerializado = {
        id: simuladorEncontrado.id,
        codigo: simuladorEncontrado.codigo,
        nombre: simuladorEncontrado.nombre,
        nivel: simuladorEncontrado.nivel,
        descripcion: simuladorEncontrado.descripcion,
        precio: Number(simuladorEncontrado.precio),
        precioOferta: simuladorEncontrado.precioOferta
            ? Number(simuladorEncontrado.precioOferta)
            : null,
        cantidadPreguntasHabilitadas:
            simuladorEncontrado.cantidadPreguntasHabilitadas,
        cantidadPreguntasDemo: limiteDemo,
        totalPreguntasEnBanco: todasLasPreguntas.length,
    };

    return (
        <div className="flex min-h-screen flex-col bg-zinc-50 text-zinc-950 pb-16 md:pb-0">
            <HeaderPublico
                nombreEmpresa={configSitio.nombreEmpresa}
                subtituloEmpresa={configSitio.subtituloEmpresa}
                logoUrl={configSitio.logoUrl}
            />

            <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:px-8 space-y-6">
                <div>
                    <Link
                        href="/simulador-oece"
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-zinc-600 hover:text-zinc-950"
                    >
                        <ArrowLeft className="h-3.5 w-3.5" />
                        <span>Volver a Simuladores OECE</span>
                    </Link>
                </div>

                <SimuladorDemoInteractivo
                    simulador={simuladorSerializado}
                    preguntas={preguntasSerializadas}
                />
            </main>

            <BotonesFlotantesAyuda
                telefonoWhatsapp={configSitio.telefonoWhatsappAsesoria}
                nombreEmpresa={configSitio.nombreEmpresa}
            />
            <FooterPublico nombreEmpresa={configSitio.nombreEmpresa} />
        </div>
    );
}